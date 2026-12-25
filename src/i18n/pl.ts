/**
 * Every sentence the panel can show, in Polish. A translation of en.ts, in
 * the same order.
 *
 * Names that belong to Resolve stay as its English interface shows them
 * ("File > Export > Timeline…", "Media Pool"): Resolve has no Polish
 * interface.
 *
 * Adapted from the Premiere panel, as en.ts is.
 */

import type { Messages } from "./en.ts";

/** Polish has three plural forms: 1 ujęcie, 2 ujęcia, 5 ujęć (and 22 ujęcia, 12 ujęć, 21 ujęć). */
export function plural(count: number, one: string, few: string, many: string): string {
  const last = Math.abs(count) % 10;
  const lastTwo = Math.abs(count) % 100;
  if (Math.abs(count) === 1) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

const decimal = (value: number | string) => String(value).replace(".", ",");
const cuts = (count: number) => `${count} ${plural(count, "cięcie", "cięcia", "cięć")}`;
const shots = (count: number) => `${count} ${plural(count, "ujęcie", "ujęcia", "ujęć")}`;

export const pl: Messages = {
  /* ------------------------- the fixed labels of the panel ------------------------- */

  guide: "Pomoc",
  updates: "Aktualizacje",
  updatesTitle: "Sprawdź aktualizacje",
  installUpdate: "Zainstaluj aktualizację",
  whatIsNew: "Co nowego",

  timeline: "Oś czasu",
  refresh: "Odśwież",
  refreshTitle: "Wczytaj otwartą oś czasu ponownie",
  chooseTimeline: "Wybierz plik osi czasu…",
  openTimeline: "Otwórz oś czasu i naciśnij „Odśwież”.",
  dropTimeline: "W Resolve wybierz File > Export > Timeline…, typ pliku „DaVinci Resolve Timeline Files (*.drt)”, i przeciągnij plik tutaj.",
  cutWhat: "Co ciąć",
  multicamClip: "Klip wielokamerowy",

  media: "Pliki multimedialne",
  mediaHint: "Mikrofony są mierzone w twoich plikach, na tym komputerze. Nic nie jest nigdzie wysyłane.",
  addFiles: "Dodaj pliki…",
  addFolder: "Dodaj folder…",

  microphones: "Mikrofony",
  microphonesHint: "Zaznacz każdą ścieżkę audio, na której nagrany jest mikrofon jednej osoby.",
  cameras: "Kamery",
  camerasHint: "Wskaż, kogo widać w każdej kamerze.",

  style: "Styl",
  pace: "Tempo",
  paces: { calm: "Spokojne", balanced: "Zrównoważone", lively: "Żywe", custom: "Własne" },
  cutaways: "Przebitki",
  cutawaySources: { off: "Wyłączone", mixed: "Inny rozmówca i plan ogólny", listener: "Inny rozmówca", wide: "Plan ogólny" },
  fineTuning: "Dostrajanie",
  minShot: "Najkrótsze ujęcie",
  minTalk: "Pomijaj wtrącenia krótsze niż",
  cutLead: "Cięcie przed pierwszym słowem o",
  overlapMin: "Plan ogólny, gdy mówią jednocześnie dłużej niż",
  maxShot: "Przebitka, gdy ujęcie trwa dłużej niż",
  cutawayLength: "Długość przebitki",
  sensitivity: "Czułość na mowę",
  bleedMargin: "Tłumienie cudzego głosu",
  unitSeconds: "s",
  unitMilliseconds: "ms",
  unitSecondsOrNever: "s (0 = nigdy)",
  unitDecibelsOrAutomatic: "dB (0 = automatycznie)",
  unitDecibels: "dB",
  resetSettings: "Przywróć domyślne",

  analyze: "Analizuj",
  cancel: "Anuluj",
  remeasure: "Zmierz dźwięk ponownie",
  remeasureTitle: "Odczytaj i zmierz dźwięk ponownie",

  plan: "Plan",
  result: "Wynik",
  outputs: { import: "Nowa oś czasu w tym projekcie", file: "Plik osi czasu (.drt)" },
  offScreen: "Kamery poza kadrem",
  offScreenChoices: { disable: "Wyłączaj", delete: "Usuwaj" },
  cutIt: "Zmontuj",
  markersOnly: "Tylko znaczniki",

  log: "Dziennik",
  copy: "Kopiuj",

  /* ------------------------------- numbers and units ------------------------------- */

  decimal,

  /* --------------------------------- the timeline --------------------------------- */

  noTimeline: "Żadna oś czasu nie jest otwarta. Otwórz oś czasu w Resolve i naciśnij „Odśwież”.",
  noTimelineLog: "Żadna oś czasu nie jest otwarta.",
  noProject: "Żaden projekt nie jest otwarty.",
  noResolve: "Resolve nie odpowiada. Zamknij to okno i otwórz je ponownie przez Workspace > Workflow Integrations.",
  readingTimeline: "Odczytywanie osi czasu…",
  timelineInfo: (name, framesPerSecond, length) => `${name} · ${decimal(framesPerSecond)} kl./s · ${length}`,
  timelineLog: (name, framesPerSecond, video, audio, multicam) =>
    `Oś czasu „${name}”: ${decimal(framesPerSecond)} kl./s, ścieżki wideo: ${video}, ścieżki audio: ${audio}, klipy wielokamerowe: ${multicam}.`,
  modeTracks: "Ścieżki kamer tej osi czasu",
  modeMulticam: "Klip wielokamerowy",
  hintMulticam: "Przełącza kamerę klipu wielokamerowego, ujęcie po ujęciu. Wynikiem jest nowa oś czasu; ta pozostaje bez zmian.",
  hintTracks: "Tnie ścieżki kamer tej osi czasu i wyłącza wszystko, czego nie ma w kadrze. Wynikiem jest nowa oś czasu; ta pozostaje bez zmian.",
  needDrt: (extension) =>
    `Plik ${extension} nie przeniesie montażu z powrotem do Resolve. Wyeksportuj oś czasu jeszcze raz i wybierz typ pliku „DaVinci Resolve Timeline Files (*.drt)”.`,

  /* ----------------------------------- media files ----------------------------------- */

  mediaFound: "jest",
  mediaMissing: "brak",
  mediaNeeded: (count) => `Brakuje plików z mikrofonami: ${count}. Dodaj je albo folder, w którym leżą.`,
  mediaAllFound: "Wszystkie pliki z mikrofonami są na miejscu.",
  mediaAdded: (count) => `Dodane pliki: ${count}.`,

  /* ---------------------------- microphones and cameras ---------------------------- */

  useWav: "Użyj WAV…",
  useTrack: "Użyj ścieżki",
  useWavTitle: "Zmierz plik WAV tej osoby zamiast ścieżki",
  noAudioClips: "Na tej osi czasu nie ma klipów audio.",
  noVideoClips: "Na tej osi czasu nie ma klipów wideo.",
  speakerOn: (track) => `Rozmówca na ${track}`,
  wideShotEveryone: "Plan ogólny (wszyscy)",
  notACamera: "To nie kamera",
  needMicrophone: "Zaznacz przynajmniej jedną ścieżkę mikrofonu.",
  needTwoCameras: "Potrzebne są co najmniej dwie kamery, żeby było między czym przełączać.",
  needSpeakerCamera: "Przypisz przynajmniej jedną kamerę do rozmówcy.",
  noMicrophoneHasCamera: "Żaden mikrofon nie ma kamery.",

  /* ------------------------------------ the plan ------------------------------------ */

  planReady: (count) => `Plan gotowy: ${cuts(count)}. W razie potrzeby popraw styl, a potem naciśnij „Zmontuj”.`,
  stats: (count, averageShotSec, longestShotSec) => `${cuts(count)} · średnie ujęcie ${decimal(averageShotSec.toFixed(1))} s · najdłuższe ${longestShotSec.toFixed(0)} s`,
  cameraLane: (percent, count) => `${percent}% · ${shots(count)}`,
  speakerLane: (percent) => `mówi ${percent}%`,
  noSpeech: (tracks) => `Nie znaleziono mowy na ${tracks}. Sprawdź, czy zaznaczone są właściwe ścieżki, albo zwiększ czułość na mowę w sekcji „Dostrajanie”.`,
  applyHintImport: "Montaż pojawi się jako nowa oś czasu obok tej. Na twojej osi czasu nic się nie zmienia.",
  applyHintFile:
    "Dostaniesz plik osi czasu. W Resolve wybierz File > Import > Timeline… i wskaż ten plik: montaż pojawi się jako nowa oś czasu, a twoja pozostanie bez zmian.",

  /* ---------------------------------- measuring ---------------------------------- */

  stepOf: (words, step, steps) => `${words} (${step} z ${steps})`,
  listening: (what) => `Odsłuchiwanie ${what}…`,
  cancelling: "Anulowanie…",
  cancelled: "Anulowano.",
  unequalResolution: "Wszystkie mikrofony muszą być zmierzone z tą samą rozdzielczością czasową.",
  fileMissing: (file) => `Pliku ${file} tu nie ma. Dodaj go w sekcji „Pliki multimedialne” albo naciśnij „Użyj WAV…” dla tego mikrofonu.`,
  fileNotFound: (path) => `Nie można otworzyć ${path}. Połącz multimedia ponownie w Resolve albo naciśnij „Użyj WAV…” dla tego mikrofonu.`,
  noSoundInFile: (file) => `W pliku ${file} nie ma dźwięku.`,
  soundNotReadable: (file, codec) => `Dźwięk w pliku ${file} jest zapisany jako ${codec} i nie da się go tu odczytać. Naciśnij „Użyj WAV…” dla tego mikrofonu i wybierz jego plik WAV.`,
  fileTypeUnknown: (file) => `Dźwięku z pliku ${file} nie da się tu odczytać: obsługiwane są tylko pliki WAV, MOV, MP4 i M4A. Naciśnij „Użyj WAV…” dla tego mikrofonu.`,
  fileDamaged: (file) => `Nie udało się odczytać ${file}: plik nie jest zbudowany tak, jak wymaga jego typ.`,
  trackWithoutFiles: (track) => `Na ${track} leżą klipy, które nie są plikami multimedialnymi. Naciśnij „Użyj WAV…” dla tego mikrofonu.`,

  /* ----------------------------------- WAV files ----------------------------------- */

  wavTooShort: "Plik jest za krótki, żeby być plikiem WAV.",
  wavNoHeader: "To nie jest plik WAV (brak nagłówka RIFF/WAVE).",
  wavEncoding: (formatTag) => `Nieobsługiwane kodowanie WAV (znacznik formatu ${formatTag}). Użyj pliku WAV w formacie PCM lub float.`,
  wavDamaged: "Nagłówek WAV jest uszkodzony (zero kanałów, częstotliwości lub głębi bitowej).",
  wavBitDepth: (bits, float) => `Nieobsługiwana głębia bitowa WAV: ${bits}${float ? " float" : ""}.`,
  wavDataBeforeFormat: "W pliku WAV dane audio znajdują się przed opisem formatu.",
  wavNoData: "Plik WAV nie zawiera danych audio.",

  /* ------------------------------------- cutting ------------------------------------- */

  cuttingTracks: "Cięcie ścieżek kamer…",
  cuttingMulticam: (count) => `Cięcie klipu wielokamerowego na ${shots(count)}…`,
  importingTimeline: "Importowanie zmontowanej osi czasu…",
  notImported: "Resolve nie zaimportował osi czasu.",
  importFailedSavedAside: (why, file) =>
    `Import do otwartego projektu nie powiódł się (${why}). Montaż zapisano zamiast tego w pliku ${file}; zaimportuj go przez File > Import > Timeline….`,
  doneTracks: (count, switched, timeline) => `Gotowe w nowej osi czasu „${timeline}”: ${cuts(count)}, przełączone klipy: ${switched}.`,
  doneMulticam: (count, timeline) => `Gotowe: ${shots(count)} w nowej osi czasu „${timeline}”.`,
  doneTracksFile: (count, switched, file) =>
    `Gotowe: ${cuts(count)}, przełączone klipy: ${switched}. Zapisano w pliku ${file}. W Resolve wybierz File > Import > Timeline… i wskaż ten plik.`,
  doneMulticamFile: (count, file) => `Gotowe: ${shots(count)}. Zapisano w pliku ${file}. W Resolve wybierz File > Import > Timeline… i wskaż ten plik.`,
  markersAdded: (count, timeline) => `Znaczniki dodane w „${timeline}”: ${count}.`,
  markersFile: (count, file) =>
    `Kopię osi czasu ze znacznikami (${count}) zapisano w pliku ${file}. W Resolve wybierz File > Import > Timeline… i wskaż ten plik.`,
  markersRejected: "Resolve nie przyjął znaczników.",
  reasons: { speech: "mówi", overlap: "mówią razem", cutaway: "przebitka", hold: "cisza" },
  noAngle: (camera) => `W klipie wielokamerowym nie ma kamery dla „${camera}”.`,
  timelineChanged: "W Resolve otwarta jest inna oś czasu niż ta, która była analizowana. Naciśnij „Odśwież” i przeprowadź analizę ponownie.",

  /* -------------------------------- the timeline file -------------------------------- */

  drtNotArchive: "To nie jest plik osi czasu Resolve. Wyeksportuj oś czasu z typem pliku „DaVinci Resolve Timeline Files (*.drt)”.",
  drtNotTimeline: "W pliku nie ma osi czasu. Wyeksportuj ją z Resolve przez File > Export > Timeline….",
  drtUnreadable: (what) => `Plik osi czasu jest zapisany w sposób, którego ta wersja nie zna (${what}).`,
  drtNoTrack: (track) => `W pliku osi czasu nie ma ścieżki wideo ${track}.`,
  drtNoClip: "Klipu wielokamerowego nie ma w pliku osi czasu.",
  drtNoAngle: (clip) => `Nie udało się przełączyć kamery klipu „${clip}”: klip jest zapisany w sposób, którego ta wersja nie zna.`,

  /* ------------------------------------ updates ------------------------------------ */

  lookingForUpdate: "Szukanie nowej wersji…",
  updateBanner: (version, current) => `Dostępna jest wersja ${version} (masz ${current}).`,
  updateAvailable: (version) => `Dostępna jest wersja ${version}.`,
  newestVersion: (current) => `Masz najnowszą wersję (${current}).`,
  newestVersionLog: "Sprawdzanie aktualizacji: to najnowsza wersja.",
  couldNotCheck: (why) => `Nie udało się sprawdzić aktualizacji: ${why}`,
  updateCheckFailed: (why) => `Sprawdzanie aktualizacji nie powiodło się: ${why}`,
  releaseNotes: (version, notes) => `Co nowego w ${version}:\n${notes || "(bez opisu)"}`,
  gitHubStatus: (status) => `GitHub odpowiedział statusem ${status}.`,
  downloading: (version) => `Pobieranie wersji ${version}…`,
  downloadFailed: (status) => `Pobieranie nie powiodło się: status ${status}.`,
  notAPackage: "Pobrany plik nie jest pakietem wtyczki.",
  updateInstalled: (version) => `Wersja ${version} jest zainstalowana. Uruchom DaVinci Resolve ponownie, aby z niej korzystać.`,
  installFailed: (why) => `Nie udało się zainstalować aktualizacji (${why}). Zamiast tego otwarto stronę pobierania; zastąp folder wtyczki nowym.`,
  notAVersion: (value) => `To nie jest wersja: ${value}`,

  /* ----------------------------------- language ----------------------------------- */

  languageChosen: "Język: polski",
};
