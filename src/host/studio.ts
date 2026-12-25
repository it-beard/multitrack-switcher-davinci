/**
 * The panel inside DaVinci Resolve Studio, as a Workflow Integration plugin.
 *
 * The window itself is an ordinary sandboxed web page. Everything that needs
 * Resolve or the disk is asked of the plugin's main process (studio/main.ts)
 * through the bridge that studio/preload.ts puts on `window`.
 */

import { webCodecsDecoder } from "../audio/webcodecs.ts";
import { UPDATE_REPOSITORY } from "../config.ts";
import type { Release } from "../core/update.ts";
import { msg } from "../i18n/index.ts";
import { MARKER_COLOR } from "../resolve/markers.ts";
import { BRIDGE_NAME, type Bridge, type Failure } from "./bridge.ts";
import { baseName, type Host } from "./host.ts";

function sentence(failure: Failure): string {
  if (failure.problem === "noResolve") return msg.noResolve;
  if (failure.problem === "notImported") return msg.notImported;
  if (failure.problem === "timelineChanged") return msg.timelineChanged;
  if (failure.problem === "markersRejected") return msg.markersRejected;
  if (failure.problem === "downloadFailed") return msg.downloadFailed(Number(failure.detail));
  if (failure.problem === "notAPackage") return failure.detail ? `${msg.notAPackage.replace(/\.$/, "")}: ${failure.detail}.` : msg.notAPackage;
  return failure.detail || failure.problem;
}

/** The answer, or the failure as an error with a sentence for the user. */
function good<T extends object>(answer: T | Failure): T {
  if ("problem" in answer) throw new Error(sentence(answer));
  return answer;
}

export function studioHost(version: string): Host {
  const bridge = (window as unknown as Record<string, Bridge>)[BRIDGE_NAME];

  return {
    kind: "studio",
    version,
    about: async () => {
      const facts = good(await bridge.about());
      return `${facts.product} ${facts.version} · Electron ${facts.electron}`;
    },
    decoders: webCodecsDecoder,

    openMedia: async (path) => {
      const opened = await bridge.open(path);
      if (!opened) throw new Error(msg.fileNotFound(path));
      return {
        name: baseName(path),
        source: { size: opened.size, read: (position, length) => bridge.read(opened.handle, position, length) },
        close: () => bridge.close(opened.handle),
      };
    },

    readTimeline: async (id) => good(await bridge.timeline(id ?? null)),
    currentTimelineId: () => bridge.currentTimeline(),
    importTimeline: async (name, bytes) => good(await bridge.importTimeline(name, bytes)).name,
    addMarkers: async (id, markers) => good(await bridge.markers(id, markers, MARKER_COLOR)).count,
    releases: async () => {
      const response = await fetch(`https://api.github.com/repos/${UPDATE_REPOSITORY}/releases?per_page=20`, { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) throw new Error(msg.gitHubStatus(response.status));
      return (await response.json()) as Release[];
    },
    installUpdate: async (update) => {
      good(await bridge.update(update.downloadUrl, update.version));
    },

    saveFile: (name, bytes) => bridge.save(name, bytes),
    openExternal: (url) => void bridge.external(url),
    copyText: (text) => bridge.copy(text),
  };
}
