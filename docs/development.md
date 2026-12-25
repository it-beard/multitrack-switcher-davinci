# Multitrack Switcher for DaVinci Resolve: developer notes

What Multitrack Switcher does and how to use it is described in the [main README](../README.md). This page is for building, testing and releasing it.

Both editions are one TypeScript code base. Node 24 runs the TypeScript directly, esbuild bundles it, and there is no UI framework.

- **The page for the free DaVinci Resolve** is a static web page. The user gives it a timeline file exported from Resolve and gets a cut timeline file back.
- **The plugin for DaVinci Resolve Studio** is a Workflow Integration plugin: the same panel in a window inside Resolve, which asks Resolve for the timeline and puts the cut one into the project itself.

Why there are two: [resolve-scripting-limits.md](resolve-scripting-limits.md). How the cut travels: [resolve-timeline-files.md](resolve-timeline-files.md).

## Build and install

```sh
npm install
npm run build            # the page -> docs/app/, the plugin -> dist/studio/com.itbeard.multitrackswitcher/
npm run package          # builds release/multitrack-switcher-resolve-studio-<version>.zip
npm run plugin:install   # builds the plugin and copies it into Resolve's plugins folder
npm run plugin:remove    # deletes it from there
```

The page is built into `docs/`, the folder GitHub Pages serves, and the build is committed: the website is whatever is in the repository. `test/page.test.ts` fails when `docs/app/` is not a fresh build. To try the page, serve `docs/` with any static server (for example `python3 -m http.server -d docs 8080`) and open `/app/`.

Resolve Studio looks for plugins in `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/` on macOS and in `%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\` on Windows. It reads the folder when it starts, so restart it after installing. The free Resolve never looks there, and Linux has no Workflow Integrations.

The plugin talks to Resolve through Blackmagic's `WorkflowIntegration.node`. That file is theirs and is not shipped: `studio/main.ts` loads it from the Resolve installation, where it lies next to Blackmagic's sample plugin.

## Layout

| Path | Contents |
| --- | --- |
| `src/core/` | The engine, with no Resolve in it: WAV reading, speech detection, the director, frame planning, version comparison. Mostly copies from the Premiere version, see [Files taken from the Premiere version](#files-taken-from-the-premiere-version). |
| `src/audio/` | Measuring a microphone straight from the media: chosen channels of a WAV file, uncompressed and AAC sound inside MOV, MP4 and M4A files. |
| `src/resolve/` | Reading and cutting Resolve's timeline files, and writing markers into them. |
| `src/ui/` | The panel: `session.ts` is everything between the buttons and is tested without a page, `panel.ts` is the buttons. |
| `src/host/` | What the panel needs from its surroundings (`host.ts`), once for the page (`page.ts`) and once for the plugin (`studio.ts`). |
| `src/i18n/` | Every sentence the panel can show, per language. |
| `app/` | The markup and the styles of the panel, shared by both editions. `body[data-kind]` hides what belongs to the other one. |
| `studio/` | The shell of the Studio plugin: manifest, Electron main process, preload script, and the check of an update package before it is installed (`install.ts`). |
| `docs/` | The website, with the built page for the free Resolve in `docs/app/`. |
| `scripts/` | Build, package, install, release, pictures, website, fixtures, test media. |
| `test/` | Unit tests; `test/browser/` drives the built page in Chrome and the built plugin in Electron. |

## Tests

```sh
npm test               # unit tests, the website and the READMEs
npm run typecheck
npm run test:browser   # the page in headless Chrome, the plugin in Electron
```

`npm run test:browser` needs Google Chrome (or another browser named in the `CHROME` environment variable) and Electron's program (`node node_modules/electron/install.js` if `npm install` skipped it).

- `test/browser/page.browser.ts` drops a real exported timeline on the built page, adds microphones, analyses, cuts, and reads the downloaded timeline file back. Two of its tests, compressed sound and the multicam clip, need the media of `npm run test-media` and are skipped without it.
- `test/browser/studio.browser.ts` starts the built plugin the way Resolve starts it, as an Electron application. Resolve itself is replaced by `resolve-stand-in.cjs`, which answers the same calls from a JSON file. This proves everything on this side of Resolve: the window, the sandbox, the requests between the window and the main process, reading the media from the disk, and what is asked of Resolve and in which order. One of its tests installs a newer version over a copy of the plugin. It cannot prove that Resolve Studio behaves like the stand-in.

The fixtures in `test/fixtures/` are real exports of Resolve, reduced by `npm run fixture`; see [resolve-timeline-files.md](resolve-timeline-files.md#turning-an-export-into-a-test-fixture).

### What has been verified

- The test suites above.
- In the free DaVinci Resolve 21.2.2 on macOS, on 25 December 2026: timelines exported from it, cut by this code and imported again. Cameras on tracks with "Disable" and with "Delete", cameras whose picture is linked to their sound, a camera that never gets on screen, a multicam clip, and markers. Cuts are frame accurate, every piece plays on from the frame where its camera was, clips stay linked to the media in the project without a second copy in the media pool, and disabled clips stay disabled.
- The page itself, in Chrome on macOS: the cut and the "Markers only" file of a timeline whose microphones are inside the camera files, imported into that Resolve.
- A timeline of 2 hours 25 minutes with two cameras: 966 cuts, written by the page in under a tenth of a second and imported by Resolve in about a second. The speed figures of the README come from this run.
- Measuring sound, against the test media: a microphone read as one channel of a stereo file gives exactly the loudness of its own WAV file, and as uncompressed sound inside a MOV file the same to within 0.02 dB. AAC inside MOV and MP4 files is decoded in Chrome and leads to a plan; its loudness was not compared number by number, and the plugin's Electron was tried with WAV files only.
- **Not run in a real DaVinci Resolve Studio.** Nobody with Studio has tried the plugin yet. It is tested only against the stand-in. The scripting calls it makes (`Timeline.Export`, `MediaPool.ImportTimelineFromFile`, `Project.SetCurrentTimeline`, `Timeline.AddMarker`) were tried in the Console of the free Resolve, in Lua, where they behave as the stand-in does. The README says that the plugin is untested.
- Windows: the code handles Windows paths, but nobody has run either edition there.
- Not checked: media whose frame rate differs from the timeline's, clips with a changed speed, files with several audio streams.

## Testing in the real Resolve

`npm run test-media` writes a made-up conversation of two people into `test-media/`, which is not committed: two cameras and two microphones, and the same sound inside the camera files and as one stereo file. It needs ffmpeg with the drawtext filter and ends by printing the cut the engine plans. Each camera file names itself in the picture, counts its frames, shows its timecode and lights a lamp while its speaker talks, so a cut can be judged by eye: the lamp of the camera on screen is lit, and the frame counter runs on without a jump. The two cameras start at different timecodes (`01:00:00:00` and `02:30:10:12`), so a file that mixes up source timecode and position in the file shows it at once.

### The test timeline

The media is three minutes at 24 frames per second, the frame rate of a new Resolve project.

| Track | Clip | Position |
| --- | --- | --- |
| V2 | `cam2.mov` | From the start of the timeline, whole |
| V1 | `cam1.mov` | From the start of the timeline, whole |
| A1 | `mic1.wav` | From the start of the timeline, whole |
| A2 | `mic2.wav` | From the start of the timeline, whole |

Export it with **File > Export > Timeline** as a DaVinci Resolve Timeline File into `test-media/exports/`, give the file to the page, and import what the page hands back with **File > Import > Timeline**. [resolve-timeline-files.md](resolve-timeline-files.md#how-to-repeat-the-check) has the Console lines that print a timeline as numbers and that export and import without the menus.

An export holds the folder of the media, home folder included. It becomes a fixture only through `npm run fixture`.

## Updates and releases

The page needs no release: it is `docs/app/`, and GitHub Pages serves whatever is on `main`. Its content security policy forbids every network request, so it never looks for anything.

The Studio plugin looks at the [releases of the repository](https://github.com/it-beard/multitrack-switcher-davinci/releases) for a higher version that carries the plugin package, a file named `…-studio-….zip` (`PACKAGE` in `src/core/update.ts`; the download button of the website looks for the same name). The repository that is checked is set in `src/config.ts`.

**Install update** in the banner makes the plugin replace itself. On the request of the panel the main process (`studio/main.ts`) calls `studio/install.ts`, which downloads the package and decides whether it may be installed. The download uses Node's own `https` and not `fetch`, because Resolve brings its own Electron and an older one has no `fetch` in the main process. The rules: the address must be a release download of this repository on `github.com`, the package at most 8 MB, its manifest must carry this plugin's id and exactly the offered version, that version must be newer than the installed one, and the folder inside may hold only plain files with the extensions the plugin is made of. The files are first written next to the old ones and then renamed over them, so a failure leaves the old version whole; files that are not in the package stay where they are. If anything fails, the panel opens the release page and says so. In a test the environment variable `MTS_UPDATE_FILE` names a package on the disk to use instead of a download.

To publish a version:

```sh
npm version 1.1.0 --no-git-tag-version      # also becomes the plugin's version
npm run build && npm run site:sync           # the page and the website name it
git commit -am "Multitrack Switcher for DaVinci Resolve 1.1.0" && git push
npm run release -- --notes "What changed"   # tests, packages, creates the GitHub release with the zip
```

`npm run release -- --dry-run` shows what would be published; `--prerelease` makes a test release. It needs the GitHub CLI (`gh`), logged in with access to the repository.

The version is also written in the "At a glance" table of every hand-written README, by hand. The tests fail until it matches, so `npm run release` will not publish with an old one.

## Website

[it-beard.github.io/multitrack-switcher-davinci](https://it-beard.github.io/multitrack-switcher-davinci/) is served by GitHub Pages from the `docs/` folder of `main`. Pushing to `main` publishes it.

| File | What it is | How it changes |
| --- | --- | --- |
| `docs/index.html` | The page. All of its text is in the markup, so it reads the same with scripts off | By hand |
| `docs/be/index.html`, `docs/pl/index.html` | The same page in Belarusian and in Polish | By hand, together with the English one |
| `docs/be-latn/index.html` | The Belarusian page in Latin script (łacinka) | `npm run site:sync`, from `docs/be/index.html` |
| The blocks between `<!-- alternates -->`, `<!-- languages -->`, `<!-- language-links -->` and `<!-- auto-language -->` comments of each page | What every language shares: the `hreflang` links, the language switcher of the top bar, the language links of the footer, and on the main page the script that opens the visitor's own language | `npm run site:sync` |
| `docs/app/` | The page for the free Resolve | `npm run build` |
| `docs/site.css`, `docs/site.js` | The look of the site and its small script, shared by every language | By hand |
| `FAQPage` and `HowTo` data inside each `index.html` | The questions and the steps again, as Schema.org JSON-LD for search engines | `npm run site:sync` |
| The `width` and `height` of every picture, and the `data-label` of table cells | The size read from the picture itself; the column names a table shows on a phone, where its rows are stacked | `npm run site:sync` |
| `docs/llms-full.txt`, `docs/<language>/llms-full.txt` | The whole page as Markdown, for language models, once per language | `npm run site:sync` |
| `docs/llms.txt` | A short summary with links, in the [llms.txt](https://llmstxt.org/) format | By hand; `site:sync` only sets the version |
| `docs/sitemap.xml` | The address of each language's page and of the page for the free Resolve, with the day the site says it was last updated | `npm run site:sync` |
| `docs/.nojekyll` | Tells GitHub Pages to serve the folder as it is | Never |

```sh
npm run site:sync             # after any change to a page or to README.be.md, and after a version bump
npm run site:sync -- --check  # says whether anything is out of date, changes nothing
```

`site:sync` (`scripts/site-sync.ts`) reads each visible page and writes the derived forms from it, so they cannot say different things. `test/site.test.ts` fails when any of this is out of date, when a link inside a page leads nowhere, or when a translation no longer has the sections, questions, pictures and figures of the English page.

Still by hand, in every hand-written `index.html` and in `llms.txt`: the release date, the "last updated" date, and the speed figures, which are measurements and should be taken again from the panel's log when they are replaced. The comparison with AutoPod says which day its facts were read on; check its site again before changing that date. The main README repeats the comparison and part of the FAQ.

The head of `docs/app/index.html` (title, description, canonical address, structured data, content security policy) is written by `scripts/build.ts`.

The site shares its host, `it-beard.github.io`, with the site of the Premiere version, and on purpose the key under which the chosen language is remembered (`mts.site.language`): a visitor who picked Belarusian there gets Belarusian here.

### Repository settings on GitHub

These are set by hand in the repository's **About** box and settings; nothing in the code sets them.

- **Description:** Free, open-source AutoPod alternative for DaVinci Resolve, the free edition included: automatic multicam podcast editing that cuts to whoever is talking.
- **Website:** `https://it-beard.github.io/multitrack-switcher-davinci/`
- **Topics:** `davinci-resolve`, `davinci-resolve-studio`, `davinci-resolve-plugin`, `workflow-integration`, `autopod-alternative`, `camera-switching`, `multicam`, `multicam-editing`, `open-source`, `podcast`, `podcast-editing`, `typescript`, `video-editing`, `video-editing-automation`, `video-podcast`
- **Pages:** deploy from the branch `main`, folder `/docs`.
- **Social preview:** `docs/images/social-preview.png`, see [Pictures](#pictures-in-the-readme-and-on-the-website).

### Search engines

Two files in `docs/` exist only for search engines. Neither is linked from a page, and both have to stay.

| File | What it is |
| --- | --- |
| `docs/google3d1a670e8adfb24a.html` | Proof of ownership for Google Search Console. It is the file of the Premiere site, copied as it is: Google gives one account the same file for all its sites. Google checks it again from time to time, and removing it loses the verification. |
| `docs/4d692e3a991280e30abcb4ed7f19e102.txt` | The key for [IndexNow](https://www.indexnow.org/). It is meant to be public: it proves that whoever sends the request can also put files on the site. |

**Google** is registered once, by the owner of the Google account, in [Search Console](https://search.google.com/search-console): add `https://it-beard.github.io/multitrack-switcher-davinci/` as a property of the kind "URL prefix", verify it with the HTML file, then submit `sitemap.xml` under **Sitemaps**. After that Google finds changes through the sitemap.

**Bing, Yandex and the other engines behind IndexNow** can be told that the pages changed, so they read them again sooner. After a change is live, send:

```sh
curl -sS -o /dev/null -w '%{http_code}\n' https://api.indexnow.org/indexnow \
  -H 'Content-Type: application/json; charset=utf-8' \
  -d '{"host":"it-beard.github.io","key":"4d692e3a991280e30abcb4ed7f19e102","keyLocation":"https://it-beard.github.io/multitrack-switcher-davinci/4d692e3a991280e30abcb4ed7f19e102.txt","urlList":["https://it-beard.github.io/multitrack-switcher-davinci/","https://it-beard.github.io/multitrack-switcher-davinci/be/","https://it-beard.github.io/multitrack-switcher-davinci/be-latn/","https://it-beard.github.io/multitrack-switcher-davinci/pl/","https://it-beard.github.io/multitrack-switcher-davinci/app/"]}'
```

`200` or `202` means it was accepted. Send it only when the pages really changed.

## Translations

The README, the website and the panel exist in English, in Belarusian and in Polish, and the Belarusian text exists in two alphabets. English is the original; a translation is changed in the same commit as the English text.

| | English | Belarusian | Belarusian in Latin script (łacinka) | Polish |
| --- | --- | --- | --- | --- |
| Language tag | `en` | `be` | `be-Latn` | `pl` |
| README | `README.md` | `README.be.md` | `README.be-latn.md` (generated) | `README.pl.md` |
| Page | `docs/index.html` | `docs/be/index.html` | `docs/be-latn/index.html` (generated) | `docs/pl/index.html` |
| Pictures in `docs/images/` | `hero.png`, `cut-diagram.png`, `panel-demo.gif`, `panel-settings.png` | the same with `.be` before the ending | with `.be-latn` | with `.pl` |
| Panel | `src/i18n/en.ts` | `src/i18n/be.ts` | `src/i18n/be-latn.ts` (made from `be.ts` when the panel starts) | `src/i18n/pl.ts` |

- The Belarusian text follows the official orthography (the 2008 rules), not the classical one.
- **Nothing in łacinka is written by hand.** `src/i18n/lacinka.ts` turns the Cyrillic text into the traditional Latin alphabet by rule. `npm run site:sync` makes `docs/be-latn/` and `README.be-latn.md` with it, and the panel makes its dictionary the same way. To change a word there, change the Cyrillic text; to change how a letter comes out, change the rules in the Premiere repository, where `lacinka.ts` comes from.
- The panel speaks every one of these languages, so each translated README and page names the buttons and settings as the panel shows them in that language. Resolve's own menus stay in English.
- A language is named by its own name ("Беларуская", "Polski"), never shown as a flag. The language list of a page is not a `<details>` element: every `<details>` of a page is read as a question of the FAQ.
- The main page, and only it, sends a visitor on to the page in the first language of their browser that the site has. A language picked in the switcher or in the footer is remembered and wins from then on.
- `test/site.test.ts` and `test/readme.test.ts` compare each translation with the English original. They cannot tell whether the words still mean the same, so read the translated paragraph again when you change the English one.
- The page for the free Resolve opens in English; a link such as `app/?lang=pl` opens it in another language, and the translated pages of the site link to it that way. The choice is kept in `localStorage`.
- An element of `app/index.html` with words on it needs an `id` and a line in `src/ui/labels.ts`: `test/page.test.ts` fails otherwise.

## Pictures in the README and on the website

```sh
npm run pictures    # needs Google Chrome and ffmpeg
```

This writes `docs/images/hero.png`, `social-preview.png`, `cut-diagram.png`, `panel-settings.png` and `panel-demo.gif`, and the banner, the diagram and the panel pictures once more in every other language. The words of the banner and the diagram are in `scripts/pictures/words.ts`; łacinka is derived from the Belarusian ones.

The panel pictures are the real page for the free Resolve, built as it ships and driven in headless Chrome: the demo timeline `scripts/pictures/episode.drt` is dropped on it, the two microphones of a made-up conversation (`scripts/pictures/conversation.ts`) are added, and the buttons are pressed. Nothing in them is drawn by hand. Run `npm run site:sync` afterwards: it writes the sizes of the pictures into the pages.

`episode.drt` is a real export of Resolve: a timeline named "Episode 12" with the cameras Host, Guest and Wide on V1 to V3 and the microphones Host and Guest on A1 and A2, twenty minutes at 24 frames per second. To make it again, write its media with `node scripts/pictures.ts --media <folder>`, build the timeline in Resolve, name the tracks, export it and pass the export through `npm run fixture`.

`docs/images/resolve-timeline.png` is not generated. It is a picture of the real Resolve window showing a timeline cut by the page, taken with `screencapture -l <window id>` and cropped to the timeline. Capture that one window, never the whole screen, and use the test media, so that no face, project name or other program gets into it.

`social-preview.png` is the picture that link previews show. GitHub has no API for it: upload it by hand under **Settings > General > Social preview** of the repository whenever it changes.

## Files taken from the Premiere version

The engine, the languages, the site's look and several scripts come from [Multitrack Switcher for Premiere Pro](https://github.com/it-beard/multitrack-switcher). They are copied, not shared, and the Premiere repository is only ever read. [upstream.json](../upstream.json) records the commit they were taken at and lists two kinds of files:

- **Unchanged** files are byte for byte the ones of the Premiere repository. Do not edit them here.
- **Adapted** files started as a copy and were changed here by hand; the list says what was changed in each. A file that has to differ from the Premiere one moves to this list.

```sh
npm run upstream            # checks the unchanged files against the recorded commit, names the ones that moved on over there
npm run upstream -- --take  # brings their newer versions and records the new commit
```

Both expect the Premiere repository in the sibling folder `../multitrack-switcher`. After `--take`, look at what changed in the adapted files' originals too, and carry over by hand what applies.
