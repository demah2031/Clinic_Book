import { Booking, ClinicSettings, PaymentStatus, QueueEntry } from '../types/clinic';

const RAW_GAS_URL = (import.meta.env.VITE_GAS_WEB_APP_URL as string | undefined) || '';

export const GAS_WEB_APP_URL = RAW_GAS_URL.trim();

export function isGasConfigured(): boolean {
  return Boolean(GAS_WEB_APP_URL && GAS_WEB_APP_URL.startsWith('https://script.google.com/'));
}

interface GasAllResponse {
  ok: boolean;
  bookings?: Booking[];
  queue?: QueueEntry[];
  settings?: Partial<ClinicSettings> | null;
  entry?: QueueEntry;
  error?: string;
}

export async function fetchAllFromGas(): Promise<{
  bookings: Booking[];
  queue: QueueEntry[];
  settings?: Partial<ClinicSettings> | null;
} | null> {
  if (!isGasConfigured()) return null;
  const separator = GAS_WEB_APP_URL.includes('?') ? '&' : '?';
  const url = `${GAS_WEB_APP_URL}${separator}action=all&_t=${Date.now()}`;
  const res = await fetch(url, { method: 'GET', cache: 'no-store' });
  if (!res.ok) throw new Error('تعذر الاتصال بخادم Google Apps Script');
  const data = (await res.json()) as GasAllResponse;
  if (!data.ok || !Array.isArray(data.bookings) || !Array.isArray(data.queue)) {
    throw new Error(data.error || 'استجابة غير متوقعة من Google Sheets');
  }
  return { bookings: data.bookings, queue: data.queue, settings: data.settings };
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
  booking: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>,
  proof?: { base64: string; mimeType: string; fileName: string }
): Promise<GasAllResponse> {
  const { paymentProofDataUrl: _omitLocalPreview, ...cleanBooking } = booking;
  void _omitLocalPreview;
  return postToGas({
    action: 'create',
    ...cleanBooking,
    ...(proof
      ? {
          paymentProofBase64: proof.base64,
          paymentProofMime: proof.mimeType,
          paymentProofName: proof.fileName,
        }
      : {}),
  });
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

export async function updateBookingStatusInGas(
  id: string,
  status: 'in_room' | 'completed'
): Promise<GasAllResponse> {
  return postToGas({ action: status, id });
}

export async function updatePaymentInGas(
  id: string,
  paymentStatus: PaymentStatus
): Promise<GasAllResponse> {
  return postToGas({ action: 'update_payment', id, paymentStatus });
}

export async function saveSettingsInGas(settings: ClinicSettings): Promise<GasAllResponse> {
  return postToGas({
    action: 'save_settings',
    settings: {
      bookingOpen: settings.bookingOpen,
      dailyCap: settings.dailyCap,
      showPrices: settings.showPrices,
      serviceFees: settings.serviceFees,
      paymentEnabled: settings.paymentEnabled,
      vodafoneCashNumber: settings.vodafoneCashNumber,
      orangeCashNumber: settings.orangeCashNumber,
      etisalatCashNumber: settings.etisalatCashNumber,
      instapayHandle: settings.instapayHandle,
    },
  });
}
