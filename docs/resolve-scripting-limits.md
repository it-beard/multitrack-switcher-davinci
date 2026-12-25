# What scripting the free DaVinci Resolve allows

The free DaVinci Resolve 21.2.2 cannot host a plugin. Nothing outside Resolve can control it, the Scripts menu asks for a Studio licence, and the Console runs only lines pasted by hand: the scripting API answers there, but a line cannot open a window, read a file or load code. This is why the free edition of Multitrack Switcher works through timeline files that the user exports and imports, and why a panel inside Resolve is possible only in Studio.

Tested on 25 December 2026 with DaVinci Resolve 21.2.2 (build 21.2.2.9), free edition, on macOS. Blackmagic changed these limits in 21.1, so repeat the tests after a Resolve update.

## Results

| Route | Result in the free edition | How it was checked |
| --- | --- | --- |
| A script outside Resolve (Python or Lua) | Refused: `scriptapp("Resolve")` returns nothing | Run with the interpreters bundled in the app, while Resolve was open |
| **Workspace > Scripts** menu | Asks for a Studio licence; the script did not run | A Lua script was placed in the user's `Fusion/Scripts/Utility` folder and clicked |
| Workflow Integrations (panels) | Studio only | Read in the README bundled with the app; not tested live |
| **Workspace > Console**, Lua | Runs pasted lines. The whole scripting API works, exports and imports included, but Lua itself is sandboxed | A probe line was pasted, then the API was called, see below |

## The Console in detail

The Console has a working `resolve` object. The probe returned the product name, the version `21.2.2.9` and the name of the open project.

What a pasted line cannot do:

- **No windows.** `fusion.UIManager` is `nil`. `bmd.UIDispatcher` exists, but there is nothing to dispatch.
- **No file access.** `io` is `nil`.
- **No loading of code from files.** `dofile`, `loadfile`, `require` and `package` are `nil`.
- **No processes.** `os` holds only `clock`, `date`, `difftime`, `getenv`, `time` and `tmpname`.

What is still there: `loadstring`, `load`, `pcall`, `string`, `table`, `math`, `bit`, `lpeg`, `wait`, and a reduced `bmd` table (`copyfile`, `fileexists`, `direxists`, `readstring`, `writestring`, `scriptapp`, `wait` and path helpers). `bmd.readfile`, `bmd.openurl` and `bmd.executebg` are missing.

### The scripting API from the Console

The sandbox is around Lua, not around Resolve. Every API call that was tried from the Console of the free edition worked, the ones that write and read files too:

- `Timeline:Export` wrote a DRT, an FCP 7 XML, an FCPXML 1.10 (a folder with `Info.fcpxml` in it), an OTIO and an EDL. `resolve.EXPORT_DRT` is the number 1 and `resolve.EXPORT_NONE` is -1.
- `MediaPool:ImportTimelineFromFile(path, {})` imported a DRT, named the timeline after the file, made it the current timeline and linked its clips to the media already in the project.
- `MediaPool:ImportMedia`, `AddSubFolder`, `CreateEmptyTimeline`, `AppendToTimeline`, `CreateMulticamClip`, `Project:SetCurrentTimeline`, `Timeline:DuplicateTimeline`, `AddTrack`, `SetTrackName`, `SetTrackLock`, `SetCurrentTimecode`, `TimelineItem:SetClipEnabled`, `SetEnd`, `GetLinkedItems`, `resolve:OpenPage`.
- `Timeline:AddMarker(frame, color, name, note, duration, customData)` counts the frame from the start of the timeline. It returns false for a second marker on the same frame and for an empty name.

Render jobs were not tried.

So a user of the free edition could paste one line to export and one to import. Multitrack Switcher does not ask for that: the menus do the same, and a line with a file path in it is harder to get right than **File > Export > Timeline**. The Console is what makes the free edition testable, though; [resolve-timeline-files.md](resolve-timeline-files.md#how-to-repeat-the-check) has the lines.

Resolve 21.2.2 has no **Timeline Markers from EDL** command, neither under **File > Import** nor in the menus of the media pool. Markers reach the free edition only inside a timeline file.

For comparison, the stand-alone interpreter `fuscript` has the full `io`, `os`, `package` and LuaJIT `ffi`, but it gets no Resolve object.

## What the scripting API offers

The API definition bundled with Resolve (`DaVinciResolveScript.pyi`) describes one API for both editions. These are the parts a multicam cut needs. The table was read in the definition; what was then called from the Console is listed above.

| Need | API | Note |
| --- | --- | --- |
| Read tracks and clips | `Timeline.GetTrackCount`, `GetItemListInTrack`, `TimelineItem.GetStart`, `GetEnd`, `GetSourceStartFrame`, `GetMediaPoolItem` | |
| Split a clip | None | There is no razor or split call |
| Build a cut timeline | `MediaPool.CreateEmptyTimeline`, `AppendToTimeline` with `mediaPoolItem`, `startFrame`, `endFrame`, `mediaType`, `trackIndex`, `recordFrame` | Places a piece of a source clip on a chosen track at a chosen frame |
| Turn a clip off | `TimelineItem.SetClipEnabled` | |
| Export and import a timeline | `Timeline.Export` (AAF, DRT, EDL, FCP 7 XML, FCPXML 1.8 to 1.10, OTIO), `MediaPool.ImportTimelineFromFile` | |
| Render one microphone | `Timeline.SetTrackEnable`, `Project.SetRenderSettings` (`ExportVideo`, `ExportAudio`, `AudioFormat`, `AudioCodec`, `AudioBitDepth`, `AudioSampleRate`), `AddRenderJob`, `StartRendering` | |
| Markers | `Timeline.AddMarker` | |
| Multicam clips | `MediaPool.CreateMulticamClip`, `TimelineItem.PerformMulticamSmartSwitch`, `FlattenMulticam` | No call sets the angle of a multicam clip. `PerformMulticamSmartSwitch` is Resolve Studio's own automatic switching; it was not tried |

## Where Resolve keeps its developer files (macOS)

- Scripting README, API definition and examples: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/`
- Workflow Integrations README and sample plugins: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Workflow Integrations/`
- Bundled Python: `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Applications/ResolvePython`
- Bundled Lua: `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Libraries/Fusion/fuscript`
- User scripts for the Scripts menu: `~/Library/Application Support/Blackmagic Design/DaVinci Resolve/Fusion/Scripts/Utility/`
- Workflow Integration plugins: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/`

According to the bundled README, Workflow Integration plugins run on Windows and macOS, not on Linux.

## How to repeat the tests

### A script outside Resolve

With Resolve open, run this with the bundled Python. In the free edition it prints `None`.

```python
import DaVinciResolveScript as d
print(d.scriptapp("Resolve"))
```

### The Scripts menu

Put any `.lua` file into the user scripts folder above, then choose it under **Workspace > Scripts**. The free edition shows a request for a Studio licence instead of running it.

### The Console

Open **Workspace > Console**, choose **Lua**, and paste this one line. It only prints.

```lua
local function K(x) local t={} if type(x)~="table" then return tostring(x) end for k in pairs(x) do t[#t+1]=tostring(k) end table.sort(t) return table.concat(t," ") end print("bmd: "..K(bmd)) print("io: "..K(io)) print("os: "..K(os)) print("pkg: "..K(package)) print("res:", pcall(function() return resolve:GetProductName(), resolve:GetVersionString(), resolve:GetProjectManager():GetCurrentProject():GetName() end)) print("ui:", pcall(function() return fusion.UIManager, bmd.UIDispatcher end)) print("ffi:", pcall(function() return require("ffi") end)) print("ls:", loadstring, load, loadfile, require, jit and jit.version)
```

The result on 21.2.2.9:

```text
io: nil
os: clock date difftime getenv time tmpname
pkg: nil
res:true	DaVinci Resolve	21.2.2.9	New Project 1
ui:true	nil	function: 0x032288bc78
ffi:false	[string "???"]:1: attempt to call global 'require' (a nil value)
ls:function: builtin#25	function: builtin#24	nil	nil	LuaJIT 2.1.1792636367
```

### Driving the Console from another program

For tests only. On macOS a program with accessibility access (System Events, for example through `osascript`) can put a line into the Console's input field and press Return, and read the Console's output back. That makes the free Resolve scriptable enough to build test timelines, export them and import the cut ones without a hand on the mouse.

- The Console is a floating window that exists only while Resolve is the frontmost application. Bring Resolve to the front first, and type nothing unless the input field has the focus.
- Resolve does not answer accessibility requests while it plays back: its windows and menus seem to be gone until playback stops.
- This is not a way to ship a plugin. It needs a permission that users should not hand out, and it types into whatever has the focus.

## Background

Blackmagic took scripting out of the free edition in two steps.

- **Version 19.1** (November 2024) switched off UIManager there, the part of the scripting API that lets a script open a window. Workflow Integrations were Studio only before that. A tool that showed a panel in the free Resolve stopped working: AutoPod, for one, asks for "Resolve 19.0.3 or earlier" in the free edition.
- **Version 21.1** (September 2026) moved the rest: its release notes say "Advanced scripting now requires DaVinci Resolve Studio" and that scripting in Python has moved to the Studio version. A program outside Resolve no longer gets the `resolve` object in the free edition.

These pages describe the changes. Except for the release notes they are other people's reports, not Blackmagic's documentation, and they disagree with each other on what 21.1 left in the free edition; the tests above are what this project relies on.

- [UIManager has been disabled in Resolve Free in v19.1](https://forum.blackmagicdesign.com/viewtopic.php?p=1141423), Blackmagic Design forum
- [About DaVinci Resolve 21](https://www.blackmagicdesign.com/us/support/content/readme/59dd4eef1f4941c29fb8dc48b33f5c87), Blackmagic Design's release notes of version 21.1, read on 25 December 2026
- [How DaVinci Resolve Free v21.1 Scripting Changes Affect Puget Bench](https://www.pugetsystems.com/blog/2026/09/10/how-davinci-resolve-free-v21-1-scripting-changes-affect-puget-bench/), Puget Systems
- [DaVinci Resolve scripting API](https://davinciresolveclub.com/davinci-resolve-scripting-api.md), DaVinci Resolve Club
