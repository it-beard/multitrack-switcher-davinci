/**
 * Turns a timeline file exported by the real Resolve into a test fixture.
 *
 *   node scripts/fixture.ts test-media/exports/podcast.drt test/fixtures/tracks.drt
 *
 * An export carries things that do not belong in a public repository: the
 * folder the media was in (with the user's name), the name of the project, an
 * id of the computer, settings of the workstation. The fixture keeps only
 * what the reader in src/resolve/drt.ts looks at:
 *
 *  - the sequence files as Resolve wrote them, with the media folder replaced
 *    by /Volumes/Media;
 *  - of the media pool, per item, its name, its audio tracks and, for the
 *    timeline and for multicam clips, the frame rate and the start;
 *  - of the project file, only the part that holds the timeline's markers.
 *
 * It ends by looking for what must not be there, inside compressed fields
 * too, and fails if it finds any of it.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { homedir, userInfo } from "node:os";

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import { decompress } from "fzstd";

import { readFieldsBlob, readVariantMap } from "../src/resolve/binary.ts";

const [source, target] = process.argv.slice(2);
if (!source || !target) {
  console.error("Usage: node scripts/fixture.ts <exported.drt> <fixture.drt>");
  process.exit(2);
}

const MEDIA_FOLDER = "/Volumes/Media";
const files = unzipSync(readFileSync(source));
const out: Record<string, Uint8Array> = {};

const field = (xml: string, tag: string) => new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1] ?? null;

for (const [name, bytes] of Object.entries(files)) {
  if (/^SeqContainer\/.*\.xml$/.test(name)) {
    const xml = strFromU8(bytes).replace(/<MediaFilePath>([^<]*)<\/MediaFilePath>/g, (_, path: string) => {
      const base = path.split(/[\\/]/).pop() ?? "";
      return `<MediaFilePath>${path ? `${MEDIA_FOLDER}/${base}` : ""}</MediaFilePath>`;
    });
    out[name] = strToU8(xml);
  } else if (/^MediaPool\/.*\.xml$/.test(name)) {
    const xml = strFromU8(bytes);
    const items: string[] = [];
    for (const match of xml.matchAll(/<(Sm2Mp[A-Za-z0-9]*Clip) DbId="([^"]+)">([\s\S]*?)<\/\1>/g)) {
      const [, element, id, body] = match;
      const lines = [`  <${element} DbId="${id}">`, `   <Name>${field(body, "Name") ?? ""}</Name>`];
      const sequence = /<Sm2Sequence DbId="([^"]+)">([\s\S]*?)<\/Sm2Sequence>/.exec(body);
      if (sequence) {
        lines.push(`   <Sm2Sequence DbId="${sequence[1]}">`, `    <MediaExtents>${field(sequence[2], "MediaExtents") ?? ""}</MediaExtents>`, `    <FrameRate>${field(sequence[2], "FrameRate") ?? ""}</FrameRate>`, "   </Sm2Sequence>");
      }
      for (const tracks of body.matchAll(/<TracksBA>([0-9a-fA-F]+)<\/TracksBA>/g)) lines.push(`   <TracksBA>${tracks[1]}</TracksBA>`);
      lines.push(`  </${element}>`);
      items.push(lines.join("\n"));
    }
    const head = /^<\?xml[^>]*\?>\s*<!--[^>]*-->/.exec(xml)?.[0] ?? '<?xml version="1.0" encoding="UTF-8"?>';
    out[name] = strToU8(`${head}\n<Sm2MpFolder>\n <Name>Master</Name>\n <MediaVec>\n${items.join("\n")}\n </MediaVec>\n</Sm2MpFolder>\n`);
  } else if (name === "project.xml") {
    // The markers of the timeline live here, next to a great deal about the workstation that is left out.
    const xml = strFromU8(bytes);
    const head = /^<\?xml[^>]*\?>\s*<!--[^>]*-->/.exec(xml)?.[0] ?? '<?xml version="1.0" encoding="UTF-8"?>';
    const blobs = /<LockableBlobMap>[\s\S]*?<\/LockableBlobMap>/.exec(xml)?.[0];
    if (blobs) out[name] = strToU8(`${head}\n<SM_Project>\n ${blobs}\n</SM_Project>\n`);
  }
}

/* What must not be in a fixture, looked for in the text and inside every hexadecimal field. */
const forbidden = [homedir(), userInfo().username, "/Users/", "\\Users\\"].filter((word) => word.length > 2);
const problems: string[] = [];
const utf16 = (bytes: Uint8Array) => {
  let text = "";
  for (let i = 0; i + 1 < bytes.length; i += 2) text += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
  return text;
};
const check = (where: string, text: string) => {
  for (const word of forbidden) if (text.toLowerCase().includes(word.toLowerCase())) problems.push(`${where}: "${word}"`);
};
for (const [name, bytes] of Object.entries(out)) {
  const xml = strFromU8(bytes);
  check(name, xml);
  for (const match of xml.matchAll(/>([0-9a-fA-F]{16,})</g)) {
    const raw = Uint8Array.from(match[1].match(/../g)!.map((pair) => Number.parseInt(pair, 16)));
    const opened = readFieldsBlob(match[1]);
    // The markers are packed in their own way: a named value, compressed.
    let markers: Uint8Array | null = null;
    try {
      const data = readVariantMap(raw).get("BlobData");
      if (data instanceof Uint8Array && data.length > 9) markers = data[8] === 0x81 ? decompress(data.subarray(9)) : data.subarray(9);
    } catch {
      markers = null;
    }
    for (const data of [raw, opened, markers].filter((bytes): bytes is Uint8Array => bytes !== null)) {
      check(`${name}, a hexadecimal field`, strFromU8(data, true));
      check(`${name}, a hexadecimal field`, utf16(data));
      check(`${name}, a hexadecimal field`, utf16(data.subarray(1)));
    }
  }
}
if (problems.length > 0) {
  console.error(`Not written, the fixture would carry private data:\n  ${[...new Set(problems)].join("\n  ")}`);
  process.exit(1);
}

writeFileSync(target, zipSync(out, { level: 9, mtime: new Date("2026-01-01T00:00:00Z") }));
console.log(`Wrote ${target}: ${Object.keys(out).length} files, ${Object.values(out).reduce((sum, bytes) => sum + bytes.length, 0)} bytes unpacked.`);
