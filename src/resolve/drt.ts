/**
 * DaVinci Resolve's own timeline file (.drt): reading the tracks and clips
 * out of it, and writing it back with the cameras cut.
 *
 * A .drt is a ZIP archive of XML files. `File > Export > Timeline` writes one,
 * `File > Import > Timeline` reads one and links its clips to the media that
 * is already in the project, so everything else on the timeline (grades,
 * effects, sound) comes back untouched. That is why the cut travels this way
 * and not as XML or EDL.
 *
 * The format is not documented. What is used here was read out of files
 * exported by Resolve 21.2 and checked by importing the rewritten files:
 *
 *  - `MediaPool/…/MpFolder.xml` lists the media, the timeline itself and any
 *    multicam clips, each with its frame rate and start;
 *  - `SeqContainer/<id>.xml` holds the tracks and clips of one sequence: the
 *    timeline, or the inside of a multicam clip;
 *  - a clip is `<Start>` and `<Duration>` in timeline frames, `<In>` in frames
 *    from the start of its media, and `<Flags>` whose bit 2 means "disabled";
 *  - the angle a multicam clip shows, and the clips it is linked to, sit in
 *    its `<FieldsBlob>` (see binary.ts).
 *
 * The XML is edited as text, clip by clip, and everything that is not
 * understood is carried over as it was.
 */

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import { cameraRanges, splitClip } from "../core/plan.ts";
import type { FrameShot } from "../core/types.ts";
import { msg } from "../i18n/index.ts";
import { hexDoubles, hexToBytes, readFieldsBlob, readProto, readVariantMap, variantMapOrEmpty, writeFieldsBlob, writeProto, type ProtoField } from "./binary.ts";

export class DrtError extends Error {}

export interface DrtClip {
  /** The clip's id in the file. */
  id: string;
  /** The kind of element: Sm2TiVideoClip, Sm2TiAudioClip and so on. */
  element: string;
  name: string;
  /** First frame, counted from the start of the sequence. */
  start: number;
  /** One past the last frame. */
  end: number;
  /** Frames between the start of the media and the first frame used. */
  sourceIn: number;
  enabled: boolean;
  /** Id of the media pool item the clip plays. */
  mediaId: string;
  /** Where the media file was when the timeline was exported. Empty for a multicam clip. */
  mediaPath: string;
  /** Sound: which of the file's audio tracks the clip plays. */
  mediaTrack: number;
  /** Sound: the channels of that audio track the clip plays, 1 is the first. Empty when not known. */
  channels: number[];
  /** A multicam clip: the angle it shows. */
  angle: string | null;
  /** Ids of the clips this one is linked to. */
  links: string[];
}

export interface DrtTrack {
  kind: "video" | "audio";
  /** Zero based: 0 is V1 or A1. */
  index: number;
  /** The name the user gave the track, or "". */
  name: string;
  /** Inside a multicam clip: the angle this track is. */
  angle: string | null;
  clips: DrtClip[];
}

export interface DrtSequence {
  id: string;
  /** The archive entry that holds its tracks. */
  file: string;
  framesPerSecond: number;
  /** Resolve's number of the first frame (86400 for 01:00:00:00 at 24 fps). */
  startFrame: number;
  totalFrames: number;
  video: DrtTrack[];
  audio: DrtTrack[];
}

export interface DrtMedia {
  id: string;
  name: string;
  /** Set for a multicam clip: the sequence inside it. */
  sequenceId: string | null;
  /** Channels of each audio track of the file, in the file's order. */
  audioTracks: number[];
}

export interface Drt {
  /** The archive, entry by entry. */
  files: Record<string, Uint8Array>;
  /** The timeline's name inside the file. Resolve names an imported timeline after the file instead. */
  name: string;
  /** The Resolve version that wrote the file, such as "21.2.2.0009". */
  writtenBy: string;
  timeline: DrtSequence;
  /** Every sequence in the file by id: the timeline and the insides of multicam clips. */
  sequences: Map<string, DrtSequence>;
  media: Map<string, DrtMedia>;
}

const DISABLED = 2;

/* ------------------------------------------------------------------ */
/* Reading                                                              */
/* ------------------------------------------------------------------ */

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The text of the first `<tag>` in `xml`, or null. Tags of a clip come before those of anything nested in it. */
function field(xml: string, tag: string): string | null {
  const match = new RegExp(`<${escapeRegExp(tag)}>([^<]*)</${escapeRegExp(tag)}>`).exec(xml);
  return match ? unescapeXml(match[1]) : null;
}

function unescapeXml(text: string): string {
  return text.replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => ({ lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" })[name] ?? "");
}

function setField(xml: string, tag: string, value: string): string {
  const pattern = new RegExp(`<${escapeRegExp(tag)}>[^<]*</${escapeRegExp(tag)}>|<${escapeRegExp(tag)}/>`);
  if (!pattern.test(xml)) throw new DrtError(msg.drtUnreadable(`<${tag}>`));
  return xml.replace(pattern, value === "" ? `<${tag}/>` : `<${tag}>${value}</${tag}>`);
}

interface ClipIdentity {
  links: string[];
  angle: string | null;
}

/** What the clip's fields blob says: the clips it is linked to and, for a multicam clip, its angle. */
function readIdentity(blobHex: string | null): ClipIdentity {
  const none: ClipIdentity = { links: [], angle: null };
  if (!blobHex) return none;
  const message = readFieldsBlob(blobHex);
  if (!message) return none;
  try {
    const identity = readProto(message).find((f) => f.number === 1 && f.bytes);
    if (!identity) return none;
    const inner = readProto(identity.bytes!);
    const angleField = inner.find((f) => f.number === 3 && f.wire === 2);
    const angle = angleField ? new TextDecoder().decode(angleField.bytes!) : null;
    const links: string[] = [];
    const position = inner.find((f) => f.number === 1 && f.wire === 2);
    if (position) {
      for (const f of readProto(position.bytes!)) {
        if (f.number !== 1 || f.wire !== 2) continue;
        for (const value of readVariantMap(f.bytes!).values()) if (typeof value === "string") links.push(value);
      }
    }
    return { links, angle };
  } catch {
    return none;
  }
}

/** Channels listed in a clip's `VirtualAudioTrackBA`: a version, a count, then one number per channel. */
function readChannels(hex: string | null): number[] {
  const packed = variantMapOrEmpty(hex).get("ChannelsBA");
  if (!(packed instanceof Uint8Array) || packed.length < 8) return [];
  const view = new DataView(packed.buffer, packed.byteOffset, packed.byteLength);
  const count = view.getUint32(4);
  const out: number[] = [];
  for (let i = 0; i < count && 12 + i * 4 <= packed.length; i++) {
    // The low byte is the channel; the bits above it say where the channel comes from.
    const channel = view.getUint32(8 + i * 4) & 0xff;
    if (channel > 0) out.push(channel);
  }
  return out;
}

/** One clip of a track. A track is an `<Element>` too, so it is ruled out by name. */
const CLIP_PATTERN = /[ \t]*<Element>\s*<(Sm2Ti(?!Track\b)[A-Za-z0-9]+) DbId="([^"]+)">([\s\S]*?)<\/\1>\s*<\/Element>\r?\n?/g;
const TRACK_PATTERN = /<Sm2TiTrack DbId="([^"]+)">([\s\S]*?)<\/Sm2TiTrack>/g;

interface RawClip extends DrtClip {
  /** Where the clip's `<Element>` sits in the text of its file. */
  from: number;
  to: number;
  /** The start as the file has it: counted the way Resolve counts. */
  absoluteStart: number;
}

interface RawTrack extends DrtTrack {
  sequenceId: string;
  clips: RawClip[];
}

function readTracks(xml: string): RawTrack[] {
  const tracks: RawTrack[] = [];
  const counts = { video: 0, audio: 0 };
  for (const match of xml.matchAll(TRACK_PATTERN)) {
    const body = match[2];
    const offset = match.index + match[0].indexOf(body);
    const itemsAt = body.indexOf("<Items>");
    const head = itemsAt < 0 ? body : body.slice(0, itemsAt);
    const type = field(head, "Type");
    if (type !== "0" && type !== "1") continue; // subtitles and the like
    const kind = type === "0" ? "video" : "audio";
    const angle = variantMapOrEmpty(field(head, "FieldsBlob")).get("AngleId");
    const clips: RawClip[] = [];
    if (itemsAt >= 0) {
      const itemsEnd = body.lastIndexOf("</Items>");
      const items = body.slice(itemsAt, itemsEnd < 0 ? undefined : itemsEnd);
      for (const item of items.matchAll(CLIP_PATTERN)) {
        const text = item[3];
        const start = Number(field(text, "Start"));
        const duration = Number(field(text, "Duration"));
        if (!Number.isFinite(start) || !Number.isFinite(duration) || duration <= 0) continue;
        const identity = readIdentity(field(text, "FieldsBlob"));
        clips.push({
          id: item[2],
          element: item[1],
          name: field(text, "Name") ?? "",
          start,
          end: start + duration,
          absoluteStart: start,
          sourceIn: Number(field(text, "In") ?? 0) || 0,
          enabled: !(Number(field(text, "Flags") ?? 0) & DISABLED),
          mediaId: field(text, "MediaRef") ?? "",
          mediaPath: field(text, "MediaFilePath") ?? "",
          mediaTrack: Number(field(text, "MediaTrackIdx") ?? 0) || 0,
          channels: readChannels(field(text, "VirtualAudioTrackBA")),
          angle: identity.angle,
          links: identity.links,
          from: offset + itemsAt + item.index,
          to: offset + itemsAt + item.index + item[0].length,
        });
      }
    }
    // The name comes after the clips; a clip has no tag of that name.
    const tail = itemsAt < 0 ? body : body.slice(body.lastIndexOf("</Items>"));
    tracks.push({ kind, index: counts[kind]++, name: field(tail, "UserDefinedName") ?? "", angle: typeof angle === "string" ? angle : null, sequenceId: field(head, "Sequence") ?? "", clips });
  }
  return tracks;
}

interface SequenceHead {
  id: string;
  framesPerSecond: number;
  startFrame: number;
  totalFrames: number;
}

function readSequenceHead(xml: string): SequenceHead | null {
  const match = /<Sm2Sequence DbId="([^"]+)">([\s\S]*?)<\/Sm2Sequence>/.exec(xml);
  if (!match) return null;
  const [framesPerSecond] = hexDoubles(field(match[2], "FrameRate") ?? "");
  const [startSec, durationSec] = hexDoubles(field(match[2], "MediaExtents") ?? "");
  if (!(framesPerSecond > 0)) return null;
  return {
    id: match[1],
    framesPerSecond,
    startFrame: Number.isFinite(startSec) ? Math.round(startSec * framesPerSecond) : 0,
    totalFrames: Number.isFinite(durationSec) ? Math.round(durationSec * framesPerSecond) : 0,
  };
}

/** Channels of every audio track of a media file, from its `TracksBA` maps. */
function readAudioTracks(xml: string): number[] {
  const byIndex = new Map<number, number>();
  let next = 0;
  for (const match of xml.matchAll(/<TracksBA>([0-9a-fA-F]+)<\/TracksBA>/g)) {
    try {
      const tracks = [...readVariantMap(hexToBytes(match[1]))].sort((a, b) => Number(a[0]) - Number(b[0]));
      for (const [, packed] of tracks) {
        if (!(packed instanceof Uint8Array)) continue;
        const channels = readVariantMap(packed).get("NumChannels");
        byIndex.set(next++, typeof channels === "number" && channels > 0 ? channels : 1);
      }
    } catch {
      // A file this code cannot read keeps its channels unknown.
    }
  }
  return [...byIndex.values()];
}

export function readDrt(bytes: Uint8Array): Drt {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new DrtError(msg.drtNotArchive);
  }
  const names = Object.keys(files);
  const poolFiles = names.filter((name) => /^MediaPool\/.*\.xml$/i.test(name));
  const sequenceFiles = names.filter((name) => /^SeqContainer\/.*\.xml$/i.test(name));
  if (poolFiles.length === 0 || sequenceFiles.length === 0) throw new DrtError(msg.drtNotTimeline);

  const media = new Map<string, DrtMedia>();
  const heads = new Map<string, SequenceHead>();
  let timelineId = "";
  let name = "";
  for (const poolFile of poolFiles) {
    const xml = strFromU8(files[poolFile]);
    for (const match of xml.matchAll(/<(Sm2Mp[A-Za-z0-9]*Clip) DbId="([^"]+)">([\s\S]*?)<\/\1>/g)) {
      const [, element, id, body] = match;
      const head = readSequenceHead(body);
      if (head) heads.set(head.id, head);
      if (element === "Sm2MpTimelineClip") {
        if (head && !timelineId) {
          timelineId = head.id;
          name = field(body, "Name") ?? "";
        }
        continue;
      }
      media.set(id, { id, name: field(body, "Name") ?? "", sequenceId: head?.id ?? null, audioTracks: head ? [] : readAudioTracks(body) });
    }
  }
  if (!timelineId) throw new DrtError(msg.drtNotTimeline);

  const sequences = new Map<string, DrtSequence>();
  for (const file of sequenceFiles) {
    const tracks = readTracks(strFromU8(files[file]));
    const id = tracks[0]?.sequenceId;
    const head = id ? heads.get(id) : undefined;
    if (!id || !head) continue;
    // Clip positions leave the file counted from 0, the way the plan counts.
    const ends: number[] = [];
    for (const track of tracks) {
      for (const clip of track.clips) {
        clip.start -= head.startFrame;
        clip.end -= head.startFrame;
        ends.push(clip.end);
      }
    }
    const strip = ({ sequenceId: _, ...track }: RawTrack): DrtTrack => track;
    sequences.set(id, {
      id,
      file,
      framesPerSecond: head.framesPerSecond,
      startFrame: head.startFrame,
      totalFrames: Math.max(head.totalFrames, ...ends, 0),
      video: tracks.filter((t) => t.kind === "video").map(strip),
      audio: tracks.filter((t) => t.kind === "audio").map(strip),
    });
  }
  const timeline = sequences.get(timelineId);
  if (!timeline) throw new DrtError(msg.drtNotTimeline);

  const version = /DbAppVer="([^"]+)"/.exec(strFromU8(files[timeline.file]).slice(0, 400));
  return { files, name, writtenBy: version?.[1] ?? "", timeline, sequences, media };
}

/**
 * The channels of a media file that an audio clip plays, zero based and
 * counted across all audio tracks of the file. Empty means: all of them.
 */
export function clipChannels(drt: Drt, clip: DrtClip): number[] {
  const tracks = drt.media.get(clip.mediaId)?.audioTracks ?? [];
  if (tracks.length === 0) return clip.mediaTrack === 0 ? clip.channels.map((c) => c - 1) : [];
  const offset = tracks.slice(0, clip.mediaTrack).reduce((sum, channels) => sum + channels, 0);
  const width = tracks[clip.mediaTrack] ?? 1;
  const picked = clip.channels.filter((c) => c <= width).map((c) => offset + c - 1);
  return picked.length > 0 ? picked : Array.from({ length: width }, (_, i) => offset + i);
}

/* ------------------------------------------------------------------ */
/* Writing                                                              */
/* ------------------------------------------------------------------ */

export type NewId = () => string;

/** A random id in the form Resolve uses. */
export function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

interface BlobEdit {
  /** Forget the clips this one is linked to; all of them, or only the ones listed. */
  unlink?: true | Set<string>;
  angle?: string;
}

/** A Qt map of text values, as the links of a clip are kept. */
function writeTextMap(entries: Array<[string, string]>): Uint8Array {
  const text = (value: string) => {
    const out = new Uint8Array(4 + value.length * 2);
    const view = new DataView(out.buffer);
    view.setUint32(0, value.length * 2);
    for (let i = 0; i < value.length; i++) view.setUint16(4 + i * 2, value.charCodeAt(i));
    return out;
  };
  const parts: Uint8Array[] = [Uint8Array.from([0, 0, 0, 1, 0, 0, 0, 0])];
  new DataView(parts[0].buffer).setUint32(4, entries.length);
  for (const [key, value] of entries) parts.push(text(key), Uint8Array.from([0, 0, 0, 10, 0]), text(value));
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** Rewrites a clip's fields blob. Returns null when the blob cannot be read. */
function editBlob(blobHex: string, edit: BlobEdit): string | null {
  const message = readFieldsBlob(blobHex);
  if (!message) return null;
  try {
    const fields = readProto(message);
    const identity = fields.find((f) => f.number === 1 && f.wire === 2);
    if (!identity) return null;
    let inner = readProto(identity.bytes!);
    if (edit.unlink) {
      const position = inner.find((f) => f.number === 1 && f.wire === 2);
      if (position) {
        const kept: ProtoField[] = [];
        for (const f of readProto(position.bytes!)) {
          if (f.number !== 1 || f.wire !== 2) {
            kept.push(f);
          } else if (edit.unlink !== true) {
            const gone = edit.unlink;
            const left = [...readVariantMap(f.bytes!)].filter((entry): entry is [string, string] => typeof entry[1] === "string" && !gone.has(entry[1]));
            if (left.length > 0) kept.push({ number: 1, wire: 2, bytes: writeTextMap(left.map(([, value], i) => [String(i), value])) });
          }
        }
        position.bytes = writeProto(kept);
      }
    }
    if (edit.angle !== undefined) {
      const angle: ProtoField = { number: 3, wire: 2, bytes: new TextEncoder().encode(edit.angle) };
      if (inner.some((f) => f.number === 3)) inner = inner.map((f) => (f.number === 3 ? angle : f));
      else inner.splice(inner.findIndex((f) => f.number > 3) < 0 ? inner.length : inner.findIndex((f) => f.number > 3), 0, angle);
    }
    identity.bytes = writeProto(inner);
    return writeFieldsBlob(writeProto(fields));
  } catch {
    return null;
  }
}

function editClipBlob(clipXml: string, edit: BlobEdit): { xml: string; done: boolean } {
  const blob = /<FieldsBlob>([0-9a-fA-F]+)<\/FieldsBlob>/.exec(clipXml);
  if (!blob) return { xml: clipXml, done: false };
  const next = editBlob(blob[1], edit);
  if (next === null) return { xml: clipXml, done: false };
  return { xml: clipXml.slice(0, blob.index) + `<FieldsBlob>${next}</FieldsBlob>` + clipXml.slice(blob.index + blob[0].length), done: true };
}

interface Piece {
  /** Frames from the start of the sequence. */
  start: number;
  end: number;
  enabled: boolean;
  angle?: string;
}

/**
 * The text of a clip cut into `pieces`. The first piece stays the clip it was,
 * with its id and its links, exactly as when Resolve's own razor cuts a clip;
 * the pieces after it are new clips.
 */
function writePieces(xml: string, clip: RawClip, pieces: Piece[], startFrame: number, newId: NewId): string {
  let out = "";
  pieces.forEach((piece, index) => {
    let text = xml.slice(clip.from, clip.to);
    if (index > 0) {
      text = text.replace(/DbId="[^"]+"/g, () => `DbId="${newId()}"`);
      text = editClipBlob(text, { unlink: true }).xml;
    }
    if (piece.angle !== undefined && piece.angle !== clip.angle) {
      const edited = editClipBlob(text, { angle: piece.angle });
      if (!edited.done) throw new DrtError(msg.drtNoAngle(clip.name));
      text = edited.xml;
    }
    const sourceIn = clip.sourceIn + (piece.start - clip.start);
    text = setField(text, "Start", String(piece.start + startFrame));
    text = setField(text, "Duration", String(piece.end - piece.start));
    text = setField(text, "In", sourceIn === 0 ? "" : String(sourceIn));
    const flags = Number(field(text, "Flags") ?? 0) || 0;
    text = setField(text, "Flags", String(piece.enabled ? flags & ~DISABLED : flags | DISABLED));
    out += text;
  });
  return out;
}

/** Applies `edits` (replacement text per clip) to the text of a sequence file. */
function rewrite(xml: string, edits: Array<{ clip: RawClip; text: string }>): string {
  let out = xml;
  for (const edit of [...edits].sort((a, b) => b.clip.from - a.clip.from)) out = out.slice(0, edit.clip.from) + edit.text + out.slice(edit.clip.to);
  return out;
}

/** Takes the links to clips that no longer exist out of every clip that is left. */
function dropLinksTo(xml: string, gone: Set<string>): string {
  if (gone.size === 0) return xml;
  return xml.replace(CLIP_PATTERN, (whole) => {
    const identity = readIdentity(field(whole, "FieldsBlob"));
    return identity.links.some((id) => gone.has(id)) ? editClipBlob(whole, { unlink: gone }).xml : whole;
  });
}

function rawTracks(drt: Drt, sequence: DrtSequence): { xml: string; tracks: RawTrack[] } {
  const xml = strFromU8(drt.files[sequence.file]);
  return { xml, tracks: readTracks(xml) };
}

/** The archive again, with one of its files replaced. */
export function pack(drt: Drt, file: string, xml: string): Uint8Array {
  return zipSync({ ...drt.files, [file]: strToU8(xml) }, { level: 6 });
}

export interface TracksCut {
  /** Shots in frames of the timeline, counted from its first frame. */
  shots: FrameShot[];
  /** Camera id -> video track index. */
  trackOf: Map<string, number>;
  /** What happens to the stretches where a camera is off screen. */
  offScreen: "disable" | "delete";
  newId?: NewId;
}

export interface TracksCutResult {
  /** The new timeline file. */
  bytes: Uint8Array;
  cuts: number;
  /** Pieces switched off or on, or taken away. */
  switched: number;
}

/**
 * Cuts every camera track where its camera goes on or off screen and
 * disables (or removes) the pieces that are off screen.
 */
export function cutTracks(drt: Drt, job: TracksCut): TracksCutResult {
  const sequence = drt.timeline;
  const { xml, tracks } = rawTracks(drt, sequence);
  const video = tracks.filter((t) => t.kind === "video");
  const onScreen = cameraRanges(job.shots);
  const newId = job.newId ?? randomId;

  const edits: Array<{ clip: RawClip; text: string }> = [];
  const gone = new Set<string>();
  let cuts = 0;
  let switched = 0;
  for (const [camera, index] of job.trackOf) {
    const track = video[index];
    if (!track) throw new DrtError(msg.drtNoTrack(index + 1));
    const ranges = onScreen.get(camera) ?? [];
    for (const clip of track.clips) {
      if (clip.element !== "Sm2TiVideoClip") continue; // titles, generators and transitions stay as they are
      const start = clip.absoluteStart - sequence.startFrame;
      const split = splitClip(start, start + (clip.end - clip.start), ranges);
      cuts += split.length - 1;
      const local = { ...clip, start };
      if (job.offScreen === "delete") {
        const kept = split.filter((piece) => piece.on);
        switched += split.length - kept.length;
        if (kept.length === 0) gone.add(clip.id);
        edits.push({ clip, text: writePieces(xml, local, kept.map((piece) => ({ start: piece.start, end: piece.end, enabled: true })), sequence.startFrame, newId) });
      } else {
        switched += split.filter((piece) => piece.on !== clip.enabled).length;
        edits.push({ clip, text: writePieces(xml, local, split.map((piece) => ({ start: piece.start, end: piece.end, enabled: piece.on })), sequence.startFrame, newId) });
      }
    }
  }
  return { bytes: pack(drt, sequence.file, dropLinksTo(rewrite(xml, edits), gone)), cuts, switched };
}

export interface MulticamCut {
  /** Id of the multicam clip on the timeline. */
  clipId: string;
  /** Shots in frames, counted from the first frame of the clip. */
  shots: FrameShot[];
  /** Camera id -> the angle's id inside the multicam clip. */
  angleOf: Map<string, string>;
  newId?: NewId;
}

export interface MulticamCutResult {
  bytes: Uint8Array;
  pieces: number;
}

/** Cuts one multicam clip into the shots of the plan, each showing its camera's angle. */
export function cutMulticam(drt: Drt, job: MulticamCut): MulticamCutResult {
  const sequence = drt.timeline;
  const { xml, tracks } = rawTracks(drt, sequence);
  const clip = tracks.flatMap((t) => (t.kind === "video" ? t.clips : [])).find((c) => c.id === job.clipId);
  if (!clip) throw new DrtError(msg.drtNoClip);
  const start = clip.absoluteStart - sequence.startFrame;
  const length = clip.end - clip.start;

  const pieces: Piece[] = [];
  for (const shot of job.shots) {
    const angle = job.angleOf.get(shot.camera);
    if (angle === undefined) throw new DrtError(msg.noAngle(shot.camera));
    const from = Math.min(length, Math.max(0, shot.startFrame));
    const to = Math.min(length, shot.endFrame);
    if (to <= from) continue;
    const last = pieces[pieces.length - 1];
    if (last && last.angle === angle) last.end = start + to;
    else pieces.push({ start: start + from, end: start + to, enabled: clip.enabled, angle });
  }
  if (pieces.length === 0) throw new DrtError(msg.drtNoClip);
  // The plan covers the clip; whatever rounding left over goes to the first and the last shot.
  pieces[0].start = start;
  pieces[pieces.length - 1].end = start + length;

  const text = writePieces(xml, { ...clip, start }, pieces, sequence.startFrame, job.newId ?? randomId);
  return { bytes: pack(drt, sequence.file, rewrite(xml, [{ clip, text }])), pieces: pieces.length };
}
