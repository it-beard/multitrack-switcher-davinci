/**
 * The sound inside MOV, MP4 and M4A files.
 *
 * Cameras and call recorders put each speaker's microphone into the video
 * file. To measure it the file is not played: the index at its end (or start)
 * says where every piece of sound lies, and only those bytes are read. Sound
 * that is stored uncompressed is measured directly; AAC goes through the
 * decoder the browser has (see webcodecs.ts).
 *
 * Covers what such files really contain: QuickTime sound descriptions of
 * versions 0, 1 and 2, ISO sample entries, 64-bit offsets, an index before or
 * after the media, and the edit list that hides an encoder's lead-in.
 */

import type { ByteSource } from "../core/wav.ts";
import { CancelledError, LoudnessMeter, SoundError, type DecoderFactory, type Measured, type MeterHooks, type Packet } from "./meter.ts";
import { bytesPerFrame, decodePcm, type PcmFormat } from "./pcm.ts";
import type { Range } from "./wav.ts";

export interface AudioStream {
  /** A name for messages: "AAC", "PCM", or the four letters of the format. */
  codecName: string;
  channels: number;
  sampleRate: number;
  /** Set when the sound is uncompressed. */
  pcm: PcmFormat | null;
  /** Set when a decoder can be asked for: the codec as browsers name it, and its setup bytes. */
  decoder: { codec: string; description?: Uint8Array } | null;
  /** Seconds of sound at the start that are not played (the lead-in of an encoder). */
  skipSec: number;
  /** Seconds of silence before the sound starts. */
  delaySec: number;
  durationSec: number;
  timescale: number;
  chunkOffsets: Float64Array;
  /** Samples (for PCM: frames) in each chunk. */
  chunkSamples: Uint32Array;
  /** Size of every sample, or one number when all are equal. */
  sampleSizes: Uint32Array | number;
  sampleCount: number;
  /** Runs of samples with the same duration: [count, duration]. */
  durations: Array<[number, number]>;
}

interface Atom {
  type: string;
  /** First byte of the content. */
  start: number;
  end: number;
}

const fourcc = (view: DataView, at: number) => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));

function* atoms(view: DataView, start: number, end: number): Generator<Atom> {
  let at = start;
  while (at + 8 <= end) {
    let size = view.getUint32(at);
    const type = fourcc(view, at + 4);
    let head = 8;
    if (size === 1) {
      if (at + 16 > end) return;
      size = view.getUint32(at + 8) * 4294967296 + view.getUint32(at + 12);
      head = 16;
    } else if (size === 0) {
      size = end - at;
    }
    if (size < head || at + size > end) return;
    yield { type, start: at + head, end: at + size };
    at += size;
  }
}

function child(view: DataView, parent: Atom, type: string): Atom | null {
  for (const atom of atoms(view, parent.start, parent.end)) if (atom.type === type) return atom;
  return null;
}

/** Finds the index of the file (the `moov` atom) and reads it whole. */
async function readIndex(source: ByteSource): Promise<DataView> {
  let at = 0;
  for (let guard = 0; guard < 10000 && at + 8 <= source.size; guard++) {
    const head = await source.read(at, 16);
    if (head.byteLength < 8) break;
    const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
    let size = view.getUint32(0);
    const type = fourcc(view, 4);
    if (!/^[\x20-\x7e\xa9]{4}$/.test(type)) throw new SoundError(at === 0 ? "type" : "damaged");
    let headLength = 8;
    if (size === 1 && head.byteLength >= 16) {
      size = view.getUint32(8) * 4294967296 + view.getUint32(12);
      headLength = 16;
    } else if (size === 0) {
      size = source.size - at;
    }
    if (size < headLength) throw new SoundError("damaged");
    if (type === "moov") {
      if (size > 1 << 30) throw new SoundError("damaged");
      const bytes = await source.read(at + headLength, size - headLength);
      if (bytes.byteLength < size - headLength) throw new SoundError("damaged");
      return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    }
    at += size;
  }
  throw new SoundError(at === 0 ? "type" : "damaged");
}

/** The length of an MPEG-4 descriptor: up to four bytes, seven bits each. */
function descriptorLength(view: DataView, at: number): [length: number, next: number] {
  let length = 0;
  for (let i = 0; i < 4; i++) {
    const byte = view.getUint8(at++);
    length = (length << 7) | (byte & 0x7f);
    if (!(byte & 0x80)) break;
  }
  return [length, at];
}

/** What an `esds` atom says about compressed sound: the kind of codec and its setup bytes. */
function readEsds(view: DataView, atom: Atom): { objectType: number; config: Uint8Array | null } | null {
  let at = atom.start + 4; // version and flags
  if (at >= atom.end || view.getUint8(at) !== 0x03) return null;
  let length: number;
  [length, at] = descriptorLength(view, at + 1);
  const flags = view.getUint8(at + 2);
  at += 3;
  if (flags & 0x80) at += 2;
  if (flags & 0x40) at += 1 + view.getUint8(at);
  if (flags & 0x20) at += 2;
  if (at >= atom.end || view.getUint8(at) !== 0x04) return null;
  [length, at] = descriptorLength(view, at + 1);
  const objectType = view.getUint8(at);
  at += 13;
  if (at >= atom.end || view.getUint8(at) !== 0x05) return { objectType, config: null };
  [length, at] = descriptorLength(view, at + 1);
  if (at + length > atom.end) return { objectType, config: null };
  return { objectType, config: new Uint8Array(view.buffer, view.byteOffset + at, length).slice() };
}

const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];

/** The first numbers of an AAC setup: which kind of AAC, at what rate, with how many channels. */
function readAacConfig(config: Uint8Array): { objectType: number; sampleRate: number; channels: number } | null {
  if (config.length < 2) return null;
  let bit = 0;
  const bits = (count: number) => {
    let value = 0;
    for (let i = 0; i < count; i++, bit++) value = (value << 1) | ((config[bit >> 3] >> (7 - (bit & 7))) & 1);
    return value;
  };
  let objectType = bits(5);
  if (objectType === 31) objectType = 32 + bits(6);
  const rateIndex = bits(4);
  const sampleRate = rateIndex === 15 ? bits(24) : (AAC_RATES[rateIndex] ?? 0);
  const channels = bits(4);
  return { objectType, sampleRate, channels: channels === 7 ? 8 : channels };
}

const CODEC_NAMES: Record<string, string> = { "mp4a": "AAC", "alac": "Apple Lossless", "ac-3": "Dolby Digital", "ec-3": "Dolby Digital Plus", "Opus": "Opus", "fLaC": "FLAC", ".mp3": "MP3", "samr": "AMR", "ulaw": "µ-law", "alaw": "A-law" }; // prettier-ignore

/** One entry of the sample description of a sound track. */
function readDescription(view: DataView, entry: Atom, format: string): Pick<AudioStream, "codecName" | "channels" | "sampleRate" | "pcm" | "decoder"> {
  const base = entry.start; // six reserved bytes and the data reference come first
  const version = view.getUint16(base + 8);
  let channels = view.getUint16(base + 16);
  let bits = view.getUint16(base + 18);
  let sampleRate = view.getUint32(base + 24) / 65536;
  let extensions = base + 28;
  let lpcmFlags = -1;
  if (version === 1) {
    extensions = base + 44;
  } else if (version === 2) {
    sampleRate = view.getFloat64(base + 32);
    channels = view.getUint32(base + 40);
    bits = view.getUint32(base + 48);
    lpcmFlags = view.getUint32(base + 52);
    extensions = base + 64;
  }

  // Extensions: the endianness of PCM, the setup of a codec. QuickTime wraps them in a 'wave' atom.
  const extra: { littleEndian: boolean | null; esds: ReturnType<typeof readEsds>; pcmC: { little: boolean; bits: number } | null } = { littleEndian: null, esds: null, pcmC: null };
  const scan = (start: number, end: number, depth: number) => {
    for (const atom of atoms(view, start, end)) {
      if (atom.type === "enda" && atom.end - atom.start >= 2) extra.littleEndian = view.getUint16(atom.start) === 1;
      else if (atom.type === "esds") extra.esds = readEsds(view, atom) ?? extra.esds;
      else if (atom.type === "pcmC" && atom.end - atom.start >= 6) extra.pcmC = { little: (view.getUint8(atom.start + 4) & 1) === 1, bits: view.getUint8(atom.start + 5) };
      else if (atom.type === "wave" && depth === 0) scan(atom.start, atom.end, 1);
    }
  };
  if (extensions < entry.end) scan(extensions, entry.end, 0);
  const bigEndian = extra.littleEndian !== true;

  const pcm = (bitsPerSample: number, float: boolean, bigEndian: boolean, unsigned8 = false): PcmFormat | null =>
    [8, 16, 24, 32, 64].includes(bitsPerSample) && (!float || bitsPerSample >= 32) ? { bits: bitsPerSample, float, bigEndian, unsigned8, channels } : null;
  let uncompressed: PcmFormat | null = null;
  switch (format) {
    case "sowt":
      uncompressed = pcm(bits || 16, false, false);
      break;
    case "twos":
    case "NONE":
      uncompressed = pcm(bits || 16, false, true);
      break;
    case "raw ":
      uncompressed = pcm(bits || 8, false, true, (bits || 8) === 8);
      break;
    case "in24":
      uncompressed = pcm(24, false, bigEndian);
      break;
    case "in32":
      uncompressed = pcm(32, false, bigEndian);
      break;
    case "fl32":
      uncompressed = pcm(32, true, bigEndian);
      break;
    case "fl64":
      uncompressed = pcm(64, true, bigEndian);
      break;
    case "lpcm":
      if (lpcmFlags >= 0) uncompressed = pcm(bits, (lpcmFlags & 1) === 1, (lpcmFlags & 2) === 2, bits === 8 && !(lpcmFlags & 4));
      break;
    case "ipcm":
    case "fpcm":
      if (extra.pcmC) uncompressed = pcm(extra.pcmC.bits, format === "fpcm", !extra.pcmC.little);
      break;
  }
  if (uncompressed) return { codecName: "PCM", channels, sampleRate, pcm: uncompressed, decoder: null };

  if (format === "mp4a" && extra.esds) {
    const { objectType, config } = extra.esds;
    if (objectType === 0x40 && config) {
      const aac = readAacConfig(config);
      if (aac) return { codecName: "AAC", channels: aac.channels || channels, sampleRate: aac.sampleRate || sampleRate, pcm: null, decoder: { codec: `mp4a.40.${aac.objectType}`, description: config } };
    }
    if (objectType === 0x66 || objectType === 0x67 || objectType === 0x68) return { codecName: "AAC", channels, sampleRate, pcm: null, decoder: { codec: "mp4a.67", description: config ?? undefined } };
    if (objectType === 0x69 || objectType === 0x6b) return { codecName: "MP3", channels, sampleRate, pcm: null, decoder: { codec: "mp3" } };
  }
  if (format === ".mp3") return { codecName: "MP3", channels, sampleRate, pcm: null, decoder: { codec: "mp3" } };
  return { codecName: CODEC_NAMES[format] ?? format.trim(), channels, sampleRate, pcm: null, decoder: null };
}

/** Every sound track of the file, in the file's order. */
export async function readAudioStreams(source: ByteSource): Promise<AudioStream[]> {
  const view = await readIndex(source);
  const moov: Atom = { type: "moov", start: 0, end: view.byteLength };
  const fullBox = (atom: Atom) => ({ version: view.getUint8(atom.start), body: atom.start + 4 });

  let movieTimescale = 1000;
  const mvhd = child(view, moov, "mvhd");
  if (mvhd) {
    const { version, body } = fullBox(mvhd);
    movieTimescale = view.getUint32(body + (version === 1 ? 16 : 8)) || 1000;
  }

  const streams: AudioStream[] = [];
  for (const trak of atoms(view, moov.start, moov.end)) {
    if (trak.type !== "trak") continue;
    const mdia = child(view, trak, "mdia");
    const hdlr = mdia && child(view, mdia, "hdlr");
    if (!mdia || !hdlr || fourcc(view, hdlr.start + 8) !== "soun") continue;
    const mdhd = child(view, mdia, "mdhd");
    const minf = child(view, mdia, "minf");
    const stbl = minf && child(view, minf, "stbl");
    const stsd = stbl && child(view, stbl, "stsd");
    if (!mdhd || !stbl || !stsd) throw new SoundError("damaged");

    const head = fullBox(mdhd);
    const timescale = view.getUint32(head.body + (head.version === 1 ? 16 : 8));
    const mediaDuration = head.version === 1 ? view.getUint32(head.body + 20) * 4294967296 + view.getUint32(head.body + 24) : view.getUint32(head.body + 12);
    if (!(timescale > 0)) throw new SoundError("damaged");

    const first = atoms(view, stsd.start + 8, stsd.end).next().value;
    if (!first) throw new SoundError("damaged");
    const description = readDescription(view, first, first.type);

    const table = (type: string) => child(view, stbl, type);
    const stco = table("stco");
    const co64 = table("co64");
    const stsc = table("stsc");
    const stsz = table("stsz");
    const stts = table("stts");
    if ((!stco && !co64) || !stsc || !stsz || !stts) throw new SoundError("damaged");

    const offsets = (stco ?? co64)!;
    const chunkCount = view.getUint32(offsets.start + 4);
    const chunkOffsets = new Float64Array(chunkCount);
    for (let i = 0; i < chunkCount; i++) {
      chunkOffsets[i] = stco ? view.getUint32(offsets.start + 8 + i * 4) : view.getUint32(offsets.start + 8 + i * 8) * 4294967296 + view.getUint32(offsets.start + 12 + i * 8);
    }

    // "From chunk N on, every chunk holds M samples."
    const chunkSamples = new Uint32Array(chunkCount);
    const runs = view.getUint32(stsc.start + 4);
    for (let i = 0; i < runs; i++) {
      const from = view.getUint32(stsc.start + 8 + i * 12) - 1;
      const to = i + 1 < runs ? view.getUint32(stsc.start + 8 + (i + 1) * 12) - 1 : chunkCount;
      const perChunk = view.getUint32(stsc.start + 12 + i * 12);
      for (let chunk = Math.max(0, from); chunk < Math.min(to, chunkCount); chunk++) chunkSamples[chunk] = perChunk;
    }

    const fixedSize = view.getUint32(stsz.start + 4);
    const sampleCount = view.getUint32(stsz.start + 8);
    let sampleSizes: Uint32Array | number = fixedSize;
    if (fixedSize === 0) {
      sampleSizes = new Uint32Array(sampleCount);
      for (let i = 0; i < sampleCount; i++) sampleSizes[i] = view.getUint32(stsz.start + 12 + i * 4);
    }

    const durations: Array<[number, number]> = [];
    const durationRuns = view.getUint32(stts.start + 4);
    for (let i = 0; i < durationRuns; i++) durations.push([view.getUint32(stts.start + 8 + i * 8), view.getUint32(stts.start + 12 + i * 8)]);

    // The edit list: silence before the sound, and how much of its start is not played.
    let skipSec = 0;
    let delaySec = 0;
    const edts = child(view, trak, "edts");
    const elst = edts && child(view, edts, "elst");
    if (elst) {
      const { version, body } = fullBox(elst);
      const count = view.getUint32(body);
      let at = body + 4;
      for (let i = 0; i < count; i++) {
        const length = version === 1 ? view.getUint32(at) * 4294967296 + view.getUint32(at + 4) : view.getUint32(at);
        const mediaTime = version === 1 ? Number(view.getBigInt64(at + 8)) : view.getInt32(at + 4);
        at += version === 1 ? 20 : 12;
        if (mediaTime < 0) {
          delaySec += length / movieTimescale;
        } else {
          skipSec = mediaTime / timescale;
          break;
        }
      }
    }

    streams.push({ ...description, skipSec, delaySec, durationSec: mediaDuration / timescale, timescale, chunkOffsets, chunkSamples, sampleSizes, sampleCount, durations });
  }
  return streams;
}

const READ_BYTES = 4 << 20;

async function measurePcm(source: ByteSource, stream: AudioStream, pick: number[], range: Range | null, hooks: MeterHooks): Promise<Measured> {
  const format = stream.pcm!;
  const frameBytes = bytesPerFrame(format);
  // Old QuickTime files count the samples of a chunk in frames whatever "sample size" says, so the size is worked out here.
  const totalFrames = stream.chunkSamples.reduce((sum, count) => sum + count, 0);
  const shift = stream.skipSec - stream.delaySec; // file time = time in the sound - shift
  const firstFrame = range ? Math.min(totalFrames, Math.max(0, Math.floor((range.startSec + shift) * stream.sampleRate))) : 0;
  const lastFrame = range ? Math.min(totalFrames, Math.max(firstFrame, Math.ceil((range.endSec + shift) * stream.sampleRate))) : totalFrames;
  const meter = new LoudnessMeter(stream.sampleRate, pick.length, (lastFrame - firstFrame) / stream.sampleRate);

  let frame = 0;
  for (let chunk = 0; chunk < stream.chunkSamples.length && frame < lastFrame; chunk++) {
    const inChunk = stream.chunkSamples[chunk];
    const from = Math.max(firstFrame, frame);
    const to = Math.min(lastFrame, frame + inChunk);
    for (let at = from; at < to; ) {
      if (hooks.cancelled?.()) throw new CancelledError();
      const frames = Math.min(to - at, Math.floor(READ_BYTES / frameBytes));
      const bytes = await source.read(stream.chunkOffsets[chunk] + (at - frame) * frameBytes, frames * frameBytes);
      if (bytes.byteLength < frameBytes) throw new SoundError("damaged");
      meter.pushInterleaved(decodePcm(bytes, format), format.channels, pick);
      at += frames;
      hooks.progress?.((at - firstFrame) / Math.max(1, lastFrame - firstFrame));
    }
    frame += inChunk;
  }
  return { ...meter.finish(), startSec: firstFrame / stream.sampleRate - shift };
}

/** The packets of a compressed stream from `firstSample` on, read chunk by chunk. */
async function* packets(source: ByteSource, stream: AudioStream, firstSample: number, lastSample: number, hooks: MeterHooks): AsyncGenerator<Packet> {
  const sizes = stream.sampleSizes;
  const sizeOf = (sample: number) => (typeof sizes === "number" ? sizes : sizes[sample]);

  // Walk the durations alongside: the time of a sample is the sum of those before it.
  let run = 0;
  let leftInRun = stream.durations[0]?.[0] ?? 0;
  let ticks = 0;
  const advance = () => {
    const duration = stream.durations[run]?.[1] ?? 0;
    ticks += duration;
    if (--leftInRun <= 0 && run + 1 < stream.durations.length) leftInRun = stream.durations[++run][0];
    return duration;
  };

  let sample = 0;
  for (let chunk = 0; chunk < stream.chunkSamples.length && sample < lastSample; chunk++) {
    const inChunk = stream.chunkSamples[chunk];
    if (sample + inChunk <= firstSample) {
      for (let i = 0; i < inChunk; i++) advance();
      sample += inChunk;
      continue;
    }
    if (hooks.cancelled?.()) throw new CancelledError();
    let bytesInChunk = 0;
    for (let i = 0; i < inChunk; i++) bytesInChunk += sizeOf(sample + i);
    const bytes = await source.read(stream.chunkOffsets[chunk], bytesInChunk);
    if (bytes.byteLength < bytesInChunk) throw new SoundError("damaged");
    let at = 0;
    for (let i = 0; i < inChunk && sample < lastSample; i++, sample++) {
      const size = sizeOf(sample);
      const timeSec = ticks / stream.timescale;
      const durationSec = advance() / stream.timescale;
      if (sample >= firstSample) yield { data: bytes.subarray(at, at + size), timeSec, durationSec };
      at += size;
    }
    hooks.progress?.((sample - firstSample) / Math.max(1, lastSample - firstSample));
  }
}

async function measureCompressed(source: ByteSource, stream: AudioStream, pick: number[], range: Range | null, hooks: MeterHooks, decoders: DecoderFactory | null): Promise<Measured> {
  const config = stream.decoder;
  const decoder = config && decoders ? await decoders({ codec: config.codec, description: config.description, sampleRate: stream.sampleRate, channels: stream.channels }) : null;
  if (!decoder) throw new SoundError("codec", stream.codecName);

  // Which samples cover the range. A decoder needs a packet or two of run-up, so it starts a little early.
  const shift = stream.skipSec - stream.delaySec;
  let firstSample = 0;
  let lastSample = stream.sampleCount;
  let startTicks = 0;
  if (range) {
    const fromTicks = (range.startSec + shift) * stream.timescale;
    const toTicks = (range.endSec + shift) * stream.timescale;
    let sample = 0;
    let ticks = 0;
    let found = false;
    lastSample = 0;
    for (const [count, duration] of stream.durations) {
      for (let i = 0; i < count; i++, sample++, ticks += duration) {
        if (!found && ticks + duration * 3 > fromTicks) {
          firstSample = sample;
          startTicks = ticks;
          found = true;
        }
        if (ticks < toTicks) lastSample = sample + 1;
      }
    }
    if (!found) firstSample = lastSample;
  }

  let meter: LoudnessMeter | null = null;
  await decoder.decode(packets(source, stream, firstSample, lastSample, hooks), (planes, sampleRate) => {
    meter ??= new LoudnessMeter(sampleRate, pick.length, range ? range.endSec - range.startSec : stream.durationSec);
    meter.pushPlanar(pick.map((channel) => planes[Math.min(channel, planes.length - 1)]));
  });
  const measured = (meter as LoudnessMeter | null)?.finish() ?? { hopSec: 0.01, db: new Float32Array(0) };
  return { ...measured, startSec: startTicks / stream.timescale - shift };
}

/**
 * Measures the channels listed in `pick`, counted across all sound tracks of
 * the file (zero based); empty means every channel of the first sound track.
 */
export async function measureMp4(source: ByteSource, pick: readonly number[], range: Range | null, hooks: MeterHooks = {}, decoders: DecoderFactory | null = null): Promise<Measured> {
  const streams = await readAudioStreams(source);
  if (streams.length === 0) throw new SoundError("noSound");

  // The channels asked for all lie in one sound track: the one that holds the first of them.
  let stream = streams[0];
  let offset = 0;
  if (pick.length > 0) {
    let before = 0;
    for (const candidate of streams) {
      if (pick[0] < before + candidate.channels) {
        stream = candidate;
        offset = before;
        break;
      }
      before += candidate.channels;
    }
  }
  const inside = pick.map((channel) => channel - offset).filter((channel) => channel >= 0 && channel < stream.channels);
  const channels = inside.length > 0 ? inside : Array.from({ length: stream.channels }, (_, i) => i);
  if (stream.pcm) return measurePcm(source, stream, channels, range, hooks);
  return measureCompressed(source, stream, channels, range, hooks, decoders);
}
