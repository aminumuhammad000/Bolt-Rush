import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

export type SoundEffect =
  | 'tap'
  | 'match'
  | 'plateFall'
  | 'win'
  | 'lose'
  | 'undo'
  | 'boost'
  | 'hint'
  | 'blocked';

let audioCtx: AudioContext | null = null;
let isSoundEnabled = true;
let isMusicEnabled = true;
let nativeModeConfigured = false;
const nativePlayers: Partial<Record<SoundEffect, AudioPlayer>> = {};

// Background music state
const MUSIC_STEP_MS = 450;
// Soft, relaxing C major / A minor pentatonic puzzle melody (Hz)
const MUSIC_MELODY_HZ = [
  261.63, 329.63, 392.0, 523.25,
  440.0, 392.0, 329.63, 293.66,
  220.0, 261.63, 329.63, 392.0,
  349.23, 329.63, 293.66, 261.63,
];
let webMusicTimer: ReturnType<typeof setInterval> | null = null;
let webMusicStep = 0;
let nativeMusicPlayer: AudioPlayer | null = null;

export function setSoundEnabled(enabled: boolean): void {
  isSoundEnabled = enabled;
}

// ---------------------------------------------------------------------------
// Web Audio API Synthesizer (instant low-latency playback on Web)
// ---------------------------------------------------------------------------
function getAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  delaySec = 0
): void {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

function triggerWebEffect(ctx: AudioContext, effect: SoundEffect): void {
  switch (effect) {
    case 'tap':
      playTone(ctx, 520, 780, 0.065, 'triangle', 0.16);
      break;
    case 'match':
      playTone(ctx, 523.25, 523.25, 0.09, 'sine', 0.16, 0);
      playTone(ctx, 659.25, 659.25, 0.09, 'sine', 0.16, 0.06);
      playTone(ctx, 783.99, 783.99, 0.14, 'sine', 0.18, 0.12);
      break;
    case 'plateFall':
      playTone(ctx, 180, 75, 0.14, 'triangle', 0.14);
      break;
    case 'win':
      playTone(ctx, 523.25, 523.25, 0.1, 'triangle', 0.16, 0);
      playTone(ctx, 659.25, 659.25, 0.1, 'triangle', 0.16, 0.08);
      playTone(ctx, 783.99, 783.99, 0.1, 'triangle', 0.16, 0.16);
      playTone(ctx, 1046.5, 1046.5, 0.24, 'triangle', 0.2, 0.24);
      break;
    case 'lose':
      playTone(ctx, 260, 210, 0.14, 'sawtooth', 0.1, 0);
      playTone(ctx, 200, 140, 0.22, 'sawtooth', 0.1, 0.13);
      break;
    case 'undo':
      playTone(ctx, 640, 360, 0.085, 'sine', 0.15);
      break;
    case 'boost':
      playTone(ctx, 440, 440, 0.09, 'sine', 0.14, 0);
      playTone(ctx, 659.25, 659.25, 0.09, 'sine', 0.14, 0.05);
      playTone(ctx, 880, 880, 0.16, 'sine', 0.17, 0.1);
      break;
    case 'blocked':
      playTone(ctx, 190, 130, 0.075, 'square', 0.06);
      break;
    case 'hint':
      playTone(ctx, 660, 660, 0.08, 'sine', 0.14, 0);
      playTone(ctx, 987.77, 987.77, 0.14, 'sine', 0.16, 0.07);
      break;
  }
}

// ---------------------------------------------------------------------------
// Native (iOS / Android) Procedural WAV Data-URI Generator + expo-audio
// ---------------------------------------------------------------------------
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_CHARS[(triple >> 18) & 63];
    out += BASE64_CHARS[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? BASE64_CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? BASE64_CHARS[triple & 63] : '=';
  }
  return out;
}

interface ToneSpec {
  freqStart: number;
  freqEnd: number;
  durationSec: number;
  delaySec?: number;
  amp?: number;
}

function buildWavDataUri(tones: ToneSpec[]): string {
  const sampleRate = 22050;
  const totalSec = tones.reduce(
    (max, t) => Math.max(max, (t.delaySec ?? 0) + t.durationSec),
    0.05
  );
  const numSamples = Math.ceil(sampleRate * totalSec);
  const dataSize = numSamples * 2;
  const buffer = new Uint8Array(44 + dataSize);
  const view = new DataView(buffer.buffer);

  // RIFF header
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) buffer[offset + i] = s.charCodeAt(i);
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // Mix tones
  const floatSamples = new Float32Array(numSamples);
  for (const t of tones) {
    const startSample = Math.floor((t.delaySec ?? 0) * sampleRate);
    const lenSamples = Math.floor(t.durationSec * sampleRate);
    const amp = t.amp ?? 0.35;
    let phase = 0;
    for (let i = 0; i < lenSamples && startSample + i < numSamples; i++) {
      const progress = i / lenSamples;
      const freq = t.freqStart + (t.freqEnd - t.freqStart) * progress;
      phase += (2 * Math.PI * freq) / sampleRate;
      const env = Math.min(1, i / (sampleRate * 0.008)) * (1 - progress);
      floatSamples[startSample + i] += Math.sin(phase) * env * amp;
    }
  }

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-0.95, Math.min(0.95, floatSamples[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return `data:audio/wav;base64,${bytesToBase64(buffer)}`;
}

const NATIVE_TONE_SPECS: Record<SoundEffect, ToneSpec[]> = {
  tap: [{ freqStart: 540, freqEnd: 820, durationSec: 0.065, amp: 0.38 }],
  match: [
    { freqStart: 523.25, freqEnd: 523.25, durationSec: 0.09, delaySec: 0, amp: 0.35 },
    { freqStart: 659.25, freqEnd: 659.25, durationSec: 0.09, delaySec: 0.06, amp: 0.35 },
    { freqStart: 783.99, freqEnd: 783.99, durationSec: 0.14, delaySec: 0.12, amp: 0.4 },
  ],
  plateFall: [{ freqStart: 190, freqEnd: 78, durationSec: 0.14, amp: 0.36 }],
  win: [
    { freqStart: 523.25, freqEnd: 523.25, durationSec: 0.1, delaySec: 0, amp: 0.35 },
    { freqStart: 659.25, freqEnd: 659.25, durationSec: 0.1, delaySec: 0.08, amp: 0.35 },
    { freqStart: 783.99, freqEnd: 783.99, durationSec: 0.1, delaySec: 0.16, amp: 0.35 },
    { freqStart: 1046.5, freqEnd: 1046.5, durationSec: 0.24, delaySec: 0.24, amp: 0.42 },
  ],
  lose: [
    { freqStart: 250, freqEnd: 200, durationSec: 0.13, delaySec: 0, amp: 0.3 },
    { freqStart: 195, freqEnd: 135, durationSec: 0.2, delaySec: 0.12, amp: 0.3 },
  ],
  undo: [{ freqStart: 640, freqEnd: 360, durationSec: 0.085, amp: 0.35 }],
  boost: [
    { freqStart: 440, freqEnd: 440, durationSec: 0.09, delaySec: 0, amp: 0.32 },
    { freqStart: 659.25, freqEnd: 659.25, durationSec: 0.09, delaySec: 0.05, amp: 0.32 },
    { freqStart: 880, freqEnd: 880, durationSec: 0.16, delaySec: 0.1, amp: 0.38 },
  ],
  blocked: [{ freqStart: 190, freqEnd: 130, durationSec: 0.08, amp: 0.28 }],
  hint: [
    { freqStart: 660, freqEnd: 660, durationSec: 0.08, delaySec: 0, amp: 0.34 },
    { freqStart: 987.77, freqEnd: 987.77, durationSec: 0.14, delaySec: 0.07, amp: 0.38 },
  ],
};

async function playNativeEffect(effect: SoundEffect): Promise<void> {
  if (!nativeModeConfigured) {
    nativeModeConfigured = true;
    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }

  let player = nativePlayers[effect];
  if (!player) {
    const uri = buildWavDataUri(NATIVE_TONE_SPECS[effect]);
    player = createAudioPlayer({ uri });
    nativePlayers[effect] = player;
  }

  await player.seekTo(0).catch(() => {});
  player.play();
}

/**
 * Plays a synthesized sound effect on Web (Web Audio API) and Native (expo-audio)
 * whenever sound is enabled.
 */
export function playSound(effect: SoundEffect): void {
  if (!isSoundEnabled) return;
  try {
    if (Platform.OS === 'web') {
      const ctx = getAudioContext();
      if (!ctx) return;

      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (isSoundEnabled) {
              triggerWebEffect(ctx, effect);
            }
          })
          .catch(() => {});
        return;
      }

      triggerWebEffect(ctx, effect);
      return;
    }

    playNativeEffect(effect).catch(() => {});
  } catch {
    // Ignore audio errors gracefully
  }
}

// ---------------------------------------------------------------------------
// Ambient Puzzle Background Music (Web Audio + Native Looping WAV)
// ---------------------------------------------------------------------------
function startWebMusicLoop(): void {
  if (webMusicTimer !== null) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const playNextNote = () => {
    if (!isMusicEnabled) return;
    const c = getAudioContext();
    if (!c || c.state !== 'running') return;

    const freq = MUSIC_MELODY_HZ[webMusicStep % MUSIC_MELODY_HZ.length];
    webMusicStep++;
    // Soft marimba-like sine tone + subtle octave harmonic
    playTone(c, freq, freq, 0.42, 'sine', 0.042, 0);
    if (webMusicStep % 4 === 1) {
      playTone(c, freq * 0.5, freq * 0.5, 0.85, 'triangle', 0.028, 0);
    }
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(playNextNote).catch(() => {});
  } else {
    playNextNote();
  }

  webMusicTimer = setInterval(playNextNote, MUSIC_STEP_MS);
}

function stopWebMusicLoop(): void {
  if (webMusicTimer !== null) {
    clearInterval(webMusicTimer);
    webMusicTimer = null;
  }
}

async function startNativeMusicLoop(): Promise<void> {
  if (!nativeModeConfigured) {
    nativeModeConfigured = true;
    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }
  if (!nativeMusicPlayer) {
    const stepSec = MUSIC_STEP_MS / 1000;
    const tones: ToneSpec[] = [];
    MUSIC_MELODY_HZ.forEach((freq, idx) => {
      tones.push({
        freqStart: freq,
        freqEnd: freq,
        durationSec: stepSec * 0.92,
        delaySec: idx * stepSec,
        amp: 0.14,
      });
      if (idx % 4 === 0) {
        tones.push({
          freqStart: freq * 0.5,
          freqEnd: freq * 0.5,
          durationSec: stepSec * 1.8,
          delaySec: idx * stepSec,
          amp: 0.09,
        });
      }
    });
    const uri = buildWavDataUri(tones);
    nativeMusicPlayer = createAudioPlayer({ uri });
    nativeMusicPlayer.loop = true;
  }
  nativeMusicPlayer.play();
}

function stopNativeMusicLoop(): void {
  try {
    nativeMusicPlayer?.pause();
  } catch {
    // Ignore pause errors
  }
}

export function setMusicEnabled(enabled: boolean): void {
  isMusicEnabled = enabled;
  try {
    if (Platform.OS === 'web') {
      if (enabled) {
        startWebMusicLoop();
      } else {
        stopWebMusicLoop();
      }
      return;
    }

    if (enabled) {
      startNativeMusicLoop().catch(() => {});
    } else {
      stopNativeMusicLoop();
    }
  } catch {
    // Ignore audio errors gracefully
  }
}

/**
 * Called on user interaction (e.g. tapping a bolt) so Web browsers that
 * block audio before a user gesture resume background music seamlessly.
 */
export function ensureMusicStarted(): void {
  if (!isMusicEnabled) return;
  try {
    if (Platform.OS === 'web') {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (webMusicTimer === null) {
        startWebMusicLoop();
      }
    }
  } catch {
    // Ignore audio errors gracefully
  }
}
