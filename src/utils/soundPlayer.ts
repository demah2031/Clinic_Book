import { ambientMusic } from './ambientMusic';

export type ClinicSoundKey =
  | 'booking_confirmed'
  | 'reminder_1_hour'
  | 'reminder_30_min'
  | 'almost_turn_2_ahead'
  | 'next_in_line_1_ahead'
  | 'your_turn_now'
  | 'postponed_notice'
  | 'followup_booked'
  | 'periodic_update'
  | 'reception_next_chime';

const BASE = `${import.meta.env.BASE_URL}assets/sounds/`;

export const ATTENTION_CHIME_URL = `${BASE}attention_chime.mp3`;

export const SOUND_FILE_MAP: Record<ClinicSoundKey, string> = {
  booking_confirmed: `${BASE}01_booking_confirmed.mp3`,
  reminder_1_hour: `${BASE}02_reminder_1_hour.mp3`,
  reminder_30_min: `${BASE}03_reminder_30_min.mp3`,
  almost_turn_2_ahead: `${BASE}04_almost_turn_2_ahead.mp3`,
  next_in_line_1_ahead: `${BASE}05_next_in_line_1_ahead.mp3`,
  your_turn_now: `${BASE}06_your_turn_now.mp3`,
  postponed_notice: `${BASE}07_postponed_notice.mp3`,
  followup_booked: `${BASE}08_followup_booked.mp3`,
  periodic_update: `${BASE}09_periodic_update.mp3`,
  reception_next_chime: `${BASE}10_reception_next_chime.mp3`,
};

let activeAudioEl: HTMLAudioElement | null = null;
let playSequenceToken = 0;

export function stopClinicAudio(): void {
  playSequenceToken += 1;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {}
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export function triggerClinicVibration(pattern: number | number[] = [200, 100, 220]): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }
  return false;
}

export async function unlockAudioPlayback(): Promise<boolean> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    }
    return true;
  } catch {
    return false;
  }
}

function playSingleUrl(url: string, speed: number, token: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (token !== playSequenceToken) {
      resolve(false);
      return;
    }
    const audio = new Audio(url);
    audio.playbackRate = speed;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
    activeAudioEl = audio;

    let finished = false;
    const done = (ok: boolean) => {
      if (finished) return;
      finished = true;
      resolve(ok);
    };

    audio.addEventListener('ended', () => done(true), { once: true });
    audio.addEventListener('error', () => done(false), { once: true });
    audio.play().catch(() => done(false));
  });
}

/**
 * Plays attention_chime.mp3 first, then plays the target voice alert cleanly without re-encoding.
 */
export async function playClinicSound(
  keyOrCustomUrl: ClinicSoundKey | string,
  options?: {
    speed?: number;
    skipChime?: boolean;
    vibrate?: boolean;
    fallbackSpeech?: string;
    isCustomUrl?: boolean;
  }
): Promise<boolean> {
  stopClinicAudio();
  const token = playSequenceToken;
  const speed = options?.speed ?? 1.1;

  ambientMusic.pauseForAlert();
  try {
    if (options?.vibrate) {
      triggerClinicVibration([220, 90, 220, 90, 280]);
    }

    if (!options?.skipChime) {
      await playSingleUrl(ATTENTION_CHIME_URL, 1, token);
      if (token !== playSequenceToken) return false;
    }

    const targetUrl =
      options?.isCustomUrl || keyOrCustomUrl.startsWith('blob:') || keyOrCustomUrl.startsWith('http')
        ? keyOrCustomUrl
        : SOUND_FILE_MAP[keyOrCustomUrl as ClinicSoundKey];

    if (targetUrl) {
      const ok = await playSingleUrl(targetUrl, speed, token);
      if (ok) return true;
    }

    if (
      token === playSequenceToken &&
      options?.fallbackSpeech &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      try {
        await new Promise<void>((resolve) => {
          const utter = new SpeechSynthesisUtterance(options.fallbackSpeech!);
          utter.lang = 'ar-EG';
          utter.rate = speed;
          utter.onend = () => resolve();
          utter.onerror = () => resolve();
          window.speechSynthesis.speak(utter);
        });
        return true;
      } catch {}
    }
    return false;
  } finally {
    ambientMusic.resumeAfterAlert();
  }
}
