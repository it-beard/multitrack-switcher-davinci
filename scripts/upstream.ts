/**
 * The files this repository takes from Multitrack Switcher for Premiere Pro.
 *
 * upstream.json lists them and records the commit they were taken at. The
 * Premiere repository is only read, through `git show` and `git diff`:
 * nothing is ever written to it.
 *
 *   node scripts/upstream.ts                 checks that the unchanged files still match that commit,
 *                                            and names the files that have moved on in the Premiere repository
 *   node scripts/upstream.ts --take          copies the unchanged files from the commit the Premiere
 *                                            repository is at, and records that commit
 *   node scripts/upstream.ts --take <commit> the same, from the given commit
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface Upstream {
  repository: string;
  /** Where the Premiere repository is cloned, relative to this one. */
  folder: string;
  commit: string;
  version: string;
  /** Path here: path there. Byte for byte the same file. */
  unchanged: Record<string, string>;
  /** Files that started as a copy and were changed here by hand. */
  adapted: Record<string, { from: string; change: string }>;
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const recordPath = join(root, "upstream.json");
const record = JSON.parse(readFileSync(recordPath, "utf8")) as Upstream;
const repo = resolve(root, record.folder);

if (!existsSync(join(repo, ".git"))) {
  console.error(`The Premiere repository is not at ${repo}. Clone ${record.repository} there.`);
  process.exit(2);
}

const git = (...args: string[]): Buffer => execFileSync("git", ["-C", repo, ...args], { maxBuffer: 64 << 20 });
const fileAt = (commit: string, path: string): Buffer => git("show", `${commit}:${path}`);
const short = (commit: string) => commit.slice(0, 7);

/** The paths, out of `paths`, that differ between two commits of the Premiere repository. */
function changedBetween(from: string, to: string, paths: string[]): Set<string> {
  if (from === to || paths.length === 0) return new Set();
  return new Set(git("diff", "--name-only", from, to, "--", ...paths).toString().split("\n").filter(Boolean));
}

const adaptedSources = Object.values(record.adapted).map((entry) => entry.from);
const head = git("rev-parse", "HEAD").toString().trim();

const take = process.argv.indexOf("--take");
if (take >= 0) {
  const from = record.commit;
  const to = git("rev-parse", process.argv[take + 1] ?? "HEAD").toString().trim();
  for (const [here, there] of Object.entries(record.unchanged)) {
    mkdirSync(dirname(join(root, here)), { recursive: true });
    writeFileSync(join(root, here), fileAt(to, there));
  }
  record.commit = to;
  record.version = (JSON.parse(fileAt(to, "extension/package.json").toString()) as { version: string }).version;
  writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`);
  console.log(`Took ${Object.keys(record.unchanged).length} files from ${short(to)} (version ${record.version}).`);

  const stale = changedBetween(from, to, adaptedSources);
  for (const [here, entry] of Object.entries(record.adapted)) {
    if (stale.has(entry.from)) console.log(`Bring over by hand: ${here} (from ${entry.from}). ${entry.change}`);
  }
} else {
  const different = Object.entries(record.unchanged).filter(([here, there]) => {
    const path = join(root, here);
    return !existsSync(path) || !readFileSync(path).equals(fileAt(record.commit, there));
  });
  for (const [here, there] of different) console.error(`Differs from ${short(record.commit)}: ${here} (${there})`);

  const moved = changedBetween(record.commit, head, [...Object.values(record.unchanged), ...adaptedSources]);
  for (const path of moved) console.log(`Changed in the Premiere repository since ${short(record.commit)}: ${path}`);

  const count = Object.keys(record.unchanged).length;
  if (different.length === 0) console.log(`${count} files match ${short(record.commit)} (version ${record.version}).`);
  if (moved.size > 0) console.log(`Run "npm run upstream -- --take" to take the files as they are at ${short(head)}.`);
  process.exitCode = different.length > 0 ? 1 : 0;
}
