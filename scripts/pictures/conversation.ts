/**
 * The made-up conversation of the pictures: twenty minutes of a host and a
 * guest, with turns, pauses, short remarks, some crosstalk and a few
 * monologues. The same numbers every time, so the pictures do not change
 * from one run to the next.
 *
 * The timeline that goes with it, episode.drt in this folder, was made in
 * DaVinci Resolve from the files that `node scripts/pictures.ts --media`
 * writes: three cameras (Host, Guest, Wide) and these two microphones.
 */

import type { Interval } from "../../src/core/types.ts";
import { encodeWav, mulberry32, synthMicrophones } from "../../test/synth.ts";

export const DURATION_SEC = 20 * 60;
export const FRAMES_PER_SECOND = 24;
const SAMPLE_RATE = 16000;

/** The microphone files, named as the timeline names them. */
export const MICROPHONES = ["host.wav", "guest.wav"];
/** The camera files of the timeline: the track they lie on and the colour of their picture. */
export const CAMERAS = [
  { file: "host.mp4", title: "HOST", background: "0x1d3557" },
  { file: "guest.mp4", title: "GUEST", background: "0x6a2c3e" },
  { file: "wide.mp4", title: "WIDE", background: "0x2d4a22" },
];

/** When each of the two talks, in seconds. */
export function conversation(): Interval[][] {
  const random = mulberry32(49);
  const talk: Interval[][] = [[], []];
  let t = 1.5;
  let who = 0;
  while (t < DURATION_SEC - 8) {
    const kind = random();
    const length = kind < 0.12 ? 55 + random() * 60 : kind < 0.45 ? 14 + random() * 22 : 4 + random() * 9;
    const end = Math.min(DURATION_SEC - 2, t + length);
    talk[who].push({ start: t, end });
    const other = 1 - who;
    // "Yeah", "mhm" from the listener.
    if (length > 12 && random() < 0.55) {
      const at = t + 4 + random() * (length - 8);
      talk[other].push({ start: at, end: at + 0.35 + random() * 0.4 });
    }
    // Now and then both talk at once for a few seconds.
    const overlap = random() < 0.16 ? 2.5 + random() * 3 : 0;
    t = overlap ? end - overlap : end + 0.25 + random() * 1.1;
    who = other;
  }
  for (const list of talk) list.sort((a, b) => a.start - b.start);
  return talk;
}

/** The two microphones as WAV files: the guest a little quieter, each voice bleeding into the other microphone. */
export function microphoneFiles(): Array<{ name: string; bytes: Uint8Array }> {
  const talk = conversation();
  const signals = synthMicrophones({ durationSec: DURATION_SEC, sampleRate: SAMPLE_RATE, bleedDb: 14, speakers: [{ talk: talk[0] }, { talk: talk[1], level: 0.2 }], seed: 7 });
  return signals.map((signal, index) => ({ name: MICROPHONES[index], bytes: encodeWav(signal, { sampleRate: SAMPLE_RATE, bits: 16 }) }));
}
