// Delicate Web Audio API music-box & harp engine (zero external audio dependencies)

export type MelodyTheme = 'musicbox' | 'harp';

interface NoteStep {
  freq: number;
  dur: number;
  gain?: number;
  harmony?: number;
}

// Gentle original lullaby in F major / warm pentatonic cadence (3/4 waltz feel)
const MUSIC_BOX_MELODY: NoteStep[] = [
  // Phrase 1
  { freq: 523.25, dur: 0.65, harmony: 261.63 }, // C5 + C4
  { freq: 659.25, dur: 0.65 }, // E5
  { freq: 783.99, dur: 0.85, harmony: 329.63 }, // G5 + E4
  { freq: 698.46, dur: 0.55 }, // F5
  { freq: 659.25, dur: 0.70, harmony: 293.66 }, // E5 + D4
  { freq: 587.33, dur: 0.90 }, // D5
  // Phrase 2
  { freq: 523.25, dur: 0.65, harmony: 220.0 }, // C5 + A3
  { freq: 587.33, dur: 0.65 }, // D5
  { freq: 659.25, dur: 0.85, harmony: 261.63 }, // E5 + C4
  { freq: 523.25, dur: 0.55 }, // C5
  { freq: 440.0, dur: 0.75, harmony: 174.61 }, // A4 + F3
  { freq: 523.25, dur: 1.05, harmony: 261.63 }, // C5 + C4
  // Phrase 3 (lift)
  { freq: 698.46, dur: 0.65, harmony: 293.66 }, // F5 + D4
  { freq: 880.0, dur: 0.65 }, // A5
  { freq: 783.99, dur: 0.85, harmony: 349.23 }, // G5 + F4
  { freq: 659.25, dur: 0.55 }, // E5
  { freq: 587.33, dur: 0.70, harmony: 246.94 }, // D5 + B3
  { freq: 659.25, dur: 0.95 }, // E5
  // Phrase 4 (tender resolve)
  { freq: 523.25, dur: 0.60, harmony: 261.63 }, // C5
  { freq: 659.25, dur: 0.60 }, // E5
  { freq: 587.33, dur: 0.70, harmony: 293.66 }, // D5
  { freq: 493.88, dur: 0.55 }, // B4
  { freq: 523.25, dur: 1.35, harmony: 261.63 }, // C5 resolve
  { freq: 0, dur: 0.45 }, // soft breath
];

const HARP_ARPEGGIO_PROGRESSION: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 523.25, 659.25], // Cmaj7
  [220.0, 261.63, 329.63, 392.0, 440.0, 523.25], // Am7
  [174.61, 220.0, 261.63, 329.63, 349.23, 523.25], // Fmaj7
  [196.0, 246.94, 293.66, 392.0, 493.88, 587.33], // G6
];

class BabyShowerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isPlaying = false;
  private sfxMuted = false;
  private theme: MelodyTheme = 'musicbox';
  private timerId: number | null = null;
  private stepIndex = 0;
  private lastTapAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.36;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private playMusicBoxTone(freq: number, duration: number, volume = 0.24, dest?: AudioNode | null) {
    const ctx = this.ensureContext();
    const target = dest ?? this.musicGain;
    if (!ctx || !target || freq <= 0) return;

    const now = ctx.currentTime;

    // Fundamental sine bell
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Overtone shimmer (music box metallic glint)
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const env1 = ctx.createGain();
    env1.gain.setValueAtTime(0.0001, now);
    env1.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    env1.gain.exponentialRampToValueAtTime(0.0001, now + duration * 2.1);

    const env2 = ctx.createGain();
    env2.gain.setValueAtTime(0.0001, now);
    env2.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.01);
    env2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.65, duration));

    osc1.connect(env1);
    osc2.connect(env2);
    env1.connect(target);
    env2.connect(target);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration * 2.15);
    osc2.stop(now + Math.min(0.7, duration + 0.05));
  }

  private playHarpPluck(freq: number, duration = 1.9, volume = 0.2, dest?: AudioNode | null) {
    const ctx = this.ensureContext();
    const target = dest ?? this.musicGain;
    if (!ctx || !target || freq <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), now + duration * 0.85);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(target);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playWarmPad(freq: number, duration = 2.8) {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  private scheduleNextStep = () => {
    if (!this.isPlaying) return;

    if (this.theme === 'musicbox') {
      const note = MUSIC_BOX_MELODY[this.stepIndex % MUSIC_BOX_MELODY.length];
      if (note.freq > 0) {
        this.playMusicBoxTone(note.freq, note.dur, note.gain ?? 0.22, this.musicGain);
      }
      if (note.harmony) {
        this.playWarmPad(note.harmony, note.dur * 3.1);
        this.playHarpPluck(note.harmony, note.dur * 2.4, 0.11, this.musicGain);
      }
      this.stepIndex = (this.stepIndex + 1) % MUSIC_BOX_MELODY.length;
      this.timerId = window.setTimeout(this.scheduleNextStep, Math.round(note.dur * 1000));
    } else {
      const chordIndex = Math.floor(this.stepIndex / 6) % HARP_ARPEGGIO_PROGRESSION.length;
      const noteIdx = this.stepIndex % 6;
      const chord = HARP_ARPEGGIO_PROGRESSION[chordIndex];
      if (noteIdx === 0) {
        this.playWarmPad(chord[0] * 0.5, 3.6);
      }
      this.playHarpPluck(chord[noteIdx], 2.2, 0.16, this.musicGain);
      if (noteIdx === 5) {
        this.playMusicBoxTone(chord[4] * 2, 1.1, 0.08, this.musicGain);
      }
      this.stepIndex += 1;
      const delay = noteIdx === 5 ? 950 : 420;
      this.timerId = window.setTimeout(this.scheduleNextStep, delay);
    }
  };

  public startMusic(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.stepIndex = 0;
    this.scheduleNextStep();
    return true;
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public setTheme(theme: MelodyTheme): void {
    this.theme = theme;
    this.stepIndex = 0;
    if (this.isPlaying) {
      if (this.timerId !== null) {
        window.clearTimeout(this.timerId);
      }
      this.scheduleNextStep();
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
    const ctx = this.ensureContext();
    if (!ctx) return;
    const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    arp.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playMusicBoxTone(freq, 1.1, 0.17, this.sfxGain);
      }, idx * 85);
    });
  }

  public playButterflyChime(index = 0): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = [783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.abs(index) % scale.length];
    this.playMusicBoxTone(base, 0.72, 0.16, this.sfxGain);
    window.setTimeout(() => {
      this.playMusicBoxTone(base * 1.25, 0.55, 0.09, this.sfxGain);
    }, 60);
  }

  public playButterflyBurst(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [587.33, 739.99, 880.0, 1046.5, 1174.66, 1479.98, 1760.0];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playHarpPluck(freq, 1.0, 0.12, this.sfxGain);
      }, idx * 55);
    });
  }

  public playSoftTap(): void {
    if (this.sfxMuted) return;
    const now = Date.now();
    if (now - this.lastTapAt < 90) return;
    this.lastTapAt = now;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playMusicBoxTone(880.0, 0.28, 0.07, this.sfxGain);
  }

  public playRsvpCelebration(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    chord.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playMusicBoxTone(freq, 1.25, 0.15, this.sfxGain);
        if (idx % 2 === 0) {
          this.playHarpPluck(freq * 0.5, 1.6, 0.1, this.sfxGain);
        }
      }, idx * 80);
    });
  }
}

export const audioEngine = new BabyShowerAudioEngine();
