/**
 * Reading and cutting Resolve's timeline files.
 *
 * The fixtures are real exports of Resolve 21.2.2, reduced by
 * scripts/fixture.ts. Each cut written here was also imported into the real
 * Resolve; docs/resolve-timeline-files.md tells how that check is repeated.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import type { FrameShot } from "../src/core/types.ts";
import { clipChannels, cutMulticam, cutTracks, DrtError, readDrt, type Drt, type DrtClip } from "../src/resolve/drt.ts";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
const load = (name: string): Drt => readDrt(readFileSync(join(fixtures, `${name}.drt`)));

/** The cut the engine plans for the test media: camera 1 (v0) and camera 2 (v1) in turns. */
const BOUNDARIES = [0, 357, 645, 801, 1437, 2031, 2115, 2709, 3117, 3384, 3957, 4320];
const SHOTS: FrameShot[] = BOUNDARIES.slice(1).map((end, i) => ({ startFrame: BOUNDARIES[i], endFrame: end, camera: i % 2 === 0 ? "v0" : "v1", reason: "speech" }));
const TRACK_OF = new Map([
  ["v0", 0],
  ["v1", 1],
]);

let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;

const spans = (clips: DrtClip[]) => clips.map((clip) => `${clip.start}-${clip.end}${clip.enabled ? "" : " off"}`);

test("a timeline of two cameras and two microphones is read as Resolve built it", () => {
  const drt = load("tracks");
  assert.equal(drt.name, "podcast");
  assert.match(drt.writtenBy, /^21\./);
  const { timeline } = drt;
  assert.equal(timeline.framesPerSecond, 24);
  assert.equal(timeline.startFrame, 86400, "01:00:00:00 at 24 frames per second");
  assert.equal(timeline.totalFrames, 4320);
  assert.deepEqual(
    timeline.video.map((track) => track.clips.map((clip) => clip.name)),
    [["cam1.mov"], ["cam2.mov"]],
  );
  assert.deepEqual(
    timeline.audio.map((track) => track.clips.map((clip) => clip.name)),
    [["mic1.wav"], ["mic2.wav"]],
  );
  const camera = timeline.video[0].clips[0];
  assert.deepEqual([camera.start, camera.end, camera.sourceIn, camera.enabled], [0, 4320, 0, true]);
  assert.equal(camera.mediaPath, "/Volumes/Media/cam1.mov");
  assert.equal(camera.element, "Sm2TiVideoClip");
});

test("clips cut and disabled by hand in Resolve are read with their positions", () => {
  const { timeline } = load("hand-cut");
  assert.deepEqual(spans(timeline.video[0].clips), ["0-1000", "2000-3000", "3000-3500 off"]);
  assert.deepEqual(
    timeline.video[0].clips.map((clip) => clip.sourceIn),
    [0, 2000, 3000],
  );
  assert.deepEqual(spans(timeline.video[1].clips), ["0-4320 off"]);
});

test("the channels a microphone clip plays are known", () => {
  const mono = load("tracks");
  assert.deepEqual(clipChannels(mono, mono.timeline.audio[0].clips[0]), [0]);
  const stereo = load("tracks-stereo");
  const clip = stereo.timeline.audio[0].clips[0];
  assert.deepEqual(clip.channels, [1, 2]);
  assert.deepEqual(clipChannels(stereo, clip), [0, 1]);
  assert.deepEqual(stereo.media.get(clip.mediaId)?.audioTracks, [2]);
});

test("picture and sound of one file are read as linked to each other", () => {
  const { timeline } = load("tracks-sound");
  const picture = timeline.video[0].clips[0];
  const sound = timeline.audio[0].clips[0];
  assert.deepEqual(picture.links, [sound.id]);
  assert.deepEqual(sound.links, [picture.id]);
});

test("the cut disables whatever is off screen and keeps every frame where it was", () => {
  const drt = load("tracks");
  const result = cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "disable", newId });
  assert.equal(result.cuts, 20, "ten cuts on each of the two camera tracks");
  assert.equal(result.switched, 11, "five pieces of camera 1 and six of camera 2 go off");

  const cut = readDrt(result.bytes);
  const [first, second] = cut.timeline.video;
  assert.deepEqual(
    spans(first.clips),
    SHOTS.map((shot) => `${shot.startFrame}-${shot.endFrame}${shot.camera === "v0" ? "" : " off"}`),
  );
  assert.deepEqual(
    spans(second.clips),
    SHOTS.map((shot) => `${shot.startFrame}-${shot.endFrame}${shot.camera === "v1" ? "" : " off"}`),
  );
  for (const track of [first, second]) {
    for (const clip of track.clips) assert.equal(clip.sourceIn, clip.start, `${clip.name} at ${clip.start} still shows the frame it showed before`);
  }
  // The microphones are not touched.
  assert.deepEqual(spans(cut.timeline.audio[0].clips), ["0-4320"]);
  assert.equal(strFromU8(result.bytes.subarray(0, 2)), "PK");
});

test("every piece is a clip of its own, and the first one stays the clip that was cut", () => {
  const drt = load("tracks");
  const original = drt.timeline.video[0].clips[0].id;
  const cut = readDrt(cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "disable", newId }).bytes);
  const ids = [...cut.timeline.video, ...cut.timeline.audio].flatMap((track) => track.clips.map((clip) => clip.id));
  assert.equal(new Set(ids).size, ids.length, "no two clips share an id");
  assert.equal(cut.timeline.video[0].clips[0].id, original);
  // Ids nested in a clip (its thumbnail) must be fresh as well.
  const xml = strFromU8(unzipSync(cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "disable", newId }).bytes)[drt.timeline.file]);
  const all = [...xml.matchAll(/DbId="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(all).size, all.length, "no id is written twice");
});

test("\"Delete\" takes the off-screen pieces away", () => {
  const drt = load("tracks");
  const result = cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "delete", newId });
  const cut = readDrt(result.bytes);
  assert.deepEqual(
    spans(cut.timeline.video[0].clips),
    SHOTS.filter((shot) => shot.camera === "v0").map((shot) => `${shot.startFrame}-${shot.endFrame}`),
  );
  assert.deepEqual(
    spans(cut.timeline.video[1].clips),
    SHOTS.filter((shot) => shot.camera === "v1").map((shot) => `${shot.startFrame}-${shot.endFrame}`),
  );
  assert.equal(result.switched, 11);
});

test("a clip that was disabled comes back on where its camera is on screen", () => {
  const drt = load("hand-cut");
  const cut = readDrt(cutTracks(drt, { shots: [{ startFrame: 0, endFrame: 4320, camera: "v1", reason: "speech" }], trackOf: TRACK_OF, offScreen: "disable", newId }).bytes);
  assert.deepEqual(spans(cut.timeline.video[1].clips), ["0-4320"]);
  assert.deepEqual(spans(cut.timeline.video[0].clips), ["0-1000 off", "2000-3000 off", "3000-3500 off"]);
});

test("clips already cut are cut further without losing their place in the media", () => {
  const drt = load("hand-cut");
  const shots: FrameShot[] = [
    { startFrame: 0, endFrame: 2500, camera: "v0", reason: "speech" },
    { startFrame: 2500, endFrame: 4320, camera: "v1", reason: "speech" },
  ];
  const cut = readDrt(cutTracks(drt, { shots, trackOf: TRACK_OF, offScreen: "disable", newId }).bytes);
  const clips = cut.timeline.video[0].clips;
  assert.deepEqual(spans(clips), ["0-1000", "2000-2500", "2500-3000 off", "3000-3500 off"]);
  assert.deepEqual(
    clips.map((clip) => clip.sourceIn),
    [0, 2000, 2500, 3000],
  );
});

test("after the cut only the first piece is linked to the sound, as after Resolve's own razor", () => {
  const drt = load("tracks-sound");
  const sound = drt.timeline.audio[0].clips[0];
  const cut = readDrt(cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "disable", newId }).bytes);
  const pieces = cut.timeline.video[0].clips;
  assert.deepEqual(pieces[0].links, [sound.id]);
  for (const piece of pieces.slice(1)) assert.deepEqual(piece.links, []);
  assert.deepEqual(cut.timeline.audio[0].clips[0].links, [pieces[0].id]);

  // The same timeline cut in Resolve with the razor (sound locked) has the same shape.
  const razored = load("razor").timeline;
  assert.deepEqual(
    razored.video[0].clips.map((clip) => clip.links.length),
    [1, 0, 0],
  );
  assert.deepEqual(razored.audio[0].clips[0].links, [razored.video[0].clips[0].id]);
});

test("with \"Delete\" the link moves to the first piece that is left", () => {
  const drt = load("tracks-sound");
  const cut = readDrt(cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "delete", newId }).bytes);
  const second = cut.timeline.video[1].clips;
  assert.equal(second[0].start, 357, "camera 2 first appears with the second shot");
  assert.deepEqual(cut.timeline.audio[1].clips[0].links, [second[0].id]);
  assert.deepEqual(second[0].links, [cut.timeline.audio[1].clips[0].id]);
});

test("a camera that never gets on screen is removed, and its sound forgets the link", () => {
  const drt = load("tracks-sound");
  const shots: FrameShot[] = [{ startFrame: 0, endFrame: 4320, camera: "v0", reason: "speech" }];
  const cut = readDrt(cutTracks(drt, { shots, trackOf: TRACK_OF, offScreen: "delete", newId }).bytes);
  assert.equal(cut.timeline.video[1].clips.length, 0);
  assert.deepEqual(cut.timeline.audio[1].clips[0].links, []);
  assert.equal(cut.timeline.audio[0].clips[0].links.length, 1, "the other camera keeps its link");
});

test("a multicam clip is read with its angles and the microphones inside it", () => {
  const drt = load("multicam");
  const clip = drt.timeline.video[0].clips[0];
  assert.equal(clip.name, "mc sound");
  assert.equal(clip.angle, "Camera 1");
  assert.equal(clip.mediaPath, "");
  const inside = drt.sequences.get(drt.media.get(clip.mediaId)?.sequenceId ?? "");
  assert.ok(inside, "the multicam clip leads to the sequence inside it");
  assert.deepEqual(
    inside.video.map((track) => [track.name, track.angle, track.clips[0].name]),
    [
      ["Angle 1", "Camera 1", "cam1-sound.mov"],
      ["Angle 2", "Camera 2", "cam2-sound.mp4"],
    ],
  );
  assert.deepEqual(
    inside.audio.map((track) => track.angle),
    ["Camera 1", "Camera 2"],
  );
});

test("a multicam clip is cut into the shots, each showing its camera's angle", () => {
  const drt = load("multicam");
  const clip = drt.timeline.video[0].clips[0];
  const angleOf = new Map([
    ["v0", "Camera 1"],
    ["v1", "Camera 2"],
  ]);
  const result = cutMulticam(drt, { clipId: clip.id, shots: SHOTS, angleOf, newId });
  assert.equal(result.pieces, 11);
  const cut = readDrt(result.bytes);
  const pieces = cut.timeline.video[0].clips;
  assert.deepEqual(
    pieces.map((piece) => [piece.start, piece.end, piece.angle]),
    SHOTS.map((shot) => [shot.startFrame, shot.endFrame, angleOf.get(shot.camera)]),
  );
  for (const piece of pieces) assert.equal(piece.sourceIn, piece.start);
  assert.equal(pieces[0].id, clip.id);
  assert.deepEqual(spans(cut.timeline.audio[0].clips), ["0-4320"], "the sound of the multicam clip is left whole");
  assert.equal(cut.sequences.size, 2, "the inside of the multicam clip travels along");
});

test("neighbouring shots of one camera become one piece of the multicam clip", () => {
  const drt = load("multicam");
  const shots: FrameShot[] = [
    { startFrame: 0, endFrame: 100, camera: "v0", reason: "speech" },
    { startFrame: 100, endFrame: 200, camera: "v0", reason: "hold" },
    { startFrame: 200, endFrame: 4320, camera: "v1", reason: "speech" },
  ];
  const cut = readDrt(cutMulticam(drt, { clipId: drt.timeline.video[0].clips[0].id, shots, angleOf: new Map([["v0", "Camera 1"], ["v1", "Camera 2"]]), newId }).bytes); // prettier-ignore
  assert.deepEqual(
    cut.timeline.video[0].clips.map((piece) => [piece.start, piece.end, piece.angle]),
    [
      [0, 200, "Camera 1"],
      [200, 4320, "Camera 2"],
    ],
  );
});

test("a file that is not a timeline is refused in plain words", () => {
  assert.throws(() => readDrt(strToU8("this is not an archive")), DrtError);
  assert.throws(() => readDrt(zipSync({ "readme.txt": strToU8("hello") })), DrtError);
  const drt = load("tracks");
  assert.throws(() => cutTracks(drt, { shots: SHOTS, trackOf: new Map([["v0", 7]]), offScreen: "disable" }), DrtError);
  assert.throws(() => cutMulticam(drt, { clipId: "no such clip", shots: SHOTS, angleOf: new Map() }), DrtError);
});

test("what the cut does not understand is carried over byte for byte", () => {
  const drt = load("tracks-sound");
  const before = unzipSync(readFileSync(join(fixtures, "tracks-sound.drt")));
  const after = unzipSync(cutTracks(drt, { shots: SHOTS, trackOf: TRACK_OF, offScreen: "disable", newId }).bytes);
  assert.deepEqual(Object.keys(after), Object.keys(before));
  for (const name of Object.keys(before)) {
    if (name === drt.timeline.file) continue;
    assert.deepEqual(after[name], before[name], `${name} is untouched`);
  }
  // Inside the sequence file, the audio tracks are the same text as before.
  const tail = (files: Record<string, Uint8Array>) => strFromU8(files[drt.timeline.file]).split("<AudioTrackVec>")[1];
  assert.equal(tail(after), tail(before));
});
