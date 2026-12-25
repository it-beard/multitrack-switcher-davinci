/**
 * Every sentence the panel can show, in Belarusian (the official orthography
 * of 2008). A translation of en.ts, in the same order.
 *
 * Names that belong to Resolve stay as Resolve shows them, since it has no
 * Belarusian interface: "File > Export > Timeline…", "Media Pool".
 *
 * Adapted from the Premiere panel, as en.ts is.
 */

import type { Messages } from "./en.ts";

/** Belarusian has three plural forms: 1 план, 2 планы, 5 планаў (and 21 план, 22 планы, 11 планаў). */
export function plural(count: number, one: string, few: string, many: string): string {
  const last = Math.abs(count) % 10;
  const lastTwo = Math.abs(count) % 100;
  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

const decimal = (value: number | string) => String(value).replace(".", ",");
const cuts = (count: number) => `${count} ${plural(count, "склейка", "склейкі", "склеек")}`;
const shots = (count: number) => `${count} ${plural(count, "план", "планы", "планаў")}`;
const razorCuts = (count: number) => `${count} ${plural(count, "разрэз", "разрэзы", "разрэзаў")}`;

export const be: Messages = {
  /* ------------------------- the fixed labels of the panel ------------------------- */

  guide: "Даведка",
  updates: "Абнаўленні",
  updatesTitle: "Праверыць абнаўленні",
  installUpdate: "Усталяваць абнаўленне",
  whatIsNew: "Што новага",

  timeline: "Таймлайн",
  refresh: "Абнавіць",
  refreshTitle: "Нанова прачытаць адкрыты таймлайн",
  chooseTimeline: "Выбраць файл таймлайна…",
  openTimeline: "Адкрыйце таймлайн і націсніце «Абнавіць».",
  dropTimeline: "У Resolve выберыце File > Export > Timeline…, тып файла «DaVinci Resolve Timeline Files (*.drt)», і перацягніце файл сюды.",
  cutWhat: "Што рэзаць",
  multicamClip: "Шматкамерны кліп",

  media: "Медыяфайлы",
  mediaHint: "Мікрафоны вымяраюцца ў вашых файлах на гэтым камп'ютары. Нічога нікуды не адпраўляецца.",
  addFiles: "Дадаць файлы…",
  addFolder: "Дадаць папку…",

  microphones: "Мікрафоны",
  microphonesHint: "Адзначце кожную аўдыядарожку, на якой запісаны мікрафон аднаго чалавека.",
  cameras: "Камеры",
  camerasHint: "Пакажыце, хто ў кадры кожнай камеры.",

  style: "Стыль",
  pace: "Тэмп",
  paces: { calm: "Спакойны", balanced: "Ураўнаважаны", lively: "Жвавы", custom: "Свой" },
  cutaways: "Перабіўкі",
  cutawaySources: { off: "Выключаны", mixed: "Суразмоўца і агульны план", listener: "Суразмоўца", wide: "Агульны план" },
  fineTuning: "Тонкія налады",
  minShot: "Найкарацейшы план",
  minTalk: "Не зважаць на рэплікі, карацейшыя за",
  cutLead: "Склейка раней за першае слова на",
  overlapMin: "Агульны план, калі гавораць адначасова даўжэй за",
  maxShot: "Перабіўка, калі план даўжэйшы за",
  cutawayLength: "Даўжыня перабіўкі",
  sensitivity: "Адчувальнасць да маўлення",
  bleedMargin: "Адсячэнне чужога голасу",
  unitSeconds: "с",
  unitMilliseconds: "мс",
  unitSecondsOrNever: "с (0 = ніколі)",
  unitDecibelsOrAutomatic: "дБ (0 = аўтаматычна)",
  unitDecibels: "дБ",
  resetSettings: "Скінуць налады",

  analyze: "Аналізаваць",
  cancel: "Скасаваць",
  remeasure: "Вымераць гук нанова",
  remeasureTitle: "Нанова прачытаць і вымераць гук",

  plan: "План",
  result: "Вынік",
  outputs: { import: "Новы таймлайн у гэтым праекце", file: "Файл таймлайна (.drt)" },
  offScreen: "Камеры па-за кадрам",
  offScreenChoices: { disable: "Адключаць", delete: "Выдаляць" },
  cutIt: "Змантаваць",
  markersOnly: "Толькі маркеры",

  log: "Журнал",
  copy: "Капіраваць",

  /* ------------------------------- numbers and units ------------------------------- */

  decimal,

  /* --------------------------------- the timeline --------------------------------- */

  noTimeline: "Ніводны таймлайн не адкрыты. Адкрыйце таймлайн у Resolve і націсніце «Абнавіць».",
  noTimelineLog: "Ніводны таймлайн не адкрыты.",
  noProject: "Праект не адкрыты.",
  noResolve: "Resolve не адказвае. Закрыйце гэтае акно і адкрыйце яго зноў праз Workspace > Workflow Integrations.",
  readingTimeline: "Чытанне таймлайна…",
  timelineInfo: (name, framesPerSecond, length) => `${name} · ${decimal(framesPerSecond)} кадр/с · ${length}`,
  timelineLog: (name, framesPerSecond, video, audio, multicam) =>
    `Таймлайн «${name}»: ${decimal(framesPerSecond)} кадр/с, відэадарожак: ${video}, аўдыядарожак: ${audio}, шматкамерных кліпаў: ${multicam}.`,
  modeTracks: "Дарожкі камер гэтага таймлайна",
  modeMulticam: "Шматкамерны кліп",
  hintMulticam: "Пераключае ракурс шматкамернага кліпа, план за планам. Вынік — новы таймлайн; гэты застаецца такім, як быў.",
  hintTracks: "Рэжа дарожкі камер гэтага таймлайна і адключае ўсё, чаго няма ў кадры. Вынік — новы таймлайн; гэты застаецца такім, як быў.",
  needDrt: (extension) =>
    `Файл ${extension} не можа вярнуць мантаж у Resolve. Экспартуйце таймлайн яшчэ раз і выберыце тып файла «DaVinci Resolve Timeline Files (*.drt)».`,

  /* ----------------------------------- media files ----------------------------------- */

  mediaFound: "ёсць",
  mediaMissing: "няма",
  mediaNeeded: (count) => `Не хапае файлаў з мікрафонамі: ${count}. Дадайце іх або папку, у якой яны ляжаць.`,
  mediaAllFound: "Усе файлы з мікрафонамі на месцы.",
  mediaAdded: (count) => `Дададзена файлаў: ${count}.`,

  /* ---------------------------- microphones and cameras ---------------------------- */

  useWav: "Узяць WAV…",
  useTrack: "Узяць дарожку",
  useWavTitle: "Вымераць WAV-файл гэтага ўдзельніка замест дарожкі",
  noAudioClips: "У гэтым таймлайне няма аўдыякліпаў.",
  noVideoClips: "У гэтым таймлайне няма відэакліпаў.",
  speakerOn: (track) => `Удзельнік на ${track}`,
  wideShotEveryone: "Агульны план (усе)",
  notACamera: "Не камера",
  needMicrophone: "Адзначце хаця б адну дарожку мікрафона.",
  needTwoCameras: "Патрэбны прынамсі дзве камеры, каб было паміж чым пераключацца.",
  needSpeakerCamera: "Прызначце хаця б адну камеру ўдзельніку.",
  noMicrophoneHasCamera: "Ні ў аднаго мікрафона няма камеры.",

  /* ------------------------------------ the plan ------------------------------------ */

  planReady: (count) => `План гатовы: ${cuts(count)}. Калі трэба, падпраўце стыль, а потым націсніце «Змантаваць».`,
  stats: (count, averageShotSec, longestShotSec) => `${cuts(count)} · сярэдні план ${decimal(averageShotSec.toFixed(1))} с · найдаўжэйшы ${longestShotSec.toFixed(0)} с`,
  cameraLane: (percent, count) => `${percent} % · ${shots(count)}`,
  speakerLane: (percent) => `гаворыць ${percent} %`,
  noSpeech: (tracks) => `Маўлення не знойдзена на ${tracks}. Праверце, ці адзначаны патрэбныя дарожкі, або павялічце адчувальнасць да маўлення ў тонкіх наладах.`,
  applyHintImport: "Мантаж з'явіцца як новы таймлайн побач з гэтым. У вашым таймлайне нічога не мяняецца.",
  applyHintFile:
    "Вы атрымаеце файл таймлайна. У Resolve выберыце File > Import > Timeline… і пакажыце гэты файл: мантаж з'явіцца як новы таймлайн, а ваш застанецца такім, як быў.",

  /* ---------------------------------- measuring ---------------------------------- */

  stepOf: (words, step, steps) => `${words} (${step} з ${steps})`,
  listening: (what) => `Праслухоўванне ${what}…`,
  cancelling: "Скасаванне…",
  cancelled: "Скасавана.",
  unequalResolution: "Усе мікрафоны мусяць быць вымераны з аднолькавым крокам па часе.",
  fileMissing: (file) => `Файла ${file} тут няма. Дадайце яго ў раздзеле «Медыяфайлы» або націсніце «Узяць WAV…» для гэтага мікрафона.`,
  fileNotFound: (path) => `Не ўдалося адкрыць ${path}. Аднавіце сувязь з медыя ў Resolve або націсніце «Узяць WAV…» для гэтага мікрафона.`,
  noSoundInFile: (file) => `У файле ${file} няма гуку.`,
  soundNotReadable: (file, codec) => `Гук у файле ${file} запісаны як ${codec}, і тут яго прачытаць немагчыма. Націсніце «Узяць WAV…» для гэтага мікрафона і выберыце яго WAV-файл.`,
  fileTypeUnknown: (file) => `Гук з файла ${file} тут прачытаць немагчыма: чытаюцца толькі файлы WAV, MOV, MP4 і M4A. Націсніце «Узяць WAV…» для гэтага мікрафона.`,
  fileDamaged: (file) => `Не ўдалося прачытаць ${file}: файл пабудаваны не так, як належыць файлам гэтага тыпу.`,
  trackWithoutFiles: (track) => `На ${track} ляжаць кліпы, якія не з'яўляюцца медыяфайламі. Націсніце «Узяць WAV…» для гэтага мікрафона.`,

  /* ----------------------------------- WAV files ----------------------------------- */

  wavTooShort: "Файл занадта кароткі, каб быць WAV-файлам.",
  wavNoHeader: "Гэта не WAV-файл (няма загалоўка RIFF/WAVE).",
  wavEncoding: (formatTag) => `Кадаванне WAV не падтрымліваецца (тэг фармату ${formatTag}). Патрэбны WAV у PCM або float.`,
  wavDamaged: "Загаловак WAV пашкоджаны (нуль каналаў, частаты або разраднасці).",
  wavBitDepth: (bits, float) => `Разраднасць WAV не падтрымліваецца: ${bits}${float ? " float" : ""}.`,
  wavDataBeforeFormat: "У WAV-файле аўдыяданыя ідуць раней за апісанне фармату.",
  wavNoData: "У WAV-файле няма аўдыяданых.",

  /* ------------------------------------- cutting ------------------------------------- */

  cuttingTracks: "Нарэзка дарожак камер…",
  cuttingMulticam: (count) => `Нарэзка шматкамернага кліпа на ${shots(count)}…`,
  importingTimeline: "Імпарт змантаванага таймлайна…",
  notImported: "Resolve не імпартаваў таймлайн.",
  importFailedSavedAside: (why, file) =>
    `Імпарт у адкрыты праект не ўдаўся (${why}). Замест гэтага мантаж захаваны ў файл ${file}; імпартуйце яго праз File > Import > Timeline….`,
  doneTracks: (count, switched, timeline) => `Гатова ў новым таймлайне «${timeline}»: ${razorCuts(count)}, пераключана кліпаў: ${switched}.`,
  doneMulticam: (count, timeline) => `Гатова: ${shots(count)} у новым таймлайне «${timeline}».`,
  doneTracksFile: (count, switched, file) =>
    `Гатова: ${razorCuts(count)}, пераключана кліпаў: ${switched}. Захавана ў файл ${file}. У Resolve выберыце File > Import > Timeline… і пакажыце гэты файл.`,
  doneMulticamFile: (count, file) => `Гатова: ${shots(count)}. Захавана ў файл ${file}. У Resolve выберыце File > Import > Timeline… і пакажыце гэты файл.`,
  markersAdded: (count, timeline) => `У «${timeline}» дададзена маркераў: ${count}.`,
  markersFile: (count, file) =>
    `Копія таймлайна з маркерамі (${count}) захавана ў файл ${file}. У Resolve выберыце File > Import > Timeline… і пакажыце гэты файл.`,
  markersRejected: "Resolve не прыняў маркеры.",
  reasons: { speech: "гаворыць", overlap: "гавораць разам", cutaway: "перабіўка", hold: "цішыня" },
  noAngle: (camera) => `Для «${camera}» няма ракурсу ў шматкамерным кліпе.`,
  timelineChanged: "У Resolve адкрыты не той таймлайн, які аналізаваўся. Націсніце «Абнавіць» і зрабіце аналіз нанова.",

  /* -------------------------------- the timeline file -------------------------------- */

  drtNotArchive: "Гэта не файл таймлайна Resolve. Экспартуйце таймлайн з тыпам файла «DaVinci Resolve Timeline Files (*.drt)».",
  drtNotTimeline: "У файле няма таймлайна. Экспартуйце таймлайн з Resolve праз File > Export > Timeline….",
  drtUnreadable: (what) => `Файл таймлайна запісаны так, як гэтая версія не ўмее чытаць (${what}).`,
  drtNoTrack: (track) => `У файле таймлайна няма відэадарожкі ${track}.`,
  drtNoClip: "Шматкамернага кліпа няма ў файле таймлайна.",
  drtNoAngle: (clip) => `Не ўдалося пераключыць ракурс кліпа «${clip}»: кліп запісаны так, як гэтая версія не ўмее чытаць.`,

  /* ------------------------------------ updates ------------------------------------ */

  lookingForUpdate: "Пошук новай версіі…",
  updateBanner: (version, current) => `Даступна версія ${version} (у вас ${current}).`,
  updateAvailable: (version) => `Даступна версія ${version}.`,
  newestVersion: (current) => `У вас найноўшая версія (${current}).`,
  newestVersionLog: "Праверка абнаўленняў: гэта найноўшая версія.",
  couldNotCheck: (why) => `Не ўдалося праверыць абнаўленні: ${why}`,
  updateCheckFailed: (why) => `Праверка абнаўленняў не ўдалася: ${why}`,
  releaseNotes: (version, notes) => `Што новага ў ${version}:\n${notes || "(без апісання)"}`,
  gitHubStatus: (status) => `GitHub адказаў са статусам ${status}.`,
  downloading: (version) => `Спампоўванне версіі ${version}…`,
  downloadFailed: (status) => `Спампоўванне не ўдалося: статус ${status}.`,
  notAPackage: "Спампаваны файл не з'яўляецца пакетам плагіна.",
  updateInstalled: (version) => `Версія ${version} усталявана. Перазапусціце DaVinci Resolve, каб яна запрацавала.`,
  installFailed: (why) => `Не ўдалося ўсталяваць абнаўленне (${why}). Замест гэтага адкрыта старонка спампоўвання; замяніце папку плагіна новай.`,
  notAVersion: (value) => `Гэта не версія: ${value}`,

  /* ----------------------------------- language ----------------------------------- */

  languageChosen: "Мова: беларуская",
};
