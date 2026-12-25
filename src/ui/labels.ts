/**
 * The fixed words of the panel: which element of app/index.html carries
 * which sentence of the dictionary.
 *
 * The page itself is written in English, so nothing here runs until another
 * language is chosen. Kept apart from panel.ts so that a test can compare it
 * with the page: an element with words on it that is missing here would stay
 * English in every language.
 *
 * Adapted from the Premiere panel: the elements of the Resolve panel.
 */

import type { Messages } from "../i18n/index.ts";

/** Element id -> its text. */
export function labels(m: Messages): Record<string, string> {
  return {
    guide: m.guide,
    "check-update": m.updates,
    "update-install": m.installUpdate,
    "update-notes": m.whatIsNew,

    "t-timeline": m.timeline,
    refresh: m.refresh,
    "choose-timeline": m.chooseTimeline,
    "t-drop": m.dropTimeline,
    "t-mode": m.cutWhat,
    "t-clip": m.multicamClip,

    "t-media": m.media,
    "t-media-hint": m.mediaHint,
    "add-files": m.addFiles,
    "add-folder": m.addFolder,

    "t-microphones": m.microphones,
    "t-microphones-hint": m.microphonesHint,
    "t-cameras": m.cameras,
    "t-cameras-hint": m.camerasHint,

    "t-style": m.style,
    "t-pace": m.pace,
    "t-cutawaySource": m.cutaways,
    "t-minShotSec": m.minShot,
    "t-minTalkSec": m.minTalk,
    "t-cutLeadMs": m.cutLead,
    "t-overlapMinSec": m.overlapMin,
    "t-maxShotSec": m.maxShot,
    "t-cutawaySec": m.cutawayLength,
    "t-sensitivityDb": m.sensitivity,
    "t-bleedMarginDb": m.bleedMargin,
    "u-minShotSec": m.unitSeconds,
    "u-minTalkSec": m.unitSeconds,
    "u-cutLeadMs": m.unitMilliseconds,
    "u-overlapMinSec": m.unitSecondsOrNever,
    "u-maxShotSec": m.unitSeconds,
    "u-cutawaySec": m.unitSeconds,
    "u-sensitivityDb": m.unitDecibelsOrAutomatic,
    "u-bleedMarginDb": m.unitDecibels,
    "reset-settings": m.resetSettings,

    analyze: m.analyze,
    cancel: m.cancel,
    remeasure: m.remeasure,

    "t-plan": m.plan,
    "t-output": m.result,
    "t-offScreen": m.offScreen,
    apply: m.cutIt,
    markers: m.markersOnly,

    "t-log": m.log,
    "copy-log": m.copy,
  };
}

/** Element id -> its tooltip. */
export function titles(m: Messages): Record<string, string> {
  return {
    "check-update": m.updatesTitle,
    refresh: m.refreshTitle,
    remeasure: m.remeasureTitle,
  };
}

export type Choices = Array<[value: string, text: string]>;

/** Dropdown id -> its options, for the dropdowns whose options never change. */
export function choices(m: Messages): Record<"pace" | "cutawaySource" | "output" | "offScreen", Choices> {
  return {
    pace: [
      ["calm", m.paces.calm],
      ["balanced", m.paces.balanced],
      ["lively", m.paces.lively],
      ["custom", m.paces.custom],
    ],
    cutawaySource: [
      ["off", m.cutawaySources.off],
      ["mixed", m.cutawaySources.mixed],
      ["listener", m.cutawaySources.listener],
      ["wide", m.cutawaySources.wide],
    ],
    output: [
      ["import", m.outputs.import],
      ["file", m.outputs.file],
    ],
    offScreen: [
      ["disable", m.offScreenChoices.disable],
      ["delete", m.offScreenChoices.delete],
    ],
  };
}
