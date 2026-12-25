/**
 * Installing an update of the Resolve Studio plugin: what counts as a package
 * of this plugin, and how its files get into the plugin's folder.
 */

import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { after, test } from "node:test";

import { strToU8, zipSync } from "fflate";

import { PLUGIN_ID, UPDATE_REPOSITORY } from "../src/config.ts";
import { download, DownloadError, installedVersion, isOwnDownload, type Open, PACKAGE_LIMIT, PackageError, packageFiles, writeFiles } from "../studio/install.ts";

const folders: string[] = [];
const scratch = () => {
  const folder = mkdtempSync(join(tmpdir(), "mts-install-"));
  folders.push(folder);
  return folder;
};
after(() => {
  for (const folder of folders) {
    chmodSync(folder, 0o755);
    rmSync(folder, { recursive: true, force: true });
  }
});

const manifest = (version: string, id = PLUGIN_ID) => `<?xml version="1.0" encoding="UTF-8"?>\n<BlackmagicDesign>\n <Plugin>\n  <Id>${id}</Id>\n  <Name>Multitrack Switcher</Name>\n  <Version>${version}</Version>\n  <FilePath>main.js</FilePath>\n </Plugin>\n</BlackmagicDesign>\n`;

/** A package as a release carries it: the plugin's folder and a note next to it. */
function pack(version: string, change: (files: Record<string, Uint8Array>) => void = () => undefined): Uint8Array {
  const files: Record<string, Uint8Array> = { "INSTALL.txt": strToU8("Move the folder next to this file into Resolve's plugins folder.") };
  const inside = (name: string, text: string) => (files[`${PLUGIN_ID}/${name}`] = strToU8(text));
  inside("manifest.xml", manifest(version));
  inside("main.js", `// main ${version}\n${"x".repeat(600)}`);
  inside("preload.js", `// preload ${version}`);
  inside("index.html", `<!doctype html><title>${version}</title>`);
  inside("index.js", `// panel ${version}\n${"y".repeat(600)}`);
  inside("styles.css", "body { margin: 0; }");
  inside("package.json", JSON.stringify({ name: "multitrack-switcher", version, main: "main.js" }));
  change(files);
  // Stored, not compressed: the test archive should be as long as what is in it.
  return zipSync(files, { level: 0 });
}

const refused = (zip: Uint8Array, why: RegExp, version = "1.1.0", current = "1.0.0") =>
  assert.throws(
    () => packageFiles(zip, version, current),
    (error: unknown) => error instanceof PackageError && why.test(error.message),
  );

test("only a package from this plugin's own releases is downloaded", () => {
  const own = `https://github.com/${UPDATE_REPOSITORY}/releases/download/v1.1.0/multitrack-switcher-resolve-studio-1.1.0.zip`;
  assert.equal(isOwnDownload(own), true);
  for (const other of [
    own.replace("https:", "http:"),
    own.replace("github.com", "github.com.example.org"),
    own.replace("https://", "https://github.com@example.org/"),
    own.replace(UPDATE_REPOSITORY, "someone/else"),
    `https://github.com/${UPDATE_REPOSITORY}/releases/download/../../../../someone/else/x.zip`,
    own.replace(".zip", ".exe"),
    `https://github.com/${UPDATE_REPOSITORY}/archive/refs/heads/main.zip`,
    "file:///tmp/package.zip",
    "not an address",
  ]) {
    assert.equal(isOwnDownload(other), false, other);
  }
});

test("the plugin's folder is taken out of a package, without the note next to it", () => {
  const files = packageFiles(pack("1.1.0"), "1.1.0", "1.0.0");
  assert.deepEqual([...files.keys()].sort(), ["index.html", "index.js", "main.js", "manifest.xml", "package.json", "preload.js", "styles.css"]);
  assert.match(new TextDecoder().decode(files.get("main.js")), /^\/\/ main 1\.1\.0/);
});

test("a package that is not this plugin in the version that was offered is refused", () => {
  refused(strToU8("<html>Not Found</html>".repeat(100)), /not a zip archive/);
  refused(pack("1.1.0").subarray(0, 500), /not a zip archive/);
  refused(
    pack("1.1.0", (files) => (files[`${PLUGIN_ID}/manifest.xml`] = strToU8(manifest("1.1.0", "com.example.other")))),
    /another plugin/,
  );
  // The release said 1.1.0, the package inside says something else.
  refused(pack("1.2.0"), /is version 1\.2\.0, not 1\.1\.0/);
  // Never backwards, and never the same again.
  refused(pack("1.0.0"), /not newer/, "1.0.0", "1.0.0");
  refused(pack("0.9.0"), /not newer/, "0.9.0", "1.0.0");
  refused(
    pack("1.1.0", (files) => delete files[`${PLUGIN_ID}/main.js`]),
    /has no main\.js/,
  );
});

test("a package brings plain files of the plugin's folder and nothing else", () => {
  const extra = (path: string) => pack("1.1.0", (files) => (files[path] = strToU8("payload")));
  // Blackmagic's module comes from the user's Resolve, never from a download.
  refused(extra(`${PLUGIN_ID}/WorkflowIntegration.node`), /unexpected file/);
  refused(extra(`${PLUGIN_ID}/tool.exe`), /unexpected file/);
  refused(extra(`${PLUGIN_ID}/run.sh`), /unexpected file/);
  refused(extra(`${PLUGIN_ID}/deep/inside.js`), /unexpected file/);
  refused(extra(`${PLUGIN_ID}/../outside.js`), /unexpected file/);
  refused(extra(`${PLUGIN_ID}/.hidden.js`), /unexpected file/);
  refused(extra("another-folder/main.js"), /unexpected file/);
  refused(extra("/absolute.js"), /unexpected file/);
});

test("a package that unpacks to more than the limit is refused", () => {
  const big = zipSync({ [`${PLUGIN_ID}/index.js`]: new Uint8Array(PACKAGE_LIMIT + 1), [`${PLUGIN_ID}/manifest.xml`]: strToU8(manifest("1.1.0")) }, { level: 9 });
  assert.ok(big.length < PACKAGE_LIMIT, "small on the way in");
  refused(big, /too large/);
  refused(new Uint8Array(PACKAGE_LIMIT + 1), /too large/);
});

test("the new files take the old ones' places and everything else stays", async () => {
  const folder = scratch();
  writeFileSync(join(folder, "manifest.xml"), manifest("1.0.0"));
  writeFileSync(join(folder, "main.js"), "// main 1.0.0");
  writeFileSync(join(folder, "WorkflowIntegration.node"), "Blackmagic's own");
  assert.equal(await installedVersion(folder), "1.0.0");

  await writeFiles(folder, packageFiles(pack("1.1.0"), "1.1.0", await installedVersion(folder)));

  assert.equal(await installedVersion(folder), "1.1.0");
  assert.match(readFileSync(join(folder, "main.js"), "utf8"), /^\/\/ main 1\.1\.0/);
  assert.equal(readFileSync(join(folder, "WorkflowIntegration.node"), "utf8"), "Blackmagic's own");
  assert.deepEqual(readdirSync(folder).sort(), ["WorkflowIntegration.node", "index.html", "index.js", "main.js", "manifest.xml", "package.json", "preload.js", "styles.css"]);
});

test("a folder that may not be written keeps the old version whole", { skip: process.platform === "win32" || process.getuid?.() === 0 }, async () => {
  const folder = scratch();
  writeFileSync(join(folder, "manifest.xml"), manifest("1.0.0"));
  writeFileSync(join(folder, "main.js"), "// main 1.0.0");
  chmodSync(folder, 0o555);

  await assert.rejects(writeFiles(folder, packageFiles(pack("1.1.0"), "1.1.0", "1.0.0")));

  chmodSync(folder, 0o755);
  assert.equal(await installedVersion(folder), "1.0.0");
  assert.equal(readFileSync(join(folder, "main.js"), "utf8"), "// main 1.0.0");
  assert.deepEqual(readdirSync(folder).sort(), ["main.js", "manifest.xml"]);
  assert.equal(existsSync(join(folder, "main.js.new")), false);
});

/* ------------------------------ downloading ------------------------------ */

interface Answer {
  status: number;
  location?: string;
  body?: Uint8Array[];
}

/** Stands in for https.get: answers each address from a list and notes what was asked. */
function web(pages: Record<string, Answer>) {
  const asked: string[] = [];
  const open = ((url: URL, _options: unknown, answer: (response: unknown) => void) => {
    asked.push(url.href);
    const page = pages[url.href] ?? { status: 404 };
    const response = Object.assign(Readable.from((page.body ?? []).map((part) => Buffer.from(part))), {
      statusCode: page.status,
      headers: page.location ? { location: page.location } : {},
    });
    const request = Object.assign(new EventEmitter(), { destroy: () => request, setTimeout: () => request });
    queueMicrotask(() => answer(response));
    return request;
  }) as unknown as Open;
  return { open, asked };
}

test("a download follows GitHub to where the file lies and returns its bytes", async () => {
  const { open, asked } = web({
    "https://github.com/a/b/releases/download/v1/p.zip": { status: 302, location: "https://files.example/p.zip?token=1" },
    "https://files.example/p.zip?token=1": { status: 200, body: [new Uint8Array([1, 2, 3]), new Uint8Array([4, 5])] },
  });
  assert.deepEqual([...(await download("https://github.com/a/b/releases/download/v1/p.zip", 100, open))], [1, 2, 3, 4, 5]);
  assert.deepEqual(asked, ["https://github.com/a/b/releases/download/v1/p.zip", "https://files.example/p.zip?token=1"]);
});

test("a download that is refused says with which status", async () => {
  const { open } = web({ "https://github.com/gone.zip": { status: 404 } });
  await assert.rejects(download("https://github.com/gone.zip", 100, open), (error) => error instanceof DownloadError && error.status === 404);
});

test("a download never leaves https, never runs in circles and never takes more than the limit", async () => {
  const { open, asked } = web({
    "https://github.com/plain.zip": { status: 302, location: "http://files.example/p.zip" },
    "https://github.com/loop.zip": { status: 302, location: "https://github.com/loop.zip" },
    "https://github.com/big.zip": { status: 200, body: [new Uint8Array(60), new Uint8Array(60)] },
  });
  await assert.rejects(download("http://github.com/p.zip", 100, open), PackageError);
  await assert.rejects(download("not an address", 100, open), PackageError);
  await assert.rejects(download("https://github.com/plain.zip", 100, open), /https/);
  assert.deepEqual(asked, ["https://github.com/plain.zip"], "the plain http address was never asked");
  await assert.rejects(download("https://github.com/loop.zip", 100, open), (error) => error instanceof DownloadError && error.status === 302);
  assert.equal(asked.length, 1 + 6, "the first request and five redirects, then it gives up");
  await assert.rejects(download("https://github.com/big.zip", 100, open), /too large/);
});
