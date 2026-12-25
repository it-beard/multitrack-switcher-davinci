/**
 * Renders the pictures of the README and of the website into docs/images/.
 *
 *   node scripts/pictures.ts                  every picture
 *   node scripts/pictures.ts --media <folder> the media of the demo timeline, to make
 *                                             scripts/pictures/episode.drt in Resolve again
 *
 * The panel pictures are the real page for the free Resolve, built as it
 * ships and driven in headless Chrome: the demo timeline is dropped on it,
 * the two microphones of a made-up conversation are added, and the buttons
 * are pressed. Nothing in them is drawn by hand.
 *
 * docs/images/resolve-timeline.png is not made here: it is a picture of the
 * real Resolve window (see docs/development.md).
 *
 * Needs Google Chrome and ffmpeg; set CHROME to use another browser.
 */

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { lacinka } from "../src/i18n/lacinka.ts";
import { launch, serve, type Page } from "./browser.ts";
import { buildPage, root } from "./build.ts";
import { CAMERAS, DURATION_SEC, FRAMES_PER_SECOND, microphoneFiles } from "./pictures/conversation.ts";
import { WORDS, type PictureWords } from "./pictures/words.ts";

const ffmpeg = (...args: string[]) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });

/* ------------------------- the media of the demo timeline ------------------------- */

const mediaAt = process.argv.indexOf("--media");
if (mediaAt !== -1) {
  const folder = process.argv[mediaAt + 1];
  if (!folder) {
    console.error("Usage: node scripts/pictures.ts --media <folder>");
    process.exit(2);
  }
  mkdirSync(folder, { recursive: true });
  for (const microphone of microphoneFiles()) writeFileSync(join(folder, microphone.name), microphone.bytes);
  for (const camera of CAMERAS) {
    const picture = `color=c=${camera.background}:s=640x360:r=${FRAMES_PER_SECOND}:d=${DURATION_SEC},drawtext=fontfile=/System/Library/Fonts/Helvetica.ttc:text='${camera.title}':fontsize=90:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2`;
    ffmpeg("-f", "lavfi", "-i", picture, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "30", "-pix_fmt", "yuv420p", "-g", String(FRAMES_PER_SECOND * 2), join(folder, camera.file));
  }
  console.log(`The media of the demo timeline is in ${folder}`);
  process.exit(0);
}

/* ----------------------------------- languages ----------------------------------- */

/** Every string of the words, through `turn`. */
const turned = (words: PictureWords, turn: (text: string) => string): PictureWords => JSON.parse(JSON.stringify(words), (_, value: unknown) => (typeof value === "string" ? turn(value) : value)) as PictureWords;

const LANGS: Record<string, PictureWords> = { ...WORDS, "be-Latn": turned(WORDS.be, lacinka) };

/**
 * The languages of the pictures: the code the panel and the banner know, the
 * ending of the picture files, and the decimal sign of the language.
 */
const LANGUAGES = [
  { code: "en", suffix: "", decimal: "." },
  { code: "be", suffix: ".be", decimal: "," },
  { code: "be-Latn", suffix: ".be-latn", decimal: "," },
  { code: "pl", suffix: ".pl", decimal: "," },
];

const PANEL_WIDTH = 430;
/** The height of a frame of the animation: enough for the plan and the line under "Cut it" in every language. */
const FRAME_HEIGHT = 1000;

/* ------------------------------------ pictures ------------------------------------ */

const out = join(root, "docs", "images");
const work = mkdtempSync(join(tmpdir(), "mts-pictures-"));
mkdirSync(out, { recursive: true });

/** A PNG of the top-left `width` x `height` of the page, at twice the CSS size. */
async function capture(page: Page, width: number, height: number, file: string, y = 0): Promise<void> {
  const { data } = (await page.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y, width, height, scale: 1 } })) as { data: string };
  writeFileSync(file, Buffer.from(data, "base64"));
}

try {
  // The page as it ships, the banner, and the words of the banner.
  const site = join(work, "site");
  await buildPage(join(site, "app"));
  cpSync(join(root, "docs", "favicon.svg"), join(site, "favicon.svg"));
  cpSync(join(root, "scripts", "pictures", "hero.html"), join(site, "hero.html"));
  writeFileSync(join(site, "words.js"), `window.LANGS = ${JSON.stringify(LANGS)};\n`);
  const media = join(work, "media");
  mkdirSync(media);
  const microphones = microphoneFiles().map((microphone) => {
    writeFileSync(join(media, microphone.name), microphone.bytes);
    return join(media, microphone.name);
  });

  const server = await serve(site);
  const browser = await launch();
  try {
    /* The banner, the card for link previews and the diagram. */
    const banner = async (query: string, width: number, height: number, file: string) => {
      const page = await browser.page({ width, height, scale: 2 });
      await page.goto(`${server.url}hero.html${query ? `?${query}` : ""}`);
      await capture(page, width, height, file);
    };
    for (const { code, suffix } of LANGUAGES) {
      const lang = code === "en" ? "" : `lang=${code}`;
      await banner(lang, 1280, 520, join(out, `hero${suffix}.png`));
      await banner(["art", lang].filter(Boolean).join("&"), 588, 360, join(out, `cut-diagram${suffix}.png`));
      console.log(`hero${suffix}.png, cut-diagram${suffix}.png`);
    }
    // The card for link previews, at the size GitHub asks for. It is uploaded by hand under Settings > Social preview.
    await banner("social", 1280, 640, join(work, "social.png"));
    ffmpeg("-i", join(work, "social.png"), "-vf", "scale=1280:640:flags=lanczos", join(out, "social-preview.png"));
    console.log("social-preview.png");

    /* The panel in each of its languages. */
    for (const { code, suffix, decimal } of LANGUAGES) {
      const page = await browser.page({ width: PANEL_WIDTH, height: FRAME_HEIGHT, scale: 2 });
      const app = `${server.url}app/`;
      // Every language starts from an empty storage, so that neither a style nor a language is carried over.
      await page.goto(app);
      await page.evaluate("localStorage.clear()");
      await page.goto(code === "en" ? app : `${app}?lang=${code}`);
      // The log is a record for bug reports, not part of the story.
      await page.evaluate(`document.getElementById("log-section").style.display = "none"`);
      const idle = `!document.getElementById("analyze").disabled`;
      const choose = (id: string, value: string) => page.evaluate(`(() => { const field = document.getElementById(${JSON.stringify(id)}); field.value = ${JSON.stringify(value)}; field.dispatchEvent(new Event("change", { bubbles: true })); })()`);
      // A number field writes its number the way the region settings of this computer do (1.5 or 1,5),
      // whatever the language of the page. A picture shows it the way its own language does.
      const numbers = () =>
        page.evaluate(`document.querySelectorAll("#advanced input").forEach((field) => {
          if (field.type === "number") {
            // The look of a number field belongs to its type: keep it when the type goes.
            const look = getComputedStyle(field);
            for (const name of ["flex", "width", "padding", "border", "borderRadius", "backgroundColor", "color", "font", "boxSizing"]) field.style[name] = look[name];
            field.type = "text";
          }
          field.value = field.value.replace(/[.,]/, ${JSON.stringify(decimal)});
        })`);
      const scrollTo = (id: string | null) => page.evaluate(`(() => { const main = document.getElementById("content"); main.scrollTop = ${id ? `document.getElementById(${JSON.stringify(id)}).offsetTop - main.offsetTop - 6` : "0"}; })()`);

      // From an empty page to a plan, then three other styles: [what to do first, seconds on screen].
      const frames: Array<[step: () => Promise<unknown>, seconds: number]> = [
        [async () => {}, 1.6],
        [
          async () => {
            await page.setFiles("#timeline-input", [join(root, "scripts", "pictures", "episode.drt")]);
            await page.waitFor(`!document.getElementById("mapping").classList.contains("hidden")`);
            await page.setFiles("#media-input", microphones);
            await page.waitFor(`document.querySelectorAll("#media-list .badge.ok").length === ${microphones.length}`);
          },
          2.2,
        ],
        [
          async () => {
            await page.evaluate(`document.getElementById("analyze").click()`);
            await page.waitFor(`!document.getElementById("preview").classList.contains("hidden") && ${idle}`, 120_000);
            await scrollTo("mapping");
          },
          3.0,
        ],
        [() => choose("pace", "lively"), 2.4],
        [() => choose("pace", "calm"), 2.4],
        [() => choose("cutawaySource", "off"), 2.4],
      ];
      const list: string[] = [];
      let last = "";
      for (const [i, [step, seconds]] of frames.entries()) {
        await step();
        last = join(work, `frame${suffix}-${i}.png`);
        await capture(page, PANEL_WIDTH, FRAME_HEIGHT, last);
        list.push(`file '${last}'`, `duration ${seconds}`);
      }
      list.push(`file '${last}'`);
      writeFileSync(join(work, "frames.txt"), `${list.join("\n")}\n`);
      const filter = "scale=iw*3/4:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none";
      ffmpeg("-f", "concat", "-safe", "0", "-i", join(work, "frames.txt"), "-vf", filter, "-fps_mode", "vfr", "-loop", "0", join(out, `panel-demo${suffix}.gif`));
      console.log(`panel-demo${suffix}.gif`);

      // The fine tuning, opened, with the defaults in it.
      await page.evaluate(`document.getElementById("reset-settings").click()`);
      await page.evaluate(`document.getElementById("advanced-toggle").click()`);
      await scrollTo("style");
      await numbers();
      const height = await page.evaluate<number>(`Math.ceil(document.getElementById("style").getBoundingClientRect().height) + 12`);
      const top = await page.evaluate<number>(`Math.floor(document.getElementById("style").getBoundingClientRect().top) - 6`);
      await capture(page, PANEL_WIDTH, Math.min(height, FRAME_HEIGHT - top), join(out, `panel-settings${suffix}.png`), top);
      console.log(`panel-settings${suffix}.png`);
      if (page.errors.length > 0) throw new Error(`The page reported errors:\n${page.errors.join("\n")}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
console.log(`Pictures are in ${out}`);
