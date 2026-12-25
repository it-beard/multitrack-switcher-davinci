/**
 * The Resolve Studio plugin, started the way Resolve starts it: as an
 * Electron application. Resolve itself is replaced by a stand-in
 * (resolve-stand-in.cjs) that answers the same calls from a JSON file.
 *
 * This cannot prove that Resolve Studio behaves like the stand-in. It does
 * prove everything on this side of Resolve: the window, the sandbox, the
 * requests between the window and the main process, reading the media from
 * the disk, and what is asked of Resolve and in which order.
 *
 * Needs Electron's program (`node node_modules/electron/install.js`); run
 * with `npm run test:browser`.
 */

import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import { electronPath, launchElectron, type Page } from "../../scripts/browser.ts";
import { buildStudio, version } from "../../scripts/build.ts";
import { packageFiles, packageName } from "../../scripts/package.ts";
import { PLUGIN_ID, UPDATE_REPOSITORY } from "../../src/config.ts";
import { readDrt } from "../../src/resolve/drt.ts";
import { encodeWav, synthMicrophones } from "../synth.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const electron = electronPath(root);
const skip = !electron && "needs Electron's program: node node_modules/electron/install.js";

let work: string;
let plugin: string;

interface StandIn {
  project: boolean;
  current: number | null;
  timelines: Array<{ name: string; id: string; drt: string; markers?: Array<{ frame: number; color: string; name: string; note: string; duration: number }> }>;
  imports: string;
  calls: Array<Record<string, unknown>>;
}

/** A fixture timeline whose media lies in `folder` instead of on the volume it was exported from. */
function timelineFile(fixture: string, folder: string, target: string, change: (xml: string) => string = (xml) => xml): string {
  const files = unzipSync(new Uint8Array(readFileSync(join(root, "test", "fixtures", fixture))));
  for (const name of Object.keys(files)) if (name.endsWith(".xml")) files[name] = strToU8(change(strFromU8(files[name]).replaceAll("/Volumes/Media", folder)));
  writeFileSync(target, zipSync(files));
  return target;
}

before(async () => {
  if (skip) return;
  work = mkdtempSync(join(tmpdir(), "mts-studio-"));
  plugin = join(work, PLUGIN_ID);
  await buildStudio(plugin);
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
  mkdirSync(join(work, "media"));
  microphones.forEach((samples, i) => writeFileSync(join(work, "media", `mic${i + 1}.wav`), encodeWav(samples, { sampleRate: 8000 })));
});

after(() => {
  if (work) rmSync(work, { recursive: true, force: true, maxRetries: 5 });
});

/** Starts the plugin against a Resolve in the given state. `from` is the plugin's folder, `env` what else its process is told. */
async function start(name: string, state: Partial<StandIn>, from: string = plugin, env: Record<string, string> = {}) {
  const folder = mkdtempSync(join(work, `${name}-`));
  const file = join(folder, "resolve.json");
  mkdirSync(join(folder, "imports"));
  mkdirSync(join(folder, "saved"));
  writeFileSync(file, JSON.stringify({ project: true, current: null, timelines: [], imports: join(folder, "imports"), calls: [], ...state }));
  const app = await launchElectron(electron!, from, { MTS_INTEGRATION: join(root, "test", "browser", "resolve-stand-in.cjs"), MTS_STAND_IN: file, MTS_SAVE_FOLDER: join(folder, "saved"), ...env });
  const page = await app.window();
  await page.waitFor("document.readyState === 'complete'");
  return {
    page,
    folder,
    resolve: () => JSON.parse(readFileSync(file, "utf8")) as StandIn,
    change: (edit: (state: StandIn) => void) => {
      const now = JSON.parse(readFileSync(file, "utf8")) as StandIn;
      edit(now);
      writeFileSync(file, JSON.stringify(now));
    },
    close: () => app.close(),
  };
}

const text = (page: Page, id: string) => page.evaluate<string>(`document.getElementById(${JSON.stringify(id)}).textContent`);
const click = (page: Page, id: string) => page.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`);
const choose = (page: Page, id: string, value: string) => page.evaluate(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event("change")); })()`);
const shown = (id: string) => `!document.getElementById(${JSON.stringify(id)}).classList.contains("hidden")`;
const settled = `(${shown("preview")} || document.getElementById("status").className.includes("error"))`;
/** The action a button started is over: the panel locks its buttons for as long as it works. */
const finished = (page: Page) => page.waitFor(`!document.getElementById("analyze").disabled`, 60_000);

test("cuts the open timeline into a new one, straight in the project", { skip }, async () => {
  const drt = timelineFile("tracks.drt", join(work, "media"), join(work, "podcast.drt"));
  const app = await start("cut", { current: 0, timelines: [{ name: "Podcast", id: "timeline-1", drt }] });
  try {
    const { page } = app;
    await page.waitFor(shown("mapping"));
    assert.equal(await page.evaluate("document.body.dataset.kind"), "studio");
    assert.equal(await text(page, "timeline-info"), "Podcast · 24 fps · 00:03:00:00");
    assert.equal(await page.evaluate(`getComputedStyle(document.getElementById("drop")).display`), "none", "no file to drop inside Resolve");
    assert.equal(await page.evaluate(`getComputedStyle(document.getElementById("media")).display`), "none", "the media is read from the disk");
    assert.equal(await page.evaluate("typeof require + typeof process"), "undefinedundefined", "the window has no Node in it");
    assert.match(await text(page, "log"), /Multitrack Switcher \d+\.\d+\.\d+ · DaVinci Resolve Studio 21\.2\.2\.9 · Electron \d+/);

    await click(page, "analyze");
    await page.waitFor(settled, 60_000);
    assert.match(await text(page, "status"), /^Plan ready: \d+ cuts\./);
    assert.match(await text(page, "apply-hint"), /^The cut arrives as a new timeline next to this one\./);

    await click(page, "apply");
    await finished(page);
    assert.match(await text(page, "status"), /^Done: \d+ cuts, \d+ clips switched in the new timeline “Podcast - cut”\.$/);
    let resolve = app.resolve();
    assert.deepEqual(resolve.calls.map((call) => call.call), ["Initialize", "Export", "Export", "ImportTimelineFromFile", "SetCurrentTimeline"]);
    assert.equal(resolve.calls[0].pluginId, PLUGIN_ID);
    assert.deepEqual([resolve.calls[1].type, resolve.calls[1].subtype], [1, -1], "a Resolve timeline file, with nothing extra");
    assert.equal(resolve.timelines[1].name, "Podcast - cut");
    assert.equal(resolve.current, 1, "the cut timeline is the open one");
    const cut = readDrt(new Uint8Array(readFileSync(resolve.timelines[1].drt)));
    for (const track of cut.timeline.video) assert.ok(track.clips.some((clip) => clip.enabled) && track.clips.some((clip) => !clip.enabled));

    // Cutting again takes the original timeline, wherever the user is now, and a name that is still free.
    await click(page, "apply");
    await finished(page);
    assert.match(await text(page, "status"), /in the new timeline “Podcast - cut 2”\.$/);

    // Markers go onto the timeline that was analyzed, not onto the one that happens to be open.
    await click(page, "markers");
    await finished(page);
    resolve = app.resolve();
    const markers = resolve.timelines[0].markers ?? [];
    assert.equal(await text(page, "status"), `Added ${markers.length} markers to “Podcast”.`);
    assert.ok(markers.length >= 5);
    assert.deepEqual([markers[0].frame, markers[0].color, markers[0].name, markers[0].duration], [0, "Blue", "V1 · cam1.mov", 1]);

    // A timeline file instead, when that is what the user wants.
    await choose(page, "output", "file");
    assert.match(await text(page, "apply-hint"), /^You get a timeline file\./);
    await click(page, "apply");
    await finished(page);
    assert.match(await text(page, "status"), /Saved as Podcast - cut\.drt\./);
    assert.ok(existsSync(join(app.folder, "saved", "Podcast - cut.drt")));
    assert.equal(app.resolve().timelines.length, 3, "nothing more was imported");

    assert.deepEqual(readdirSync(tmpdir()).filter((name) => name.startsWith("multitrack-switcher-")), [], "no scratch files are left behind");
    assert.deepEqual(page.errors, []);
  } finally {
    await app.close();
  }
});

test("refuses a plan when the timeline has changed since it was made", { skip }, async () => {
  const drt = timelineFile("tracks.drt", join(work, "media"), join(work, "before.drt"));
  const app = await start("changed", { current: 0, timelines: [{ name: "Podcast", id: "timeline-1", drt }] });
  try {
    const { page } = app;
    await page.waitFor(shown("mapping"));
    await click(page, "analyze");
    await page.waitFor(settled, 60_000);

    // Meanwhile the timeline is rebuilt in Resolve: a multicam clip where the camera tracks were.
    app.change((state) => (state.timelines[0].drt = timelineFile("multicam.drt", join(work, "media"), join(work, "after.drt"))));
    await click(page, "apply");
    await finished(page);
    assert.equal(await text(page, "status"), "The timeline in Resolve is not the one that was analyzed. Press Refresh and analyze again.");
    assert.equal(app.resolve().timelines.length, 1);

    // The timeline is gone altogether.
    app.change((state) => (state.timelines = []));
    await click(page, "markers");
    await finished(page);
    assert.equal(await text(page, "status"), "The timeline in Resolve is not the one that was analyzed. Press Refresh and analyze again.");
  } finally {
    await app.close();
  }
});

test("says what is missing: a project, a timeline, a media file", { skip }, async () => {
  const drt = timelineFile("tracks.drt", join(work, "nowhere"), join(work, "offline.drt"));
  const app = await start("missing", { project: false });
  try {
    const { page } = app;
    await page.waitFor(`document.getElementById("timeline-info").textContent !== ""`);
    assert.equal(await text(page, "timeline-info"), "No project is open.");

    app.change((state) => (state.project = true));
    await click(page, "refresh");
    await page.waitFor(`document.getElementById("timeline-info").textContent.startsWith("No timeline")`);
    assert.equal(await text(page, "timeline-info"), "No timeline is open. Open one in Resolve and press Refresh.");

    app.change((state) => {
      state.timelines = [{ name: "Offline", id: "timeline-9", drt }];
      state.current = 0;
    });
    await click(page, "refresh");
    await page.waitFor(shown("mapping"));
    await click(page, "analyze");
    await finished(page);
    assert.equal(await text(page, "status"), `Cannot open ${join(work, "nowhere", "mic1.wav")}. Relink the media in Resolve, or press “Use WAV…” for this microphone.`);

    // "Use WAV…" gets around a file that cannot be found.
    for (const [i, name] of ["mic1.wav", "mic2.wav"].entries()) {
      await page.evaluate(`document.querySelectorAll("#microphones .wav")[${i}].click()`);
      await page.setFiles("#wav-input", [join(work, "media", name)]);
      await page.waitFor(`document.querySelectorAll("#microphones .name")[${i}].textContent.endsWith(${JSON.stringify(name)})`);
    }
    await click(page, "analyze");
    await page.waitFor(settled, 60_000);
    assert.match(await text(page, "status"), /^Plan ready: \d+ cuts\./);
    assert.deepEqual(page.errors, []);
  } finally {
    await app.close();
  }
});

test("installs a newer version over itself and asks for a restart", { skip }, async () => {
  // A folder of its own: the update rewrites the plugin it runs from.
  const own = join(mkdtempSync(join(work, "installed-")), PLUGIN_ID);
  cpSync(plugin, own, { recursive: true });
  writeFileSync(join(own, "WorkflowIntegration.node"), "Blackmagic's own");

  // The next version, packed as a release carries it.
  const next = "9.9.9";
  const files = packageFiles(plugin);
  const inside = (name: string) => `${PLUGIN_ID}/${name}`;
  files[inside("manifest.xml")] = strToU8(strFromU8(files[inside("manifest.xml")]).replace(/<Version>[^<]*<\/Version>/, `<Version>${next}</Version>`));
  files[inside("index.js")] = strToU8(`${strFromU8(files[inside("index.js")])}\n// ${next}\n`);
  const zip = join(work, packageName(next));
  writeFileSync(zip, zipSync(files));

  const session = await start("update", {}, own, { MTS_UPDATE_FILE: zip });
  try {
    const { page } = session;
    // GitHub's list of releases, as the panel asks for it.
    await page.answer("https://api.github.com/", [
      {
        tag_name: `v${next}`,
        body: "What changed",
        html_url: `https://github.com/${UPDATE_REPOSITORY}/releases/tag/v${next}`,
        assets: [{ name: packageName(next), browser_download_url: `https://github.com/${UPDATE_REPOSITORY}/releases/download/v${next}/${packageName(next)}`, size: 1 }],
      },
    ]);
    await finished(page);
    await click(page, "check-update");
    await page.waitFor(shown("update-banner"));
    assert.equal(await text(page, "update-text"), `Version ${next} is available (you have ${version}).`);
    assert.equal(await text(page, "update-install"), "Install update");

    await click(page, "update-install");
    // "Downloading…" comes first; the action is over when the buttons are free again.
    await finished(page);
    assert.equal(await text(page, "status"), `Version ${next} is installed. Restart DaVinci Resolve to use it.`);
    assert.equal(await page.evaluate(shown("update-banner")), false, "nothing left to offer");

    // The folder is the new version now, and what the package did not bring is still there.
    assert.match(readFileSync(join(own, "manifest.xml"), "utf8"), new RegExp(`<Version>${next}</Version>`));
    assert.ok(readFileSync(join(own, "index.js"), "utf8").endsWith(`// ${next}\n`));
    assert.equal(readFileSync(join(own, "WorkflowIntegration.node"), "utf8"), "Blackmagic's own");
    assert.deepEqual(readdirSync(own).filter((name) => name.endsWith(".new")), []);
    assert.deepEqual(readdirSync(own).sort(), [...readdirSync(plugin), "WorkflowIntegration.node"].sort());
    assert.deepEqual(page.errors, []);
  } finally {
    await session.close();
  }
});
