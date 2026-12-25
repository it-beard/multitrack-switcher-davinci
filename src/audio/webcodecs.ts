/**
 * Compressed sound through the decoder the browser has (WebCodecs).
 *
 * Chrome, Edge, Firefox and Safari all decode AAC this way, and so does the
 * Electron that Resolve Studio runs plugins in. Where there is no such
 * decoder, `webCodecsDecoder` answers null and the panel asks for a WAV file.
 */

import type { DecoderConfig, DecoderFactory, Packet, PacketDecoder } from "./meter.ts";

/** How many packets may wait inside the decoder before more are fed. */
const QUEUE_LIMIT = 64;

export const webCodecsDecoder: DecoderFactory = async (config: DecoderConfig): Promise<PacketDecoder | null> => {
  if (typeof AudioDecoder === "undefined") return null;
  const setup: AudioDecoderConfig = { codec: config.codec, sampleRate: config.sampleRate, numberOfChannels: config.channels, description: config.description };
  try {
    if (!(await AudioDecoder.isConfigSupported(setup)).supported) return null;
  } catch {
    return null;
  }

  return {
    async decode(packets: AsyncIterable<Packet>, onSamples: (planes: Float32Array[], sampleRate: number) => void): Promise<void> {
      let failure: unknown = null;
      const decoder = new AudioDecoder({
        output(data) {
          try {
            const planes: Float32Array[] = [];
            for (let channel = 0; channel < data.numberOfChannels; channel++) {
              const plane = new Float32Array(data.numberOfFrames);
              data.copyTo(plane, { planeIndex: channel, format: "f32-planar" });
              planes.push(plane);
            }
            onSamples(planes, data.sampleRate);
          } catch (error) {
            failure ??= error;
          } finally {
            data.close();
          }
        },
        error(error) {
          failure ??= error;
        },
      });
      try {
        decoder.configure(setup);
        for await (const packet of packets) {
          if (failure) break;
          decoder.decode(new EncodedAudioChunk({ type: "key", timestamp: Math.round(packet.timeSec * 1e6), duration: Math.round(packet.durationSec * 1e6), data: packet.data }));
          // Let the decoder catch up, so a long file does not pile up in memory.
          while (decoder.decodeQueueSize > QUEUE_LIMIT && !failure) await new Promise((resolve) => setTimeout(resolve, 1));
        }
        if (!failure) await decoder.flush();
      } finally {
        if (decoder.state !== "closed") decoder.close();
      }
      if (failure) throw failure;
    },
  };
};
