/**
 * Publishes the current version as a GitHub release with the plugin for
 * DaVinci Resolve Studio attached. Installed copies of the plugin find it
 * there and offer the update. The page for the free Resolve needs no release:
 * it is docs/app/, and GitHub Pages serves whatever is on `main`.
 *
 *   npm version 1.1.0 --no-git-tag-version   set the new version
 *   npm run build && npm run site:sync        the page and the website name it
 *   git commit -am "Multitrack Switcher for DaVinci Resolve 1.1.0" && git push
 *   npm run release -- --notes "What changed"
 *
 * Needs the GitHub CLI (gh), logged in with access to the repository.
 * Add --dry-run to see what would happen, --prerelease for a test release.
 *
 * Adapted from the release script of Multitrack Switcher for Premiere Pro.
 */

import { spawnSync, type SpawnSyncOptions } from "node:child_process";
import { existsSync } from "node:fs";

import { UPDATE_REPOSITORY } from "../src/config.ts";
import { root, version } from "./build.ts";
import { PACKAGE_PATH } from "./package.ts";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const dryRun = flag("dry-run");

function run(command: string, commandArgs: string[], options: SpawnSyncOptions = {}) {
  const result = spawnSync(command, commandArgs, { cwd: root, encoding: "utf8", ...options });
  if (result.error) throw new Error(`${command} could not be started: ${result.error.message}`);
  return { status: result.status, stdout: String(result.stdout ?? "") };
}

const tag = `v${version}`;

// The tests must pass, the website must name this version, and the package must be fresh.
for (const script of ["typecheck", "test", "test:browser", "package"]) {
  console.log(`> npm run ${script}`);
  const result = run("npm", ["run", "--silent", script], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (!existsSync(PACKAGE_PATH)) throw new Error(`${PACKAGE_PATH} was not built.`);

const dirty = run("git", ["status", "--porcelain"]).stdout.trim();
if (dirty) {
  console.error(`\nThere are uncommitted changes. Commit and push them first, so the release matches the code:\n${dirty}`);
  if (!dryRun) process.exit(1);
}
if (run("gh", ["release", "view", tag, "--repo", UPDATE_REPOSITORY]).status === 0) {
  console.error(`\nRelease ${tag} already exists. Raise the version first: npm version <new version> --no-git-tag-version`);
  if (!dryRun) process.exit(1);
}

// The tag must point at the code the package was built from, and GitHub must have that commit.
const commit = run("git", ["rev-parse", "HEAD"]).stdout.trim();
if (!run("git", ["branch", "-r", "--contains", commit]).stdout.trim()) {
  console.error(`\nCommit ${commit.slice(0, 7)} is not on GitHub yet. Push it first.`);
  if (!dryRun) process.exit(1);
}

const create = ["release", "create", tag, PACKAGE_PATH, "--repo", UPDATE_REPOSITORY, "--target", commit, "--title", `Multitrack Switcher for DaVinci Resolve ${version}`];
const notes = value("notes");
if (notes) create.push("--notes", notes);
else create.push("--generate-notes");
if (flag("prerelease")) create.push("--prerelease");

console.log(`\n> gh ${create.map((part) => (/\s/.test(part) ? JSON.stringify(part) : part)).join(" ")}`);
if (dryRun) {
  console.log("Dry run: nothing was published.");
} else {
  const result = run("gh", create, { stdio: "inherit" });
  process.exit(result.status ?? 1);
}
