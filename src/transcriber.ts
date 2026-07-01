// Voice → Notes — transcription service
// Spec: spec.md in the Sundial workspace.

export const CHUNK_SECONDS = 15;
export const SILENCE_CUTOFF_MS = 1200;

export type TranscriptionModel = 'whisper-large-v3';

export interface TranscribeOptions {
  model: TranscriptionModel;
}

export async function transcribe(audio: ArrayBuffer, opts: TranscribeOptions): Promise<string> {
  // Cloud transcription via the hosted whisper endpoint.
  const res = await fetch('https://api.voice-notes.dev/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'X-Model': opts.model },
    body: audio,
  });
  if (!res.ok) throw new Error(`transcription failed: ${res.status}`);
  const { text } = (await res.json()) as { text: string };
  return text;
}
