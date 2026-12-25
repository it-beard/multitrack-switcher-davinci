/**
 * Loudness of a stream of samples: one value per hop, the way the engine
 * expects it.
 *
 * The arithmetic is the one of core/wav.ts (a gentle high pass per channel,
 * then the RMS of all measured channels together), so a microphone gives the
 * same envelope whether it is read here, channel by channel and out of any
 * container, or as a whole WAV file there.
 */

import type { Envelope } from "../core/types.ts";

export const HOP_SEC = 0.01;
const HIGH_PASS_HZ = 110;

export class LoudnessMeter {
  readonly hopSec: number;
  private readonly hopSamples: number;
  private readonly a: number;
  private readonly prevIn: Float64Array;
  private readonly prevOut: Float64Array;
  private readonly channels: number;
  private values: Float32Array;
  private count = 0;
  private inHop = 0;
  private energy = 0;

  /** `channels` is the number of channels that will be measured, not the number in the file. */
  constructor(sampleRate: number, channels: number, expectedSec = 0) {
    this.hopSamples = Math.max(1, Math.round(sampleRate * HOP_SEC));
    this.hopSec = this.hopSamples / sampleRate;
    this.a = 1 / (1 + (2 * Math.PI * HIGH_PASS_HZ) / sampleRate);
    this.channels = channels;
    this.prevIn = new Float64Array(channels);
    this.prevOut = new Float64Array(channels);
    this.values = new Float32Array(Math.max(64, Math.ceil(expectedSec / this.hopSec) + 8));
  }

  private flush(): void {
    if (this.count === this.values.length) {
      const grown = new Float32Array(this.values.length * 2);
      grown.set(this.values);
      this.values = grown;
    }
    const meanSquare = this.energy / (this.inHop * this.channels);
    this.values[this.count++] = Math.max(-120, 10 * Math.log10(meanSquare + 1e-12));
    this.inHop = 0;
    this.energy = 0;
  }

  /**
   * Samples of all channels of a file, one frame after another; of each frame
   * only the channels listed in `pick` are measured.
   */
  pushInterleaved(samples: ArrayLike<number>, channelsInFile: number, pick: readonly number[]): void {
    const { a, prevIn, prevOut, hopSamples } = this;
    const frames = Math.floor(samples.length / channelsInFile);
    for (let frame = 0, base = 0; frame < frames; frame++, base += channelsInFile) {
      for (let c = 0; c < pick.length; c++) {
        const x = samples[base + pick[c]];
        const y = a * (prevOut[c] + x - prevIn[c]);
        prevIn[c] = x;
        prevOut[c] = y;
        this.energy += y * y;
      }
      if (++this.inHop === hopSamples) this.flush();
    }
  }

  /** One array per measured channel, all of the same length. */
  pushPlanar(planes: ReadonlyArray<ArrayLike<number>>): void {
    const { a, prevIn, prevOut, hopSamples } = this;
    const frames = planes[0]?.length ?? 0;
    for (let frame = 0; frame < frames; frame++) {
      for (let c = 0; c < planes.length; c++) {
        const x = planes[c][frame];
        const y = a * (prevOut[c] + x - prevIn[c]);
        prevIn[c] = x;
        prevOut[c] = y;
        this.energy += y * y;
      }
      if (++this.inHop === hopSamples) this.flush();
    }
  }

  /** Seconds measured so far. */
  get seconds(): number {
    return (this.count + this.inHop / this.hopSamples) * this.hopSec;
  }

  finish(): Envelope {
    if (this.inHop > 0) this.flush();
    return { hopSec: this.hopSec, db: this.values.subarray(0, this.count) };
  }
}

/** A measured stretch of a file: the envelope, and where in the file it starts. */
export interface Measured extends Envelope {
  startSec: number;
}

/** What a long measurement reports and asks while it runs. */
export interface MeterHooks {
  progress?(fraction: number): void;
  cancelled?(): boolean;
}

export class CancelledError extends Error {
  constructor() {
    super("Cancelled.");
  }
}

/**
 * Why the sound of a file could not be measured. The sentence for the user is
 * made where the name of the file is known (measure.ts).
 *
 *  - "noSound":  the file has no sound;
 *  - "codec":    the sound is packed in a way that cannot be read here (`detail` names it);
 *  - "damaged":  the file is not built the way its type promises;
 *  - "type":     not a kind of file whose sound can be read here.
 */
export class SoundError extends Error {
  readonly kind: "noSound" | "codec" | "damaged" | "type";
  readonly detail: string;

  constructor(kind: SoundError["kind"], detail = "") {
    super(detail ? `${kind}: ${detail}` : kind);
    this.kind = kind;
    this.detail = detail;
  }
}

/** One packet of compressed sound. */
export interface Packet {
  data: Uint8Array;
  timeSec: number;
  durationSec: number;
}

/** Turns packets of compressed sound into samples: one array per channel, in the order of the packets. */
export interface PacketDecoder {
  decode(packets: AsyncIterable<Packet>, onSamples: (planes: Float32Array[], sampleRate: number) => void): Promise<void>;
}

export interface DecoderConfig {
  /** A codec string as browsers name codecs, such as "mp4a.40.2". */
  codec: string;
  sampleRate: number;
  channels: number;
  /** What the decoder needs to know beforehand; for AAC, the AudioSpecificConfig. */
  description?: Uint8Array;
}

/** Gives a decoder for the sound, or null when this computer has none. */
export type DecoderFactory = (config: DecoderConfig) => Promise<PacketDecoder | null>;
