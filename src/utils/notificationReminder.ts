import { NotificationPrefs, QueueEntry } from '../types/clinic';
import { formatTimeArabic } from '../data/clinicData';
import { triggerClinicVibration } from './soundPlayer';

const NOTIF_PREFS_KEY = 'radwan_clinic_notif_prefs_v2';

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY) || localStorage.getItem('radwan_clinic_notif_prefs_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
      if (parsed && typeof parsed.enabled === 'boolean') {
        return {
          mode: parsed.mode || (parsed.enabled ? 'basic' : 'off'),
          enabled: parsed.mode ? parsed.mode !== 'off' : parsed.enabled,
          phone: parsed.phone || '',
          intervalMinutes: parsed.intervalMinutes === 15 || parsed.intervalMinutes === 60 ? parsed.intervalMinutes : 30,
          soundUnlocked: Boolean(parsed.soundUnlocked),
        };
      }
    }
  } catch {}
  return { mode: 'basic', enabled: true, phone: '', intervalMinutes: 30, soundUnlocked: false };
}

export function saveNotificationPrefs(prefs: NotificationPrefs) {
  try {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch {}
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

export async function showClinicNotification(
  title: string,
  body: string,
  opts?: { vibrate?: boolean; tag?: string }
) {
  if (opts?.vibrate !== false) {
    triggerClinicVibration([220, 100, 220, 100, 300]);
  }
  if (!isNotificationsSupported() || Notification.permission !== 'granted') return false;
  const options = {
    body,
    icon: './pwa-192x192.png',
    badge: './pwa-192x192.png',
    dir: 'rtl' as NotificationDirection,
    lang: 'ar',
    tag: opts?.tag || 'radwan-clinic-booking',
    vibrate: [220, 100, 220, 100, 300],
    requireInteraction: true,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options as NotificationOptions);
        return true;
      }
    }
  } catch {}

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
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  } catch {}
}
