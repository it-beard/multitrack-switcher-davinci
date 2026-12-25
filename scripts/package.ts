/**
 * Packs the plugin for DaVinci Resolve Studio into the zip that a release
 * carries: one folder to copy, and a note that says where to.
 *
 *   node scripts/package.ts               builds, then writes release/multitrack-switcher-resolve-studio-<version>.zip
 *   node scripts/package.ts --out <file>  writes the package somewhere else
 *
 * The name matters: the plugin recognises its own updates by it (PACKAGE in
 * src/core/update.ts), and so does the download button of the website.
 */

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { zipSync } from "fflate";

import { PLUGIN_ID } from "../src/config.ts";
import { buildStudio, root, STUDIO_FOLDER, version } from "./build.ts";

export const packageName = (of: string = version) => `multitrack-switcher-resolve-studio-${of}.zip`;
export const PACKAGE_PATH = join(root, "release", packageName());

/** What a person who has just unzipped the package needs to know. */
export const INSTALL_NOTE = `Multitrack Switcher ${version} for DaVinci Resolve Studio

1. Move the folder "${PLUGIN_ID}" (it is next to this file) into Resolve's folder
   for Workflow Integration plugins. Create that folder if it is not there yet.

   macOS:    /Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/
   Windows:  %PROGRAMDATA%\\Blackmagic Design\\DaVinci Resolve\\Support\\Workflow Integration Plugins\\

2. Restart DaVinci Resolve Studio.

3. Choose Workspace > Workflow Integrations > Multitrack Switcher.

To update, press "Install update" in the banner the plugin shows when a new
version is out, or replace the folder with the one of the new version. To
remove the plugin, delete the folder.

Workflow Integrations exist only in DaVinci Resolve Studio. For the free
DaVinci Resolve there is nothing to install: open
https://it-beard.github.io/multitrack-switcher-davinci/app/

The guide: https://github.com/it-beard/multitrack-switcher-davinci#readme
`;

/** Every file of the built plugin, under the plugin's folder, plus the note. */
export function packageFiles(folder: string = STUDIO_FOLDER): Record<string, Uint8Array> {
  const files: Record<string, Uint8Array> = {};
  const collect = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) collect(path);
      else files[`${PLUGIN_ID}/${relative(folder, path).split(sep).join("/")}`] = new Uint8Array(readFileSync(path));
    }
  };
  collect(folder);
  for (const required of ["manifest.xml", "main.js", "preload.js", "index.html", "index.js", "styles.css", "package.json"]) {
    if (!files[`${PLUGIN_ID}/${required}`]) throw new Error(`${required} is missing from ${folder}. Run the build first.`);
  }
  files["INSTALL.txt"] = new TextEncoder().encode(INSTALL_NOTE);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildStudio();
  const files = packageFiles();
  const outAt = process.argv.indexOf("--out");
  const out = outAt >= 0 ? process.argv[outAt + 1] : PACKAGE_PATH;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, zipSync(files, { level: 9 }));
  console.log(`Packed ${Object.keys(files).length} files into ${out}`);
}
