import { NotificationPrefs, QueueEntry } from '../types/clinic';
import { formatTimeArabic } from '../data/clinicData';

const NOTIF_PREFS_KEY = 'radwan_clinic_notif_prefs_v1';

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NotificationPrefs;
      if (parsed && typeof parsed.enabled === 'boolean') return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return { enabled: false, phone: '', intervalMinutes: 30 };
}

export function saveNotificationPrefs(prefs: NotificationPrefs) {
  try {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage error
  }
}

export function isNotificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationsSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function showClinicNotification(title: string, body: string) {
  if (!isNotificationsSupported() || Notification.permission !== 'granted') return false;
  const options: NotificationOptions = {
    body,
    icon: './pwa-192x192.png',
    badge: './pwa-192x192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: 'radwan-clinic-booking',
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fall back to window Notification
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export function buildPeriodicReminderBody(
  entry: QueueEntry,
  nowServingNumber: number | null,
  intervalMinutes: number
): string {
  const aheadText =
    nowServingNumber != null && entry.queueNumber > nowServingNumber
      ? ` · أمامك ${entry.queueNumber - nowServingNumber} حالات`
      : nowServingNumber === entry.queueNumber
      ? ' · دورك الآن داخل العيادة!'
      : '';
  return `موعد ${entry.childName} الساعة ${formatTimeArabic(entry.appointmentTime)} · رقم الدور #${entry.queueNumber}${aheadText}. (تذكير كل ${intervalMinutes} دقيقة)`;
}

export function playSoftReceptionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.38);
    });
  } catch {
    // Audio playback blocked or unsupported
  }
}
