/**
 * What the panel needs from its surroundings.
 *
 * The same panel runs in two places. As a web page, for the free DaVinci
 * Resolve, it is handed the timeline file and the media files by the user and
 * gives a file back. As a Workflow Integration plugin inside Resolve Studio
 * it asks Resolve for the timeline, reads the media from the disk and puts
 * the cut timeline into the project itself.
 */

import type { DecoderFactory } from "../audio/meter.ts";
import type { MediaFile, OpenMedia } from "../audio/measure.ts";
import type { Release, UpdateInfo } from "../core/update.ts";
import type { Marker } from "../resolve/markers.ts";

/** A timeline, exported as a Resolve timeline file (.drt). */
export interface TimelineFile {
  /** The timeline's name in Resolve. */
  name: string;
  bytes: Uint8Array;
  /** The id of the timeline in the open project. */
  id: string;
}

/** Why Resolve has no timeline to give. */
export type NoTimeline = { missing: "project" | "timeline" };

export interface Host {
  kind: "page" | "studio";
  /** The version of the panel. */
  version: string;
  /** One line about the surroundings, for the log. */
  about(): Promise<string>;
  /** Decoders for compressed sound (AAC), or null where there are none. */
  decoders: DecoderFactory | null;

  /** Opens a media file by the path the timeline has for it. Throws a sentence for the user when it cannot. */
  openMedia: OpenMedia;
  /** Page: the files the user has handed over. */
  library?: {
    /** Takes the files in; returns how many are new. */
    add(files: File[]): number;
    has(path: string): boolean;
  };

  /** Studio: the timeline that is open in Resolve, or the one with this id, wherever it is in the project. */
  readTimeline?(id?: string): Promise<TimelineFile | NoTimeline>;
  /** Studio: the id of the timeline that is open in Resolve, or null. Cheap. */
  currentTimelineId?(): Promise<string | null>;
  /** Studio: imports a timeline file as a new timeline and opens it. Returns the name it got. */
  importTimeline?(name: string, bytes: Uint8Array): Promise<string>;
  /** Studio: adds markers to the timeline with this id. Returns how many were added. */
  addMarkers?(timelineId: string, markers: Marker[]): Promise<number>;
  /** Studio: the releases of the plugin. */
  releases?(): Promise<Release[]>;
  /** Studio: downloads this update and installs it over the running plugin. Throws a sentence for the user when it cannot. */
  installUpdate?(update: UpdateInfo): Promise<void>;

  /** Gives a file to the user. Returns the name it was saved under, or null when the user backed out. */
  saveFile(name: string, bytes: Uint8Array): Promise<string | null>;
  openExternal(url: string): void;
  copyText(text: string): Promise<void>;
}

/** A file the user picked, as something whose sound can be measured. */
export function mediaFromFile(file: File): MediaFile {
  return {
    name: file.name,
    source: {
      size: file.size,
      read: async (position, length) => new Uint8Array(await file.slice(position, position + length).arrayBuffer()),
    },
  };
}

/** The last part of a path, whichever way its slashes lean. */
export const baseName = (path: string): string => path.split(/[\\/]/).pop() ?? path;
