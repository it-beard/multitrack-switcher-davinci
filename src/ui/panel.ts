/**
 * The panel: reads the timeline, shows the plan, makes the cut.
 *
 * The same code runs as a web page (free Resolve) and inside Resolve Studio;
 * what differs between the two is behind `Host`.
 */

import { measureClips, measureFile, type MediaFile } from "../audio/measure.ts";
import { CancelledError, type MeterHooks } from "../audio/meter.ts";
import { UPDATE_CHECK_INTERVAL_HOURS } from "../config.ts";
import type { CutPlan } from "../core/plan.ts";
import type { Envelope, SpeakerActivity } from "../core/types.ts";
import { findUpdate, type UpdateInfo } from "../core/update.ts";
import { baseName, mediaFromFile, type Host } from "../host/host.ts";
import { DEFAULT_LANGUAGE, language, msg, sanitizeLanguage, setLanguage } from "../i18n/index.ts";
import { readDrt } from "../resolve/drt.ts";
import { markTimeline, timecode } from "../resolve/markers.ts";
import { choices, labels, titles } from "./labels.ts";
import { cameraId, drawable, mappingProblem, micRole, setMic, type Mapping } from "./layout.ts";
import { analysisWindow, currentClip, cutName, cutSource, detect, fileName, layoutSeconds, neededFiles, openSource, planFor, planMarkers, sameShape, trackSounds, type Mode, type Source } from "./session.ts";
import { DEFAULT_SETTINGS, matchingPace, sanitizeSettings, withPace, type Pace, type Settings } from "./settings.ts";

const COLORS = ["#4c9aff", "#f5a623", "#7ed321", "#bd10e0", "#50e3c2", "#ff6b6b", "#f8e71c", "#9b9b9b"];
const SETTINGS_KEY = "mts.settings.v1";
const UPDATE_KEY = "mts.updateCheckedAt";
/** Kept apart from the settings: "Reset to defaults" is about the cut, not about the language. */
const LANGUAGE_KEY = "mts.language";
/** The website's page in each language of the panel, as the page for the free Resolve links to it. */
const GUIDE: Record<string, string> = { en: "../", be: "../be/", "be-Latn": "../be-latn/", pl: "../pl/" };
/** Timeline files of other kinds: they can be read, but cannot carry the cut back. */
const OTHER_TIMELINES = /\.(xml|fcpxml|fcpxmld|otio|otioz|edl|aaf|ale|drp|drb)$/i;

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export function startPanel(host: Host): void {
  let source: Source | null = null;
  let settings: Settings = DEFAULT_SETTINGS;
  let plan: CutPlan | null = null;
  let activity: SpeakerActivity[] | null = null;
  let busy = false;
  let cancelRequested = false;
  let pendingUpdate: UpdateInfo | null = null;
  /** What the line under "Timeline" says while there is no timeline to show. */
  let emptyNote: "start" | "noTimeline" | "noProject" = "start";
  /** The line under the buttons shows the "plan ready" sentence, which follows the plan and the language. */
  let statusIsPlan = false;
  /** Measured microphones. The signature says what was measured, so a changed track is measured again. */
  const envelopes = new Map<string, { signature: string; envelope: Envelope }>();
  const wavFiles = new Map<string, MediaFile>();
  const logLines: string[] = [];

  /* ----------------------------- small helpers ----------------------------- */

  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

  function visible(id: string, on: boolean): void {
    $(id).classList.toggle("hidden", !on);
  }

  function element(tag: string, className = "", text = ""): HTMLElement {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function fillSelect(select: HTMLSelectElement, options: Array<[value: string, text: string]>, chosen: string): void {
    select.replaceChildren(
      ...options.map(([value, text]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = text;
        return option;
      }),
    );
    select.value = chosen;
  }

  function log(text: string): void {
    logLines.push(`${new Date().toTimeString().slice(0, 8)}  ${text}`);
    if (logLines.length > 300) logLines.splice(0, logLines.length - 300);
    const box = $("log");
    box.textContent = logLines.join("\n");
    box.scrollTop = box.scrollHeight;
  }

  function status(text: string, kind: "" | "error" | "warning" | "ok" = ""): void {
    const box = $("status");
    box.textContent = text;
    box.className = `status ${kind}`;
    statusIsPlan = false;
    if (text) log(text);
  }

  function progress(fraction: number | null): void {
    visible("progress", fraction !== null);
    if (fraction !== null) $("progress-bar").style.width = `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`;
  }

  function enable(id: string, on: boolean): void {
    $<HTMLButtonElement>(id).disabled = !on;
  }

  function stored<T>(key: string): T | null {
    try {
      const text = localStorage.getItem(key);
      return text ? (JSON.parse(text) as T) : null;
    } catch {
      return null;
    }
  }

  function store(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Settings simply do not persist.
    }
  }

  const LOCKED = ["analyze", "apply", "markers", "refresh", "remeasure", "choose-timeline", "add-files", "add-folder"];

  /** Runs one long action at a time and reports failures in the panel. */
  async function run(work: () => Promise<void>): Promise<void> {
    if (busy) return;
    busy = true;
    cancelRequested = false;
    for (const id of LOCKED) enable(id, false);
    try {
      await work();
    } catch (error) {
      if (error instanceof CancelledError || /^Cancelled/.test(errorText(error))) status(msg.cancelled, "warning");
      else status(errorText(error), "error");
    } finally {
      busy = false;
      progress(null);
      visible("cancel", false);
      for (const id of LOCKED) enable(id, true);
      updateApplyControls();
    }
  }

  /* ------------------------------ the timeline ------------------------------ */

  const envelopeKey = (src: Source, audioIndex: number) => `${src.layout.id}:${audioIndex}`;
  const storedMapping = (layoutId: string) => stored(`mts.mapping.${layoutId}`);
  const audioLabel = (src: Source, index: number) => src.audio[index]?.label ?? `A${index + 1}`;

  /** What a microphone's measurement was made of; null when the track cannot be measured. */
  function signature(src: Source, audioIndex: number): string | null {
    const wav = wavFiles.get(envelopeKey(src, audioIndex));
    if (wav) return `file:${wav.name}:${wav.source.size}`;
    try {
      return JSON.stringify(trackSounds(src, audioIndex));
    } catch {
      return null;
    }
  }

  function measured(src: Source, audioIndex: number): Envelope | null {
    const entry = envelopes.get(envelopeKey(src, audioIndex));
    return entry && entry.signature === signature(src, audioIndex) ? entry.envelope : null;
  }

  function show(next: Source): void {
    source = next;
    plan = null;
    activity = null;
    const { timeline } = next.drt;
    log(msg.timelineLog(next.name, timeline.framesPerSecond.toFixed(3), timeline.video.length, timeline.audio.length, next.multicam.length));
    renderSource();
    replan();
  }

  function showNothing(note: "noTimeline" | "noProject"): void {
    source = null;
    plan = null;
    activity = null;
    emptyNote = note;
    renderEmptyNote();
    for (const id of ["mode-row", "clip-row", "mode-hint", "media", "mapping", "style", "run", "preview"]) visible(id, false);
    log(note === "noTimeline" ? msg.noTimelineLog : msg.noProject);
  }

  /** Studio: asks Resolve for the open timeline. */
  async function refresh(): Promise<void> {
    if (!host.readTimeline) return;
    status(msg.readingTimeline);
    const file = await host.readTimeline();
    if ("missing" in file) {
      status("");
      showNothing(file.missing === "project" ? "noProject" : "noTimeline");
      return;
    }
    const drt = readDrt(file.bytes);
    status("");
    show(openSource(drt, file.name, file.id, storedMapping));
  }

  /** Page: whatever the user dropped or picked: a timeline file, media files, or both. */
  async function takeFiles(files: File[]): Promise<void> {
    const timelines = files.filter((file) => /\.drt$/i.test(file.name));
    const foreign = files.filter((file) => OTHER_TIMELINES.test(file.name));
    const media = files.filter((file) => !timelines.includes(file) && !foreign.includes(file));
    if (media.length > 0 && host.library) {
      const added = host.library.add(media);
      if (added > 0) log(msg.mediaAdded(added));
    }
    const timeline = timelines[timelines.length - 1];
    if (timeline) {
      const drt = readDrt(new Uint8Array(await timeline.arrayBuffer()));
      status("");
      show(openSource(drt, drt.name || timeline.name.replace(/\.drt$/i, ""), null, storedMapping));
    } else if (foreign.length > 0) {
      status(msg.needDrt(foreign[0].name.slice(foreign[0].name.lastIndexOf("."))), "warning");
    }
    renderMedia();
  }

  /** The line under "Timeline" while no timeline is shown. */
  function renderEmptyNote(): void {
    if (host.kind === "page") $("timeline-info").textContent = "";
    else $("timeline-info").textContent = emptyNote === "start" ? msg.openTimeline : emptyNote === "noTimeline" ? msg.noTimeline : msg.noProject;
  }

  function renderSource(): void {
    if (!source) return;
    const { drt, multicam, mode } = source;
    const { timeline } = drt;
    const length = timecode(timeline.totalFrames, timeline.framesPerSecond);
    $("timeline-info").textContent = msg.timelineInfo(source.name, String(Number(timeline.framesPerSecond.toFixed(3))), length);

    const modes: Array<[string, string]> = [["tracks", msg.modeTracks]];
    if (multicam.length > 0) modes.unshift(["multicam", msg.modeMulticam]);
    fillSelect($<HTMLSelectElement>("mode"), modes, mode);
    visible("mode-row", true);

    const clips = multicam.map((item, i): [string, string] => [String(i), `${item.clip.name} · V${item.trackIndex + 1} · ${timecode(timeline.startFrame + item.clip.start, timeline.framesPerSecond)}`]);
    fillSelect($<HTMLSelectElement>("clip"), clips, String(source.clipIndex));
    visible("clip-row", mode === "multicam" && multicam.length > 0);

    $("mode-hint").textContent = mode === "multicam" ? msg.hintMulticam : msg.hintTracks;
    visible("mode-hint", true);

    renderMapping();
    renderMedia();
    for (const id of ["mapping", "style", "run"]) visible(id, true);
    updateApplyControls();
  }

  function renderMapping(): void {
    if (!source) return;
    const { mapping } = source;
    const src = source;

    const microphones = $("microphones");
    microphones.replaceChildren();
    for (const track of src.audio.filter((t) => t.clips > 0)) {
      const row = element("label", "item");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = mapping.mics.includes(track.index);
      box.addEventListener("change", () => changeMapping(setMic(source!.mapping, track.index, box.checked)));
      const file = wavFiles.get(envelopeKey(src, track.index));
      const name = element("span", "name", file ? `${track.label} · ${file.name}` : track.label);
      const wav = element("button", "quiet wav", file ? msg.useTrack : msg.useWav);
      wav.setAttribute("title", msg.useWavTitle);
      wav.addEventListener("click", (event) => {
        event.preventDefault();
        pickWav(track.index);
      });
      row.append(box, name, wav);
      microphones.appendChild(row);
    }
    if (!microphones.firstChild) microphones.appendChild(element("div", "warning", msg.noAudioClips));

    const cameras = $("cameras");
    cameras.replaceChildren();
    src.video
      .filter((t) => t.clips > 0)
      .forEach((track, i) => {
        const row = element("div", "item");
        const swatch = element("div", "swatch");
        swatch.style.backgroundColor = COLORS[i % COLORS.length];
        const select = document.createElement("select");
        select.setAttribute("aria-label", track.label);
        const options: Array<[string, string]> = mapping.mics.map((mic) => [micRole(mic), msg.speakerOn(audioLabel(src, mic))]);
        options.push(["wide", msg.wideShotEveryone], ["none", msg.notACamera]);
        fillSelect(select, options, mapping.roles[track.index] ?? "none");
        select.addEventListener("change", () => changeMapping({ ...source!.mapping, roles: { ...source!.mapping.roles, [track.index]: select.value } }));
        row.append(swatch, element("span", "name", track.label), select);
        cameras.appendChild(row);
      });
    if (!cameras.firstChild) cameras.appendChild(element("div", "warning", msg.noVideoClips));
  }

  /** Page: the files the ticked microphones need, and which of them are here. */
  function renderMedia(): void {
    const library = host.library;
    visible("media", Boolean(library && source));
    if (!library || !source) return;
    const src = source;
    const needed = neededFiles(src, (mic) => wavFiles.has(envelopeKey(src, mic)));
    const list = $("media-list");
    list.replaceChildren();
    let missing = 0;
    for (const path of needed) {
      const here = library.has(path);
      if (!here) missing++;
      const row = element("div", "item");
      row.append(element("span", "name", baseName(path)), element("span", here ? "badge ok" : "badge warning", here ? msg.mediaFound : msg.mediaMissing));
      list.appendChild(row);
    }
    const line = $("media-status");
    line.className = missing > 0 ? "warning" : "muted";
    line.textContent = needed.length === 0 ? "" : missing > 0 ? msg.mediaNeeded(missing) : msg.mediaAllFound;
  }

  function changeMapping(mapping: Mapping): void {
    if (!source) return;
    source.mapping = mapping;
    store(`mts.mapping.${source.layout.id}`, mapping);
    activity = null;
    renderMapping();
    renderMedia();
    replan();
  }

  /** The microphone whose "Use WAV…" was pressed; the file field answers later. */
  let wavFor: number | null = null;

  function pickWav(audioIndex: number): void {
    if (!source || busy) return;
    const key = envelopeKey(source, audioIndex);
    if (wavFiles.has(key)) {
      wavFiles.delete(key);
      wavPicked();
      return;
    }
    wavFor = audioIndex;
    const input = $<HTMLInputElement>("wav-input");
    input.value = "";
    input.click();
  }

  function wavPicked(): void {
    activity = null;
    renderMapping();
    renderMedia();
    replan();
  }

  /** Changes what is cut (the tracks, or one of the multicam clips), keeping the timeline. */
  function reopen(mode: Mode, clipIndex: number): void {
    if (!source || busy) return;
    source = openSource(source.drt, source.name, source.timelineId, storedMapping, mode, clipIndex);
    activity = null;
    renderSource();
    replan();
  }

  /* ------------------------------- the settings ------------------------------- */

  const NUMBER_FIELDS = ["minShotSec", "minTalkSec", "cutLeadMs", "overlapMinSec", "maxShotSec", "cutawaySec", "sensitivityDb", "bleedMarginDb"] as const;
  const SELECT_FIELDS = ["cutawaySource", "output", "offScreen"] as const;

  function renderSettings(): void {
    for (const key of NUMBER_FIELDS) $<HTMLInputElement>(key).value = String(settings[key]);
    for (const key of SELECT_FIELDS) $<HTMLSelectElement>(key).value = settings[key];
    $<HTMLSelectElement>("pace").value = settings.pace;
  }

  function readSettings(): void {
    const raw: Record<string, unknown> = { ...settings };
    for (const key of NUMBER_FIELDS) raw[key] = $<HTMLInputElement>(key).value;
    for (const key of SELECT_FIELDS) raw[key] = $<HTMLSelectElement>(key).value;
    const next = sanitizeSettings(raw);
    const detectionChanged = next.sensitivityDb !== settings.sensitivityDb || next.bleedMarginDb !== settings.bleedMarginDb;
    settings = { ...next, pace: matchingPace(next) };
    store(SETTINGS_KEY, settings);
    renderSettings();
    if (detectionChanged) activity = null;
    replan();
  }

  /* --------------------------------- the plan --------------------------------- */

  /** Builds the plan from audio that is already measured; clears it otherwise. */
  function replan(): void {
    plan = null;
    if (source && !mappingProblem(source.mapping)) {
      const src = source;
      const ready = new Map<number, Envelope>();
      for (const mic of src.mapping.mics) {
        const envelope = measured(src, mic);
        if (envelope) ready.set(mic, envelope);
      }
      if (ready.size === src.mapping.mics.length) {
        try {
          activity ??= detect(src, ready, settings);
          plan = planFor(src, activity, settings);
        } catch (error) {
          status(errorText(error), "error");
        }
      }
    }
    renderPlan();
  }

  function renderPlan(): void {
    visible("preview", plan !== null && source !== null);
    // The line under the buttons follows the plan when the style changes.
    if (statusIsPlan) {
      $("status").textContent = plan ? msg.planReady(plan.stats.cuts) : "";
      statusIsPlan = plan !== null;
    }
    visible("remeasure", source !== null && source.mapping.mics.some((mic) => envelopes.has(envelopeKey(source!, mic))));
    if (!plan || !source || !activity) return;
    const src = source;
    const total = plan.totalFrames;
    const seconds = total / plan.framesPerSecond;

    const { stats } = plan;
    $("stats").textContent = msg.stats(stats.cuts, stats.averageShotSec, stats.longestShotSec);

    const timeline = $("timeline");
    timeline.replaceChildren();
    const lane = (name: string, color: string, blocks: Array<{ start: number; end: number }>, scale: number, thin: boolean, note: string) => {
      const row = element("div", "lane");
      const bar = element("div", thin ? "bar thin" : "bar");
      for (const block of blocks) {
        const piece = document.createElement("div");
        piece.style.left = `${((block.start / scale) * 100).toFixed(3)}%`;
        piece.style.width = `${Math.max(0.15, ((block.end - block.start) / scale) * 100).toFixed(3)}%`;
        piece.style.backgroundColor = color;
        bar.appendChild(piece);
      }
      const title = element("div", "lane-name", name);
      title.setAttribute("title", name);
      row.append(title, bar, element("div", "unit", note));
      timeline.appendChild(row);
    };

    src.video
      .filter((t) => t.clips > 0)
      .forEach((track, i) => {
        const id = cameraId(track.index);
        if ((src.mapping.roles[track.index] ?? "none") === "none") return;
        const shots = plan!.shots.filter((s) => s.camera === id).map((s) => ({ start: s.startFrame, end: s.endFrame }));
        lane(track.label, COLORS[i % COLORS.length], shots, total, false, msg.cameraLane(Math.round((stats.share[id] ?? 0) * 100), shots.length));
      });
    const silent: string[] = [];
    for (const speaker of activity) {
      const label = audioLabel(src, Number(speaker.id.slice(1)));
      const share = seconds > 0 ? speaker.talkSec / seconds : 0;
      if (speaker.talkSec < 1) silent.push(label);
      lane(label, "#9a9a9a", drawable(speaker.phrases, seconds), seconds, true, msg.speakerLane(Math.round(share * 100)));
    }

    const speakers = $("speakers");
    speakers.className = silent.length ? "warning" : "muted";
    speakers.textContent = silent.length ? msg.noSpeech(silent.join(", ")) : "";
    updateApplyControls();
  }

  /** Whether the cut goes straight into the project. Only Resolve Studio can do that. */
  const imports = () => Boolean(host.importTimeline) && settings.output === "import";

  function updateApplyControls(): void {
    if (!source) return;
    visible("output-tracks", source.mode === "tracks");
    $("apply-hint").textContent = imports() ? msg.applyHintImport : msg.applyHintFile;
  }

  /* --------------------------------- actions --------------------------------- */

  async function analyze(forceMeasure: boolean): Promise<void> {
    if (!source) return;
    const src = source;
    const problem = mappingProblem(src.mapping);
    if (problem) {
      status(problem, "warning");
      return;
    }

    visible("cancel", true);
    const mics = src.mapping.mics;
    for (let i = 0; i < mics.length; i++) {
      const key = envelopeKey(src, mics[i]);
      const file = wavFiles.get(key);
      // Asked for here, not through signature(): a track that cannot be measured has to say why.
      const sounds = file ? null : trackSounds(src, mics[i]);
      const made = file ? `file:${file.name}:${file.source.size}` : JSON.stringify(sounds);
      if (envelopes.get(key)?.signature === made && !forceMeasure) continue;

      const hooks: MeterHooks = { progress: (fraction) => progress((i + fraction) / mics.length), cancelled: () => cancelRequested };
      progress(i / mics.length);
      status(msg.stepOf(msg.listening(file ? file.name : audioLabel(src, mics[i])), i + 1, mics.length));
      let envelope: Envelope;
      if (file) {
        const whole = await measureFile(file, [], null, hooks, host.decoders);
        envelope = { hopSec: whole.hopSec, db: whole.db };
      } else {
        envelope = await measureClips(sounds!, layoutSeconds(src), host.openMedia, hooks, host.decoders);
      }
      envelopes.set(key, { signature: made, envelope });
    }
    activity = null;
    replan();
    if (plan) {
      status(msg.planReady(plan.stats.cuts), "ok");
      statusIsPlan = true;
    }
  }

  /**
   * Studio: the timeline as it is in Resolve right now. The plan was made for
   * the timeline as it was when it was read; if it has changed shape since,
   * the plan no longer fits and has to be made again.
   */
  async function upToDate(src: Source): Promise<Source> {
    if (!host.readTimeline || !src.timelineId) return src;
    const file = await host.readTimeline(src.timelineId);
    if ("missing" in file) throw new Error(msg.timelineChanged);
    const fresh = openSource(readDrt(file.bytes), file.name, file.id, () => src.mapping, src.mode, src.clipIndex);
    if (!sameShape(src, fresh)) throw new Error(msg.timelineChanged);
    return fresh;
  }

  async function cut(): Promise<void> {
    if (!source || !plan) return;
    const made = plan;
    const src = await upToDate(source);
    status(src.mode === "multicam" ? msg.cuttingMulticam(made.shots.length) : msg.cuttingTracks);
    const result = cutSource(src, made, settings);
    const name = cutName(src);
    const done = (where: string, asFile: boolean): string => {
      if (result.multicam) return asFile ? msg.doneMulticamFile(result.pieces, where) : msg.doneMulticam(result.pieces, where);
      return asFile ? msg.doneTracksFile(result.cuts, result.switched, where) : msg.doneTracks(result.cuts, result.switched, where);
    };

    if (host.importTimeline && imports()) {
      status(msg.importingTimeline);
      try {
        status(done(await host.importTimeline(name, result.bytes), false), "ok");
      } catch (error) {
        // The cut is made; do not lose it because Resolve would not take it.
        const saved = await host.saveFile(`${name}.drt`, result.bytes);
        if (!saved) throw error;
        status(msg.importFailedSavedAside(errorText(error), saved), "warning");
      }
      return;
    }
    const saved = await host.saveFile(`${name}.drt`, result.bytes);
    if (saved) status(done(saved, true), "ok");
    else status(msg.cancelled, "warning");
  }

  async function markers(): Promise<void> {
    if (!source || !plan) return;
    const src = source;
    const list = planMarkers(src, plan);
    if (host.addMarkers && src.timelineId) {
      status(msg.markersAdded(await host.addMarkers(src.timelineId, list), src.name), "ok");
      return;
    }
    // No way into the open timeline from here: the markers travel on a copy of it, as a timeline file.
    const marked = markTimeline(src.drt, list);
    const saved = await host.saveFile(`${fileName(src.name)} - markers.drt`, marked.bytes);
    if (saved) status(msg.markersFile(marked.added, saved), "ok");
    else status(msg.cancelled, "warning");
  }

  /* --------------------------------- updates --------------------------------- */

  function renderUpdate(): void {
    if (pendingUpdate) $("update-text").textContent = msg.updateBanner(pendingUpdate.version, host.version);
  }

  async function lookForUpdate(manual: boolean): Promise<void> {
    if (!host.releases) return;
    try {
      if (manual) status(msg.lookingForUpdate);
      store(UPDATE_KEY, Date.now());
      pendingUpdate = findUpdate(await host.releases(), host.version);
      if (pendingUpdate) {
        renderUpdate();
        visible("update-banner", true);
        if (manual) status(msg.updateAvailable(pendingUpdate.version), "ok");
        else log(msg.updateAvailable(pendingUpdate.version));
      } else if (manual) {
        status(msg.newestVersion(host.version), "ok");
      } else {
        log(msg.newestVersionLog);
      }
    } catch (error) {
      if (manual) status(msg.couldNotCheck(errorText(error)), "warning");
      else log(msg.updateCheckFailed(errorText(error)));
    }
  }

  /* -------------------------------- the language -------------------------------- */

  function renderAdvancedToggle(): void {
    const open = !$("advanced").classList.contains("hidden");
    $("advanced-toggle").textContent = `${open ? "▾" : "▸"} ${msg.fineTuning}`;
    $("advanced-toggle").setAttribute("aria-expanded", String(open));
  }

  /** Writes every word of the panel again, in the language in use. The log keeps what it has: it is a record. */
  function renderLanguage(): void {
    document.documentElement.lang = language();
    // Lets the style sheet give a language with longer words the room it needs.
    $("content").className = `lang-${language()}`;
    for (const [id, text] of Object.entries(labels(msg))) $(id).textContent = text;
    $("guide").setAttribute("href", GUIDE[language()] ?? "../");
    for (const [id, text] of Object.entries(titles(msg))) $(id).setAttribute("title", text);
    for (const [id, options] of Object.entries(choices(msg))) fillSelect($<HTMLSelectElement>(id), options, String(settings[id as keyof Settings]));
    renderAdvancedToggle();
    renderUpdate();
    if (source) renderSource();
    else renderEmptyNote();
    renderPlan();
  }

  /* ---------------------------------- start ---------------------------------- */

  document.body.dataset.kind = host.kind;
  settings = sanitizeSettings(stored(SETTINGS_KEY));
  renderSettings();
  // A link from the website may ask for a language; what the user chose here before wins.
  const asked = new URLSearchParams(location.search).get("lang");
  setLanguage(sanitizeLanguage(stored(LANGUAGE_KEY) ?? asked));
  $<HTMLSelectElement>("language").value = language();
  // The page is written in English, so the default needs nothing done to it.
  if (language() !== DEFAULT_LANGUAGE) renderLanguage();
  else renderEmptyNote();
  $("version").textContent = `v${host.version}`;

  $("refresh").addEventListener("click", () => void run(refresh));
  $("analyze").addEventListener("click", () => void run(() => analyze(false)));
  $("remeasure").addEventListener("click", () => void run(() => analyze(true)));
  $("cancel").addEventListener("click", () => {
    cancelRequested = true;
    status(msg.cancelling, "warning");
  });
  $("apply").addEventListener("click", () => void run(cut));
  $("markers").addEventListener("click", () => void run(markers));

  $<HTMLSelectElement>("mode").addEventListener("change", (event) => reopen((event.target as HTMLSelectElement).value as Mode, source?.clipIndex ?? 0));
  $<HTMLSelectElement>("clip").addEventListener("change", (event) => reopen("multicam", Number((event.target as HTMLSelectElement).value)));

  $<HTMLSelectElement>("pace").addEventListener("change", (event) => {
    settings = withPace(settings, (event.target as HTMLSelectElement).value as Pace);
    store(SETTINGS_KEY, settings);
    renderSettings();
    replan();
  });
  for (const id of [...NUMBER_FIELDS, ...SELECT_FIELDS]) $(id).addEventListener("change", readSettings);
  $("reset-settings").addEventListener("click", () => {
    settings = DEFAULT_SETTINGS;
    store(SETTINGS_KEY, settings);
    renderSettings();
    activity = null;
    replan();
  });
  $("advanced-toggle").addEventListener("click", () => {
    visible("advanced", $("advanced").classList.contains("hidden"));
    renderAdvancedToggle();
  });

  $("copy-log").addEventListener("click", () => void host.copyText(logLines.join("\n")).catch(() => undefined));

  $<HTMLSelectElement>("language").addEventListener("change", (event) => {
    const next = sanitizeLanguage((event.target as HTMLSelectElement).value);
    if (next === language()) return;
    setLanguage(next);
    store(LANGUAGE_KEY, next);
    renderLanguage();
    log(msg.languageChosen);
  });

  /* The files: picked through the hidden fields, or dropped anywhere on the page. */

  const picked = (id: string, take: (files: File[]) => void) => {
    const input = $<HTMLInputElement>(id);
    input.addEventListener("change", () => {
      const files = [...(input.files ?? [])];
      input.value = "";
      if (files.length > 0) take(files);
    });
  };
  picked("wav-input", ([file]) => {
    if (!source || wavFor === null) return;
    wavFiles.set(envelopeKey(source, wavFor), mediaFromFile(file));
    wavFor = null;
    wavPicked();
  });
  picked("timeline-input", (files) => void run(() => takeFiles(files)));
  picked("media-input", (files) => void run(() => takeFiles(files)));
  picked("folder-input", (files) => void run(() => takeFiles(files)));
  $("choose-timeline").addEventListener("click", () => $("timeline-input").click());
  $("drop").addEventListener("click", () => $("timeline-input").click());
  $("add-files").addEventListener("click", () => $("media-input").click());
  $("add-folder").addEventListener("click", () => $("folder-input").click());

  if (host.kind === "page") {
    let depth = 0;
    const lit = (on: boolean) => document.body.classList.toggle("dropping", on);
    window.addEventListener("dragenter", (event) => {
      event.preventDefault();
      depth++;
      lit(true);
    });
    window.addEventListener("dragleave", () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) lit(false);
    });
    window.addEventListener("dragover", (event) => event.preventDefault());
    window.addEventListener("drop", (event) => {
      event.preventDefault();
      depth = 0;
      lit(false);
      if (!event.dataTransfer) return;
      const dropped = filesOf(event.dataTransfer);
      void run(async () => takeFiles(await dropped));
    });
  }

  /* Updates: only where there is something to install. */

  $("check-update").addEventListener("click", () => void lookForUpdate(true));
  $("update-install").addEventListener("click", () => {
    const update = pendingUpdate;
    if (!update) return;
    const page = update.pageUrl || update.downloadUrl;
    if (!host.installUpdate) return host.openExternal(page);
    const install = host.installUpdate;
    void run(async () => {
      status(msg.downloading(update.version));
      try {
        await install(update);
      } catch (error) {
        // The folder may not be writable, or the download may have failed: the user can still do it by hand.
        host.openExternal(page);
        // The reason goes into brackets, so it loses the full stop of its own.
        status(msg.installFailed(errorText(error).replace(/\.$/, "")), "warning");
        return;
      }
      // The files are in place; the running window is still the old version.
      pendingUpdate = null;
      visible("update-banner", false);
      status(msg.updateInstalled(update.version), "ok");
    });
  });
  $("update-notes").addEventListener("click", () => {
    if (!pendingUpdate) return;
    log(msg.releaseNotes(pendingUpdate.version, pendingUpdate.notes));
    if (pendingUpdate.pageUrl) host.openExternal(pendingUpdate.pageUrl);
  });

  void host.about().then((about) => log(`Multitrack Switcher ${host.version} · ${about}`));

  if (host.readTimeline) {
    void run(refresh);
    // Follow the user to another timeline, but never throw away a plan they are looking at.
    window.addEventListener("focus", () => {
      void (async () => {
        if (busy || plan) return;
        const id = await host.currentTimelineId?.().catch(() => null);
        if (id && id !== source?.timelineId) await run(refresh);
      })();
    });
  }
  if (host.releases) {
    const lastCheck = stored<number>(UPDATE_KEY) ?? 0;
    if (Date.now() - lastCheck > UPDATE_CHECK_INTERVAL_HOURS * 3600 * 1000) void lookForUpdate(false);
  }
}

/** The files of a drop, with the files inside dropped folders. Must be called while the drop event is being handled. */
function filesOf(data: DataTransfer): Promise<File[]> {
  const entries = [...data.items].map((item) => (item.kind === "file" ? (item.webkitGetAsEntry?.() ?? null) : null));
  if (entries.every((entry) => entry === null)) return Promise.resolve([...data.files]);
  const plainFiles = [...data.files];

  const fileOf = (entry: FileSystemFileEntry) => new Promise<File | null>((resolve) => entry.file(resolve, () => resolve(null)));
  const children = (folder: FileSystemDirectoryEntry) =>
    new Promise<FileSystemEntry[]>((resolve) => {
      const reader = folder.createReader();
      const all: FileSystemEntry[] = [];
      // A folder is read in batches: it has been read to the end when a batch comes back empty.
      const more = () =>
        reader.readEntries(
          (batch) => {
            if (batch.length === 0) resolve(all);
            else {
              all.push(...batch);
              more();
            }
          },
          () => resolve(all),
        );
      more();
    });
  const walk = async (entry: FileSystemEntry, depth: number): Promise<File[]> => {
    if (entry.isFile) {
      const file = await fileOf(entry as FileSystemFileEntry);
      return file ? [file] : [];
    }
    if (!entry.isDirectory || depth > 6) return [];
    const found: File[] = [];
    for (const child of await children(entry as FileSystemDirectoryEntry)) found.push(...(await walk(child, depth + 1)));
    return found;
  };

  return (async () => {
    const found: File[] = [];
    for (const entry of entries) if (entry) found.push(...(await walk(entry, 0)));
    return found.length > 0 ? found : plainFiles;
  })();
}
