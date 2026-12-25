/**
 * The panel as a web page, for the free DaVinci Resolve.
 *
 * Nothing outside Resolve can talk to the free edition, so the user carries
 * the files: the timeline comes as a .drt exported from Resolve, the media
 * files are picked or dropped, and the cut goes back as a .drt to import.
 * Every file stays in the browser; nothing is sent anywhere.
 */

import { webCodecsDecoder } from "../audio/webcodecs.ts";
import { msg } from "../i18n/index.ts";
import { baseName, mediaFromFile, type Host } from "./host.ts";

export function pageHost(version: string): Host {
  /** The media files the user has handed over, by file name: a page never learns where a file lies. */
  const files = new Map<string, File>();
  const key = (path: string) => baseName(path).normalize("NFC").toLowerCase();

  return {
    kind: "page",
    version,
    about: async () => navigator.userAgent,
    decoders: webCodecsDecoder,

    openMedia: async (path) => {
      const file = files.get(key(path));
      if (!file) throw new Error(msg.fileMissing(baseName(path)));
      return mediaFromFile(file);
    },
    library: {
      add(list) {
        let added = 0;
        for (const file of list) {
          if (file.name.startsWith(".")) continue;
          if (!files.has(key(file.name))) added++;
          files.set(key(file.name), file);
        }
        return added;
      },
      has: (path) => files.has(key(path)),
    },

    saveFile: async (name, bytes) => {
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/octet-stream" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return name;
    },
    openExternal: (url) => void window.open(url, "_blank", "noopener"),
    copyText: (text) => navigator.clipboard.writeText(text),
  };
}
