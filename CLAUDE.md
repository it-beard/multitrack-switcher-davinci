# Multitrack Switcher for DaVinci Resolve

The DaVinci Resolve counterpart of Multitrack Switcher for Premiere Pro: it measures every speaker's microphone and cuts a multicam podcast to whoever is talking. This repository holds two editions, one for the free DaVinci Resolve (a web page that works through exported and imported timeline files) and one for DaVinci Resolve Studio (a Workflow Integration plugin). Both are built; the Studio one has never run in a real Resolve Studio.

Read these before starting:

- [docs/plan.md](docs/plan.md): what is decided, what was built, and what is left.
- [docs/development.md](docs/development.md): building, testing, the website, translations, pictures and releasing.
- [docs/resolve-timeline-files.md](docs/resolve-timeline-files.md): what is known about Resolve's timeline files, and how to check it again.
- [docs/resolve-scripting-limits.md](docs/resolve-scripting-limits.md): what the free Resolve allows, tested live on 25 December 2026, and how to repeat the tests.

## Commands

- `npm test` runs the unit tests, `npm run typecheck` checks the types, `npm run test:browser` runs the page in headless Chrome and the plugin in Electron. Node runs the TypeScript files directly.
- `npm run build` builds the page into `docs/app/` (committed: it is the website) and the plugin into `dist/`. Run it after any change to `src/`, `app/` or `studio/`; a test fails when `docs/app/` is stale.
- `npm run site:sync` rewrites everything on the website that is derived from the hand-written pages and READMEs. Run it after any change to them; a test fails otherwise.
- `npm run pictures` renders the pictures of the README and the website from the real page. It needs Chrome and ffmpeg.
- `npm run package` packs the Studio plugin; `npm run release` publishes it and needs the owner's word first.
- `npm run upstream` checks that the files taken from the Premiere repository still match the commit recorded in [upstream.json](upstream.json). `npm run upstream -- --take` brings their newer versions.
- `npm run test-media` writes the media for a test in the real Resolve into `test-media/` (not committed). It needs ffmpeg. `npm run fixture` turns an export of Resolve into a test fixture without private paths.

## Rules

- **Do not change the Premiere repository.** It is the sibling folder `../multitrack-switcher` (GitHub: `it-beard/multitrack-switcher`). Read it and copy from it, but leave it as it is.
- **Do not edit the files that upstream.json lists as unchanged.** They are copies of the Premiere ones. If one has to differ here, move it to the `adapted` list and say there what was changed.
- **Do not repeat the scripting tests on Resolve 21.2.2.** The results are in the document above. Repeat them only after a Resolve update.
- **Never commit an export of Resolve as it is.** It holds the home folder and the name of the project. Pass it through `npm run fixture`.
- **Translations change together with the English text.** README, website and panel exist in English, Belarusian and Polish. Belarusian follows the official 2008 orthography; its Latin-script version is generated, never written by hand.

## Testing in the real Resolve

- The free DaVinci Resolve 21.2.2 is installed on the owner's Mac. Studio is not.
- Nothing outside Resolve can control the free edition through its scripting API. Its Console (**Workspace > Console**, Lua) runs pasted lines, and the whole API answers there, exports and imports included.
- With accessibility access, System Events (`osascript`) can put a line into the Console's input and read its output, so a session can drive Resolve itself. Bring Resolve to the front first, and type only when the Console's input has the focus. Resolve does not answer accessibility requests while it plays back. Without that access, ask the owner for one clear action at a time and say what result to send back.
- Work only in the owner's test project and delete nothing there.
- A picture of the Resolve window can be taken with `screencapture -l <window id>`. Capture that one window, never the whole screen.
