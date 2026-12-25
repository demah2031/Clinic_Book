/**
 * Gentle Web Audio API ambient music for the pediatric clinic.
 * - Zero external files required, tiny footprint, copyright-free calming chords.
 * - Strictly opt-in (controlled by user toggle).
 * - Smoothly fades out / pauses whenever clinic voice alerts or notifications play,
 *   then gently fades back in once the alert completes.
 */

const STORAGE_KEY = 'radwan_ambient_music_enabled_v1';

// Soft, warm pentatonic lullaby progression (Hz)
const CHORD_SEQUENCE: number[][] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 349.23], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G6
];

const MELODY_NOTES: number[] = [
  523.25, 659.25, 587.33, 523.25, 392.0, 440.0, 523.25, 493.88,
  523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 392.0,
];

type MusicListener = (playing: boolean) => void;

class AmbientMusicController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private userEnabled = false;
  private pausedForAlertCount = 0;
  private isPlaying = false;
  private listeners = new Set<MusicListener>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.userEnabled = localStorage.getItem(STORAGE_KEY) === '1';
      } catch {
        this.userEnabled = false;
      }
    }
  }

  public isEnabledByUser(): boolean {
    return this.userEnabled;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public subscribe(listener: MusicListener): () => void {
    this.listeners.add(listener);
    listener(this.isPlaying);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.isPlaying));
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    return Boolean(this.ctx && this.masterGain);
  }

  private playTone(freq: number, duration: number, volume: number, type: OscillatorType) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'triangle' ? 1400 : 900, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.6, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private scheduleBeat() {
    if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
    // Play soft pad chord every 4 beats
    if (this.step % 4 === 0) {
      const chordIdx = Math.floor(this.step / 4) % CHORD_SEQUENCE.length;
      const chord = CHORD_SEQUENCE[chordIdx];
      chord.forEach((freq) => {
        this.playTone(freq, 6.0, 0.022, 'sine');
      });
    }
    // Delicate music-box note on select beats for warmth
    if (this.step % 2 === 0 || this.step % 3 === 0) {
      const noteFreq = MELODY_NOTES[this.step % MELODY_NOTES.length];
      this.playTone(noteFreq, 2.4, 0.018, 'triangle');
    }
    this.step += 1;
  }

  private startLoop() {
    if (this.timerId !== null) return;
    this.scheduleBeat();
    this.timerId = window.setInterval(() => this.scheduleBeat(), 1450);
  }

  private stopLoop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public async setEnabled(enable: boolean): Promise<boolean> {
    this.userEnabled = enable;
    try {
      localStorage.setItem(STORAGE_KEY, enable ? '1' : '0');
    } catch {}

    if (enable) {
      if (this.pausedForAlertCount === 0) {
        await this.internalStart();
      }
      return true;
    }
    this.internalStop();
    return false;
  }

  public async toggle(): Promise<boolean> {
    return this.setEnabled(!this.userEnabled);
  }

  private async internalStart() {
    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    } catch {
      return;
    }
    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.55, now + 0.9);
    this.startLoop();
    this.emit();
  }

  private internalStop() {
    this.stopLoop();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    this.isPlaying = false;
    this.emit();
  }

  /**
   * Called automatically when any clinic notification or voice reminder plays.
   */
  public pauseForAlert(): void {
    this.pausedForAlertCount += 1;
    if (this.isPlaying) {
      this.internalStop();
    }
  }

  /**
   * Smoothly resumes ambient music after the alert finishes, if user enabled it.
   */
  public resumeAfterAlert(): void {
    this.pausedForAlertCount = Math.max(0, this.pausedForAlertCount - 1);
    if (this.pausedForAlertCount === 0 && this.userEnabled && !this.isPlaying) {
      void this.internalStart();
    }
  }
}

export const ambientMusic = new AmbientMusicController();
