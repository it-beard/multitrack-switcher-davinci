/**
 * Builds both editions from the same sources.
 *
 *   node scripts/build.ts            builds both
 *   node scripts/build.ts page       the web page for the free Resolve      -> docs/app/
 *   node scripts/build.ts studio     the Resolve Studio plugin              -> dist/studio/<plugin id>/
 *
 * The page is built into docs/, the folder GitHub Pages serves, and is
 * committed: the website is whatever is in the repository.
 */

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { build, type BuildOptions } from "esbuild";

import { PLUGIN_ID } from "../src/config.ts";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const version = (JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string }).version;

export const PAGE_FOLDER = join(root, "docs", "app");
export const STUDIO_FOLDER = join(root, "dist", "studio", PLUGIN_ID);

/** Where the website lives. The page's own address is this plus "app/". */
export const SITE = "https://it-beard.github.io/multitrack-switcher-davinci/";

const common: BuildOptions = {
  bundle: true,
  target: "es2022",
  legalComments: "none",
  define: { __VERSION__: JSON.stringify(version) },
  logLevel: "warning",
};

/** The panel's script for a browser window. */
const panel = (entry: string, outfile: string) => build({ ...common, entryPoints: [join(root, entry)], outfile, format: "iife", platform: "browser", minify: true });

const pageHtml = () => readFileSync(join(root, "app", "index.html"), "utf8");

/** The name of the public page in a browser tab and in search results. The plugin's window keeps the plain name. */
const PAGE_TITLE = "Multitrack Switcher: Automatic Multicam for Free DaVinci Resolve";
const PAGE_DESCRIPTION = "Automatic multicam editing for the free DaVinci Resolve: drop the exported timeline here and get it back cut to whoever is talking. Your files stay with you.";

/** The page once more for search engines, as Schema.org data. A data block: the page's own rules about scripts do not touch it. */
const pageData = () =>
  JSON.stringify(
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Multitrack Switcher for DaVinci Resolve",
      description: PAGE_DESCRIPTION,
      url: `${SITE}app/`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any, in a current web browser",
      browserRequirements: "A current browser; Chrome or Edge to read AAC sound inside MOV and MP4 files",
      softwareVersion: version,
      isAccessibleForFree: true,
      license: "https://www.apache.org/licenses/LICENSE-2.0",
      inLanguage: ["en", "be", "be-Latn", "pl"],
      softwareHelp: { "@type": "CreativeWork", url: SITE },
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    null,
    2,
  ).replace(/<\//g, "<\\/");

/** What only the public page says about itself: to search engines, and to the browser about what it may load. */
const pageHead = () => `<meta name="description" content="${PAGE_DESCRIPTION}" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'" />
    <link rel="canonical" href="${SITE}app/" />
    <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
    <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large" />
    <meta name="theme-color" content="#1c1c21" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Multitrack Switcher for DaVinci Resolve" />
    <meta property="og:title" content="${PAGE_TITLE}" />
    <meta property="og:description" content="${PAGE_DESCRIPTION}" />
    <meta property="og:url" content="${SITE}app/" />
    <meta property="og:image" content="${SITE}images/social-preview.png" />
    <meta property="og:image:width" content="1280" />
    <meta property="og:image:height" content="640" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${PAGE_TITLE}" />
    <meta name="twitter:description" content="${PAGE_DESCRIPTION}" />
    <meta name="twitter:image" content="${SITE}images/social-preview.png" />
    <script type="application/ld+json">
${pageData()}
    </script>`;

/** The plugin's window loads its own files and asks GitHub for new releases; nothing else. */
const STUDIO_HEAD = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src https://api.github.com; base-uri 'none'; form-action 'none'" />`;

export async function buildPage(folder = PAGE_FOLDER): Promise<void> {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  await panel("src/page.ts", join(folder, "index.js"));
  writeFileSync(
    join(folder, "index.html"),
    pageHtml()
      .replace(/<title>[^<]*<\/title>/, `<title>${PAGE_TITLE}</title>`)
      .replace("<!-- head -->", pageHead()),
  );
  cpSync(join(root, "app", "styles.css"), join(folder, "styles.css"));
}

export async function buildStudio(folder = STUDIO_FOLDER): Promise<void> {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  await panel("src/studio.ts", join(folder, "index.js"));
  // The two scripts that run outside the page: Electron loads them as CommonJS.
  const shell: BuildOptions = { ...common, format: "cjs", platform: "node", external: ["electron", "electron/renderer", "*.node"] };
  await build({ ...shell, entryPoints: [join(root, "studio", "main.ts")], outfile: join(folder, "main.js") });
  // The preload script runs sandboxed: it may require "electron" and nothing else.
  await build({ ...shell, entryPoints: [join(root, "studio", "preload.ts")], outfile: join(folder, "preload.js") });
  writeFileSync(join(folder, "index.html"), pageHtml().replace("<!-- head -->", STUDIO_HEAD));
  cpSync(join(root, "app", "styles.css"), join(folder, "styles.css"));
  writeFileSync(join(folder, "manifest.xml"), readFileSync(join(root, "studio", "manifest.xml"), "utf8").replace("__VERSION__", version));
  // Resolve starts the plugin as an Electron application, which wants to know its entry point. Not an ES module: main.js is CommonJS.
  writeFileSync(join(folder, "package.json"), `${JSON.stringify({ name: "multitrack-switcher", version, description: "Multitrack Switcher for DaVinci Resolve Studio", main: "main.js" }, null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const what = process.argv[2] ?? "all";
  if (what === "all" || what === "page") {
    await buildPage();
    console.log(`Page ${version} -> ${PAGE_FOLDER}`);
  }
  if (what === "all" || what === "studio") {
    await buildStudio();
    console.log(`Studio plugin ${version} -> ${STUDIO_FOLDER}`);
  }
}
