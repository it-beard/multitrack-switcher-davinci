# Plan

Multitrack Switcher for DaVinci Resolve brings the automatic multicam cut of [Multitrack Switcher for Premiere Pro](https://github.com/it-beard/multitrack-switcher) to DaVinci Resolve. Both editions are built, tested and documented; 1.0.0 is the first version. This page records what was decided, what was built, what has been checked, and what is left.

How to build, test and release is in [development.md](development.md).

## Decided by the owner

- The Resolve version lives in this repository. The Premiere repository is not changed for it.
- This repository holds two editions: one for the free DaVinci Resolve and one for DaVinci Resolve Studio.
- Both editions and the repository are to match what the Premiere repository offers: the same cut, a website on GitHub Pages, READMEs in the same languages, and everything search engines and language models read (set on 25 December 2026).

## Why two editions

The free DaVinci Resolve 21.2.2 cannot host a plugin; see [resolve-scripting-limits.md](resolve-scripting-limits.md). A panel inside Resolve is possible only in Studio.

## What was built

| | Free edition | Studio edition |
| --- | --- | --- |
| Form | A static web page, `docs/app/`, served by GitHub Pages | A Workflow Integration plugin: the same panel in a window inside Resolve |
| Reads the timeline from | A timeline file (`.drt`) the user exports from Resolve | The same kind of file, exported through the scripting API |
| Reads the microphones from | The media files the user drops on the page | The media files on the disk |
| Applies the cut by | Giving the user a cut timeline file to import | Importing that file through the API |
| Markers instead of a cut | A copy of the timeline with markers | Markers on the timeline itself, through the API |
| Tested in the real program | Yes, free Resolve 21.2.2 on macOS | No, Studio is not installed; a stand-in under Electron |

Both editions share everything except the file steps:

- **One engine.** Speech detection and shot planning, copied from the Premiere version.
- **One panel.** The same interface: choose microphones and cameras, Analyze, pick a style, see the plan, Cut it. English, Belarusian in both alphabets, and Polish.
- **One timeline reader and writer.** It turns an exported timeline file into tracks and clips, and writes the cut timeline back in the same format.
- **Two hosts behind one interface.** The page asks the user for files and hands back a download. The plugin does the export and the import itself and reads the media from the disk.

The Studio edition is the free edition with the manual steps automated, which is why most of it could be tested without Studio.

### Decisions made on the way

- **The cut travels as Resolve's own timeline file.** The scripting API has no razor call, so a clip cannot be split in place. Of the formats Resolve exports, only its own `.drt` brought a timeline back complete and linked to the media in the project; an FCP 7 XML came back linked only when its media was imported a second time, and with its stereo track turned into another kind. The format is not documented: [resolve-timeline-files.md](resolve-timeline-files.md) records what is known.
- **The result is always a new timeline.** An import cannot change a timeline that exists, so the original is never touched and there is no "work on a copy" switch.
- **Microphones are measured in the media files, not rendered.** A page cannot ask Resolve to render anything. The clips of a track say which file and which channels each stretch of sound comes from, and those are read directly: WAV, and uncompressed or AAC sound inside MOV, MP4 and M4A. For anything else the user gives a WAV file per microphone.
- **Both layouts of the Premiere version.** Cameras stacked on video tracks, and cameras as one multicam clip whose angle is switched.
- **Markers in the free edition are a copy of the timeline.** Resolve 21.2 has no command that imports markers from an EDL, so the markers travel inside a timeline file.
- **Blackmagic's `WorkflowIntegration.node` is not shipped.** The plugin loads it from the user's Resolve installation.
- **The plugin installs its own updates.** The Premiere panel hands a downloaded package to Adobe's installer. Resolve has no installer for plugins, so the plugin does the work itself when the user presses **Install update**: its main process downloads the package of the release, checks it and writes the files over its own folder, and the panel asks for a restart of Resolve. The check is strict because nobody else looks at the package: it must come from a release of this repository on github.com, carry this plugin's id and exactly the offered version, be newer than what is installed, and hold nothing but plain files of the kinds the plugin is made of (no programs, no subfolders). When anything fails, the old version stays whole, the release page opens, and the user replaces the folder by hand.

The panel has every control of the Premiere panel: 78 elements are the same, and the rest are the ones that differ by nature (a timeline file and media files instead of a sequence, one "Result" field instead of "work on a copy").

## Done

All on 25 December 2026.

- The engine and its tests, copied from the Premiere version at 2.2.1 and kept in step with `npm run upstream`.
- Measuring microphones straight from media files.
- Reading and cutting timeline files, tracks and multicam clips, and writing markers into them.
- The panel, the page for the free Resolve and the plugin for Resolve Studio, with packaging, an install script and a release script.
- Updates of the plugin installed from its own panel.
- Tests: unit tests, the page in headless Chrome, the plugin in Electron against a stand-in for Resolve.
- Checks in the real free Resolve; see "What has been verified" in [development.md](development.md#what-has-been-verified).
- READMEs in English, Belarusian (both alphabets) and Polish, with pictures made from the real page.
- The website in the same languages, with structured data, a sitemap and `llms.txt`.

## Left to do

By the owner, by hand:

1. Upload `docs/images/social-preview.png` under **Settings > General > Social preview** of the repository. GitHub has no API for it.
2. Register the site with Google: add it as a property in Google Search Console and submit `sitemap.xml` there. The proof of ownership is already in `docs/`; see [development.md](development.md#search-engines). Bing, Yandex and the other engines behind IndexNow need no registration: they are told with one request after a change of the pages, shown in the same section.

The repository name, `it-beard/multitrack-switcher-davinci`, is written into the READMEs, the website, the update check and `package.json`. Renaming the repository means replacing it everywhere outside `node_modules`, then `npm run build` and `npm run site:sync`.

Open questions:

1. **Does the plugin work in a real DaVinci Resolve Studio?** Nobody with Studio has tried it. The README says so and asks for reports.
2. Windows, for both editions.
3. Media whose frame rate differs from the timeline's, clips with a changed speed, and media files with several audio streams.
4. Timeline files of Resolve versions other than 21.2.2.
