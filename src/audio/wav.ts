/**
 * Measuring some channels of a WAV file, or a stretch of it.
 *
 * core/wav.ts measures a whole file with all its channels together, which is
 * what the Premiere panel needs. A Resolve timeline can put one channel of a
 * recorder's file on each track, so here the channels are chosen.
 */

import { readWavFormat, type ByteSource } from "../core/wav.ts";
import { CancelledError, LoudnessMeter, type Measured, type MeterHooks } from "./meter.ts";
import { decodePcm, type PcmFormat } from "./pcm.ts";

const CHUNK_BYTES = 4 << 20;

export interface Range {
  startSec: number;
  endSec: number;
}

/** `pick` lists the channels to measure, zero based; empty means all of them. */
export async function measureWav(source: ByteSource, pick: readonly number[], range: Range | null, hooks: MeterHooks = {}): Promise<Measured> {
  const format = await readWavFormat(source);
  const pcm: PcmFormat = { bits: format.bitsPerSample, float: format.float, bigEndian: false, unsigned8: true, channels: format.channels };
  const channels = pick.filter((c) => c >= 0 && c < format.channels);
  const measured = channels.length > 0 ? channels : Array.from({ length: format.channels }, (_, i) => i);

  const totalFrames = format.dataBytes / format.blockAlign;
  const firstFrame = range ? Math.min(totalFrames, Math.max(0, Math.floor(range.startSec * format.sampleRate))) : 0;
  const lastFrame = range ? Math.min(totalFrames, Math.max(firstFrame, Math.ceil(range.endSec * format.sampleRate))) : totalFrames;
  const meter = new LoudnessMeter(format.sampleRate, measured.length, (lastFrame - firstFrame) / format.sampleRate);

  const step = Math.max(format.blockAlign, CHUNK_BYTES - (CHUNK_BYTES % format.blockAlign));
  const from = format.dataOffset + firstFrame * format.blockAlign;
  const total = (lastFrame - firstFrame) * format.blockAlign;
  for (let done = 0; done < total; ) {
    if (hooks.cancelled?.()) throw new CancelledError();
    const bytes = await source.read(from + done, Math.min(step, total - done));
    const usable = bytes.byteLength - (bytes.byteLength % format.blockAlign);
    if (usable <= 0) break; // the file is shorter than its header says
    meter.pushInterleaved(decodePcm(usable === bytes.byteLength ? bytes : bytes.subarray(0, usable), pcm), format.channels, measured);
    done += usable;
    hooks.progress?.(done / total);
  }
  return { ...meter.finish(), startSec: firstFrame / format.sampleRate };
}
