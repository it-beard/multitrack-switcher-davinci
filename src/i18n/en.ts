/**
 * Every sentence the panel can show, in English.
 *
 * This is the original. The other languages (be.ts, pl.ts) are typed against
 * it, so a sentence that is added here does not compile until it is
 * translated. A sentence with a number or a name in it is a function, which
 * lets each language put the words in its own order and pick its own plural.
 *
 * Adapted from the Premiere panel: the same sentences where the panels do the
 * same thing, Resolve's words where they differ (a timeline, not a sequence).
 */

import type { ShotReason } from "../core/types.ts";

export const en = {
  /* ------------------------- the fixed labels of the panel ------------------------- */

  guide: "Help",
  updates: "Updates",
  updatesTitle: "Check for updates",
  installUpdate: "Install update",
  whatIsNew: "What is new",

  timeline: "Timeline",
  refresh: "Refresh",
  refreshTitle: "Read the open timeline again",
  chooseTimeline: "Choose timeline file…",
  openTimeline: "Open a timeline and press Refresh.",
  dropTimeline: "In Resolve choose File > Export > Timeline…, pick the type “DaVinci Resolve Timeline Files (*.drt)”, and drop the file here.",
  cutWhat: "Cut",
  multicamClip: "Multicam clip",

  media: "Media files",
  mediaHint: "The microphones are measured in your own files, on this computer. Nothing is uploaded.",
  addFiles: "Add files…",
  addFolder: "Add folder…",

  microphones: "Microphones",
  microphonesHint: "Tick every audio track that carries one person's microphone.",
  cameras: "Cameras",
  camerasHint: "Say who is in each camera's picture.",

  style: "Style",
  pace: "Pace",
  paces: { calm: "Calm", balanced: "Balanced", lively: "Lively", custom: "Custom" },
  cutaways: "Cutaways",
  cutawaySources: { off: "Off", mixed: "Other speaker and wide shot", listener: "Other speaker", wide: "Wide shot" },
  fineTuning: "Fine tuning",
  minShot: "Shortest shot",
  minTalk: "Ignore remarks shorter than",
  cutLead: "Cut ahead of the first word",
  overlapMin: "Wide shot when people talk over each other for",
  maxShot: "Cutaway when a shot is longer than",
  cutawayLength: "Cutaway length",
  sensitivity: "Speech sensitivity",
  bleedMargin: "Microphone bleed rejection",
  unitSeconds: "s",
  unitMilliseconds: "ms",
  unitSecondsOrNever: "s (0 = never)",
  unitDecibelsOrAutomatic: "dB (0 = automatic)",
  unitDecibels: "dB",
  resetSettings: "Reset to defaults",

  analyze: "Analyze",
  cancel: "Cancel",
  remeasure: "Measure audio again",
  remeasureTitle: "Read and measure the audio again",

  plan: "Plan",
  result: "Result",
  outputs: { import: "New timeline in this project", file: "Timeline file (.drt)" },
  offScreen: "Unused angles",
  offScreenChoices: { disable: "Disable", delete: "Delete" },
  cutIt: "Cut it",
  markersOnly: "Markers only",

  log: "Log",
  copy: "Copy",

  /* ------------------------------- numbers and units ------------------------------- */

  /** A number with decimals, as this language writes it. */
  decimal: (value: number | string) => String(value),

  /* --------------------------------- the timeline --------------------------------- */

  noTimeline: "No timeline is open. Open one in Resolve and press Refresh.",
  noTimelineLog: "No timeline is open.",
  noProject: "No project is open.",
  noResolve: "Resolve does not answer. Close this window and open it again from Workspace > Workflow Integrations.",
  readingTimeline: "Reading the timeline…",
  timelineInfo: (name: string, framesPerSecond: string, length: string) => `${name} · ${framesPerSecond} fps · ${length}`,
  timelineLog: (name: string, framesPerSecond: string, video: number, audio: number, multicam: number) =>
    `Timeline "${name}": ${framesPerSecond} fps, ${video} video / ${audio} audio tracks, ${multicam} multicam clip(s).`,
  modeTracks: "The camera tracks of this timeline",
  modeMulticam: "A multicam clip",
  hintMulticam: "Switches the angle of the multicam clip, shot by shot. The result is a new timeline; this one stays as it is.",
  hintTracks: "Cuts the camera tracks of this timeline and switches off whatever is not on screen. The result is a new timeline; this one stays as it is.",
  needDrt: (extension: string) =>
    `A ${extension} file cannot carry the cut back into Resolve. Export the timeline again and pick the type “DaVinci Resolve Timeline Files (*.drt)”.`,

  /* ----------------------------------- media files ----------------------------------- */

  mediaFound: "here",
  mediaMissing: "missing",
  mediaNeeded: (count: number) => `${count} file(s) with microphones are missing. Add them, or the folder they are in.`,
  mediaAllFound: "All files with microphones are here.",
  mediaAdded: (count: number) => `Added ${count} file(s).`,

  /* ---------------------------- microphones and cameras ---------------------------- */

  useWav: "Use WAV…",
  useTrack: "Use track",
  useWavTitle: "Measure a WAV file of this speaker instead of the track",
  noAudioClips: "This timeline has no audio clips.",
  noVideoClips: "This timeline has no video clips.",
  speakerOn: (track: string) => `Speaker on ${track}`,
  wideShotEveryone: "Wide shot (everyone)",
  notACamera: "Not a camera",
  needMicrophone: "Tick at least one microphone track.",
  needTwoCameras: "At least two cameras are needed to have something to cut between.",
  needSpeakerCamera: "Assign at least one camera to a speaker.",
  noMicrophoneHasCamera: "None of the microphones has a camera.",

  /* ------------------------------------ the plan ------------------------------------ */

  planReady: (cuts: number) => `Plan ready: ${cuts} cuts. Adjust the style if you like, then press “Cut it”.`,
  stats: (cuts: number, averageShotSec: number, longestShotSec: number) => `${cuts} cuts · average shot ${averageShotSec.toFixed(1)} s · longest ${longestShotSec.toFixed(0)} s`,
  cameraLane: (percent: number, shots: number) => `${percent} % · ${shots} shots`,
  speakerLane: (percent: number) => `speaks ${percent} %`,
  noSpeech: (tracks: string) => `No speech found on ${tracks}. Check that the right tracks are ticked, or raise the speech sensitivity under Fine tuning.`,
  applyHintImport: "The cut arrives as a new timeline next to this one. Nothing in your timeline changes.",
  applyHintFile: "You get a timeline file. In Resolve choose File > Import > Timeline… and pick it: the cut arrives as a new timeline, and yours stays as it is.",

  /* ---------------------------------- measuring ---------------------------------- */

  stepOf: (words: string, step: number, steps: number) => `${words} (${step} of ${steps})`,
  listening: (what: string) => `Listening to ${what}…`,
  cancelling: "Cancelling…",
  cancelled: "Cancelled.",
  unequalResolution: "All microphones must be measured with the same time resolution.",
  fileMissing: (file: string) => `${file} is not here. Add the file under “Media files”, or press “Use WAV…” for this microphone.`,
  fileNotFound: (path: string) => `Cannot open ${path}. Relink the media in Resolve, or press “Use WAV…” for this microphone.`,
  noSoundInFile: (file: string) => `${file} has no sound in it.`,
  soundNotReadable: (file: string, codec: string) => `The sound of ${file} is ${codec}, which cannot be read here. Press “Use WAV…” for this microphone and pick a WAV of it.`,
  fileTypeUnknown: (file: string) => `The sound of ${file} cannot be read here: only WAV, MOV, MP4 and M4A files can. Press “Use WAV…” for this microphone.`,
  fileDamaged: (file: string) => `${file} could not be read: it is not built the way its file type promises.`,
  trackWithoutFiles: (track: string) => `${track} holds clips that are not media files. Press “Use WAV…” for this microphone.`,

  /* ----------------------------------- WAV files ----------------------------------- */

  wavTooShort: "The file is too short to be a WAV file.",
  wavNoHeader: "Not a WAV file (no RIFF/WAVE header).",
  wavEncoding: (formatTag: number) => `Unsupported WAV encoding (format tag ${formatTag}). Use PCM or float WAV.`,
  wavDamaged: "The WAV header is damaged (zero channels, rate or bit depth).",
  wavBitDepth: (bits: number, float: boolean) => `Unsupported WAV bit depth: ${bits}${float ? " float" : ""}.`,
  wavDataBeforeFormat: "The WAV file has audio data before its format description.",
  wavNoData: "The WAV file contains no audio data.",

  /* ------------------------------------- cutting ------------------------------------- */

  cuttingTracks: "Cutting the camera tracks…",
  cuttingMulticam: (shots: number) => `Cutting the multicam clip into ${shots} shots…`,
  importingTimeline: "Importing the cut timeline…",
  notImported: "Resolve did not import the timeline.",
  importFailedSavedAside: (why: string, file: string) =>
    `Importing into the open project failed (${why}). The cut was saved as ${file} instead; bring it in with File > Import > Timeline….`,
  doneTracks: (cuts: number, switched: number, timeline: string) => `Done: ${cuts} cuts, ${switched} clips switched in the new timeline “${timeline}”.`,
  doneMulticam: (shots: number, timeline: string) => `Done: ${shots} shots in the new timeline “${timeline}”.`,
  doneTracksFile: (cuts: number, switched: number, file: string) =>
    `Done: ${cuts} cuts, ${switched} clips switched. Saved as ${file}. In Resolve choose File > Import > Timeline… and pick it.`,
  doneMulticamFile: (shots: number, file: string) => `Done: ${shots} shots. Saved as ${file}. In Resolve choose File > Import > Timeline… and pick it.`,
  markersAdded: (count: number, timeline: string) => `Added ${count} markers to “${timeline}”.`,
  markersFile: (count: number, file: string) =>
    `Saved a copy of the timeline with ${count} markers as ${file}. In Resolve choose File > Import > Timeline… and pick it.`,
  markersRejected: "Resolve did not take the markers.",
  /** Why a shot is there, written into the marker that stands for it. */
  reasons: { speech: "speech", overlap: "overlap", cutaway: "cutaway", hold: "hold" } satisfies Record<ShotReason, string>,
  noAngle: (camera: string) => `No camera angle for "${camera}".`,
  timelineChanged: "The timeline in Resolve is not the one that was analyzed. Press Refresh and analyze again.",

  /* -------------------------------- the timeline file -------------------------------- */

  drtNotArchive: "This is not a Resolve timeline file. Export the timeline with the type “DaVinci Resolve Timeline Files (*.drt)”.",
  drtNotTimeline: "The file holds no timeline. Export one from Resolve with File > Export > Timeline….",
  drtUnreadable: (what: string) => `The timeline file is written in a way this version does not know (${what}).`,
  drtNoTrack: (track: number) => `The timeline file has no video track ${track}.`,
  drtNoClip: "The multicam clip is not in the timeline file.",
  drtNoAngle: (clip: string) => `Could not switch the angle of “${clip}”: the clip is stored in a way this version does not know.`,

  /* ------------------------------------ updates ------------------------------------ */

  lookingForUpdate: "Looking for a new version…",
  updateBanner: (version: string, current: string) => `Version ${version} is available (you have ${current}).`,
  updateAvailable: (version: string) => `Version ${version} is available.`,
  newestVersion: (current: string) => `You have the newest version (${current}).`,
  newestVersionLog: "Update check: this is the newest version.",
  couldNotCheck: (why: string) => `Could not check for updates: ${why}`,
  updateCheckFailed: (why: string) => `Update check failed: ${why}`,
  releaseNotes: (version: string, notes: string) => `What is new in ${version}:\n${notes || "(no notes)"}`,
  gitHubStatus: (status: number) => `GitHub answered with status ${status}.`,
  downloading: (version: string) => `Downloading version ${version}…`,
  downloadFailed: (status: number) => `The download failed with status ${status}.`,
  notAPackage: "The downloaded file is not a plugin package.",
  updateInstalled: (version: string) => `Version ${version} is installed. Restart DaVinci Resolve to use it.`,
  installFailed: (why: string) => `Could not install the update (${why}). The download page was opened instead; replace the plugin's folder with the new one.`,
  notAVersion: (value: string) => `Not a version: ${value}`,

  /* ----------------------------------- language ----------------------------------- */

  languageChosen: "Language: English",
};

export type Messages = typeof en;
