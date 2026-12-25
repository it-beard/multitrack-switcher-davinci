/**
 * From the clips of an audio track to the loudness of that track.
 *
 * Resolve is not asked to render anything: the track's clips say which file
 * each stretch of sound comes from, and the file is measured directly. That
 * is quick (a three-hour WAV takes seconds) and it is the only way open to a
 * web page, which cannot ask Resolve for anything.
 */

import type { Envelope } from "../core/types.ts";
import { WavError, type ByteSource } from "../core/wav.ts";
import { msg } from "../i18n/index.ts";
import { HOP_SEC, SoundError, type DecoderFactory, type Measured, type MeterHooks } from "./meter.ts";
import { measureMp4 } from "./mp4.ts";
import { measureWav, type Range } from "./wav.ts";

export interface MediaFile {
  /** The name to show in messages. */
  name: string;
  source: ByteSource;
  close?(): Promise<void>;
}

const tag = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));

async function kindOf(source: ByteSource): Promise<"wav" | "mp4" | null> {
  const head = await source.read(0, 12);
  if (head.byteLength < 12) return null;
  if ((tag(head, 0) === "RIFF" || tag(head, 0) === "RF64") && tag(head, 8) === "WAVE") return "wav";
  if (["ftyp", "moov", "mdat", "wide", "free", "skip", "pnot"].includes(tag(head, 4))) return "mp4";
  return null;
}

function soundSentence(error: SoundError, file: string): string {
  if (error.kind === "noSound") return msg.noSoundInFile(file);
  if (error.kind === "codec") return msg.soundNotReadable(file, error.detail);
  if (error.kind === "damaged") return msg.fileDamaged(file);
  return msg.fileTypeUnknown(file);
}

/**
 * Loudness of some channels of a file (`pick`, zero based, empty for all),
 * for the whole file or for `range`. Problems come back as a sentence that
 * names the file.
 */
export async function measureFile(file: MediaFile, pick: readonly number[], range: Range | null, hooks: MeterHooks = {}, decoders: DecoderFactory | null = null): Promise<Measured> {
  try {
    const kind = await kindOf(file.source);
    if (kind === "wav") return await measureWav(file.source, pick, range, hooks);
    if (kind === "mp4") return await measureMp4(file.source, pick, range, hooks, decoders);
    throw new SoundError("type");
  } catch (error) {
    if (error instanceof SoundError) throw new Error(soundSentence(error, file.name));
    if (error instanceof WavError && error.message !== "Cancelled.") throw new WavError(`${file.name}: ${error.message}`);
    throw error;
  }
}

/** One stretch of sound on a track. Times are in seconds. */
export interface ClipSound {
  /** Where the stretch starts on the track. */
  startSec: number;
  durationSec: number;
  /** Where it starts in its file. */
  sourceInSec: number;
  /** The file, as the timeline names it. */
  path: string;
  /** Channels of the file to measure, zero based; empty for all. */
  channels: number[];
}

/** Opens a media file by the path the timeline has for it. Throws a sentence for the user when it cannot. */
export type OpenMedia = (path: string) => Promise<MediaFile>;

/**
 * The loudness of a track over `totalSec` seconds: every clip measured in its
 * file and put where it lies on the track; silence wherever there is no clip.
 */
export async function measureClips(clips: ClipSound[], totalSec: number, open: OpenMedia, hooks: MeterHooks = {}, decoders: DecoderFactory | null = null): Promise<Envelope> {
  const db = new Float32Array(Math.max(0, Math.ceil(totalSec / HOP_SEC))).fill(-120);

  // A file is measured once, however many clips were cut from it.
  const groups = new Map<string, ClipSound[]>();
  for (const clip of clips) {
    if (clip.durationSec <= 0) continue;
    const key = `${clip.path}\n${clip.channels.join(",")}`;
    groups.set(key, [...(groups.get(key) ?? []), clip]);
  }
  const spans = [...groups.values()].map((group) => {
    const startSec = Math.max(0, Math.min(...group.map((clip) => clip.sourceInSec)) - 0.05);
    const endSec = Math.max(...group.map((clip) => clip.sourceInSec + clip.durationSec)) + 0.05;
    return { group, range: { startSec, endSec } };
  });
  const total = spans.reduce((sum, span) => sum + (span.range.endSec - span.range.startSec), 0) || 1;

  let done = 0;
  for (const { group, range } of spans) {
    const share = (range.endSec - range.startSec) / total;
    const file = await open(group[0].path);
    let measured: Measured;
    try {
      measured = await measureFile(file, group[0].channels, range, { cancelled: hooks.cancelled, progress: (fraction) => hooks.progress?.(done + fraction * share) }, decoders);
    } finally {
      await file.close?.();
    }
    for (const clip of group) {
      const first = Math.max(0, Math.floor(clip.startSec / HOP_SEC));
      const last = Math.min(db.length, Math.ceil((clip.startSec + clip.durationSec) / HOP_SEC));
      for (let i = first; i < last; i++) {
        const inFile = clip.sourceInSec + (i * HOP_SEC - clip.startSec);
        const j = Math.round((inFile - measured.startSec) / measured.hopSec);
        if (j >= 0 && j < measured.db.length) db[i] = measured.db[j];
      }
    }
    done += share;
    hooks.progress?.(done);
  }
  return { hopSec: HOP_SEC, db };
}
