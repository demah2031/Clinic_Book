import { Booking, QueueEntry } from '../types/clinic';

const RAW_GAS_URL = (import.meta.env.VITE_GAS_WEB_APP_URL as string | undefined) || '';

export const GAS_WEB_APP_URL = RAW_GAS_URL.trim();

export function isGasConfigured(): boolean {
  return Boolean(GAS_WEB_APP_URL && GAS_WEB_APP_URL.startsWith('https://script.google.com/'));
}

interface GasAllResponse {
  ok: boolean;
  bookings?: Booking[];
  queue?: QueueEntry[];
  entry?: QueueEntry;
  error?: string;
}

export async function fetchAllFromGas(): Promise<{
  bookings: Booking[];
  queue: QueueEntry[];
} | null> {
  if (!isGasConfigured()) return null;
  const url = `${GAS_WEB_APP_URL}?action=all`;
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) throw new Error('تعذر الاتصال بخادم Google Apps Script');
  const data = (await res.json()) as GasAllResponse;
  if (!data.ok || !Array.isArray(data.bookings) || !Array.isArray(data.queue)) {
    throw new Error(data.error || 'استجابة غير متوقعة من Google Sheets');
  }
  return { bookings: data.bookings, queue: data.queue };
}

async function postToGas(payload: Record<string, unknown>): Promise<GasAllResponse> {
  // Using text/plain avoids CORS OPTIONS preflight which Google Apps Script Web Apps do not handle
  const res = await fetch(GAS_WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('تعذر حفظ التحديث على Google Sheets');
  const data = (await res.json()) as GasAllResponse;
  if (!data.ok) {
    throw new Error(data.error || 'حدث خطأ أثناء تحديث الحجز');
  }
  return data;
}

export async function createBookingInGas(
  booking: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>
): Promise<GasAllResponse> {
  return postToGas({ action: 'create', ...booking });
}

export async function postponeBookingInGas(
  id: string,
  deltaMinutes: number
): Promise<GasAllResponse> {
  return postToGas({ action: 'postpone', id, deltaMinutes });
}

export async function cancelBookingInGas(id: string): Promise<GasAllResponse> {
  return postToGas({ action: 'cancel', id });
}
