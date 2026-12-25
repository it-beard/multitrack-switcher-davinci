/**
 * The page for the free Resolve, in a real browser: a timeline file exported
 * by Resolve goes in, the microphones are measured, and the cut timeline
 * file comes out as a download. Needs Chrome; run with `npm run test:browser`.
 */

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { launch, serve, type Browser, type Page } from "../../scripts/browser.ts";
import { buildPage } from "../../scripts/build.ts";
import { readDrt } from "../../src/resolve/drt.ts";
import { readMarkers } from "../../src/resolve/markers.ts";
import { encodeWav, synthMicrophones } from "../synth.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const fixture = (name: string) => join(root, "test", "fixtures", name);
const realMedia = join(root, "test-media");

let browser: Browser;
let site: { url: string; close(): void };
let work: string;

before(async () => {
  work = mkdtempSync(join(tmpdir(), "mts-page-"));
  await buildPage(join(work, "site", "app"));
  // The page's icon belongs to the website around it.
  writeFileSync(join(work, "site", "favicon.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  site = await serve(join(work, "site"));
  browser = await launch();

  // Two people taking turns for three minutes, under the names the fixture timeline asks for.
  const talk = [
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
  const microphones = synthMicrophones({ sampleRate: 8000, durationSec: 180, speakers: talk.map((t) => ({ talk: t })) });
  microphones.forEach((samples, i) => writeFileSync(join(work, `mic${i + 1}.wav`), encodeWav(samples, { sampleRate: 8000 })));
});

after(async () => {
  await browser?.close();
  site?.close();
  rmSync(work, { recursive: true, force: true });
});

/** A fresh page: whatever an earlier test chose (the language, the style) is forgotten. */
async function open(downloads?: string, query = ""): Promise<Page> {
  const page = await browser.page({ width: 560, height: 1100, downloads });
  await page.goto(`${site.url}app/`);
  await page.evaluate("localStorage.clear()");
  page.requests.length = 0;
  await page.goto(`${site.url}app/${query}`);
  return page;
}

const text = (page: Page, id: string) => page.evaluate<string>(`document.getElementById(${JSON.stringify(id)}).textContent`);
const click = (page: Page, id: string) => page.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`);
const shown = (id: string) => `!document.getElementById(${JSON.stringify(id)}).classList.contains("hidden")`;

async function download(folder: string, ending: string): Promise<string> {
  for (let i = 0; i < 200; i++) {
    const name = readdirSync(folder).find((file) => file.endsWith(ending));
    if (name) return join(folder, name);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`No ${ending} file was downloaded into ${folder}: ${readdirSync(folder).join(", ")}`);
}

test("cuts an exported timeline and hands the cut back as a file", async () => {
  const downloads = mkdtempSync(join(work, "downloads-"));
  const page = await open(downloads);
  assert.equal(await page.evaluate("document.body.dataset.kind"), "page");
  assert.equal(await page.evaluate(`getComputedStyle(document.getElementById("refresh")).display`), "none", "nothing to refresh on a page");
  assert.equal(await page.evaluate(`getComputedStyle(document.getElementById("check-update")).display`), "none", "nothing to update on a page");

  await page.setFiles("#timeline-input", [fixture("tracks.drt")]);
  await page.waitFor(shown("mapping"));
  assert.match(await text(page, "timeline-info"), /^podcast · 24 fps · 00:03:00:00$/);
  assert.match(await text(page, "media-status"), /2 file\(s\) with microphones are missing/);

  // Without the files the microphones cannot be measured, and the page says which one it wants.
  await click(page, "analyze");
  await page.waitFor(`document.getElementById("status").className.includes("error")`);
  assert.match(await text(page, "status"), /mic1\.wav is not here/);

  await page.setFiles("#media-input", [join(work, "mic1.wav"), join(work, "mic2.wav")]);
  await page.waitFor(`document.getElementById("media-status").textContent.includes("All files")`);

  await click(page, "analyze");
  await page.waitFor(shown("preview"));
  assert.match(await text(page, "status"), /^Plan ready: \d+ cuts\./);
  const cuts = Number(/(\d+) cuts/.exec(await text(page, "stats"))?.[1]);
  assert.ok(cuts >= 5, `${cuts} cuts`);
  assert.equal(await page.evaluate(`document.querySelectorAll("#timeline .lane").length`), 4, "two cameras and two speakers");
  assert.match(await text(page, "apply-hint"), /File > Import > Timeline/);

  // A calmer pace makes fewer cuts, at once and without measuring again.
  await page.evaluate(`(() => { const pace = document.getElementById("pace"); pace.value = "calm"; pace.dispatchEvent(new Event("change")); })()`);
  const calm = Number(/(\d+) cuts/.exec(await text(page, "stats"))?.[1]);
  assert.ok(calm <= cuts, `${calm} cuts when calm, ${cuts} when balanced`);

  await click(page, "apply");
  const file = await download(downloads, "cut.drt");
  assert.match(file, /podcast - cut\.drt$/);
  assert.match(await text(page, "status"), /^Done: \d+ cuts, \d+ clips switched\. Saved as podcast - cut\.drt\./);
  const cut = readDrt(new Uint8Array(readFileSync(file)));
  for (const track of cut.timeline.video) {
    assert.ok(track.clips.length > 1, "the camera track is cut");
    assert.ok(track.clips.some((clip) => clip.enabled) && track.clips.some((clip) => !clip.enabled), "some pieces are on screen and some are not");
  }
  const whoIsOn = (frame: number) => cut.timeline.video.filter((track) => track.clips.some((clip) => clip.enabled && clip.start <= frame && frame < clip.end)).map((track) => track.index);
  assert.deepEqual(whoIsOn(6 * 24), [0]);
  assert.deepEqual(whoIsOn(35 * 24), [1]);

  // Markers instead of cuts travel the same way: on a copy of the timeline.
  await click(page, "markers");
  const marked = readDrt(new Uint8Array(readFileSync(await download(downloads, "markers.drt"))));
  const markers = readMarkers(marked);
  assert.match(await text(page, "status"), new RegExp(`^Saved a copy of the timeline with ${markers.length} markers as podcast - markers\\.drt\\.`));
  assert.ok(markers.length >= 5);
  assert.deepEqual([markers[0].frame, markers[0].name], [0, "V1 · cam1.mov"]);
  assert.ok(marked.timeline.video.every((track) => track.clips.length === 1), "nothing is cut");

  // Nothing but the page's own files was ever asked for: the media stayed here.
  const elsewhere = page.requests.filter((url) => !url.startsWith(site.url) && !url.startsWith(`blob:${site.url}`));
  assert.deepEqual(elsewhere, []);
  assert.ok(page.requests.includes(`${site.url}app/index.js`));
  assert.deepEqual(page.errors, []);
});

test("speaks the language it is asked for and remembers the one that was chosen", async () => {
  const page = await open(undefined, "?lang=pl");
  assert.equal(await text(page, "analyze"), "Analizuj");
  assert.equal(await page.evaluate("document.documentElement.lang"), "pl");

  await page.evaluate(`(() => { const language = document.getElementById("language"); language.value = "be"; language.dispatchEvent(new Event("change")); })()`);
  assert.equal(await text(page, "t-timeline"), "Таймлайн");
  await page.goto(`${site.url}app/?lang=pl`);
  assert.equal(await text(page, "t-timeline"), "Таймлайн", "the choice made here wins over the link");
  assert.deepEqual(page.errors, []);
});

test("says so when the file is not a Resolve timeline file", async () => {
  const page = await open();
  writeFileSync(join(work, "podcast.xml"), "<xmeml/>");
  await page.setFiles("#media-input", [join(work, "podcast.xml")]);
  await page.waitFor(`document.getElementById("status").textContent !== ""`);
  assert.match(await text(page, "status"), /^A \.xml file cannot carry the cut back into Resolve\./);

  writeFileSync(join(work, "broken.drt"), "not an archive");
  await page.setFiles("#timeline-input", [join(work, "broken.drt")]);
  await page.waitFor(`document.getElementById("status").className.includes("error")`);
  assert.match(await text(page, "status"), /^This is not a Resolve timeline file\./);
});

test("reads compressed sound out of camera files", { skip: !existsSync(join(realMedia, "cam1-sound.mov")) && "needs the media of `npm run test-media`" }, async () => {
  const page = await open();
  await page.setFiles("#timeline-input", [fixture("tracks-sound.drt")]);
  await page.waitFor(shown("mapping"));
  await page.setFiles("#media-input", [join(realMedia, "cam1-sound.mov"), join(realMedia, "cam2-sound.mp4")]);
  await click(page, "analyze");
  await page.waitFor(`${shown("preview")} || document.getElementById("status").className.includes("error")`, 120_000);
  assert.match(await text(page, "status"), /^Plan ready: \d+ cuts\./);
  assert.deepEqual(page.errors, []);
});

test("cuts a multicam clip", { skip: !existsSync(join(realMedia, "cam1-sound.mov")) && "needs the media of `npm run test-media`" }, async () => {
  const downloads = mkdtempSync(join(work, "downloads-"));
  const page = await open(downloads);
  await page.setFiles("#timeline-input", [fixture("multicam.drt")]);
  await page.waitFor(shown("clip-row"));
  assert.equal(await page.evaluate(`document.getElementById("mode").value`), "multicam");
  await page.setFiles("#media-input", [join(realMedia, "cam1-sound.mov"), join(realMedia, "cam2-sound.mp4"), join(realMedia, "mic1.wav")]);
  await page.waitFor(`document.getElementById("media-status").textContent.includes("All files")`);
  await click(page, "analyze");
  await page.waitFor(`${shown("preview")} || document.getElementById("status").className.includes("error")`, 120_000);
  assert.match(await text(page, "status"), /^Plan ready: \d+ cuts\./);
  await click(page, "apply");
  const cut = readDrt(new Uint8Array(readFileSync(await download(downloads, ".drt"))));
  const angles = cut.timeline.video.flatMap((track) => track.clips).map((clip) => clip.angle);
  assert.ok(angles.length > 3 && new Set(angles).size === 2, `angles: ${angles.join(", ")}`);
  assert.deepEqual(page.errors, []);
});
