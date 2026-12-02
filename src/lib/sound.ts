export type SoundName = "tap" | "success" | "error" | "close";

const STORAGE_KEY = "mirssad_sound";
const listeners = new Set<(enabled: boolean) => void>();

let enabled = readPreference();
let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;

function readPreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioContext) {
    audioContext = new AudioCtor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.32;

    const soften = audioContext.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 3200;
    soften.Q.value = 0.4;

    masterGain.connect(soften);
    soften.connect(audioContext.destination);
  }
  if (audioContext.state === "suspended") {
    void audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function tone(
  ctx: AudioContext,
  at: number,
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
  endFrequency?: number,
) {
  if (!masterGain) return;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, at + duration);
  }
  envelope.gain.setValueAtTime(0.0001, at);
  envelope.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.014, duration * 0.3));
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(envelope);
  envelope.connect(masterGain);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.02);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
}

function schedule(ctx: AudioContext, name: SoundName) {
  const now = ctx.currentTime + 0.012;
  if (name === "tap") {
    tone(ctx, now, 740, 0.07, 0.075, "triangle", 520);
    return;
  }
  if (name === "success") {
    tone(ctx, now, 261.63, 0.5, 0.028, "sine");
    tone(ctx, now, 523.25, 0.36, 0.08, "sine");
    tone(ctx, now + 0.075, 783.99, 0.34, 0.072, "sine");
    tone(ctx, now + 0.15, 1046.5, 0.44, 0.062, "sine");
    tone(ctx, now + 0.15, 1567.98, 0.34, 0.018, "sine");
    return;
  }
  if (name === "error") {
    tone(ctx, now, 246.94, 0.18, 0.075, "triangle", 196);
    tone(ctx, now + 0.12, 196, 0.3, 0.062, "triangle", 164.81);
    return;
  }
  tone(ctx, now, 560, 0.1, 0.05, "sine", 340);
}

export function playSound(name: SoundName) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume().then(() => schedule(ctx, name)).catch(() => {});
    return;
  }
  schedule(ctx, name);
}

export function primeSound() {
  if (!enabled) return;
  ensureContext();
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean) {
  if (enabled === next) return;
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    // Preference stays in memory when storage is unavailable.
  }
  if (next) ensureContext();
  for (const listener of listeners) listener(next);
}

export function subscribeSound(listener: (enabled: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
