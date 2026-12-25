/**
 * The panel's page (app/index.html) and what is built from it: the page for
 * the free Resolve in docs/app/, which GitHub Pages serves as it is, and the
 * plugin for Resolve Studio with its package.
 *
 * The first two tests are the ones the Premiere panel has for its own page
 * (extension/test/i18n.test.ts there), with this panel's elements.
 */

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { buildPage, buildStudio, PAGE_FOLDER, SITE as BUILD_SITE, version } from "../scripts/build.ts";
import { pluginsFolder } from "../scripts/install.ts";
import { INSTALL_NOTE, packageFiles, packageName } from "../scripts/package.ts";
import { SITE } from "../scripts/site-sync.ts";
import { PLUGIN_ID, UPDATE_REPOSITORY } from "../src/config.ts";
import { PACKAGE } from "../src/core/update.ts";
import { en } from "../src/i18n/en.ts";
import { LANGUAGES } from "../src/i18n/index.ts";
import { choices, labels, titles } from "../src/ui/labels.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(root, "app/index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");

test("the page of the panel says what the English dictionary says", () => {
  const textOf = (id: string) => {
    const match = new RegExp(`<([a-z][a-z0-9-]*)\\b[^>]*\\bid="${id}"[^>]*>([^<]*)</\\1>`).exec(page);
    assert.ok(match, `#${id} is not in the page, or holds more than text`);
    return match[2]
      .trim()
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&amp;/g, "&");
  };
  for (const [id, text] of Object.entries(labels(en))) assert.equal(textOf(id), text, `#${id}`);
  for (const [id, title] of Object.entries(titles(en))) {
    assert.equal(new RegExp(`\\bid="${id}"[^>]*\\btitle="([^"]*)"`).exec(page)?.[1], title, `title of #${id}`);
  }
  for (const [id, options] of Object.entries(choices(en))) {
    const select = new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`).exec(page)?.[1] ?? assert.fail(`no dropdown #${id}`);
    assert.deepEqual([...select.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map((m) => [m[1], m[2]]), options, `options of #${id}`);
  }
  assert.equal(textOf("advanced-toggle"), `▸ ${en.fineTuning}`);
});

test("no element with words on it is left out of the translation", () => {
  // Written by the panel itself whenever the language changes.
  const dynamic = new Set(["advanced-toggle"]);
  // The same in every language: the names of the two products, and the language field, which names each language in that language.
  const fixed = new Set(["Multitrack Switcher", "DaVinci Resolve", "Language · Мова · Język", ...LANGUAGES.map((entry) => entry.name)]);
  const covered = new Set([...Object.keys(labels(en)), ...dynamic]);
  const dropdowns = new Set(Object.keys(choices(en)));

  const body = page.slice(page.indexOf("<body"));
  let select = "";
  let words = 0;
  for (const m of body.matchAll(/<(\/?)([a-z][a-z0-9-]*)\b([^>]*)>([^<]*)/g)) {
    const [, closing, tag, attributes, after] = m;
    if (tag === "select") select = closing ? "" : (/\bid="([^"]+)"/.exec(attributes)?.[1] ?? "");
    const text = after.trim();
    if (!text) continue;
    words++;
    if (fixed.has(text)) continue;
    assert.ok(!closing, `"${text}" stands loose after </${tag}>: give it an element of its own`);
    if (tag === "option") assert.ok(dropdowns.has(select), `the options of #${select} ("${text}") are not in choices()`);
    else assert.ok(covered.has(/\bid="([^"]+)"/.exec(attributes)?.[1] ?? ""), `<${tag}> "${text}" has no id that labels() knows`);
  }
  assert.ok(words > 40, "the page was read");

  // Tooltips are words too.
  const withTitle = [...body.matchAll(/<[a-z][a-z0-9-]*\b[^>]*\btitle="[^"]*"[^>]*>/g)].map((m) => /\bid="([^"]+)"/.exec(m[0])?.[1] ?? "");
  assert.deepEqual(withTitle.sort(), Object.keys(titles(en)).sort());

  // And every id the translation names is on the page.
  for (const id of [...Object.keys(labels(en)), ...Object.keys(titles(en)), ...dropdowns]) assert.ok(page.includes(`id="${id}"`), `#${id} is not in the page`);
});

test("the language field offers every language of the panel", () => {
  const select = /<select id="language">([\s\S]*?)<\/select>/.exec(page)?.[1] ?? "";
  assert.deepEqual(
    [...select.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map((m) => [m[1], m[2]]),
    LANGUAGES.map((entry) => [entry.code, entry.name]),
  );
});

/** Every file of a folder, by name. */
const filesOf = (folder: string) => Object.fromEntries(readdirSync(folder).sort().map((name) => [name, readFileSync(join(folder, name), "utf8")]));

test("docs/app is the page as the source builds it now (npm run build)", async () => {
  const fresh = mkdtempSync(join(tmpdir(), "mts-page-"));
  try {
    await buildPage(fresh);
    const built = filesOf(fresh);
    const published = filesOf(PAGE_FOLDER);
    assert.deepEqual(Object.keys(published), Object.keys(built));
    for (const name of Object.keys(built)) assert.ok(published[name] === built[name], `docs/app/${name} is out of date: run "npm run build"`);

    const html = built["index.html"];
    assert.ok(!html.includes("<!-- head -->"), "the head of the page was filled in");
    // The promise of the page: once it is open, it asks nobody for anything.
    assert.match(html, /<meta http-equiv="Content-Security-Policy" content="[^"]*connect-src 'none'[^"]*"/);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}app/" />`), "the page names its own address");
    assert.ok(/<meta name="description" content="[^"]{110,180}"/.test(html), "the page describes itself to search engines");
    assert.ok(built["index.js"].includes(version), "the script knows its version");
    assert.ok(!built["index.js"].includes("api.github.com"), "the page does not look for updates");
  } finally {
    rmSync(fresh, { recursive: true, force: true });
  }
});

test("the website and the build agree on where the website is", () => {
  assert.equal(BUILD_SITE, SITE);
  assert.ok(SITE.endsWith(`/${UPDATE_REPOSITORY.split("/")[1]}/`), "GitHub Pages serves a repository under its own name");
});

test("the package for Resolve Studio holds the plugin's folder and says where it goes", async () => {
  const fresh = mkdtempSync(join(tmpdir(), "mts-studio-"));
  try {
    await buildStudio(fresh);
    const files = packageFiles(fresh);
    const names = Object.keys(files).sort();
    assert.deepEqual(names, ["INSTALL.txt", ...["index.html", "index.js", "main.js", "manifest.xml", "package.json", "preload.js", "styles.css"].map((name) => `${PLUGIN_ID}/${name}`)]);
    const read = (name: string) => new TextDecoder().decode(files[`${PLUGIN_ID}/${name}`]);

    const manifest = read("manifest.xml");
    assert.ok(manifest.includes(`<Id>${PLUGIN_ID}</Id>`), "the manifest names the plugin as the code does");
    assert.ok(manifest.includes(`<Version>${version}</Version>`), "the manifest names the version");
    assert.ok(manifest.includes("<FilePath>main.js</FilePath>"));
    assert.equal((JSON.parse(read("package.json")) as { main: string }).main, "main.js");
    // The plugin's window may ask GitHub for releases, and nobody else for anything.
    assert.match(read("index.html"), /connect-src https:\/\/api\.github\.com;/);
    // Blackmagic's library is taken from the user's Resolve, never shipped.
    assert.ok(!names.some((name) => name.endsWith(".node")));

    assert.ok(INSTALL_NOTE.includes(PLUGIN_ID) && INSTALL_NOTE.includes("Workflow Integration Plugins") && INSTALL_NOTE.includes(version));
    // An installed plugin takes a release for an update only if it carries a package with this kind of name.
    assert.ok(PACKAGE.test(packageName()), `${packageName()} is recognised as the plugin's package`);
    assert.ok(readFileSync(join(root, "docs/site.js"), "utf8").includes("/studio.*\\.zip$/i"), "the download button of the website looks for the same package");
  } finally {
    rmSync(fresh, { recursive: true, force: true });
  }
});

test("the plugin is installed where Resolve Studio looks for it", () => {
  assert.equal(pluginsFolder("darwin"), "/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins");
  assert.equal(pluginsFolder("win32", { PROGRAMDATA: "D:\\Data" }), "D:\\Data\\Blackmagic Design\\DaVinci Resolve\\Support\\Workflow Integration Plugins");
  assert.equal(pluginsFolder("linux"), null);
  // The README and the note in the package name the same two folders.
  const readme = readFileSync(join(root, "README.md"), "utf8");
  for (const text of [readme, INSTALL_NOTE]) {
    assert.ok(text.includes(`${pluginsFolder("darwin")}/`));
    assert.ok(text.includes("%PROGRAMDATA%\\Blackmagic Design\\DaVinci Resolve\\Support\\Workflow Integration Plugins\\"));
  }
});
