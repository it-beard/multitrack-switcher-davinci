/**
 * From a timeline file to a cut one: what the panel does between its
 * buttons, without the buttons. Nothing here touches the page or Resolve, so
 * all of it can be tested.
 */

import type { ClipSound } from "../audio/measure.ts";
import { detectActivity } from "../core/activity.ts";
import { planFromActivity, type CutPlan } from "../core/plan.ts";
import type { Envelope, SpeakerActivity } from "../core/types.ts";
import { msg } from "../i18n/index.ts";
import { clipChannels, cutMulticam, cutTracks, type Drt, type DrtClip, type DrtSequence, type DrtTrack } from "../resolve/drt.ts";
import { shotMarkers, type Marker } from "../resolve/markers.ts";
import { cameraDefs, defaultMapping, micId, sanitizeMapping, sliceEnvelope, type Mapping, type TrackLike } from "./layout.ts";
import { toDetection, toDirector, type Settings } from "./settings.ts";

export type Mode = "multicam" | "tracks";

/** A multicam clip lying on the timeline. */
export interface MulticamClip {
  clip: DrtClip;
  /** The video track it lies on. */
  trackIndex: number;
  /** The sequence inside it: one video track per angle. */
  inside: DrtSequence;
}

export interface Source {
  drt: Drt;
  /** The timeline's name. */
  name: string;
  /** Resolve Studio: the id of the timeline in the open project. */
  timelineId: string | null;
  multicam: MulticamClip[];
  mode: Mode;
  clipIndex: number;
  /** The sequence whose tracks are the cameras and the microphones. */
  layout: DrtSequence;
  video: TrackLike[];
  audio: TrackLike[];
  mapping: Mapping;
}

/** "V1", "A2 · Guest" or, for a track nobody named, "A2 · guest.wav". */
function trackLabel(track: DrtTrack): string {
  const short = `${track.kind === "video" ? "V" : "A"}${track.index + 1}`;
  const named = track.name.trim() || track.clips.find((clip) => clip.name)?.name || "";
  return named ? `${short} · ${named}` : short;
}

const isMedia = (clip: DrtClip, kind: "video" | "audio") => clip.element === (kind === "video" ? "Sm2TiVideoClip" : "Sm2TiAudioClip");

const describe = (tracks: DrtTrack[]): TrackLike[] =>
  tracks.map((track) => ({ index: track.index, label: trackLabel(track), clips: track.clips.filter((clip) => isMedia(clip, track.kind)).length }));

export function findMulticamClips(drt: Drt): MulticamClip[] {
  const found: MulticamClip[] = [];
  for (const track of drt.timeline.video) {
    for (const clip of track.clips) {
      if (clip.angle === null) continue;
      const inside = drt.sequences.get(drt.media.get(clip.mediaId)?.sequenceId ?? "");
      if (inside) found.push({ clip, trackIndex: track.index, inside });
    }
  }
  return found.sort((a, b) => a.clip.start - b.clip.start || a.trackIndex - b.trackIndex);
}

export type StoredMapping = (layoutId: string) => unknown;

/**
 * The timeline as the panel shows it. `mode` and `clipIndex` are wishes: a
 * timeline without multicam clips is cut by its tracks whatever was asked.
 */
export function openSource(drt: Drt, name: string, timelineId: string | null, stored: StoredMapping, mode?: Mode, clipIndex = 0): Source {
  const multicam = findMulticamClips(drt);
  const chosen: Mode = multicam.length === 0 ? "tracks" : (mode ?? "multicam");
  const index = Math.min(Math.max(0, clipIndex), Math.max(0, multicam.length - 1));
  const layout = chosen === "multicam" ? multicam[index].inside : drt.timeline;
  const video = describe(layout.video);
  const audio = describe(layout.audio);
  const mapping = sanitizeMapping(stored(layout.id), video, audio) ?? defaultMapping(video, audio);
  return { drt, name, timelineId, multicam, mode: chosen, clipIndex: index, layout, video, audio, mapping };
}

export const currentClip = (source: Source): MulticamClip | null => (source.mode === "multicam" ? (source.multicam[source.clipIndex] ?? null) : null);

/** The stretch of the layout sequence that is being cut, and its frame grid. */
export function analysisWindow(source: Source): { startSec: number; totalFrames: number; framesPerSecond: number } {
  const framesPerSecond = source.drt.timeline.framesPerSecond;
  const multicam = currentClip(source);
  if (multicam) return { startSec: multicam.clip.sourceIn / framesPerSecond, totalFrames: multicam.clip.end - multicam.clip.start, framesPerSecond };
  return { startSec: 0, totalFrames: source.drt.timeline.totalFrames, framesPerSecond };
}

/**
 * The sound of one audio track of the layout, clip by clip. Clips that are
 * switched off are silence. A clip that is not a media file (a compound clip,
 * say) cannot be measured, and the track is refused with a sentence that says so.
 */
export function trackSounds(source: Source, audioIndex: number): ClipSound[] {
  const track = source.layout.audio[audioIndex];
  if (!track) return [];
  const perSecond = source.layout.framesPerSecond;
  const sounds: ClipSound[] = [];
  for (const clip of track.clips) {
    if (!clip.enabled || !isMedia(clip, "audio")) continue;
    if (!clip.mediaPath) throw new Error(msg.trackWithoutFiles(source.audio[audioIndex]?.label ?? `A${audioIndex + 1}`));
    sounds.push({
      startSec: clip.start / perSecond,
      durationSec: (clip.end - clip.start) / perSecond,
      sourceInSec: clip.sourceIn / perSecond,
      path: clip.mediaPath,
      channels: clipChannels(source.drt, clip),
    });
  }
  return sounds;
}

/** The length of the layout sequence in seconds: what a microphone is measured over. */
export const layoutSeconds = (source: Source): number => source.layout.totalFrames / source.layout.framesPerSecond;

/** The media files the ticked microphones play, each path once. `skip` names the tracks measured from a WAV instead. */
export function neededFiles(source: Source, skip: (audioIndex: number) => boolean = () => false): string[] {
  const paths = new Set<string>();
  for (const mic of source.mapping.mics) {
    if (skip(mic)) continue;
    for (const clip of source.layout.audio[mic]?.clips ?? []) {
      if (clip.enabled && isMedia(clip, "audio") && clip.mediaPath) paths.add(clip.mediaPath);
    }
  }
  return [...paths];
}

/** Who speaks when, from the measured microphones (one envelope per ticked microphone, over the whole layout). */
export function detect(source: Source, envelopes: Map<number, Envelope>, settings: Settings): SpeakerActivity[] {
  const window = analysisWindow(source);
  const durationSec = window.totalFrames / window.framesPerSecond;
  return detectActivity(
    source.mapping.mics.map((mic) => ({ id: micId(mic), envelope: sliceEnvelope(envelopes.get(mic)!, window.startSec, durationSec) })),
    toDetection(settings),
  );
}

export function planFor(source: Source, activity: SpeakerActivity[], settings: Settings): CutPlan {
  const window = analysisWindow(source);
  return planFromActivity(activity, {
    cameras: cameraDefs(source.mapping),
    director: toDirector(settings),
    framesPerSecond: window.framesPerSecond,
    totalFrames: window.totalFrames,
  });
}

const trackOfCamera = (camera: string) => Number(camera.slice(1));

export interface CutResult {
  /** The cut timeline file. */
  bytes: Uint8Array;
  multicam: boolean;
  /** Tracks: places where a clip was cut, and pieces switched. */
  cuts: number;
  switched: number;
  /** Multicam: the pieces the clip was cut into. */
  pieces: number;
}

/** Applies the plan to the timeline file. */
export function cutSource(source: Source, plan: CutPlan, settings: Settings): CutResult {
  const cameras = cameraDefs(source.mapping);
  const multicam = currentClip(source);
  if (multicam) {
    const angleOf = new Map<string, string>();
    for (const camera of cameras) {
      const track = multicam.inside.video[trackOfCamera(camera.id)];
      const label = source.video[trackOfCamera(camera.id)]?.label ?? camera.id;
      if (!track?.angle) throw new Error(msg.noAngle(label));
      angleOf.set(camera.id, track.angle);
    }
    const result = cutMulticam(source.drt, { clipId: multicam.clip.id, shots: plan.shots, angleOf });
    return { bytes: result.bytes, multicam: true, cuts: 0, switched: 0, pieces: result.pieces };
  }
  const trackOf = new Map(cameras.map((camera) => [camera.id, trackOfCamera(camera.id)]));
  const result = cutTracks(source.drt, { shots: plan.shots, trackOf, offScreen: settings.offScreen });
  return { bytes: result.bytes, multicam: false, cuts: result.cuts, switched: result.switched, pieces: 0 };
}

/** One marker per shot, on the frames of the timeline. */
export function planMarkers(source: Source, plan: CutPlan): Marker[] {
  const labels = new Map(cameraDefs(source.mapping).map((camera) => [camera.id, source.video[trackOfCamera(camera.id)]?.label ?? camera.id]));
  return shotMarkers(plan.shots, currentClip(source)?.clip.start ?? 0, labels, plan.framesPerSecond);
}

/** A name that every file system takes. */
export const fileName = (name: string): string => name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim() || "timeline";

/** What the new timeline is called. Resolve names an imported timeline after its file. */
export const cutName = (source: Source): string => `${fileName(source.name)} - ${source.mode === "multicam" ? "multicam cut" : "cut"}`;

/**
 * Whether a fresh copy of the timeline can take a plan made for an older
 * one: the same length, the same tracks, the multicam clip where it was.
 * Ids are not compared: nothing promises that Resolve keeps them from one
 * export to the next.
 */
export function sameShape(before: Source, after: Source): boolean {
  if (before.mode !== after.mode || before.clipIndex !== after.clipIndex) return false;
  const a = before.drt.timeline;
  const b = after.drt.timeline;
  if (a.totalFrames !== b.totalFrames || a.framesPerSecond !== b.framesPerSecond) return false;
  if (before.layout.video.length !== after.layout.video.length || before.layout.audio.length !== after.layout.audio.length) return false;
  const was = currentClip(before);
  const now = currentClip(after);
  if (!was !== !now) return false;
  return !was || !now || (was.trackIndex === now.trackIndex && was.clip.start === now.clip.start && was.clip.end === now.clip.end && was.clip.sourceIn === now.clip.sourceIn);
}
