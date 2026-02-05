
/**
 * Decodes a base64 string into a Uint8Array.
 * Used for decoding audio data received from the Gemini Live API.
 * @param base64 The base64 encoded string.
 * @returns A Uint8Array containing the decoded binary data.
 */
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a Uint8Array into a base64 string.
 * Used for encoding audio data before sending to the Gemini Live API.
 * @param bytes The Uint8Array containing the binary data.
 * @returns A base64 encoded string.
 */
export function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Decodes raw PCM audio data into an AudioBuffer.
 * This is specific to the format returned by the Gemini Live API (raw Int16 PCM).
 * @param data Uint8Array containing raw Int16 PCM audio data.
 * @param ctx The AudioContext to create the AudioBuffer with.
 * @param sampleRate The sample rate of the audio data.
 * @param numChannels The number of audio channels (e.g., 1 for mono).
 * @returns A Promise that resolves to an AudioBuffer.
 */
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0; // Convert Int16 to Float32
    }
  }
  return buffer;
}

/**
 * Creates a Blob object for sending real-time audio input to the Gemini Live API.
 * Converts Float32Array (from microphone) to Int16Array PCM and then base64 encodes it.
 * @param data The Float32Array containing audio data from the microphone.
 * @param sampleRate The sample rate of the audio data.
 * @returns A Blob object suitable for `session.sendRealtimeInput`.
 */
export function createBlob(data: Float32Array, sampleRate: number): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = Math.min(1, data[i]) * 0x7FFF; // Scale Float32 to Int16 max value
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: `audio/pcm;rate=${sampleRate}`, // The supported audio MIME type is 'audio/pcm'
  };
}

/**
 * Converts a File object (e.g., audio file) into a generative part with base64-encoded inline data.
 * This format is suitable for sending to `ai.models.generateContent`.
 * @param file The File object to convert.
 * @returns A Promise that resolves to an object with `inlineData` containing the mimeType and base64 data.
 */
export async function fileToGenerativePart(file: File): Promise<{ inlineData: { mimeType: string; data: string } }> {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Data URL will be in format "data:mime/type;base64,BASE64_DATA"
        resolve(reader.result.split(',')[1]); 
      } else {
        reject(new Error("Failed to read file as Data URL."));
      }
    };
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });

  return {
    inlineData: {
      mimeType: file.type,
      data: base64,
    },
  };
}
