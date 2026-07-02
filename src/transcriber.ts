// Voice → Notes — transcription service
// Spec: spec.md in the Sundial workspace.

export const CHUNK_SECONDS = 15;
export const SILENCE_CUTOFF_MS = 1200;

export type TranscriptionModel = 'whisper-large-v3';
export type Backend = 'cloud' | 'on-device';

export interface TranscribeOptions {
  model: TranscriptionModel;
  // Where to run whisper-large-v3. Defaults to cloud.
  backend?: Backend;
  // Audio the user marked as never-leaves-device: forces on-device.
  localOnly?: boolean;
}

// Thrown when the endpoint responds with a non-OK status (e.g. 400/401/429).
// These are API-level errors that must surface to the caller, not be masked
// by an on-device fallback.
class CloudApiError extends Error {
  constructor(readonly status: number) {
    super(`transcription failed: ${status}`);
  }
}

// Cloud transcription via the hosted whisper endpoint.
async function transcribeCloud(audio: ArrayBuffer, model: TranscriptionModel): Promise<string> {
  const res = await fetch('https://api.voice-notes.dev/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'X-Model': model },
    body: audio,
  });
  if (!res.ok) throw new CloudApiError(res.status);
  const { text } = (await res.json()) as { text: string };
  return text;
}

// On-device transcription via whisper.cpp behind a local runner binary.
// Stubbed here; a real build shells out to the bundled runner.
async function transcribeOnDevice(audio: ArrayBuffer, model: TranscriptionModel): Promise<string> {
  return runLocalWhisper(audio, model);
}

export async function transcribe(audio: ArrayBuffer, opts: TranscribeOptions): Promise<string> {
  const backend: Backend = opts.localOnly ? 'on-device' : opts.backend ?? 'cloud';
  if (backend === 'on-device') return transcribeOnDevice(audio, opts.model);

  try {
    return await transcribeCloud(audio, opts.model);
  } catch (err) {
    // Only network failures (fetch rejection/timeout) fall back to on-device.
    // API-level errors (non-OK responses) must surface to the caller.
    if (err instanceof CloudApiError) throw err;
    console.warn('cloud transcription failed, falling back to on-device:', err);
    return transcribeOnDevice(audio, opts.model);
  }
}

// --- local whisper.cpp runner (stub) ---------------------------------------

// Invokes the bundled whisper.cpp runner binary. Wire this to the real
// process/FFI call when the runner ships.
async function runLocalWhisper(_audio: ArrayBuffer, _model: TranscriptionModel): Promise<string> {
  throw new Error('on-device whisper.cpp runner not available in this build');
}
