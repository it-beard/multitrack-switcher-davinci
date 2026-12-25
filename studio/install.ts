/**
 * Installing a newer version of the plugin over the running one.
 *
 * Resolve has no installer for Workflow Integration plugins: installing one
 * means putting its files into a folder. The plugin does that itself with the
 * package of a release, the same zip a user would unpack by hand, when the
 * user presses "Install update".
 *
 * Nothing in a package is trusted before it has been checked. It has to come
 * from this plugin's own releases, be this plugin in the version that was
 * asked for, and consist of plain files with ordinary names. Blackmagic's
 * `WorkflowIntegration.node`, or any other program, is never taken from a
 * package.
 */

import { promises as fs } from "node:fs";
import type { ClientRequest, IncomingMessage } from "node:http";
import { get, type RequestOptions } from "node:https";
import { join } from "node:path";

import { strFromU8, unzipSync } from "fflate";

import { PLUGIN_ID, UPDATE_REPOSITORY } from "../src/config.ts";
import { compareVersions } from "../src/core/update.ts";

/** The largest package that is taken. The real one is well under a megabyte. */
export const PACKAGE_LIMIT = 8 * 1024 * 1024;

/** What a plugin folder is made of. */
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:html|js|css|xml|json|txt|svg|png)$/;

/** Without these the folder is not a plugin Resolve can start. */
const NEEDED = ["manifest.xml", "main.js", "preload.js", "index.html", "index.js"];

/** Why a package was not installed, in a few words for the log and the status line. */
export class PackageError extends Error {}

/** True for a package attached to a release of this plugin's own repository, and for nothing else. */
export function isOwnDownload(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  return (
    parsed.protocol === "https:" &&
    parsed.host === "github.com" &&
    parsed.username === "" &&
    parsed.password === "" &&
    parsed.pathname.startsWith(`/${UPDATE_REPOSITORY}/releases/download/`) &&
    parsed.pathname.endsWith(".zip")
  );
}

/** The server answered, but not with the file. */
export class DownloadError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`status ${status}`);
    this.status = status;
  }
}

/** Node's `https.get`, or what stands in for it in a test. */
export type Open = (url: URL, options: RequestOptions, answer: (response: IncomingMessage) => void) => ClientRequest;

/**
 * Downloads a file over https and nothing else. GitHub answers the address of
 * a release package with a redirect to where the file lies, so a few of those
 * are followed. Node's own https is used and not `fetch`: Resolve brings its
 * own Electron, and an older one has no `fetch` in this process.
 */
export function download(address: string, limit = PACKAGE_LIMIT, open: Open = get, redirects = 5): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    let url: URL;
    try {
      url = new URL(address);
    } catch {
      reject(new PackageError("the address of the download is not an address"));
      return;
    }
    if (url.protocol !== "https:") {
      reject(new PackageError("the download does not come over https"));
      return;
    }
    const request = open(url, { headers: { "User-Agent": "multitrack-switcher", Accept: "application/octet-stream" } }, (response) => {
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.resume();
        if (redirects === 0) reject(new DownloadError(status));
        else resolve(download(new URL(location, url).href, limit, open, redirects - 1));
        return;
      }
      if (status !== 200) {
        response.resume();
        reject(new DownloadError(status));
        return;
      }
      const parts: Uint8Array[] = [];
      let size = 0;
      response.on("data", (part: Uint8Array) => {
        size += part.length;
        if (size > limit) {
          request.destroy();
          reject(new PackageError("the package is too large"));
        } else {
          parts.push(part);
        }
      });
      response.on("end", () => {
        const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
        let at = 0;
        for (const part of parts) {
          bytes.set(part, at);
          at += part.length;
        }
        resolve(bytes);
      });
      response.on("error", reject);
    });
    request.on("error", reject);
    request.setTimeout(60_000, () => request.destroy(new Error("the download took too long")));
  });
}

const tag = (xml: string, name: string) => new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1]?.trim() ?? "";

/** The version a plugin folder says it is, from its manifest. */
export async function installedVersion(folder: string): Promise<string> {
  return tag(await fs.readFile(join(folder, "manifest.xml"), "utf8"), "Version");
}

/**
 * The files of the plugin folder inside a package, by name.
 *
 * `version` is the version the package was offered as, `current` the one
 * that is running. Throws a PackageError for anything that is not exactly
 * that: another plugin, another version, an older one, a file that does not
 * belong in a plugin folder.
 */
export function packageFiles(zip: Uint8Array, version: string, current: string): Map<string, Uint8Array> {
  if (zip.length > PACKAGE_LIMIT) throw new PackageError("the package is too large");
  // A zip archive starts with "PK"; an error page or a cut-off download does not.
  if (zip.length < 1000 || zip[0] !== 0x50 || zip[1] !== 0x4b) throw new PackageError("the file is not a zip archive");

  let unpacked = 0;
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(zip, {
      filter: (file) => {
        unpacked += file.originalSize;
        if (unpacked > PACKAGE_LIMIT) throw new PackageError("the package is too large");
        return true;
      },
    });
  } catch (error) {
    if (error instanceof PackageError) throw error;
    throw new PackageError("the zip archive cannot be read");
  }

  const prefix = `${PLUGIN_ID}/`;
  const files = new Map<string, Uint8Array>();
  for (const [path, bytes] of Object.entries(entries)) {
    if (path.endsWith("/")) continue;
    // Next to the plugin folder lies a note for people; anything else there is not expected.
    if (!path.includes("/")) continue;
    const name = path.startsWith(prefix) ? path.slice(prefix.length) : "";
    if (!FILE_NAME.test(name)) throw new PackageError(`the package holds an unexpected file: ${path}`);
    files.set(name, bytes);
  }
  for (const name of NEEDED) if (!files.has(name)) throw new PackageError(`the package has no ${name}`);

  const manifest = strFromU8(files.get("manifest.xml")!);
  if (tag(manifest, "Id") !== PLUGIN_ID) throw new PackageError("the package is another plugin");
  if (tag(manifest, "Version") !== version) throw new PackageError(`the package is version ${tag(manifest, "Version") || "?"}, not ${version}`);
  let newer: boolean;
  try {
    newer = compareVersions(version, current) > 0;
  } catch {
    newer = false;
  }
  if (!newer) throw new PackageError(`version ${version} is not newer than ${current || "?"}`);
  return files;
}

/**
 * Puts the files into the plugin's folder. All of them are written next to
 * the old ones first, which is where a full disk or a folder that may not be
 * written shows; only then do they take the old ones' places. Files of the
 * folder that the package does not have are left alone.
 */
export async function writeFiles(folder: string, files: Map<string, Uint8Array>): Promise<void> {
  const staged = (name: string) => join(folder, `${name}.new`);
  try {
    for (const [name, bytes] of files) await fs.writeFile(staged(name), bytes);
  } catch (error) {
    for (const name of files.keys()) await fs.rm(staged(name), { force: true }).catch(() => undefined);
    throw error;
  }
  for (const name of files.keys()) await fs.rename(staged(name), join(folder, name));
}
