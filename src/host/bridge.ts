/**
 * What the Resolve Studio plugin's window may ask of its main process, and
 * what comes back. Shared by both sides (src/host/studio.ts in the window,
 * studio/main.ts behind it) so that they cannot drift apart.
 */

import type { Marker } from "../resolve/markers.ts";

/** A request that could not be carried out. The window turns `problem` into a sentence in the user's language. */
export interface Failure {
  problem: "noResolve" | "notImported" | "timelineChanged" | "markersRejected" | "exportFailed" | "downloadFailed" | "notAPackage" | "other";
  detail: string;
}

export interface Bridge {
  about(): Promise<{ product: string; version: string; electron: string } | Failure>;
  /** The open timeline (or the one with this id) as a timeline file. */
  timeline(id: string | null): Promise<{ name: string; id: string; bytes: Uint8Array } | { missing: "project" | "timeline" } | Failure>;
  currentTimeline(): Promise<string | null>;
  importTimeline(name: string, bytes: Uint8Array): Promise<{ name: string } | Failure>;
  markers(id: string, markers: Marker[], color: string): Promise<{ count: number } | Failure>;
  /** Opens a file for reading; null when it is not there. */
  open(path: string): Promise<{ handle: number; size: number } | null>;
  read(handle: number, position: number, length: number): Promise<Uint8Array>;
  close(handle: number): Promise<void>;
  /** Asks where to save, and saves. Null when the user backed out. */
  save(name: string, bytes: Uint8Array): Promise<string | null>;
  external(url: string): Promise<void>;
  copy(text: string): Promise<void>;
  /** Downloads the package of a release and puts its files in the place of the running plugin's. */
  update(url: string, version: string): Promise<{ files: number } | Failure>;
}

/** The requests by name. The preload script lets these through and nothing else. */
export const CHANNELS = ["about", "timeline", "currentTimeline", "importTimeline", "markers", "open", "read", "close", "save", "external", "copy", "update"] as const satisfies ReadonlyArray<keyof Bridge>;

export const channel = (name: keyof Bridge) => `mts:${name}`;

/** The name under which the preload script hands the bridge to the window. */
export const BRIDGE_NAME = "mtsStudio";
