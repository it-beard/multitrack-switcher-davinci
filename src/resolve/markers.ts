/**
 * The plan as markers, one per shot.
 *
 * Resolve Studio takes markers through its scripting API. The free Resolve
 * takes them the way it takes the cut: in a timeline file. The markers of a
 * timeline travel in that file's `project.xml`, in a blob that belongs to the
 * timeline's sequence:
 *
 *   <Sm2SequenceLockableBlob> <FieldsBlob> = a Qt map with one entry, "BlobData":
 *     version 10001 (4 bytes), length (4 bytes), a byte that says whether the
 *     rest is compressed, then a protobuf message:
 *       2: { 2: one per marker {
 *              1: { 1: the frame, counted from the start of the timeline (zigzag) }
 *              2: version 2 (4 bytes), length (4 bytes), then
 *                 1: { 1: colour, 3: note, 3: duration, 3: name, 6: custom data } } }
 *
 * Read out of files exported by Resolve 21.2, and checked by importing the
 * files written here. Resolve 21 has no "Timeline Markers from EDL" any more,
 * which is why the markers do not travel as an EDL.
 */

import { strFromU8 } from "fflate";
import { decompress } from "fzstd";

import type { FrameShot } from "../core/types.ts";
import { msg } from "../i18n/index.ts";
import { bytesToHex, concat, hexToBytes, readProto, readVariantMap, writeProto } from "./binary.ts";
import { DrtError, pack, randomId, type Drt, type NewId } from "./drt.ts";

export interface Marker {
  /** Frames from the first frame of the timeline. */
  frame: number;
  /** The camera that comes on screen. */
  name: string;
  /** Why, and for how long. */
  note: string;
}

/** The colour of every marker; one of Resolve's own names for a marker colour. */
export const MARKER_COLOR = "Blue";

/** Frames as "hh:mm:ss:ff", counting whole frames only (no drop frame). */
export function timecode(frames: number, framesPerSecond: number): string {
  const base = Math.max(1, Math.round(framesPerSecond));
  const total = Math.max(0, Math.round(frames));
  const two = (value: number) => String(value).padStart(2, "0");
  const seconds = Math.floor(total / base);
  return `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}:${two(total % base)}`;
}

/** One marker where each shot starts. `offsetFrames` is where the shots' frame 0 lies on the timeline. */
export function shotMarkers(shots: FrameShot[], offsetFrames: number, cameraLabel: Map<string, string>, framesPerSecond: number): Marker[] {
  return shots.map((shot) => ({
    frame: offsetFrames + shot.startFrame,
    name: cameraLabel.get(shot.camera) ?? shot.camera,
    note: `Multitrack Switcher · ${msg.reasons[shot.reason]} · ${timecode(shot.endFrame - shot.startFrame, framesPerSecond)}`,
  }));
}

/* ------------------------------------------------------------------ */
/* Markers in a timeline file                                           */
/* ------------------------------------------------------------------ */

const PROJECT = "project.xml";
const BLOB_VERSION = 10001;
const PLAIN = 0x80;
const ZSTD = 0x81;
/** Resolve's number for the colour of every marker written here. */
const BLUE = 2;

const text = (value: string) => new TextEncoder().encode(value);

function u32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value);
  return out;
}

/** Signed numbers are kept folded, so that small negative ones stay short. */
const zigzag = (value: number) => (value >= 0 ? value * 2 : -value * 2 - 1);
const unzigzag = (value: number) => (value % 2 === 0 ? value / 2 : -(value + 1) / 2);

function entry(marker: Marker): Uint8Array {
  const words = writeProto([
    { number: 1, wire: 0, value: BLUE },
    { number: 3, wire: 2, bytes: text(marker.note) },
    { number: 3, wire: 2, bytes: text("1") },
    { number: 3, wire: 2, bytes: text(marker.name) },
  ]);
  const message = writeProto([{ number: 1, wire: 2, bytes: words }]);
  // Frame 0 is written as an empty position, the way Resolve writes it.
  const position = marker.frame === 0 ? new Uint8Array(0) : writeProto([{ number: 1, wire: 0, value: zigzag(marker.frame) }]);
  return writeProto([
    { number: 1, wire: 2, bytes: position },
    { number: 2, wire: 2, bytes: concat(u32(2), u32(message.length), message) },
  ]);
}

function frameOf(markerEntry: Uint8Array): number {
  const position = readProto(markerEntry).find((field) => field.number === 1)?.bytes;
  return unzigzag((position ? readProto(position).find((field) => field.number === 1)?.value : 0) ?? 0);
}

/** The marker entries a timeline already has, as they are in the file. */
function readEntries(blobHex: string): Uint8Array[] {
  if (!blobHex) return [];
  const data = readVariantMap(hexToBytes(blobHex)).get("BlobData");
  if (!(data instanceof Uint8Array) || data.length < 9) return [];
  const body = data[8] === ZSTD ? decompress(data.subarray(9)) : data[8] === PLAIN ? data.subarray(9) : null;
  if (!body) throw new Error("unknown packing");
  const list = readProto(body).find((field) => field.number === 2)?.bytes;
  return list ? readProto(list).flatMap((field) => (field.number === 2 && field.bytes ? [field.bytes] : [])) : [];
}

function writeEntries(entries: Uint8Array[]): string {
  const list = writeProto(entries.map((bytes) => ({ number: 2, wire: 2, bytes })));
  const message = writeProto([{ number: 2, wire: 2, bytes: list }]);
  const data = concat(u32(BLOB_VERSION), u32(message.length + 1), Uint8Array.from([PLAIN]), message);
  // A Qt map with one entry: the name "BlobData" (UTF-16), the type "byte array", the bytes.
  const name = new Uint8Array("BlobData".length * 2);
  for (let i = 0; i < "BlobData".length; i++) new DataView(name.buffer).setUint16(i * 2, "BlobData".charCodeAt(i));
  return bytesToHex(concat(u32(1), u32(1), u32(name.length), name, u32(12), Uint8Array.from([0]), u32(data.length), data));
}

/** A marker as the file has it. */
export interface StoredMarker extends Marker {
  /** Resolve's number for the colour: 2 is blue. */
  color: number;
  /** Length in frames. */
  duration: number;
}

function stored(markerEntry: Uint8Array): StoredMarker {
  const packed = readProto(markerEntry).find((field) => field.number === 2)?.bytes ?? new Uint8Array(0);
  const words = readProto(readProto(packed.subarray(8)).find((field) => field.number === 1)?.bytes ?? new Uint8Array(0));
  const texts = words.filter((field) => field.number === 3).map((field) => new TextDecoder().decode(field.bytes));
  return { frame: frameOf(markerEntry), color: words.find((field) => field.number === 1)?.value ?? 0, note: texts[0] ?? "", duration: Number(texts[1] ?? 1), name: texts[2] ?? "" };
}

const OWN_BLOB = /(<Sm2SequenceLockableBlob DbId="[^"]+">\s*)<FieldsBlob(?:\/>|>([0-9a-fA-F]*)<\/FieldsBlob>)(\s*<BlobOwner>([^<]+)<\/BlobOwner>)/g;

function ownBlob(drt: Drt): { xml: string; own: RegExpMatchArray | undefined } {
  const file = drt.files[PROJECT];
  if (!file) throw new DrtError(msg.drtUnreadable(PROJECT));
  const xml = strFromU8(file);
  return { xml, own: [...xml.matchAll(OWN_BLOB)].find((match) => match[4] === drt.timeline.id) };
}

/** The markers on the timeline of a timeline file, in the order of their frames. */
export function readMarkers(drt: Drt): StoredMarker[] {
  const { own } = ownBlob(drt);
  try {
    return own ? readEntries(own[2] ?? "").map(stored) : [];
  } catch {
    throw new DrtError(msg.drtUnreadable("markers"));
  }
}

/**
 * The timeline file again, with the markers on its timeline. Markers the
 * timeline already has stay; a frame that has one keeps it, as in Resolve.
 */
export function markTimeline(drt: Drt, markers: Marker[], newId: NewId = randomId): { bytes: Uint8Array; added: number } {
  const { xml, own } = ownBlob(drt);
  const owner = drt.timeline.id;
  let entries: Uint8Array[];
  try {
    entries = own ? readEntries(own[2] ?? "") : [];
  } catch {
    throw new DrtError(msg.drtUnreadable("markers"));
  }
  const taken = new Set(entries.map(frameOf));
  let added = 0;
  for (const marker of markers) {
    if (taken.has(marker.frame) || !marker.name) continue;
    taken.add(marker.frame);
    entries.push(entry(marker));
    added++;
  }
  entries.sort((a, b) => frameOf(a) - frameOf(b));
  const blob = `<FieldsBlob>${writeEntries(entries)}</FieldsBlob>`;

  let next: string;
  if (own) {
    const at = own.index ?? 0;
    next = xml.slice(0, at) + own[1] + blob + own[3] + xml.slice(at + own[0].length);
  } else {
    const element = `<Element>\n     <Sm2SequenceLockableBlob DbId="${newId()}">\n      ${blob}\n      <BlobOwner>${owner}</BlobOwner>\n      <DbSavedTime>0</DbSavedTime>\n     </Sm2SequenceLockableBlob>\n    </Element>`;
    if (xml.includes("<LocableBlobSet/>")) next = xml.replace("<LocableBlobSet/>", `<LocableBlobSet>\n    ${element}\n   </LocableBlobSet>`);
    else if (xml.includes("<LocableBlobSet>")) next = xml.replace("<LocableBlobSet>", `<LocableBlobSet>\n    ${element}`);
    else throw new DrtError(msg.drtUnreadable(PROJECT));
  }
  return { bytes: pack(drt, PROJECT, next), added };
}
