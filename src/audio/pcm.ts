/** Uncompressed sound, as WAV, AIFF-style QuickTime and MP4 files store it: bytes to numbers in [-1, 1]. */

export interface PcmFormat {
  /** 8, 16, 24, 32 or, for float, 32 or 64. */
  bits: number;
  float: boolean;
  bigEndian: boolean;
  /** 8-bit samples only: WAV keeps them unsigned, QuickTime's 'twos' signed. */
  unsigned8?: boolean;
  channels: number;
}

export const bytesPerFrame = (format: PcmFormat) => (format.bits / 8) * format.channels;

/** All samples in `bytes`, one frame after another. Bytes of an unfinished frame at the end are ignored. */
export function decodePcm(bytes: Uint8Array, format: PcmFormat): Float32Array {
  const width = format.bits / 8;
  const count = Math.floor(bytes.byteLength / (width * format.channels)) * format.channels;
  const out = new Float32Array(count);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const little = !format.bigEndian;
  if (format.float) {
    if (format.bits === 32) for (let i = 0; i < count; i++) out[i] = view.getFloat32(i * 4, little);
    else for (let i = 0; i < count; i++) out[i] = view.getFloat64(i * 8, little);
    return out;
  }
  switch (format.bits) {
    case 8:
      if (format.unsigned8) for (let i = 0; i < count; i++) out[i] = (bytes[i] - 128) / 128;
      else for (let i = 0; i < count; i++) out[i] = view.getInt8(i) / 128;
      break;
    case 16:
      for (let i = 0; i < count; i++) out[i] = view.getInt16(i * 2, little) / 32768;
      break;
    case 24:
      for (let i = 0, p = 0; i < count; i++, p += 3) {
        const value = little ? bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16) : bytes[p + 2] | (bytes[p + 1] << 8) | (bytes[p] << 16);
        out[i] = ((value << 8) >> 8) / 8388608;
      }
      break;
    default:
      for (let i = 0; i < count; i++) out[i] = view.getInt32(i * 4, little) / 2147483648;
  }
  return out;
}
