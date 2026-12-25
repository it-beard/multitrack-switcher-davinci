/**
 * The words inside the banner and the diagram (hero.html), language by
 * language. Belarusian in Latin script is not written here: pictures.ts makes
 * it from the Cyrillic by the rules of src/i18n/lacinka.ts.
 */

export interface PictureWords {
  host: string;
  guest: string;
  wide: string;
  mic: string;
  cut: string;
  /** The three cameras of the diagram's legend. */
  legend: [string, string, string];
  /** The notes under the cut, two lines each. */
  notes: [[string, string], [string, string], [string, string]];
  chips: [string, string, string];
  /** The line under the name. */
  tag: string;
  /** The sentence of the banner; <b> marks what stands out. */
  sub: string;
  /** The line at the bottom of the card for link previews. */
  foot: string;
}

export const WORDS: Record<"en" | "be" | "pl", PictureWords> = {
  en: {
    host: "Host",
    guest: "Guest",
    wide: "Wide",
    mic: "MIC",
    cut: "THE CUT",
    legend: ["Camera 1 · host", "Camera 2 · guest", "Camera 3 · wide"],
    notes: [
      ["Speaker talks:", "their camera"],
      ["Both talk:", "the wide shot"],
      ["Long take: a short", "cutaway to the listener"],
    ],
    chips: ["FREE", "OPEN SOURCE", "DAVINCI RESOLVE"],
    tag: "for DaVinci Resolve",
    sub: "Automatic multicam editing for podcasts. It <b>listens to every microphone</b> and <b>cuts to whoever is talking</b>.",
    foot: "Free, in the free Resolve too",
  },
  be: {
    host: "Вядоўца",
    guest: "Госць",
    wide: "Агульны",
    mic: "МІК",
    cut: "МАНТАЖ",
    legend: ["Камера 1 · вядоўца", "Камера 2 · госць", "Камера 3 · агульны план"],
    notes: [
      ["Гаворыць адзін:", "яго камера"],
      ["Гавораць абое:", "агульны план"],
      ["Доўгі план: кароткая", "перабіўка на слухача"],
    ],
    chips: ["БЯСПЛАТНА", "АДКРЫТЫ КОД", "DAVINCI RESOLVE"],
    tag: "для DaVinci Resolve",
    sub: "Аўтаматычны шматкамерны мантаж падкастаў. <b>Слухае кожны мікрафон</b> і <b>пераключае камеру на таго, хто гаворыць</b>.",
    foot: "Бясплатна, і ў бясплатным Resolve таксама",
  },
  pl: {
    host: "Gospodarz",
    guest: "Gość",
    wide: "Ogólny",
    mic: "MIK",
    cut: "MONTAŻ",
    legend: ["Kamera 1 · gospodarz", "Kamera 2 · gość", "Kamera 3 · plan ogólny"],
    notes: [
      ["Mówi jedna osoba:", "jej kamera"],
      ["Mówią oboje:", "plan ogólny"],
      ["Długie ujęcie: krótka", "przebitka na słuchacza"],
    ],
    chips: ["ZA DARMO", "OPEN SOURCE", "DAVINCI RESOLVE"],
    tag: "dla DaVinci Resolve",
    sub: "Automatyczny montaż wielokamerowy podcastów. <b>Słucha każdego mikrofonu</b> i <b>przełącza kamerę na tego, kto mówi</b>.",
    foot: "Za darmo, także w darmowym Resolve",
  },
};
