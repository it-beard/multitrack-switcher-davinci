<h1 align="center">Multitrack Switcher for DaVinci Resolve<br><sub>Free, open-source automatic multicam editing, in the free Resolve too</sub></h1>

<p align="center">
  <a href="https://github.com/it-beard/multitrack-switcher"><img src="docs/images/premiere.svg" alt="Multitrack Switcher · Premiere Pro ↗"></a>
  <img src="docs/images/resolve.svg" alt="Current editor — DaVinci Resolve">
</p>

<p align="center"><b>English</b> · <a href="README.be.md">Беларуская</a> · <a href="README.be-latn.md">Łacinka</a> · <a href="README.pl.md">Polski</a></p>

<p align="center">
  <b>Automatic multicam editing for podcasts and interviews in DaVinci Resolve.</b><br>
  It listens to every microphone and cuts to whoever is talking. No subscription, no licence key, and every decision is yours to tune.
</p>

<p align="center">
  <a href="https://it-beard.github.io/multitrack-switcher-davinci/app/"><img src="https://img.shields.io/badge/open-the%20page-2ea44f" alt="Open the page for the free DaVinci Resolve"></a>
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/releases/latest"><img src="https://img.shields.io/github/v/release/it-beard/multitrack-switcher-davinci?label=Studio%20plugin&color=2ea44f" alt="Latest release of the Resolve Studio plugin"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/it-beard/multitrack-switcher-davinci" alt="Apache-2.0 license"></a>
  <img src="https://img.shields.io/badge/DaVinci%20Resolve-21-ff5a5a" alt="DaVinci Resolve 21">
  <img src="https://img.shields.io/badge/price-free-brightgreen" alt="Free">
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/stargazers"><img src="https://img.shields.io/github/stars/it-beard/multitrack-switcher-davinci?style=flat&color=e3b341" alt="GitHub stars"></a>
</p>

<p align="center">
  <img src="docs/images/hero.png" width="880" alt="Multitrack Switcher for DaVinci Resolve: a free, open-source tool that listens to every microphone and cuts a multicam podcast to whoever is talking">
</p>

Multitrack Switcher for DaVinci Resolve is a free, open-source tool that automatically edits multi-camera podcasts and interviews. It measures each speaker's microphone, works out who is talking when, and cuts the cameras to match: the speaker's camera while they talk, the wide shot when people talk over each other, and a short cutaway when one person talks for more than 35 seconds.

It comes in two editions that share one engine. For the **free DaVinci Resolve** it is a [web page](https://it-beard.github.io/multitrack-switcher-davinci/app/): you export the timeline from Resolve, drop it on the page, and import the cut timeline back. For **DaVinci Resolve Studio** it is a plugin that does the same inside Resolve with two buttons. Both run on your own computer, cost nothing, publish their source code under the Apache-2.0 license, and need no account or licence key.

It is the DaVinci Resolve counterpart of [Multitrack Switcher for Adobe Premiere Pro](https://github.com/it-beard/multitrack-switcher) and makes the same cut.

**[Open the page for the free Resolve](https://it-beard.github.io/multitrack-switcher-davinci/app/)** · **[Download the Studio plugin](https://github.com/it-beard/multitrack-switcher-davinci/releases/latest)** · [Website](https://it-beard.github.io/multitrack-switcher-davinci/) · [Which edition?](#which-edition-do-i-need) · [Quick start](#quick-start-how-do-i-cut-an-episode) · [Settings](#what-can-you-adjust-in-multitrack-switcher) · [Compared with AutoPod](#how-does-multitrack-switcher-compare-with-autopod) · [Speed](#how-fast-is-multitrack-switcher) · [FAQ](#frequently-asked-questions)

| At a glance | |
| --- | --- |
| Price | Free ($0) |
| License | [Apache-2.0](LICENSE), open source |
| Current version | 1.1.0 |
| Works with | DaVinci Resolve 21 and DaVinci Resolve Studio 21 |
| Free Resolve | A [web page](https://it-beard.github.io/multitrack-switcher-davinci/app/): nothing to install, your files stay in your browser |
| Resolve Studio | A Workflow Integration plugin, under **Workspace > Workflow Integrations** |
| Tested | The page: in Chrome on macOS with the free DaVinci Resolve 21.2.2. The Studio plugin: by automated tests only, [not yet in a real Resolve Studio](#has-the-studio-plugin-been-tested) |
| Speed | 6 s to analyse a 2 h 25 min episode from WAV microphones, under 0.1 s to cut it ([measured](#how-fast-is-multitrack-switcher)) |
| Controls | 3 pace presets and 9 settings, with a preview of the cut |
| Languages | English, Belarusian (Cyrillic or Latin script) and Polish, switched inside the panel |
| Internet | The page asks the internet for nothing once it is open. The plugin only checks for its updates and downloads them. Your audio stays on your computer |

## Why use Multitrack Switcher?

<img src="docs/images/panel-demo.gif" align="right" width="350" alt="The Multitrack Switcher panel in action: a timeline file is read, the microphones are measured, and the Balanced, Lively and Calm styles are tried on the planned cut">

Multitrack Switcher takes over the slowest part of a multi-camera edit, switching angles by hand, and leaves the decisions to you.

- **Free, in the free Resolve too.** No subscription, no trial that runs out, no licence key, no account. You do not need Resolve Studio.
- **Open source.** Apache-2.0. You can read how it decides, change it, and build your own version.
- **Fast.** A 2 h 25 min two-camera episode takes 6 seconds to analyse from WAV microphones, and a fraction of a second to cut. [How that was measured](#how-fast-is-multitrack-switcher).
- **Tunable.** A pace preset for a quick start, and nine settings behind it: shortest shot, cutaways, crosstalk, speech sensitivity, microphone bleed and more.
- **You see the cut before it is made.** The panel draws the planned cut as a timeline with numbers. Change the style and the plan updates at once, without measuring the audio again.
- **Your edit stays safe.** The cut always arrives as a new timeline, and the one you had stays as it was.
- **Nothing is rendered.** The microphones are measured straight in your media files, so there is no waiting for Resolve to render audio.
- **Predictable.** The same audio and settings always give the same cut. Nothing is random.
- **Private.** Everything runs on your computer. The page is not allowed to send anything anywhere, and the plugin talks only to GitHub, to find and download its own updates.

<sub>The animation shows the real page with a made-up conversation.</sub>

<br clear="right">

## Which edition do I need?

Use the web page if you have the free DaVinci Resolve, and the plugin if you have DaVinci Resolve Studio. The page works with Resolve Studio as well.

| | Free DaVinci Resolve | DaVinci Resolve Studio |
| --- | --- | --- |
| What it is | A [web page](https://it-beard.github.io/multitrack-switcher-davinci/app/) | A Workflow Integration plugin |
| Installation | None | Copy one folder ([how](#how-do-i-install-multitrack-switcher)) |
| How the timeline gets in | You export it: **File > Export > Timeline…**, as a `.drt` file | The plugin reads the open timeline |
| How the audio is read | You add the media files, or their folder, to the page | The plugin reads the files from your disk |
| How the cut gets back | You import the file the page gives you: **File > Import > Timeline…** | The new timeline appears in your project |
| Markers instead of a cut | A copy of the timeline with a marker on every planned cut | Markers on the timeline itself |
| Updates | Always the newest: it is a web page | The plugin installs them itself |

Why the free edition works through files: no plugin can run in the free DaVinci Resolve. Since version 19.1 a script cannot open a panel there, and since version 21.1 other programs cannot control it; both need Resolve Studio now. A timeline file is the one door that is open, and Resolve's own timeline format (`.drt`) carries the cut through it without losing anything else on the timeline.

## How does Multitrack Switcher work?

You give it a synced timeline, tell it which microphone belongs to which camera, and press two buttons. Multitrack Switcher does the rest in five steps.

1. **Hand over the timeline.** In the free Resolve, export it as a `.drt` file and drop it on the page together with the media files. In Resolve Studio, open the plugin: it reads the timeline that is open.
2. **Say who is where.** Tick the audio tracks that are microphones, and tell the panel which speaker each camera shows, or that it is the wide shot. It guesses `V1`/`A1`, `V2`/`A2` and so on, so often there is nothing to change.
3. **Press Analyze.** The panel measures each microphone in its media file and draws the plan: one lane per camera, one per speaker, with the number of cuts and the average shot length.
4. **Pick a style.** Calm, Balanced or Lively, with or without cutaways. The plan redraws immediately, so you can compare before anything is cut.
5. **Press Cut it.** You get a new timeline, cut shot by shot: straight in the project in Resolve Studio, as a file to import in the free Resolve.

Not sure yet? **Markers only** puts a marker on every planned cut instead, so you can check the plan on the real timeline.

<p align="center">
  <img src="docs/images/resolve-timeline.png" width="880" alt="DaVinci Resolve timeline of a 2 h 25 min episode after Multitrack Switcher cut it: two camera tracks cut at every change of speaker, the camera that is off screen disabled">
</p>
<p align="center"><sub>A 2 h 25 min test timeline in the free DaVinci Resolve 21 right after the cut was imported: both camera tracks are cut at every change of shot, and the camera that is off screen is disabled.</sub></p>

## What is Multitrack Switcher for?

Multitrack Switcher is made for recordings in which every speaker has a microphone track of their own:

- **Video podcasts** with a camera on each host and guest, with or without a wide shot.
- **Interviews** and conversations shot on two or three cameras.
- **Round tables and panel discussions** with several speakers, each on a microphone of their own.
- **Remote recordings** where every participant arrives as a separate video and audio track.
- **Long episodes.** Two and a half hours are analysed in seconds.

You choose the pace, check the plan before anything is cut, and can still change any single cut afterwards, as in any other timeline.

## How do I install Multitrack Switcher?

For the free DaVinci Resolve there is nothing to install: open [the page](https://it-beard.github.io/multitrack-switcher-davinci/app/). For DaVinci Resolve Studio, copy the plugin's folder into Resolve's plugin folder and restart Resolve.

### The free DaVinci Resolve

Open **<https://it-beard.github.io/multitrack-switcher-davinci/app/>** in your browser. That is all.

Any current browser reads WAV files. To read the sound inside camera files (AAC in MOV or MP4) the page needs a browser that can decode audio for it, such as Chrome or Edge. The page has been tested in Chrome.

### DaVinci Resolve Studio

1. Download `multitrack-switcher-resolve-studio-<version>.zip` from the [latest release](https://github.com/it-beard/multitrack-switcher-davinci/releases/latest) and unzip it.
2. Move the folder `com.itbeard.multitrackswitcher` into Resolve's folder for Workflow Integration plugins. Create that folder if it is not there yet.
   - macOS: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/`
   - Windows: `%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\`
3. Restart DaVinci Resolve Studio and choose **Workspace > Workflow Integrations > Multitrack Switcher**.

The plugin talks to Resolve through Blackmagic's own `WorkflowIntegration.node`, which it takes from your Resolve installation. That file is not part of the download.

<a id="has-the-studio-plugin-been-tested"></a>**Has the Studio plugin been tested?** Not yet in a real DaVinci Resolve Studio: the author has only the free edition. Everything on the plugin's side is covered by automated tests that run it against a stand-in for Resolve, and the timeline files it writes are the same ones the page writes, which are tested in the real Resolve. If something does not work in your Resolve Studio, please [open an issue](https://github.com/it-beard/multitrack-switcher-davinci/issues); meanwhile the page works with Resolve Studio too.

## Quick start: how do I cut an episode?

Sync the cameras and microphones in a timeline, hand the timeline to Multitrack Switcher, tell it who is where, press **Analyze** and then **Cut it**.

### 1. Prepare the timeline

Sync your cameras and microphones as you would for editing by hand. Each speaker needs a microphone on an audio track of their own, because that is how the panel tells who is talking.

The panel can cut two kinds of timeline. Choose between them under **Cut** at the top of the panel.

| Your timeline | Choose under **Cut** | What you get |
| --- | --- | --- |
| The cameras are stacked on the video tracks of the timeline (`V1`, `V2`, ...) | The camera tracks of this timeline | A new timeline, named `<your timeline> - cut`, cut at every change of shot, with the cameras that are off screen disabled or deleted |
| The timeline holds a multicam clip | A multicam clip | A new timeline, named `<your timeline> - multicam cut`, in which the multicam clip changes angle at every cut |

For a multicam clip, the microphones are the audio of its angles: one speaker per angle, or one per audio track inside the multicam clip. The clip may start anywhere in the timeline and may be trimmed.

### 2. Cut, in the free DaVinci Resolve

1. In Resolve, select the timeline and choose **File > Export > Timeline…**. Pick the type **DaVinci Resolve Timeline Files (\*.drt)** and save the file.
2. Open [the page](https://it-beard.github.io/multitrack-switcher-davinci/app/) and drop the `.drt` file on it.
3. Under **Media files**, add the files the page lists, or simply the folder they are in. They are only read, in your browser; nothing is uploaded.
4. Under **Microphones**, tick the audio tracks that carry one person's microphone. Under **Cameras**, say who is in each picture: a speaker, the wide shot, or not a camera at all.
5. Press **Analyze**, then adjust **Style** until the plan looks right.
6. Press **Cut it**. The page gives you `<your timeline> - cut.drt`.
7. Back in Resolve, with the same project open, choose **File > Import > Timeline…** and pick that file. The cut arrives as a new timeline, linked to the media that is already in your project.

### 2. Cut, in DaVinci Resolve Studio

1. Open the timeline and choose **Workspace > Workflow Integrations > Multitrack Switcher**. Press **Refresh** if you switch to another timeline.
2. Under **Microphones** and **Cameras**, say who is where.
3. Press **Analyze**, then adjust **Style** until the plan looks right.
4. Press **Cut it**, or **Markers only**. The new timeline opens in your project.

Good to know:

- **Use WAV…** next to a microphone measures a file you pick instead of the track's own media. It must start where the timeline with the cameras starts. Use it when the media of a track cannot be read: an audio format the panel does not know, or a clip that is not a media file.
- The panel reads the sound of WAV files and of MOV, MP4 and M4A files with uncompressed or AAC audio. A clip plays the channels its track plays: the left channel of a stereo file can be one speaker and the right channel another.
- Clips that are switched off on a microphone track count as silence.
- Import the cut into the project the timeline was exported from. Resolve links the new timeline to the clips that are already in the Media Pool, so nothing is imported twice.
- Everything else on your timeline, such as grades, effects, titles and the audio tracks, comes back as it was: the panel changes only the clips of the cameras.
- The panel speaks English, Belarusian (in Cyrillic or in Latin script, łacinka) and Polish. It opens in English; to switch, choose a language in the **Language · Мова · Język** field at the bottom of the panel. The choice is remembered.
- Clips with a speed change are not understood yet: the panel treats them as playing at normal speed.
- So far the cut has been checked in Resolve with 24 fps timelines whose media has the frame rate of the timeline. If your camera files have another frame rate than the timeline, look at a few cuts after importing.

## What can you adjust in Multitrack Switcher?

Multitrack Switcher has three pace presets, Calm, Balanced and Lively, nine settings behind them, and two options for how the result is delivered. Changing a style setting redraws the plan at once, without measuring the audio again.

<p align="center">
  <img src="docs/images/panel-settings.png" width="430" alt="The fine tuning controls of Multitrack Switcher: shortest shot, ignored remarks, cut lead, wide shot on crosstalk, cutaway timing and length, speech sensitivity and microphone bleed rejection">
</p>

Settings are remembered between sessions. **Reset to defaults** brings back the values below.

| Setting | Default | What it does |
| --- | --- | --- |
| Pace | Balanced | Calm, Balanced or Lively. Sets the four timing values in the table below it in one go. |
| Cutaways | Other speaker and wide shot | What to show when one person talks for a long time: the other speaker (the one who is listening), the wide shot, both in turn, or nothing. |
| Shortest shot | 2 s | No shot is shorter than this. |
| Ignore remarks shorter than | 1 s | A "yeah" or a laugh does not earn a cut. |
| Cut ahead of the first word | 150 ms | Cuts land slightly before the speaker starts, as an editor would place them. |
| Wide shot when people talk over each other for | 1.5 s | Crosstalk longer than this goes to the wide shot. `0` switches that off. |
| Cutaway when a shot is longer than | 35 s | How long one shot may last before a cutaway. |
| Cutaway length | 3.5 s | How long the cutaway stays before returning to the speaker. |
| Speech sensitivity | 0 dB (automatic) | Raise it if quiet speech is missed, lower it if noise is taken for speech. |
| Microphone bleed rejection | 6 dB | How much louder a voice must be on its own microphone than on the others to count as that person speaking. |
| Unused angles (camera tracks) | Disable | Or delete the clips that are off screen. |
| Result (Resolve Studio) | New timeline in this project | Or a timeline file (`.drt`) to import yourself. |

What the pace presets set:

| Pace | Shortest shot | Ignore remarks shorter than | Cutaway after | Cutaway length |
| --- | --- | --- | --- | --- |
| Calm | 3.5 s | 1.8 s | 50 s | 4.5 s |
| Balanced | 2 s | 1 s | 35 s | 3.5 s |
| Lively | 1.2 s | 0.6 s | 20 s | 2.5 s |

## How does Multitrack Switcher compare with AutoPod?

Multitrack Switcher is free, open source and works with the current free DaVinci Resolve; [AutoPod](https://www.autopod.fm/), a well-known paid plugin for automatic multicam podcast editing, costs $29 per month and, in the free Resolve, needs version 19.0.3 or older. Both edit multi-camera podcasts automatically. AutoPod also works in Adobe Premiere Pro and has tools for social clips and jump cuts; Multitrack Switcher does the multi-camera edit only.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Price | Free | $29 per month per licence; 30-day trial on the monthly plan; one month free per year with yearly billing |
| Cost over a year | $0 | $348 on the monthly plan |
| Source code | Open, Apache-2.0 | Closed |
| Licence | None: no key, no account, any number of computers | A licence key, one computer per licence |
| Free DaVinci Resolve | Yes, version 21, through a web page and timeline files | "For the Free version you must be on Resolve 19.0.3 or earlier" |
| DaVinci Resolve Studio | A plugin, [not yet tested in a real Resolve Studio](#has-the-studio-plugin-been-tested); the web page works too | "It works on all versions of Resolve Studio" |
| Controls for the cut | Pace preset, cutaway source, shortest shot, ignored remarks, cut lead, crosstalk to wide shot, cutaway timing and length, speech sensitivity, microphone bleed rejection | Its site lists the editing method, the frequency of wide shots and saved presets |
| How the cut is applied | A new timeline: camera tracks cut, with the unused angles disabled or deleted; or a multicam clip switching angles; or markers only | Not described on its Resolve page |
| Speed | 2 h 25 min episode: 6 s to analyse from WAV microphones, under 0.1 s to cut ([measured](#how-fast-is-multitrack-switcher)) | No published figures |
| Camera set-ups | Any number of cameras and microphones; each camera is one speaker's shot or a wide shot | Up to 10 cameras and 10 microphones |
| Other editors | Adobe Premiere Pro, as [a plugin of its own](https://github.com/it-beard/multitrack-switcher) | Adobe Premiere Pro |
| Other tools | None: it does the multicam edit and nothing else | Its pricing page also lists a Social Clip Creator and a Jump Cut Editor |

Choose Multitrack Switcher if you edit in the free DaVinci Resolve, want the multicam edit without a subscription, want to see and tune how the cut is decided, or want to be able to change the tool itself. AutoPod is the better fit if you need its social-clip and jump-cut tools, or want a plugin for Resolve Studio that has been used in production.

<sub>Sources: the AutoPod column is taken from AutoPod's <a href="https://www.autopod.fm/pricing">pricing page</a>, <a href="https://www.autopod.fm/">home page</a> and <a href="https://www.autopod.fm/davinci-resolve">DaVinci Resolve page</a> as they were on 25 December 2026; the two sentences in quotation marks are quoted from the DaVinci Resolve page, and $348 is twelve monthly payments of $29. If something there has changed, please open an issue. Multitrack Switcher is an independent project and is not affiliated with AutoPod.</sub>

## How fast is Multitrack Switcher?

Multitrack Switcher analysed a 2 hour 25 minute two-camera timeline in 6 seconds when the microphones were WAV files, and in about 80 seconds when the sound had to be decoded out of the camera files. Making the cut took under a tenth of a second, and Resolve imported the cut timeline in about 1 second.

| Step | Time |
| --- | --- |
| Measuring two WAV microphones (48 kHz, 24 bit, 1.25 GB each) | 3 s each |
| Measuring the AAC sound inside two camera files instead | 30 to 40 s each |
| Planning the 483 changes of camera | Instant |
| **From pressing Analyze to a finished plan, WAV microphones** | **6 s** |
| **From pressing Analyze to a finished plan, sound inside the camera files** | **63 to 81 s** |
| Trying another pace or cutaway style | Instant; no audio is measured again |
| **Cut it**: 966 cuts on two camera tracks, 484 clips switched | **Under 0.1 s** |
| DaVinci Resolve imports the cut timeline (968 clips) | About 1 s |

How this was measured: on 25 December 2026, with the page of Multitrack Switcher 1.0.0 in Chrome 159 and the free DaVinci Resolve 21.2.2 on an M3 Max MacBook Pro. The timeline is a test, not a real episode: 2 h 25 min, 24 fps, two cameras and two microphones, made by repeating a three-minute test conversation. The times of the page are from pressing the button to the result; the import was timed inside Resolve.

Nothing is rendered: the panel reads the audio samples out of your files directly. That is why WAV microphones are measured at about 2,900 times real time, and why compressed sound, which has to be decoded first, takes longer. If your microphones are inside camera files and you want the fastest analysis, export each microphone as a WAV and pick it with **Use WAV…**.

## How does Multitrack Switcher decide which camera to show?

Multitrack Switcher decides by measuring loudness on each microphone and applying fixed editing rules. No AI model is involved and nothing is random: the same audio and settings always give the same cut. The numbers below are the defaults of the Balanced preset, and each of them can be changed.

- **10 ms steps.** Loudness is measured every 10 milliseconds, with rumble below 110 Hz filtered out.
- **A threshold per microphone.** Each microphone gets its own threshold from its own noise floor and speech level, so it does not matter if one microphone is set louder than another.
- **6 dB bleed rejection.** A voice counts as someone's speech only where it is at least 6 dB louder on their own microphone than on the others. A voice that is merely picked up by the neighbour's microphone is not counted as speech there.
- **1 second pauses and remarks.** Pauses shorter than 1 second are bridged into one turn, and remarks shorter than 1 second do not earn a cut.
- **2 second shortest shot.** No shot is shorter than 2 seconds; shots that would be shorter are merged.
- **1.5 seconds of crosstalk.** One speaker gets their camera. When people talk over each other for longer than 1.5 seconds, the wide shot is shown. Silence keeps the current shot.
- **35 second takes.** A shot longer than 35 seconds gets a 3.5 second cutaway that starts at the end of a phrase.
- **150 ms ahead, on a frame.** Every cut is placed 150 ms ahead of the first word and snapped to a frame of your timeline.

This is the same engine as in Multitrack Switcher for Premiere Pro, file for file.

## Frequently asked questions

### Is there a free automatic multicam editor for DaVinci Resolve?

Yes. Multitrack Switcher is free and open source, and it cuts multicam podcasts automatically for DaVinci Resolve 21, including the free edition.

### Does Multitrack Switcher work with the free DaVinci Resolve?

Yes. The free edition is served by a [web page](https://it-beard.github.io/multitrack-switcher-davinci/app/): you export the timeline as a `.drt` file, the page cuts it, and you import the result. You do not need DaVinci Resolve Studio.

### Why is the free edition a web page and not a plugin?

Because the free DaVinci Resolve no longer runs plugins or outside scripts. Panels opened by scripts stopped working there in version 19.1 and control from other programs in version 21.1; both need Resolve Studio now. What the free edition can still do is export and import timelines, so the cut travels in a timeline file. A web page needs no installation and runs entirely in your browser.

### Is there a free alternative to AutoPod for DaVinci Resolve?

Yes, for the multi-camera edit. Multitrack Switcher is a free, open-source tool that cuts multicam podcasts automatically for DaVinci Resolve 21, and unlike AutoPod it works with the current free edition.

### Is Multitrack Switcher really free? What is the catch?

Yes. Multitrack Switcher is licensed under Apache-2.0 and has no paid tier, no account and no licence key. The catch is its scope: it does the multicam edit only, in the free Resolve it works through an export and an import, and the Studio plugin has not been tested in a real Resolve Studio yet.

### What is the difference between Multitrack Switcher and AutoPod?

Multitrack Switcher is free, open source and does one thing, the automatic multi-camera edit, with nine adjustable settings and a preview of the cut. It works with the free DaVinci Resolve 21. AutoPod is a paid plugin at $29 per month that works in Resolve Studio, and in the free Resolve up to version 19.0.3, and its pricing page also lists a Social Clip Creator and a Jump Cut Editor. The [comparison table](#how-does-multitrack-switcher-compare-with-autopod) has the details.

### How much does AutoPod cost compared with Multitrack Switcher?

AutoPod costs $29 per month, which is $348 over a year of monthly payments, according to its [pricing page](https://www.autopod.fm/pricing) on 25 December 2026. Multitrack Switcher costs nothing.

### How do I switch cameras automatically in DaVinci Resolve?

Export your synced timeline as a `.drt` file, drop it on the [Multitrack Switcher page](https://it-beard.github.io/multitrack-switcher-davinci/app/) with the media files, tick the microphone tracks, press **Analyze** and then **Cut it**, and import the file you get. In Resolve Studio the plugin does the same without the files. The [quick start](#quick-start-how-do-i-cut-an-episode) has the details.

### How long does it take to edit a two-hour multicam podcast automatically?

Seconds, when the microphones are WAV files: a 2 hour 25 minute timeline with two cameras and two microphones took 6 seconds to analyse and under a tenth of a second to cut on an M3 Max MacBook Pro. When the sound has to be decoded out of the camera files, the analysis took about 80 seconds. [How that was measured](#how-fast-is-multitrack-switcher).

### Which versions of DaVinci Resolve does Multitrack Switcher work with?

Multitrack Switcher is written for DaVinci Resolve 21 and tested with the free DaVinci Resolve 21.2.2. Older versions write their timeline files differently and have not been tested.

### Does Multitrack Switcher work with Premiere Pro, Final Cut Pro or CapCut?

For Adobe Premiere Pro there is a [plugin of its own](https://github.com/it-beard/multitrack-switcher) with the same engine. Final Cut Pro and CapCut are not supported.

### Does Multitrack Switcher work on Windows?

The page is a web page and runs wherever a current browser does; it has been tested in Chrome on macOS. The Studio plugin is written for macOS and Windows, but has not been tested on Windows. If something does not work, please open an issue.

### Which audio files can Multitrack Switcher read?

WAV files, and MOV, MP4 and M4A files with uncompressed or AAC audio. For anything else, such as MP3, MXF or camera raw formats, export that microphone as a WAV and pick it with **Use WAV…**.

### How many cameras and speakers can Multitrack Switcher handle?

Multitrack Switcher has no fixed limit. Every microphone track can be a speaker and every video track can be a camera. Several cameras can show the same speaker, and a speaker does not need a camera of their own.

### Can a camera show two people?

In Multitrack Switcher a camera is either one speaker's shot or a wide shot of everyone. A two-shot of some of the speakers has no role of its own yet; mark it as the wide shot or as one speaker's camera.

### Do I need one microphone per person?

Yes. Multitrack Switcher decides by comparing the microphones, so people who share one microphone, or a single mixed track, cannot be told apart. Microphones that pick up each other's voices are fine; that is what the bleed rejection is for.

### Does Multitrack Switcher work with remote recordings?

Yes, as long as every participant is a separate video and audio track in your timeline. Multitrack Switcher needs one microphone track per person.

### Does Multitrack Switcher change my original timeline?

No. The cut is always a new timeline. In the free Resolve even the markers arrive on a copy; in Resolve Studio **Markers only** adds them to the timeline that was analysed.

### Is my audio uploaded anywhere?

No. The page reads your files inside your browser and is not allowed to make any network request once it has loaded: its content security policy forbids it. The Studio plugin reads the files from your disk; its only network requests go to GitHub: the check for a new version and, when you install it, the download of that version.

### What is inside the timeline file I export?

A `.drt` file holds the tracks and clips of your timeline and the names and folders of the media they play, not the media itself. The page reads it in your browser and gives you back the same file with the cameras cut.

### Does Multitrack Switcher use AI or a cloud service?

No. Multitrack Switcher measures how loud each microphone is and applies editing rules, all on your own computer. That is why it is fast, works offline, and gives the same cut every time.

### Does Multitrack Switcher need to be online?

Only to open the page. Once it is open it works offline. The Studio plugin works offline too and only skips the check for a new version.

## Troubleshooting

- **"... is not here."** The page needs that media file to hear a microphone. Add the file, or the folder it is in, under **Media files**; or press **Use WAV…** for that microphone.
- **"The sound of ... cannot be read here."** The file's audio is in a format the panel does not read, or your browser cannot decode it. Export that microphone as a WAV and pick it with **Use WAV…**; for AAC, try Chrome or Edge.
- **"A .xml file cannot carry the cut back into Resolve."** Export the timeline again and pick the type **DaVinci Resolve Timeline Files (\*.drt)**.
- **The imported timeline shows offline media.** Import it into the project the timeline was exported from, so that Resolve finds the clips in the Media Pool.
- **"No speech found on ..."** Check that the right audio tracks are ticked, or raise **Speech sensitivity** under **Fine tuning**.
- **It cuts to the wrong person.** Check under **Cameras** that each camera is assigned to the right microphone. If one microphone picks up a lot of the other voice, raise **Microphone bleed rejection**.
- **Too many cuts, or too few.** Try another **Pace**, or change **Shortest shot** and **Ignore remarks shorter than**.
- **"The timeline in Resolve is not the one that was analyzed."** The timeline changed after it was read. Press **Refresh** and **Analyze** again.
- **The plugin is not in the Workspace menu.** Check that the folder `com.itbeard.multitrackswitcher` lies directly inside **Workflow Integration Plugins**, and restart Resolve Studio. Workflow Integrations exist only in Resolve Studio.
- **Anything else.** Press **Copy** in the panel's log section and paste the log into a [new issue](https://github.com/it-beard/multitrack-switcher-davinci/issues).

## How do I update or remove Multitrack Switcher?

The page is always the newest version. The Studio plugin updates from inside its own panel, and is removed by deleting its folder.

The plugin looks for a new version when it starts, at most every 12 hours, and when you press **Updates**. If there is one, a banner appears; **Install update** downloads the package from GitHub and replaces the plugin's own files with it. Restart Resolve afterwards. If the plugin cannot write to its folder, it opens the release instead, and you replace the folder with the new one by hand.

To remove the plugin, delete the folder `com.itbeard.multitrackswitcher` from **Workflow Integration Plugins**. The page leaves nothing behind but your settings in the browser's storage for that site.

## For developers

Both editions are one TypeScript code base: the engine and the panel in [`src/`](src/), the shell of the Studio plugin in [`studio/`](studio/), the website in [`docs/`](docs/). Building, testing and releasing are described in [docs/development.md](docs/development.md); what is known about Resolve's timeline files is in [docs/resolve-timeline-files.md](docs/resolve-timeline-files.md). Bug reports and pull requests are welcome.

## Help others find it

If Multitrack Switcher saved you an evening of switching angles by hand, [give the repository a star](https://github.com/it-beard/multitrack-switcher-davinci/stargazers): that is how other editors come across it. Ideas and problems are welcome in the [issues](https://github.com/it-beard/multitrack-switcher-davinci/issues).

## License

[Apache-2.0](LICENSE).

DaVinci Resolve and Blackmagic Design are trademarks of Blackmagic Design Pty. Ltd. Adobe and Premiere Pro are trademarks of Adobe Inc. AutoPod is a trademark of its owner. This project is not affiliated with, sponsored by or endorsed by any of them.
