/**
 * Puts the plugin where DaVinci Resolve Studio looks for Workflow Integration
 * plugins, or takes it away again. For developers; a user copies the folder
 * out of the release's zip by hand.
 *
 *   node scripts/install.ts            build the plugin and copy it there
 *   node scripts/install.ts --remove   delete it from there
 *   node scripts/install.ts --where    only say where "there" is
 *
 * Resolve Studio picks the change up the next time it starts. The free
 * DaVinci Resolve has no Workflow Integrations: it never looks in this folder.
 */

import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { PLUGIN_ID } from "../src/config.ts";
import { buildStudio, STUDIO_FOLDER } from "./build.ts";

/** Resolve's folder for Workflow Integration plugins on this kind of computer, or null where Resolve has none. */
export function pluginsFolder(platform: NodeJS.Platform = process.platform, env: NodeJS.ProcessEnv = process.env): string | null {
  if (platform === "darwin") return "/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins";
  if (platform === "win32") return `${env.PROGRAMDATA ?? "C:\\ProgramData"}\\Blackmagic Design\\DaVinci Resolve\\Support\\Workflow Integration Plugins`;
  // Blackmagic's documentation: Workflow Integrations are not supported on Linux.
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = pluginsFolder();
  if (!folder) {
    console.error("DaVinci Resolve runs Workflow Integration plugins on macOS and Windows only.");
    process.exit(1);
  }
  const target = join(folder, PLUGIN_ID);
  if (process.argv.includes("--where")) {
    console.log(target);
  } else if (process.argv.includes("--remove")) {
    if (existsSync(target)) {
      rmSync(target, { recursive: true, force: true });
      console.log(`Removed ${target}`);
    } else {
      console.log(`Nothing to remove: ${target} is not there.`);
    }
  } else {
    await buildStudio();
    try {
      mkdirSync(folder, { recursive: true });
      rmSync(target, { recursive: true, force: true });
      cpSync(STUDIO_FOLDER, target, { recursive: true });
    } catch (error) {
      console.error(`Could not write to ${folder}: ${error instanceof Error ? error.message : String(error)}\nCopy ${STUDIO_FOLDER} there by hand; the folder may need an administrator.`);
      process.exit(1);
    }
    console.log(`Installed into ${target}\nRestart DaVinci Resolve Studio, then open Workspace > Workflow Integrations > Multitrack Switcher.`);
  }
}
