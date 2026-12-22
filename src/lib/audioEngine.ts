// Mobile-first background music (HTML5 Audio with synthesized WAV lullabies)
// + Web Audio API interactive sound effects for iOS Safari, Android, and desktop.

export type MelodyTheme = 'musicbox' | 'harp';

interface NoteStep {
  freq: number;
  dur: number;
  gain?: number;
  harmony?: number;
}

const SAMPLE_RATE = 22050;

// Gentle original lullaby in F/C major (3/4 waltz feel)
const MUSIC_BOX_MELODY: NoteStep[] = [
  // Phrase 1
  { freq: 523.25, dur: 0.62, harmony: 261.63 },
  { freq: 659.25, dur: 0.62 },
  { freq: 783.99, dur: 0.80, harmony: 329.63 },
  { freq: 698.46, dur: 0.52 },
  { freq: 659.25, dur: 0.66, harmony: 293.66 },
  { freq: 587.33, dur: 0.84 },
  // Phrase 2
  { freq: 523.25, dur: 0.62, harmony: 220.0 },
  { freq: 587.33, dur: 0.62 },
  { freq: 659.25, dur: 0.80, harmony: 261.63 },
  { freq: 523.25, dur: 0.52 },
  { freq: 440.0, dur: 0.72, harmony: 174.61 },
  { freq: 523.25, dur: 0.98, harmony: 261.63 },
  // Phrase 3
  { freq: 698.46, dur: 0.62, harmony: 293.66 },
  { freq: 880.0, dur: 0.62 },
  { freq: 783.99, dur: 0.80, harmony: 349.23 },
  { freq: 659.25, dur: 0.52 },
  { freq: 587.33, dur: 0.66, harmony: 246.94 },
  { freq: 659.25, dur: 0.90 },
  // Phrase 4
  { freq: 523.25, dur: 0.58, harmony: 261.63 },
  { freq: 659.25, dur: 0.58 },
  { freq: 587.33, dur: 0.66, harmony: 293.66 },
  { freq: 493.88, dur: 0.52 },
  { freq: 523.25, dur: 1.35, harmony: 261.63 },
  { freq: 0, dur: 0.45 },
];

const HARP_ARPEGGIO_PROGRESSION: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 523.25, 659.25], // Cmaj7
  [220.0, 261.63, 329.63, 392.0, 440.0, 523.25], // Am7
  [174.61, 220.0, 261.63, 329.63, 349.23, 523.25], // Fmaj7
  [196.0, 246.94, 293.66, 392.0, 493.88, 587.33], // G6
];

function setAudioSessionPlayback(): void {
  try {
    const nav = navigator as Navigator & {
      audioSession?: { type: string };
    };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Not supported on this browser
  }
}

function addBellNote(
  buffer: Float32Array,
  startSec: number,
  freq: number,
  durSec: number,
  amp: number,
) {
  if (freq <= 0) return;
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const attackSamples = Math.max(1, Math.floor(0.012 * SAMPLE_RATE));
  const twoPiFreq = 2 * Math.PI * freq;

  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= buffer.length) break;
    const t = i / SAMPLE_RATE;
    const attack = i < attackSamples ? i / attackSamples : 1;
    const decay = Math.exp(-t * (2.6 / Math.max(0.4, durSec)));
    // Music-box fundamental + warm 2nd & subtle 3rd harmonic so small phone speakers carry it clearly
    const fundamental = Math.sin(twoPiFreq * t);
    const harmonic2 = Math.sin(twoPiFreq * 2 * t) * 0.28 * Math.exp(-t * 6.5);
    const harmonic3 = Math.sin(twoPiFreq * 3 * t) * 0.08 * Math.exp(-t * 11.0);
    buffer[idx] += (fundamental + harmonic2 + harmonic3) * attack * decay * amp;
  }
}

function addHarpNote(
  buffer: Float32Array,
  startSec: number,
  freq: number,
  durSec: number,
  amp: number,
) {
  if (freq <= 0) return;
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const attackSamples = Math.max(1, Math.floor(0.016 * SAMPLE_RATE));
  const twoPiFreq = 2 * Math.PI * freq;

  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= buffer.length) break;
    const t = i / SAMPLE_RATE;
    const attack = i < attackSamples ? i / attackSamples : 1;
    const decay = Math.exp(-t * (2.1 / Math.max(0.5, durSec)));
    const s1 = Math.sin(twoPiFreq * t);
    const s2 = Math.sin(twoPiFreq * 2 * t) * 0.22 * Math.exp(-t * 4.2);
    const s3 = Math.sin(twoPiFreq * 3 * t) * 0.06 * Math.exp(-t * 8.0);
    buffer[idx] += (s1 + s2 + s3) * attack * decay * amp;
  }
}

function addSoftPad(
  buffer: Float32Array,
  startSec: number,
  freq: number,
  durSec: number,
  amp: number,
) {
  if (freq <= 0) return;
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const twoPiFreq = 2 * Math.PI * freq;

  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= buffer.length) break;
    const norm = i / len;
    const env = Math.sin(Math.PI * norm);
    buffer[idx] += Math.sin(twoPiFreq * (i / SAMPLE_RATE)) * env * amp;
  }
}

function applySoftReverb(buffer: Float32Array): void {
  const delays = [
    { sec: 0.19, gain: 0.22 },
    { sec: 0.37, gain: 0.14 },
    { sec: 0.56, gain: 0.08 },
  ];
  for (const d of delays) {
    const offset = Math.floor(d.sec * SAMPLE_RATE);
    for (let i = offset; i < buffer.length; i++) {
      buffer[i] += buffer[i - offset] * d.gain;
    }
  }
}

function encodeWavBlobUrl(samples: Float32Array): string {
  // Normalize peak to a clean, warm -4.5 dBFS so tiny phone speakers sound clear and pleasant
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]);
    if (v > peak) peak = v;
  }
  const norm = peak > 0.001 ? 0.58 / peak : 1;

  const byteLength = samples.length * 2;
  const wav = new ArrayBuffer(44 + byteLength);
  const view = new DataView(wav);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + byteLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, 'data');
  view.setUint32(40, byteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] * norm));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}

function buildMusicBoxLoopUrl(): string {
  const totalDur = MUSIC_BOX_MELODY.reduce((sum, step) => sum + step.dur, 0) + 0.6;
  const buffer = new Float32Array(Math.ceil(totalDur * SAMPLE_RATE));
  let cursor = 0.08;

  for (const step of MUSIC_BOX_MELODY) {
    if (step.freq > 0) {
      addBellNote(buffer, cursor, step.freq, Math.max(1.25, step.dur * 2.1), step.gain ?? 0.36);
    }
    if (step.harmony) {
      addSoftPad(buffer, cursor, step.harmony, step.dur * 2.9, 0.09);
      addHarpNote(buffer, cursor, step.harmony, Math.max(1.5, step.dur * 2.5), 0.16);
    }
    cursor += step.dur;
  }

  applySoftReverb(buffer);
  return encodeWavBlobUrl(buffer);
}

function buildHarpLoopUrl(): string {
  let cursor = 0.08;
  const totalDur = HARP_ARPEGGIO_PROGRESSION.length * (5 * 0.40 + 0.95) + 1.2;
  const buffer = new Float32Array(Math.ceil(totalDur * SAMPLE_RATE));

  for (const chord of HARP_ARPEGGIO_PROGRESSION) {
    addSoftPad(buffer, cursor, chord[0] * 0.5, 3.2, 0.11);
    chord.forEach((freq, idx) => {
      addHarpNote(buffer, cursor, freq, 2.3, 0.28);
      if (idx === 5) {
        addBellNote(buffer, cursor, freq * 2, 1.3, 0.12);
      }
      cursor += idx === 5 ? 0.95 : 0.40;
    });
  }

  applySoftReverb(buffer);
  return encodeWavBlobUrl(buffer);
}

class BabyShowerAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private loopUrls: Partial<Record<MelodyTheme, string>> = {};
  private isPlaying = false;
  private sfxMuted = false;
  private theme: MelodyTheme = 'musicbox';
  private lastTapAt = 0;
  private listenersAttached = false;
  private stateListeners = new Set<(playing: boolean) => void>();

  public onPlayingChange(cb: (playing: boolean) => void): () => void {
    this.stateListeners.add(cb);
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  private emitPlaying(playing: boolean): void {
    this.isPlaying = playing;
    this.stateListeners.forEach((cb) => cb(playing));
  }

  private getLoopUrl(theme: MelodyTheme): string {
    if (!this.loopUrls[theme]) {
      this.loopUrls[theme] =
        theme === 'musicbox' ? buildMusicBoxLoopUrl() : buildHarpLoopUrl();
    }
    return this.loopUrls[theme]!;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0.85;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.src = this.getLoopUrl(this.theme);
      el.addEventListener('play', () => this.emitPlaying(true));
      el.addEventListener('pause', () => this.emitPlaying(false));
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    setAudioSessionPlayback();

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtor();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(this.ctx.destination);
    }

    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void this.ctx.resume().catch(() => {
        // Browser may require another user gesture
      });
    }

    this.attachResumeListeners();
    return this.ctx;
  }

  private unlockIosWebAudio(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      // Play a 1-sample silent buffer synchronously inside the user gesture to unlock iOS Safari
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore if already unlocked
    }
  }

  private attachResumeListeners(): void {
    if (this.listenersAttached || typeof document === 'undefined') return;
    this.listenersAttached = true;

    const resumeIfNeeded = () => {
      if (this.ctx) {
        const state = this.ctx.state as string;
        if (state === 'suspended' || state === 'interrupted') {
          void this.ctx.resume().catch(() => {});
        }
      }
      if (this.isPlaying && this.audioEl && this.audioEl.paused) {
        void this.audioEl.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        resumeIfNeeded();
      }
    });
    window.addEventListener('pageshow', resumeIfNeeded);
  }

  private playMusicBoxTone(freq: number, duration: number, volume = 0.34) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || freq <= 0) return;

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const env1 = ctx.createGain();
    env1.gain.setValueAtTime(0.0001, now);
    env1.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    env1.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.9);

    const env2 = ctx.createGain();
    env2.gain.setValueAtTime(0.0001, now);
    env2.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.01);
    env2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.55, duration));

    osc1.connect(env1);
    osc2.connect(env2);
    env1.connect(this.sfxGain);
    env2.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration * 1.95);
    osc2.stop(now + Math.min(0.6, duration + 0.04));
  }

  private playHarpPluck(freq: number, duration = 1.4, volume = 0.28) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || freq <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.4), now + duration * 0.85);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public startMusic(): boolean {
    setAudioSessionPlayback();
    this.unlockIosWebAudio();

    const el = this.ensureAudioElement();
    if (!el) return false;

    const targetSrc = this.getLoopUrl(this.theme);
    if (el.src !== targetSrc) {
      el.src = targetSrc;
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.warn('Mobile audio playback blocked:', err);
        this.emitPlaying(false);
      });
    }
    this.emitPlaying(true);
    return true;
  }

  public stopMusic(): void {
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.emitPlaying(false);
  }

  public setTheme(theme: MelodyTheme): void {
    this.theme = theme;
    const el = this.ensureAudioElement();
    if (!el) return;

    const wasPlaying = this.isPlaying;
    el.src = this.getLoopUrl(theme);
    el.currentTime = 0;

    if (wasPlaying) {
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.emitPlaying(false);
        });
      }
    }
  }

  public getTheme(): MelodyTheme {
    return this.theme;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
  }

  public getSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public playOpeningFanfare(): void {
    if (this.sfxMuted) return;
    this.unlockIosWebAudio();
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    arp.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playMusicBoxTone(freq, 0.95, 0.24);
      }, idx * 80);
    });
  }

  public playButterflyChime(index = 0): void {
    if (this.sfxMuted) return;
    this.unlockIosWebAudio();
    const scale = [783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.abs(index) % scale.length];
    this.playMusicBoxTone(base, 0.68, 0.26);
    window.setTimeout(() => {
      this.playMusicBoxTone(base * 1.25, 0.52, 0.14);
    }, 60);
  }

  public playButterflyBurst(): void {
    if (this.sfxMuted) return;
    this.unlockIosWebAudio();
    const notes = [587.33, 739.99, 880.0, 1046.5, 1174.66, 1479.98, 1760.0];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playHarpPluck(freq, 0.95, 0.18);
      }, idx * 55);
    });
  }

  public playSoftTap(): void {
    if (this.sfxMuted) return;
    const now = Date.now();
    if (now - this.lastTapAt < 90) return;
    this.lastTapAt = now;
    this.playMusicBoxTone(880.0, 0.26, 0.12);
  }

  public playRsvpCelebration(): void {
    if (this.sfxMuted) return;
    this.unlockIosWebAudio();
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    chord.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playMusicBoxTone(freq, 1.1, 0.22);
        if (idx % 2 === 0) {
          this.playHarpPluck(freq * 0.5, 1.4, 0.14);
        }
      }, idx * 80);
    });
  }
}

export const audioEngine = new BabyShowerAudioEngine();
