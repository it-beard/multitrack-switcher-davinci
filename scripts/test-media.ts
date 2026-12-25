/**
 * Media for a test in the real DaVinci Resolve: a made-up conversation of two
 * people, as two camera files and two microphone files.
 *
 *   node scripts/test-media.ts
 *
 * writes into test-media/ (not committed):
 *
 *   cam1.mov, cam2.mov   One camera per speaker. The picture names the camera,
 *                        counts its frames, shows its timecode, and lights a
 *                        "TALKING" lamp while that speaker really talks. After
 *                        a cut, the lamp of the camera on screen should be lit
 *                        and the frame counter should run on without a jump.
 *   mic1.wav, mic2.wav   One microphone per speaker, each with the other
 *                        speaker bleeding into it, as in a shared room.
 *   cam1-sound.mov,      The same cameras with the speaker's microphone inside
 *   cam2-sound.mp4       the file (AAC), as a camera or a call recorder writes it.
 *   cam1-pcm.mov         Camera 1 with uncompressed sound (16 bit PCM).
 *   mics-stereo.wav      Both microphones in one file: speaker 1 on the left
 *                        channel, speaker 2 on the right.
 *
 * The two cameras start at different timecodes, as real cameras do: a timeline
 * file that mixes up source timecode and position in the file shows it at once.
 *
 * The script ends by running the engine on the microphone files and printing
 * the cut it plans, which is the cut to expect in Resolve.
 *
 * Needs ffmpeg with the drawtext filter (Homebrew's has it).
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createCutPlan } from "../src/core/plan.ts";
import { DEFAULT_DETECTION, DEFAULT_DIRECTOR, type Interval } from "../src/core/types.ts";
import { memorySource, wavEnvelope } from "../src/core/wav.ts";
import { encodeWav, synthMicrophones } from "../test/synth.ts";

/** The frame rate of a new Resolve project, so Resolve has nothing to ask when the files go in. */
const FRAMES_PER_SECOND = 24;
const DURATION_SEC = 180;
const SAMPLE_RATE = 48000;
const SIZE = "1920x1080";

interface Speaker {
  camera: string;
  microphone: string;
  /** Timecode of the first frame of the camera file. */
  timecode: string;
  background: string;
  talk: Interval[];
}

const talk = (...ranges: Array<[number, number]>): Interval[] => ranges.map(([start, end]) => ({ start, end }));

/**
 * Turns, a remark over the other speaker (41.5 s), a "mhm" (80 s), a
 * monologue long enough for a cutaway (60 to 112 s) and three seconds of both
 * talking at once (138 to 141 s).
 */
const SPEAKERS: Speaker[] = [
  {
    camera: "cam1",
    microphone: "mic1",
    timecode: "01:00:00:00",
    background: "0x1d3557",
    talk: talk([2, 14], [27, 33], [41.5, 43], [60, 112], [130, 141], [165, 176]),
  },
  {
    camera: "cam2",
    microphone: "mic2",
    timecode: "02:30:10:12",
    background: "0x6a2c3e",
    talk: talk([15, 26], [33.5, 59], [80, 80.4], [113, 129], [138, 150], [151, 164]),
  },
];

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "test-media");
mkdirSync(out, { recursive: true });

/* ------------------------------- microphones ------------------------------- */

const signals = synthMicrophones({ sampleRate: SAMPLE_RATE, durationSec: DURATION_SEC, speakers: SPEAKERS.map((speaker) => ({ talk: speaker.talk })), bleedDb: 14, seed: 2026 });
SPEAKERS.forEach((speaker, index) => {
  writeFileSync(join(out, `${speaker.microphone}.wav`), encodeWav(signals[index], { sampleRate: SAMPLE_RATE, bits: 24 }));
  console.log(`Wrote test-media/${speaker.microphone}.wav`);
});

/* --------------------------------- cameras --------------------------------- */

const SANS = "/System/Library/Fonts/Helvetica.ttc";
const MONO = "/System/Library/Fonts/Menlo.ttc";

/** A value inside a filter option: colons are separators there, so each needs a backslash. */
const escaped = (value: string) => value.replace(/:/g, "\\:");

function cameraFilter(speaker: Speaker, number: number): string {
  const centred = "x=(w-text_w)/2";
  const talking = speaker.talk.map((range) => `between(t,${range.start},${range.end})`).join("+");
  return [
    `color=c=${speaker.background}:s=${SIZE}:r=${FRAMES_PER_SECOND}:d=${DURATION_SEC}`,
    `drawtext=fontfile=${SANS}:text='CAMERA ${number}':fontsize=200:fontcolor=white:${centred}:y=120`,
    `drawtext=fontfile=${SANS}:text='${speaker.camera}.mov, the speaker of ${speaker.microphone}.wav':fontsize=48:fontcolor=white@0.75:${centred}:y=350`,
    `drawtext=fontfile=${MONO}:text='frame %{eif\\:n\\:d\\:4}':fontsize=130:fontcolor=white:${centred}:y=470`,
    `drawtext=fontfile=${MONO}:timecode='${escaped(speaker.timecode)}':rate=${FRAMES_PER_SECOND}:fontsize=70:fontcolor=white@0.75:${centred}:y=650`,
    `drawbox=x=660:y=800:w=600:h=170:color=white@0.12:t=fill`,
    `drawbox=x=660:y=800:w=600:h=170:color=0x2ec4b6:t=fill:enable='${talking}'`,
    `drawtext=fontfile=${SANS}:text='TALKING':fontsize=96:fontcolor=black:${centred}:y=840:enable='${talking}'`,
  ].join(",");
}

SPEAKERS.forEach((speaker, index) => {
  const file = join(out, `${speaker.camera}.mov`);
  execFileSync(
    "ffmpeg",
    ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", cameraFilter(speaker, index + 1), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-g", String(FRAMES_PER_SECOND), "-timecode", speaker.timecode, file], // prettier-ignore
    { stdio: "inherit" },
  );
  console.log(`Wrote test-media/${speaker.camera}.mov (starts at ${speaker.timecode})`);
});

/* ------------------------- the same media, packed otherwise ------------------------- */

const ffmpeg = (...args: string[]) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
const file = (name: string) => join(out, name);

ffmpeg("-i", file("cam1.mov"), "-i", file("mic1.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-timecode", SPEAKERS[0].timecode, file("cam1-sound.mov"));
ffmpeg("-i", file("cam2.mov"), "-i", file("mic2.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-timecode", SPEAKERS[1].timecode, file("cam2-sound.mp4"));
ffmpeg("-i", file("cam1.mov"), "-i", file("mic1.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "pcm_s16le", "-timecode", SPEAKERS[0].timecode, file("cam1-pcm.mov"));
ffmpeg("-i", file("mic1.wav"), "-i", file("mic2.wav"), "-filter_complex", "[0:a][1:a]join=inputs=2:channel_layout=stereo", "-c:a", "pcm_s24le", file("mics-stereo.wav"));
console.log("Wrote test-media/cam1-sound.mov, cam2-sound.mp4, cam1-pcm.mov and mics-stereo.wav");

/* ------------------------------ the cut to expect ------------------------------ */

const microphones = await Promise.all(
  SPEAKERS.map(async (speaker) => ({ id: speaker.microphone, envelope: await wavEnvelope(memorySource(readFileSync(join(out, `${speaker.microphone}.wav`)))) })),
);
const plan = createCutPlan({
  microphones,
  cameras: SPEAKERS.map((speaker) => ({ id: speaker.camera, shows: [speaker.microphone], wide: false })),
  detection: DEFAULT_DETECTION,
  director: DEFAULT_DIRECTOR,
  framesPerSecond: FRAMES_PER_SECOND,
  totalFrames: DURATION_SEC * FRAMES_PER_SECOND,
});

console.log(`\nThe cut the engine plans with its default settings (${plan.stats.cuts} cuts, ${FRAMES_PER_SECOND} fps):`);
for (const shot of plan.shots) {
  const seconds = (frame: number) => (frame / FRAMES_PER_SECOND).toFixed(2).padStart(6);
  console.log(`  frames ${String(shot.startFrame).padStart(4)} to ${String(shot.endFrame).padStart(4)}  ${seconds(shot.startFrame)} s to ${seconds(shot.endFrame)} s  ${shot.camera}  ${shot.reason}`);
}
