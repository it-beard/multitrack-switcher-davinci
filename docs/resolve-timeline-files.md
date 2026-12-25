# Resolve's timeline files (.drt)

Multitrack Switcher cuts a timeline by rewriting DaVinci Resolve's own timeline file. **File > Export > Timeline** writes a `.drt`, the cut is made in the file, and **File > Import > Timeline** brings it back as a new timeline whose clips are linked to the media already in the project. Blackmagic does not document the format. This page records what is known about it, how it was found out, and how to check it again after a Resolve update.

Everything here was read out of files exported by DaVinci Resolve 21.2.2 (free edition, macOS) on 25 December 2026 and checked by importing the rewritten files into the same Resolve. The code is in [src/resolve/](../src/resolve/): `drt.ts` reads and cuts, `markers.ts` writes markers, `binary.ts` decodes the binary fields.

## Why this format

Resolve also exports AAF, EDL, FCP 7 XML, FCPXML and OTIO. Those describe a timeline in someone else's terms, and a round trip loses things. An FCP 7 XML, for one, came back with its clips linked to the media only when Resolve was told to import the source clips again, and with its stereo track turned into another kind of track. The `.drt` is the timeline as Resolve keeps it: grades, effects, sound, track names and everything else the cut does not touch come back as they were, because the cut carries them over byte for byte. The Premiere version rewrites Premiere's project file for the same reason.

## What is in the archive

A `.drt` is a ZIP archive of XML files.

| Entry | Holds |
| --- | --- |
| `project.xml` | Settings of the project the timeline came from, and the timeline's markers |
| `MediaPool/Master/MpFolder.xml` | The media the timeline uses, the timeline itself and any multicam clips, each with its frame rate and start |
| `SeqContainer/<id>.xml` | The tracks and clips of one sequence: the timeline, or the inside of one multicam clip |

Each XML file starts with a comment such as `<!--DbAppVer="21.2.2.0009" DbPrjVer="17"-->`, which names the Resolve version that wrote it. Resolve writes the archive compressed (deflate) and also reads one whose entries are stored uncompressed.

## Media pool

`MpFolder.xml` has one `<Sm2Mp…Clip DbId="…">` element per item. `Sm2MpTimelineClip` is the timeline and its `<Name>` is the timeline's name; `Sm2MpMulticamClip` is a multicam clip. An item that has a `<Sm2Sequence DbId="…">` inside is a sequence: the timeline or a multicam clip. The sequence gives:

- `<FrameRate>`: the frame rate as a little-endian double, written as hexadecimal text;
- `<MediaExtents>`: two such doubles, the start and the length in seconds. The start times the frame rate is Resolve's number of the first frame: 86400 for a timeline that starts at `01:00:00:00` at 24 frames per second.

A media file lists its audio tracks in `<TracksBA>` fields. Each is a Qt variant map (see below) of numbered entries, and each entry is another variant map with `NumChannels`, `IdxTrack`, `SampleRate`, `CodecName`, `StartTime`, `Duration` and more. Only `NumChannels` is read.

## Tracks and clips

A sequence file has one `<Sm2TiTrack>` per track. `<Type>` is `0` for video and `1` for audio; other types (subtitles) are skipped. Tracks come in order, so the first video track is V1. The name the user gave the track is in `<UserDefinedName>`, which comes after the track's clips. `<Sequence>` names the sequence the track belongs to. A track also has a `<SubType>` (mono, stereo and so on for sound) and `<Flags>` of its own, which the cut leaves alone.

The clips are `<Element>` children of the track's `<Items>`, as `<Sm2TiVideoClip DbId="…">` and `<Sm2TiAudioClip DbId="…">`:

| Field | Meaning |
| --- | --- |
| `<Start>` | First frame on the timeline, counted the way Resolve counts: the first frame of the timeline is 86400, not 0 |
| `<Duration>` | Length in frames |
| `<In>` | Frames between the start of the media and the first frame the clip uses |
| `<Flags>` | A number; the bit with value 2 means the clip is disabled |
| `<MediaRef>` | Id of the media pool item the clip plays |
| `<MediaFilePath>` | Where the media file was when the timeline was exported; empty for a multicam clip |
| `<MediaStartTime>`, `<MediaFrameRate>`, `<MediaTimemapBA>` | The start of the media in seconds, its timecode included; its frame rate; its speed map. Not read |
| `<MediaTrackIdx>` | Sound: which audio track of the file the clip plays |
| `<VirtualAudioTrackBA>` | Sound: a variant map whose `ChannelsBA` lists the channels of that track the clip plays |
| `<FieldsBlob>` | The clips this one is linked to, and for a multicam clip the angle it shows |

`ChannelsBA` is a version (4 bytes), a count (4 bytes), then 4 bytes per channel: `0x4000` plus the number of the channel, 1 for the first. The same map has `AudioType`, 1 for mono and 0 for stereo.

## The binary fields

Three encodings turn up, all written as hexadecimal text inside the XML.

**Little-endian doubles**, 8 bytes each, as in `<FrameRate>`.

**A Qt variant map**, as Qt's `QDataStream` writes a `QVariantMap`. All numbers are big endian: 4 bytes that were 1 in every file seen, a count (4 bytes), then per entry a name in UTF-16 with its length in bytes, a type number (4 bytes), one byte that says "no value", and the value. The types seen are booleans, numbers, text and byte arrays (type 12).

**A fields blob**: a version (4 bytes, big endian; 2 for a clip), a length (4 bytes), one byte that says how the rest is packed (`0x80` plain, `0x81` compressed with Zstandard), then a protobuf message. Resolve writes both kinds and reads both kinds, so the cut always writes the plain one.

The message of a clip's fields blob:

```text
1: {
  1: {
    1:  a Qt variant map of text values: the ids of the clips this one is linked to
    21: the frame the clip started at when it was made
  }
  3: the id of the angle a multicam clip shows (text)
  4: 1
}
2:  16 bytes (video clips)
15: 4 (audio clips)
```

Only the links and the angle are read and written. Field 21 goes stale as soon as a clip is cut or moved, also when Resolve's own razor cuts it, so the cut leaves it as it is. Resolve packs the blob with Zstandard once it grows past a hundred bytes or so, which it does when a clip has links.

A track's `<FieldsBlob>` is a plain variant map, not a protobuf message. It holds `NumLayers`, and inside a multicam clip `AngleId`, the id of the angle the track is ("Camera 1").

## Multicam clips

A multicam clip is a media pool item with a sequence of its own, kept in a second `SeqContainer` file: one video track per angle, with the sound of the angles on audio tracks. On the timeline it is an ordinary video clip whose `<MediaRef>` is that item and whose fields blob names the angle on screen. Cutting it means cutting the clip on the timeline into the shots and writing a different angle id into each piece; the sequence inside is left alone. The angle on screen follows the angle id in the blob. The clip also has a `<CurrentSelectorIdx>`, but changing that alone changes nothing in Resolve.

## Markers

The markers of a timeline are not in its sequence file. They are in `project.xml`, under `<LockableBlobMap>`, in the `<Sm2SequenceLockableBlob>` whose `<BlobOwner>` is the timeline's sequence. Its `<FieldsBlob>` is a variant map with one entry, `BlobData`, a byte array:

```text
version 10001 (4 bytes, big endian), length (4 bytes), 0x80 or 0x81, then a protobuf message:
2: {
  2: one per marker {
    1: { 1: the frame, counted from the first frame of the timeline, zigzag encoded }
    2: version 2 (4 bytes), length (4 bytes), then
       1: { 1: the colour, 3: the note, 3: the length in frames as text, 3: the name, 6: custom data }
  }
}
```

A marker on the first frame has an empty position. Colours seen: Blue 2, Cyan 4, Green 8, Red 32. A timeline without markers has an empty `<FieldsBlob/>`.

Resolve 21.2 has no **Timeline Markers from EDL** command any more, so markers cannot travel as an EDL. That is why "Markers only" in the free edition gives a copy of the timeline that differs only by its markers.

## What the cut writes

The cut edits the XML as text, one clip at a time, and leaves everything it does not understand as it was. It follows what Resolve's own razor does, which was read from a timeline cut by hand (`test/fixtures/razor.drt`):

- The first piece of a cut clip stays the clip it was, with its id and its links. Each later piece is a copy with a new random id, a later `<Start>` and `<In>`, and no links.
- A piece that is off screen gets the disabled bit in `<Flags>`, or is left out when the user chose **Delete**. A piece that was disabled and is now on screen is enabled again.
- A link to a clip that no longer exists is taken out of the clips that are left.
- Ids are version 4 UUIDs, the form Resolve uses.
- Blobs are written unpacked. Resolve also accepted a piece whose blob was left as it was, and one whose blob was emptied.

## What Resolve does on import

- The imported timeline is named after the file, not after the name inside it, and becomes the current timeline.
- Its clips are linked to the media and the multicam clips already in the project. No second copy of anything appears in the media pool.
- Disabled clips stay disabled, tracks keep their kind, cuts are frame accurate, and a camera that is cut plays on from the frame where it was.
- A timeline of 968 clips, the cut of a recording of 2 hours 25 minutes, was imported in about a second.

## Not known

- Clips with a changed speed, and media whose frame rate differs from the timeline's. All checks used 24 fps media on 24 fps timelines, where `<In>` is simply frames of the media.
- Compound clips, nested timelines and Fusion clips on a camera track. They are carried over, but the cut was not checked on them.
- Files written by Resolve versions other than 21.2.2, and by Resolve on Windows or Linux.
- The fields of the blobs that the cut does not read. They are carried over unchanged.

## How to repeat the check

Do this after a Resolve update, or when a file turns up that the reader refuses.

1. Write the test media with `npm run test-media` and build the timeline described in [development.md](development.md#the-test-timeline): each camera on a video track, each microphone on an audio track.
2. Export it with **File > Export > Timeline** as a DaVinci Resolve Timeline File into `test-media/exports/`, which is not committed.
3. Open the page (`npm run build`, then serve `docs/`) or run the readers on the file, cut it, and import the result with **File > Import > Timeline**.
4. Judge by eye: every test camera names itself, counts its frames and lights a lamp while its speaker talks. After a cut the lamp of the camera on screen is lit and the frame counter runs on without a jump.
5. Compare with numbers. Resolve's **Workspace > Console** runs the scripting API in the free edition too. With **Lua** chosen, this line prints every track and clip of the current timeline:

```lua
local tl=resolve:GetProjectManager():GetCurrentProject():GetCurrentTimeline() print(tl:GetName(), tl:GetStartFrame(), tl:GetEndFrame()) for _,kind in ipairs({"video","audio"}) do for i=1,tl:GetTrackCount(kind) do print(kind..i, tl:GetTrackName(kind,i)) for _,it in ipairs(tl:GetItemListInTrack(kind,i)) do print("  ", it:GetName(), it:GetStart(), it:GetEnd(), it:GetSourceStartFrame(), it:GetClipEnabled()) end end end
```

The Console can also export and import, which saves the trips through the menus (paths are examples):

```lua
local p=resolve:GetProjectManager():GetCurrentProject() print(p:GetCurrentTimeline():Export("/Users/me/exports/podcast.drt", resolve.EXPORT_DRT, resolve.EXPORT_NONE))
```

```lua
local mp=resolve:GetProjectManager():GetCurrentProject():GetMediaPool() print(mp:ImportTimelineFromFile("/Users/me/exports/podcast - cut.drt", {}))
```

### Turning an export into a test fixture

An export holds things that do not belong in a public repository: the folder of the media with the user's name in it, the name of the project, an id of the computer. `npm run fixture -- <exported.drt> <fixture.drt>` keeps only what the readers look at, replaces the media folder by `/Volumes/Media`, and fails if it still finds the home folder or the user's name anywhere, compressed fields included. Never commit an export itself.

The fixtures in [test/fixtures/](../test/fixtures/) were made this way:

| Fixture | Timeline |
| --- | --- |
| `tracks.drt` | Two cameras on V1 and V2, two microphone files on A1 and A2 |
| `tracks-sound.drt` | Two camera files with their sound inside, picture and sound linked |
| `tracks-stereo.drt` | Both microphones in one stereo file on A1 |
| `hand-cut.drt` | The first timeline after work by hand in Resolve: one camera cut into pieces with gaps and a disabled piece, the other disabled as a whole |
| `razor.drt` | Cameras with linked sound, cut twice with Resolve's razor, to see what it does with ids and links |
| `multicam.drt` | The cameras as one multicam clip |
| `markers.drt` | A cut timeline with five markers in four colours, one on the first frame, one on the last, one with a Cyrillic name |

### Reading a file by hand

`unzip -o file.drt -d folder` gives the XML. A value in hexadecimal text can be decoded with the functions of `src/resolve/binary.ts`: `readVariantMap(hexToBytes(text))` for a variant map, `readProto(readFieldsBlob(text))` for a fields blob. To find where Resolve keeps something, export a timeline, change one thing in Resolve, export again and compare the two files; that is how the markers and the links were found.
