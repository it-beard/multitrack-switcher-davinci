/**
 * The main process of the Resolve Studio plugin.
 *
 * Resolve Studio starts a Workflow Integration plugin as a small Electron
 * application. This file is that application: it opens the window with the
 * panel in it and does, on the panel's request, the things a web page may
 * not do: talk to Resolve, read and write files, and install an update of
 * the plugin (install.ts).
 *
 * Resolve is reached through Blackmagic's own `WorkflowIntegration.node`.
 * That file is theirs and is not shipped with the plugin: it is taken from
 * the Resolve installation, where it lies next to Blackmagic's sample plugin.
 */

import { app, BrowserWindow, clipboard, dialog, ipcMain, shell } from "electron";
import { existsSync, promises as fs, type promises } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { PLUGIN_ID } from "../src/config.ts";
import { channel, type Bridge, type Failure } from "../src/host/bridge.ts";
import { download, DownloadError, installedVersion, isOwnDownload, PackageError, packageFiles, writeFiles } from "./install.ts";

/* ------------------------------ Resolve ------------------------------ */

/** Resolve's scripting objects: every method may answer later, so every call is awaited. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Scripted = any;

interface Integration {
  Initialize(pluginId: string): Promise<boolean> | boolean;
  GetResolve(): Promise<Scripted> | Scripted;
  CleanUp(): Promise<boolean> | boolean;
}

/** Where Blackmagic's sample plugin, and with it WorkflowIntegration.node, lies in a Resolve installation. */
function integrationPaths(): string[] {
  const sample = ["Developer", "Workflow Integrations", "Examples", "SamplePlugin", "WorkflowIntegration.node"];
  const paths = [join(__dirname, "WorkflowIntegration.node")];
  if (process.platform === "darwin") paths.push(join("/Library/Application Support/Blackmagic Design/DaVinci Resolve", ...sample));
  if (process.platform === "win32") paths.push(join(process.env.PROGRAMDATA ?? "C:\\ProgramData", "Blackmagic Design", "DaVinci Resolve", "Support", ...sample));
  return paths;
}

let integration: Integration | null = null;
let resolveObject: Scripted = null;

class Trouble extends Error {
  readonly problem: Failure["problem"];
  constructor(problem: Failure["problem"], detail = "") {
    super(detail || problem);
    this.problem = problem;
  }
}

async function resolve(): Promise<Scripted> {
  if (resolveObject) return resolveObject;
  if (!integration) {
    // A stand-in for tests; never set inside Resolve.
    const path = process.env.MTS_INTEGRATION ?? integrationPaths().find((candidate) => existsSync(candidate));
    if (!path) throw new Trouble("noResolve", "WorkflowIntegration.node was not found");
    integration = require(path) as Integration;
  }
  if (!(await integration.Initialize(PLUGIN_ID))) throw new Trouble("noResolve", "Initialize failed");
  resolveObject = await integration.GetResolve();
  if (!resolveObject) throw new Trouble("noResolve", "GetResolve failed");
  return resolveObject;
}

async function currentProject(): Promise<Scripted | null> {
  const manager = await (await resolve()).GetProjectManager();
  return manager ? ((await manager.GetCurrentProject()) ?? null) : null;
}

async function timelines(project: Scripted): Promise<Scripted[]> {
  const count = Number(await project.GetTimelineCount()) || 0;
  const all: Scripted[] = [];
  for (let i = 1; i <= count; i++) {
    const timeline = await project.GetTimelineByIndex(i);
    if (timeline) all.push(timeline);
  }
  return all;
}

async function timelineById(project: Scripted, id: string): Promise<Scripted | null> {
  for (const timeline of await timelines(project)) if ((await timeline.GetUniqueId()) === id) return timeline;
  return null;
}

/** One of Resolve's named numbers, or the value it has in Resolve 21 where the name is not there to ask. */
async function constant(name: string, fallback: number): Promise<number> {
  try {
    const value = await (await resolve())[name];
    return typeof value === "number" ? value : fallback;
  } catch {
    return fallback;
  }
}

const scratch = () => fs.mkdtemp(join(tmpdir(), "multitrack-switcher-"));

/* ------------------------------ the requests ------------------------------ */

const handles = new Map<number, promises.FileHandle>();
let nextHandle = 1;
let window: BrowserWindow | null = null;

const requests: Bridge = {
  async about() {
    const api = await resolve();
    return { product: String(await api.GetProductName()), version: String(await api.GetVersionString()), electron: process.versions.electron ?? "" };
  },

  async timeline(id) {
    const project = await currentProject();
    if (!project) return { missing: "project" };
    const timeline = id ? await timelineById(project, id) : await project.GetCurrentTimeline();
    if (!timeline) return { missing: "timeline" };
    const folder = await scratch();
    try {
      const path = join(folder, "timeline.drt");
      const written = await timeline.Export(path, await constant("EXPORT_DRT", 1), await constant("EXPORT_NONE", -1));
      if (!written || !existsSync(path)) throw new Trouble("exportFailed", "Resolve did not export the timeline.");
      return { name: String(await timeline.GetName()), id: String(await timeline.GetUniqueId()), bytes: new Uint8Array(await fs.readFile(path)) };
    } finally {
      await fs.rm(folder, { recursive: true, force: true });
    }
  },

  async currentTimeline() {
    try {
      const timeline = await (await currentProject())?.GetCurrentTimeline();
      return timeline ? String(await timeline.GetUniqueId()) : null;
    } catch {
      return null;
    }
  },

  async importTimeline(name, bytes) {
    const project = await currentProject();
    if (!project) throw new Trouble("notImported");
    // Resolve names an imported timeline after its file, so the file gets a name that is still free.
    const taken = new Set<string>();
    for (const timeline of await timelines(project)) taken.add(String(await timeline.GetName()));
    let unique = name;
    for (let n = 2; taken.has(unique); n++) unique = `${name} ${n}`;

    const folder = await scratch();
    try {
      const path = join(folder, `${unique}.drt`);
      await fs.writeFile(path, bytes);
      const timeline = await (await project.GetMediaPool()).ImportTimelineFromFile(path, {});
      if (!timeline) throw new Trouble("notImported");
      await project.SetCurrentTimeline(timeline);
      return { name: String(await timeline.GetName()) };
    } finally {
      await fs.rm(folder, { recursive: true, force: true });
    }
  },

  async markers(id, markers, color) {
    const project = await currentProject();
    const timeline = project ? await timelineById(project, id) : null;
    if (!timeline) throw new Trouble("timelineChanged");
    let count = 0;
    for (const marker of markers) if (await timeline.AddMarker(marker.frame, color, marker.name, marker.note, 1, "")) count++;
    if (count === 0 && markers.length > 0) throw new Trouble("markersRejected");
    return { count };
  },

  async open(path) {
    try {
      const handle = await fs.open(path, "r");
      const id = nextHandle++;
      handles.set(id, handle);
      return { handle: id, size: (await handle.stat()).size };
    } catch {
      return null;
    }
  },

  async read(id, position, length) {
    const handle = handles.get(id);
    if (!handle) throw new Error("The file is not open.");
    const buffer = new Uint8Array(Math.max(0, Math.min(length, 256 << 20)));
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);
    return buffer.subarray(0, bytesRead);
  },

  async close(id) {
    const handle = handles.get(id);
    handles.delete(id);
    await handle?.close();
  },

  async save(name, bytes) {
    // For tests, which cannot press a button in a dialog; never set inside Resolve.
    if (process.env.MTS_SAVE_FOLDER) {
      await fs.writeFile(join(process.env.MTS_SAVE_FOLDER, name), bytes);
      return name;
    }
    const options = { defaultPath: join(app.getPath("downloads"), name) };
    const answer = window ? await dialog.showSaveDialog(window, options) : await dialog.showSaveDialog(options);
    if (answer.canceled || !answer.filePath) return null;
    await fs.writeFile(answer.filePath, bytes);
    return basename(answer.filePath);
  },

  async external(url) {
    // The panel only ever links to its own releases.
    if (/^https:\/\/github\.com\//.test(url)) await shell.openExternal(url);
  },

  async copy(text) {
    clipboard.writeText(text);
  },

  async update(url, version) {
    try {
      let bytes: Uint8Array;
      if (process.env.MTS_UPDATE_FILE) {
        // For tests, which have no release to download from; never set inside Resolve.
        bytes = new Uint8Array(await fs.readFile(process.env.MTS_UPDATE_FILE));
      } else {
        if (!isOwnDownload(url)) throw new PackageError("the address is not a release of this plugin");
        bytes = await download(url);
      }
      // The folder this file runs from is the plugin's folder.
      const files = packageFiles(bytes, version, await installedVersion(__dirname));
      await writeFiles(__dirname, files);
      return { files: files.size };
    } catch (error) {
      if (error instanceof DownloadError) throw new Trouble("downloadFailed", String(error.status));
      if (error instanceof PackageError) throw new Trouble("notAPackage", error.message);
      throw error;
    }
  },
};

/** Problems travel back as values: an error thrown across to the window would lose everything but its text. */
function failure(error: unknown): Failure {
  if (error instanceof Trouble) return { problem: error.problem, detail: error.message };
  return { problem: "other", detail: error instanceof Error ? error.message : String(error) };
}

const ANSWERS_WITH_FAILURE: Array<keyof Bridge> = ["about", "timeline", "importTimeline", "markers", "update"];

function register(): void {
  for (const name of Object.keys(requests) as Array<keyof Bridge>) {
    const handler = requests[name] as (...args: unknown[]) => Promise<unknown>;
    ipcMain.handle(channel(name), async (_event, ...args) => {
      if (!ANSWERS_WITH_FAILURE.includes(name)) return handler(...args);
      try {
        return await handler(...args);
      } catch (error) {
        return failure(error);
      }
    });
  }
}

/* ------------------------------ the window ------------------------------ */

function createWindow(): void {
  window = new BrowserWindow({
    width: 480,
    height: 900,
    minWidth: 380,
    minHeight: 420,
    useContentSize: true,
    title: "Multitrack Switcher",
    backgroundColor: "#1c1c21",
    webPreferences: { preload: join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  window.setMenuBarVisibility(false);
  // The window shows the panel and nothing else, ever.
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.on("close", () => app.quit());
  void window.loadFile(join(__dirname, "index.html"));
}

app.whenReady().then(() => {
  register();
  createWindow();
});

app.on("window-all-closed", () => app.quit());

app.on("will-quit", () => {
  for (const handle of handles.values()) void handle.close().catch(() => undefined);
  try {
    void integration?.CleanUp();
  } catch {
    // Resolve is already gone.
  }
});
