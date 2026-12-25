/** Markers in a timeline file: the ones Resolve wrote are read, and the ones written here read the same way. */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { DrtError, readDrt } from "../src/resolve/drt.ts";
import { markTimeline, readMarkers, shotMarkers, type Marker } from "../src/resolve/markers.ts";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readDrt(new Uint8Array(readFileSync(join(here, "fixtures", name))));
let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;

test("reads the markers Resolve put on a timeline", () => {
  // Made in Resolve with AddMarker: blue, red with custom data, green with a Cyrillic name, blue, cyan on the last frame.
  assert.deepEqual(readMarkers(fixture("markers.drt")), [
    { frame: 0, color: 2, note: "note zero", duration: 1, name: "V1 test" },
    { frame: 10, color: 32, note: "red note", duration: 5, name: "red name" },
    { frame: 20, color: 8, note: "", duration: 1, name: "Камера 1" },
    { frame: 357, color: 2, note: "note 357", duration: 1, name: "V2 test" },
    { frame: 4319, color: 4, note: "n", duration: 1, name: "last" },
  ]);
  assert.deepEqual(readMarkers(fixture("tracks.drt")), []);
});

test("puts markers on a timeline that had none", () => {
  const drt = fixture("tracks.drt");
  const markers: Marker[] = [
    { frame: 357, name: "V2 · cam2.mov", note: "Multitrack Switcher · speech · 00:00:12:00" },
    { frame: 0, name: "V1 · Камера", note: "" },
    { frame: 4000, name: "", note: "a marker without a name is not one Resolve takes" },
  ];
  const marked = markTimeline(drt, markers, newId);
  assert.equal(marked.added, 2);
  const again = readDrt(marked.bytes);
  assert.deepEqual(readMarkers(again), [
    { frame: 0, color: 2, note: "", duration: 1, name: "V1 · Камера" },
    { frame: 357, color: 2, note: "Multitrack Switcher · speech · 00:00:12:00", duration: 1, name: "V2 · cam2.mov" },
  ]);
  // Everything else is the file Resolve wrote.
  for (const name of Object.keys(drt.files)) if (name !== "project.xml") assert.deepEqual(again.files[name], drt.files[name], name);
  assert.deepEqual(again.timeline.video, drt.timeline.video);
});

test("keeps the markers a timeline already has", () => {
  const drt = fixture("markers.drt");
  const marked = markTimeline(drt, [
    { frame: 10, name: "taken", note: "this frame has a marker already" },
    { frame: 100, name: "new", note: "" },
  ]);
  assert.equal(marked.added, 1);
  assert.deepEqual(readMarkers(readDrt(marked.bytes)).map((marker) => [marker.frame, marker.name]), [
    [0, "V1 test"],
    [10, "red name"],
    [20, "Камера 1"],
    [100, "new"],
    [357, "V2 test"],
    [4319, "last"],
  ]);
  // Written twice, the markers are there once.
  assert.equal(markTimeline(readDrt(marked.bytes), [{ frame: 100, name: "new", note: "" }]).added, 0);
});

test("names each marker after the camera that comes on", () => {
  const shots = [
    { camera: "v0", startFrame: 0, endFrame: 357, reason: "speech" as const },
    { camera: "v1", startFrame: 357, endFrame: 645, reason: "cutaway" as const },
  ];
  assert.deepEqual(shotMarkers(shots, 240, new Map([["v0", "V1 · Host"]]), 24), [
    { frame: 240, name: "V1 · Host", note: "Multitrack Switcher · speech · 00:00:14:21" },
    { frame: 597, name: "v1", note: "Multitrack Switcher · cutaway · 00:00:12:00" },
  ]);
});

test("refuses a timeline file without its project part", () => {
  const drt = fixture("tracks.drt");
  delete drt.files["project.xml"];
  assert.throws(() => markTimeline(drt, [{ frame: 0, name: "x", note: "" }]), DrtError);
});
