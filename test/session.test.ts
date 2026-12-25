/**
 * The whole way from a timeline file to a cut one, without a page: the
 * fixtures are timelines exported by Resolve, the microphones are synthetic
 * recordings handed over under the file names those timelines ask for.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { measureClips, type MediaFile } from "../src/audio/measure.ts";
import type { Envelope, Interval } from "../src/core/types.ts";
import { memorySource } from "../src/core/wav.ts";
import { baseName } from "../src/host/host.ts";
import { readDrt } from "../src/resolve/drt.ts";
import { markTimeline, timecode } from "../src/resolve/markers.ts";
import { mappingProblem } from "../src/ui/layout.ts";
import { analysisWindow, cutName, cutSource, detect, fileName, layoutSeconds, neededFiles, openSource, planFor, planMarkers, sameShape, trackSounds, type Source } from "../src/ui/session.ts";
import { DEFAULT_SETTINGS } from "../src/ui/settings.ts";
import { encodeWav, synthMicrophones } from "./synth.ts";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readDrt(new Uint8Array(readFileSync(join(here, "fixtures", name))));
const none = () => null;

/** Three minutes of two people taking turns: the first one starts. */
const TURNS: Interval[][] = [
  [
    { start: 1, end: 28 },
    { start: 61, end: 95 },
    { start: 130, end: 152 },
  ],
  [
    { start: 30, end: 59 },
    { start: 97, end: 128 },
    { start: 154, end: 178 },
  ],
];
const RATE = 8000;
const microphones = synthMicrophones({ sampleRate: RATE, durationSec: 180, speakers: TURNS.map((talk) => ({ talk })) });
const wav = (samples: Float32Array, channels = 1) => encodeWav(samples, { sampleRate: RATE, channels });

/** Media files by name, as a page would hold them. */
function shelf(files: Record<string, Uint8Array>) {
  const opened: string[] = [];
  const open = async (path: string): Promise<MediaFile> => {
    const bytes = files[baseName(path)];
    if (!bytes) throw new Error(`missing ${baseName(path)}`);
    opened.push(baseName(path));
    return { name: baseName(path), source: memorySource(bytes) };
  };
  return { open, opened };
}

async function measureAll(source: Source, open: (path: string) => Promise<MediaFile>): Promise<Map<number, Envelope>> {
  const envelopes = new Map<number, Envelope>();
  for (const mic of source.mapping.mics) envelopes.set(mic, await measureClips(trackSounds(source, mic), layoutSeconds(source), open));
  return envelopes;
}

/** The camera on screen at a moment, according to a cut timeline: the video tracks whose clip there is enabled. */
function onScreen(source: Source, frame: number): number[] {
  return source.drt.timeline.video.filter((track) => track.clips.some((clip) => clip.enabled && clip.start <= frame && frame < clip.end)).map((track) => track.index);
}

test("reads a podcast timeline the way the panel shows it", () => {
  const source = openSource(fixture("tracks.drt"), "Podcast", null, none);
  assert.equal(source.mode, "tracks");
  assert.deepEqual(source.video.map((t) => t.label), ["V1 · cam1.mov", "V2 · cam2.mov"]);
  assert.deepEqual(source.audio.map((t) => t.label), ["A1 · mic1.wav", "A2 · mic2.wav"]);
  assert.deepEqual(source.mapping, { mics: [0, 1], roles: { 0: "mic:0", 1: "mic:1" } });
  assert.equal(mappingProblem(source.mapping), null);
  assert.deepEqual(analysisWindow(source), { startSec: 0, totalFrames: 4320, framesPerSecond: 24 });
  assert.deepEqual(neededFiles(source).map(baseName), ["mic1.wav", "mic2.wav"]);
  assert.deepEqual(neededFiles(source, (mic) => mic === 0).map(baseName), ["mic2.wav"]);
  assert.equal(cutName(source), "Podcast - cut");
});

test("a stored mapping is used when it still fits", () => {
  const stored = { mics: [1], roles: { 0: "wide", 1: "mic:1" } };
  const source = openSource(fixture("tracks.drt"), "Podcast", null, () => stored);
  assert.deepEqual(source.mapping, stored);
});

test("cuts a podcast to whoever is talking", async () => {
  const source = openSource(fixture("tracks.drt"), "Podcast", null, none);
  const { open, opened } = shelf({ "mic1.wav": wav(microphones[0]), "mic2.wav": wav(microphones[1]) });
  const envelopes = await measureAll(source, open);
  assert.deepEqual(opened, ["mic1.wav", "mic2.wav"]);

  const activity = detect(source, envelopes, DEFAULT_SETTINGS);
  const plan = planFor(source, activity, DEFAULT_SETTINGS);
  assert.ok(plan.stats.cuts >= 5, `${plan.stats.cuts} cuts`);

  const result = cutSource(source, plan, DEFAULT_SETTINGS);
  assert.equal(result.multicam, false);
  assert.ok(result.cuts >= plan.stats.cuts);

  const cut = openSource(readDrt(result.bytes), "Podcast - cut", null, none);
  // A few seconds into each turn the speaker's own camera is the only one on. (Later in a long turn there may be a cutaway.)
  for (const [speaker, turns] of TURNS.entries()) {
    for (const turn of turns) {
      const frame = Math.round((turn.start + 5) * 24);
      assert.deepEqual(onScreen(cut, frame), [speaker], `at ${timecode(frame, 24)}`);
    }
  }
  // Exactly one camera at every frame, and the sound untouched.
  for (let frame = 0; frame < 4320; frame += 7) assert.equal(onScreen(cut, frame).length, 1, `frame ${frame}`);
  const sound = (of: Source) => of.drt.timeline.audio.map((track) => track.clips.map((clip) => [clip.id, clip.start, clip.end, clip.sourceIn, clip.enabled, clip.mediaPath]));
  assert.deepEqual(sound(cut), sound(source));
  assert.ok(sameShape(source, cut), "the cut timeline can be cut again with the same plan");
});

test("deleting instead of disabling leaves only what is on screen", async () => {
  const source = openSource(fixture("tracks.drt"), "Podcast", null, none);
  const { open } = shelf({ "mic1.wav": wav(microphones[0]), "mic2.wav": wav(microphones[1]) });
  const plan = planFor(source, detect(source, await measureAll(source, open), DEFAULT_SETTINGS), DEFAULT_SETTINGS);
  const cut = readDrt(cutSource(source, plan, { ...DEFAULT_SETTINGS, offScreen: "delete" }).bytes);
  const pieces = cut.timeline.video.flatMap((track) => track.clips);
  assert.ok(pieces.every((clip) => clip.enabled));
  assert.equal(pieces.reduce((sum, clip) => sum + (clip.end - clip.start), 0), 4320, "the pieces cover the timeline once");
});

test("a stereo track is measured as the sound of the channels it plays", async () => {
  const source = openSource(fixture("tracks-stereo.drt"), "Stereo", null, none);
  assert.deepEqual(source.mapping, { mics: [0], roles: { 0: "mic:0", 1: "wide" } });
  const [sound] = trackSounds(source, 0);
  assert.deepEqual([baseName(sound.path), sound.channels], ["mics-stereo.wav", [0, 1]]);

  // Left is the first microphone, right the second. encodeWav copies one signal to both channels, so the second is written over it.
  const bytes = encodeWav(microphones[0], { sampleRate: RATE, channels: 2 });
  const view = new DataView(bytes.buffer, bytes.byteOffset + 44);
  for (let i = 0; i < microphones[1].length; i++) view.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, microphones[1][i])) * 32767, true);
  const { open } = shelf({ "mics-stereo.wav": bytes });

  /** The loudest moment of a stretch. */
  const loudest = (envelope: Envelope, fromSec: number, toSec: number) => Math.max(...envelope.db.subarray(Math.round(fromSec / envelope.hopSec), Math.round(toSec / envelope.hopSec)));
  const both = await measureClips([sound], 180, open);
  assert.ok(loudest(both, 10, 20) > -40, "the first person is heard");
  assert.ok(loudest(both, 40, 50) > -40, "the second person is heard");
  assert.ok(loudest(both, 28.6, 29.6) < -50, "nobody talks between the turns");

  // One channel alone hears its own person far better than the other.
  const left = await measureClips([{ ...sound, channels: [0] }], 180, open);
  const right = await measureClips([{ ...sound, channels: [1] }], 180, open);
  assert.ok(loudest(left, 10, 20) - loudest(left, 40, 50) > 8);
  assert.ok(loudest(right, 40, 50) - loudest(right, 10, 20) > 8);
});

test("a multicam clip is cut by switching its angle", async () => {
  const source = openSource(fixture("multicam.drt"), "Podcast", null, none);
  assert.equal(source.mode, "multicam");
  assert.equal(source.multicam.length, 1);
  assert.equal(source.layout.id, source.multicam[0].inside.id);
  assert.equal(cutName(source), "Podcast - multicam cut");
  assert.equal(source.video.length, 2);

  const files: Record<string, Uint8Array> = {};
  for (const [i, mic] of source.mapping.mics.entries()) for (const path of trackSounds(source, mic).map((sound) => sound.path)) files[baseName(path)] = wav(microphones[i]);
  const { open } = shelf(files);
  const plan = planFor(source, detect(source, await measureAll(source, open), DEFAULT_SETTINGS), DEFAULT_SETTINGS);
  const result = cutSource(source, plan, DEFAULT_SETTINGS);
  assert.equal(result.multicam, true);
  assert.equal(result.pieces, plan.shots.length);

  const cut = openSource(readDrt(result.bytes), "x", null, none);
  const angles = cut.multicam.map((item) => item.clip.angle);
  const wanted = plan.shots.map((shot) => source.layout.video[Number(shot.camera.slice(1))].angle);
  assert.deepEqual(angles, wanted);
  assert.deepEqual(cut.multicam.map((item) => [item.clip.start, item.clip.end]), plan.shots.map((shot) => [shot.startFrame, shot.endFrame]));

  // The tracks of the same timeline can be chosen instead.
  const tracks = openSource(source.drt, "Podcast", null, none, "tracks");
  assert.equal(tracks.mode, "tracks");
  assert.equal(tracks.layout.id, source.drt.timeline.id);
  assert.ok(!sameShape(source, tracks));
});

test("a missing media file is named", async () => {
  const source = openSource(fixture("tracks.drt"), "Podcast", null, none);
  const { open } = shelf({ "mic1.wav": wav(microphones[0]) });
  await assert.rejects(measureAll(source, open), /missing mic2\.wav/);
});

test("makes one marker for every shot of the plan", async () => {
  const source = openSource(fixture("tracks.drt"), "Podcast", null, none);
  const { open } = shelf({ "mic1.wav": wav(microphones[0]), "mic2.wav": wav(microphones[1]) });
  const plan = planFor(source, detect(source, await measureAll(source, open), DEFAULT_SETTINGS), DEFAULT_SETTINGS);
  const markers = planMarkers(source, plan);
  assert.equal(markers.length, plan.shots.length);
  assert.equal(markers[0].frame, 0);
  assert.equal(markers[0].name, "V1 · cam1.mov");
  assert.match(markers[0].note, /^Multitrack Switcher · \w+ · \d\d:\d\d:\d\d:\d\d$/);
  assert.deepEqual(markers.map((marker) => marker.frame), plan.shots.map((shot) => shot.startFrame));
});

test("counts timecode in whole frames", () => {
  assert.equal(timecode(86400, 24), "01:00:00:00");
  assert.equal(timecode(86400 + 24 * 61 + 5, 23.976), "01:01:01:05");
  assert.equal(timecode(30 * 3600 + 29, 29.97), "01:00:00:29");
  assert.equal(timecode(-5, 25), "00:00:00:00");
});

test("gives files names that every system takes", () => {
  assert.equal(fileName('Ep. 12: "Guests" / part 1?'), "Ep. 12 Guests part 1");
  assert.equal(fileName(" /// "), "timeline");
});
