/**
 * The binary pieces inside Resolve's timeline files.
 *
 * A timeline file (.drt) is XML, but the values that matter here sit in
 * fields written as hexadecimal text. Three encodings turn up:
 *
 *  - a "fields blob": a short header, then a protobuf message, sometimes
 *    compressed with Zstandard;
 *  - a Qt variant map: names with typed values, as Qt's QDataStream writes
 *    them;
 *  - plain little-endian doubles.
 *
 * Nothing here is documented by Blackmagic. Everything was read out of files
 * that Resolve 21.2 exported, and each reader gives up (returns null or
 * throws) instead of guessing when a file looks different.
 */

import { decompress } from "fzstd";

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(clean.substr(i * 2, 2), 16);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** Little-endian doubles written one after another, as in `FrameRate` and `MediaExtents`. */
export function hexDoubles(hex: string): number[] {
  const bytes = hexToBytes(hex);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: number[] = [];
  for (let at = 0; at + 8 <= bytes.length; at += 8) out.push(view.getFloat64(at, true));
  return out;
}

/* ------------------------------------------------------------------ */
/* Fields blobs                                                         */
/* ------------------------------------------------------------------ */

const BLOB_VERSION = 2;
const BLOB_PLAIN = 0x80;
const BLOB_ZSTD = 0x81;

/**
 * The protobuf message inside a fields blob, or null when the blob is empty
 * or written in a way this code has not seen.
 *
 * Layout: version (4 bytes, big endian), length (4 bytes), one byte that says
 * whether the rest is compressed, then the message.
 */
export function readFieldsBlob(hex: string): Uint8Array | null {
  const bytes = hexToBytes(hex);
  if (bytes.length < 9) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0) !== BLOB_VERSION) return null;
  const length = view.getUint32(4);
  if (length < 1 || 8 + length > bytes.length) return null;
  const body = bytes.subarray(9, 8 + length);
  if (bytes[8] === BLOB_PLAIN) return body;
  if (bytes[8] !== BLOB_ZSTD) return null;
  try {
    return decompress(body);
  } catch {
    return null;
  }
}

/** Writes a message as a fields blob, uncompressed: Resolve reads either kind. */
export function writeFieldsBlob(message: Uint8Array): string {
  const header = new Uint8Array(9);
  const view = new DataView(header.buffer);
  view.setUint32(0, BLOB_VERSION);
  view.setUint32(4, message.length + 1);
  header[8] = BLOB_PLAIN;
  return bytesToHex(concat(header, message));
}

/* ------------------------------------------------------------------ */
/* Protobuf                                                             */
/* ------------------------------------------------------------------ */

/** One field of a protobuf message. `bytes` is set for length-delimited fields, `value` for numbers. */
export interface ProtoField {
  number: number;
  wire: number;
  value?: number;
  bytes?: Uint8Array;
}

function readVarint(bytes: Uint8Array, at: number): [value: number, next: number] {
  let value = 0;
  let scale = 1;
  for (;;) {
    if (at >= bytes.length) throw new Error("A number runs past the end of the message.");
    const byte = bytes[at++];
    value += (byte & 0x7f) * scale;
    if (!(byte & 0x80)) return [value, at];
    scale *= 128;
    if (scale > 2 ** 56) throw new Error("A number in the message is too long.");
  }
}

function writeVarint(value: number): Uint8Array {
  const out: number[] = [];
  let rest = value;
  do {
    const byte = rest % 128;
    rest = Math.floor(rest / 128);
    out.push(rest > 0 ? byte | 0x80 : byte);
  } while (rest > 0);
  return Uint8Array.from(out);
}

/** Splits a message into its fields. Throws when the bytes are not a protobuf message. */
export function readProto(bytes: Uint8Array): ProtoField[] {
  const fields: ProtoField[] = [];
  let at = 0;
  while (at < bytes.length) {
    let key: number;
    [key, at] = readVarint(bytes, at);
    const number = Math.floor(key / 8);
    const wire = key % 8;
    if (number < 1) throw new Error("A field without a number.");
    if (wire === 0) {
      let value: number;
      [value, at] = readVarint(bytes, at);
      fields.push({ number, wire, value });
    } else if (wire === 2) {
      let length: number;
      [length, at] = readVarint(bytes, at);
      if (at + length > bytes.length) throw new Error("A field runs past the end of the message.");
      fields.push({ number, wire, bytes: bytes.subarray(at, at + length) });
      at += length;
    } else if (wire === 1 || wire === 5) {
      const length = wire === 1 ? 8 : 4;
      if (at + length > bytes.length) throw new Error("A field runs past the end of the message.");
      fields.push({ number, wire, bytes: bytes.subarray(at, at + length) });
      at += length;
    } else {
      throw new Error(`Field kind ${wire} is not known.`);
    }
  }
  return fields;
}

export function writeProto(fields: ProtoField[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const field of fields) {
    parts.push(writeVarint(field.number * 8 + field.wire));
    if (field.wire === 0) parts.push(writeVarint(field.value ?? 0));
    else if (field.wire === 2) parts.push(writeVarint(field.bytes!.length), field.bytes!);
    else parts.push(field.bytes!);
  }
  return concat(...parts);
}

/* ------------------------------------------------------------------ */
/* Qt variant maps                                                      */
/* ------------------------------------------------------------------ */

export type Variant = boolean | number | string | Uint8Array | null;

const QT_BOOL = 1;
const QT_INT = 2;
const QT_UINT = 3;
const QT_LONGLONG = 4;
const QT_ULONGLONG = 5;
const QT_DOUBLE = 6;
const QT_STRING = 10;
const QT_BYTES = 12;
const QT_NULL_LENGTH = 0xffffffff;

/**
 * Reads a map of named values: a version, a count, then for every entry its
 * name, the type of the value and the value. Throws at a type it does not know,
 * because the length of such a value is unknown and everything after it is lost.
 */
export function readVariantMap(bytes: Uint8Array): Map<string, Variant> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Map<string, Variant>();
  if (bytes.length < 8) throw new Error("The map is too short.");
  const count = view.getUint32(4);
  let at = 8;
  const need = (length: number) => {
    if (at + length > bytes.length) throw new Error("The map ends in the middle of a value.");
  };
  const text = (): string | null => {
    need(4);
    const length = view.getUint32(at);
    at += 4;
    if (length === QT_NULL_LENGTH) return null;
    need(length);
    let value = "";
    for (let i = 0; i + 1 < length; i += 2) value += String.fromCharCode(view.getUint16(at + i));
    at += length;
    return value;
  };
  for (let i = 0; i < count; i++) {
    const name = text() ?? "";
    need(5);
    const type = view.getUint32(at);
    at += 5; // the type and a byte that says "no value"
    switch (type) {
      case QT_BOOL:
        need(1);
        out.set(name, bytes[at] !== 0);
        at += 1;
        break;
      case QT_INT:
        need(4);
        out.set(name, view.getInt32(at));
        at += 4;
        break;
      case QT_UINT:
        need(4);
        out.set(name, view.getUint32(at));
        at += 4;
        break;
      case QT_LONGLONG:
      case QT_ULONGLONG:
        need(8);
        out.set(name, Number(view.getBigInt64(at)));
        at += 8;
        break;
      case QT_DOUBLE:
        need(8);
        out.set(name, view.getFloat64(at));
        at += 8;
        break;
      case QT_STRING:
        out.set(name, text());
        break;
      case QT_BYTES: {
        need(4);
        const length = view.getUint32(at);
        at += 4;
        if (length === QT_NULL_LENGTH) {
          out.set(name, null);
          break;
        }
        need(length);
        out.set(name, bytes.subarray(at, at + length));
        at += length;
        break;
      }
      default:
        throw new Error(`Value type ${type} is not known.`);
    }
  }
  return out;
}

/** The same, for a field that may be empty or unreadable: an empty map then. */
export function variantMapOrEmpty(hex: string | null | undefined): Map<string, Variant> {
  if (!hex) return new Map();
  try {
    return readVariantMap(hexToBytes(hex));
  } catch {
    return new Map();
  }
}
