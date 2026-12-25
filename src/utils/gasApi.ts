import {
  Booking,
  ClinicSettings,
  ImprovementStatus,
  PatientCodeRecord,
  PatientFeedback,
  PaymentStatus,
  QueueEntry,
} from '../types/clinic';

const RAW_GAS_URL = (import.meta.env.VITE_GAS_WEB_APP_URL as string | undefined) || '';

export const GAS_WEB_APP_URL = RAW_GAS_URL.trim();

export function isGasConfigured(): boolean {
  return Boolean(GAS_WEB_APP_URL && GAS_WEB_APP_URL.startsWith('https://script.google.com/'));
}

export interface GasResponse {
  ok: boolean;
  bookings?: Booking[];
  queue?: QueueEntry[];
  settings?: Partial<ClinicSettings> | null;
  entry?: QueueEntry;
  patientCode?: string;
  patientCodeIsNew?: boolean;
  patientCodeBlocked?: boolean;
  patientCodes?: PatientCodeRecord[];
  feedbacks?: PatientFeedback[];
  codeStatus?: 'active' | 'blocked' | 'expired' | 'none';
  codeExpiresAt?: number;
  codeValid?: boolean;
  codeError?: string;
  arrivalStatus?: string;
  graceUntil?: number;
  movedCount?: number;
  movedList?: {
    id: string;
    childName: string;
    parentName: string;
    phone: string;
    newDate: string;
    newTime: string;
  }[];
  code?: string;
  fromCount?: number;
  toCount?: number;
  dailyCap?: number;
  totalCombined?: number;
  serverNow?: number;
  error?: string;
}

export async function fetchPublicFromGas(): Promise<{
  bookings: Booking[];
  queue: QueueEntry[];
  settings?: Partial<ClinicSettings> | null;
  serverNow?: number;
} | null> {
  if (!isGasConfigured()) return null;
  const separator = GAS_WEB_APP_URL.includes('?') ? '&' : '?';
  const url = `${GAS_WEB_APP_URL}${separator}action=public&_t=${Date.now()}`;
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'omit',
    redirect: 'follow',
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('تعذر الاتصال بخادم Google Apps Script');
  const data = (await res.json()) as GasResponse;
  if (!data.ok || !Array.isArray(data.bookings) || !Array.isArray(data.queue)) {
    throw new Error(data.error || 'استجابة غير متوقعة من Google Sheets');
  }
  return {
    bookings: data.bookings,
    queue: data.queue,
    settings: data.settings,
    serverNow: data.serverNow,
  };
}

export async function postToGas(payload: Record<string, unknown>): Promise<GasResponse> {
  if (!isGasConfigured()) {
    throw new Error('خادم Google Sheets غير مربوط حاليًا');
  }
  const res = await fetch(GAS_WEB_APP_URL, {
    method: 'POST',
    credentials: 'omit',
    redirect: 'follow',
    cache: 'no-store',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('تعذر حفظ التحديث على Google Sheets');
  const data = (await res.json()) as GasResponse;
  if (!data.ok) {
    const err = new Error(data.error || 'حدث خطأ أثناء تحديث الحجز') as Error & {
      code?: string;
      meta?: GasResponse;
    };
    err.code = data.code;
    err.meta = data;
    throw err;
  }
  return data;
}

export function fetchAdminDataFromGas(pin: string): Promise<GasResponse> {
  return postToGas({ action: 'admin_data', pin });
}

export function fetchPatientPortalFromGas(phone: string, code?: string): Promise<GasResponse> {
  return postToGas({ action: 'patient_portal', phone, ...(code ? { code } : {}) });
}

export function issuePatientCodeInGas(phone: string, preferredCode: string): Promise<GasResponse> {
  return postToGas({ action: 'issue_patient_code', phone, patientCode: preferredCode });
}

export function createBookingInGas(
  booking: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>,
  proof?: { base64: string; mimeType: string; fileName: string },
  patientCode?: string
): Promise<GasResponse> {
  const { paymentProofDataUrl: _omitLocalPreview, ...cleanBooking } = booking;
  void _omitLocalPreview;
  return postToGas({
    action: 'create',
    ...cleanBooking,
    ...(patientCode ? { patientCode } : {}),
    ...(proof
      ? {
          paymentProofBase64: proof.base64,
          paymentProofMime: proof.mimeType,
          paymentProofName: proof.fileName,
        }
      : {}),
  });
}

export function createFollowupInGas(
  sourceId: string,
  date: string,
  appointmentTime: string,
  pin: string,
  options?: { allowOverride?: boolean; notes?: string }
): Promise<GasResponse> {
  return postToGas({
    action: 'create_followup',
    sourceId,
    date,
    appointmentTime,
    pin,
    allowOverride: Boolean(options?.allowOverride),
    notes: options?.notes || '',
  });
}

export function patientCheckinInGas(
  id: string,
  byStaff?: boolean,
  pin?: string
): Promise<GasResponse> {
  return postToGas({
    action: 'patient_checkin',
    id,
    byStaff: Boolean(byStaff),
    ...(pin ? { pin } : {}),
  });
}

export function patientSkipTurnInGas(id: string): Promise<GasResponse> {
  return postToGas({ action: 'patient_skip_turn', id });
}

export function grantGraceInGas(id: string, minutes: number, pin: string): Promise<GasResponse> {
  return postToGas({ action: 'grant_grace', id, minutes, pin });
}

export function transferDayInGas(
  fromDate: string,
  toDate: string,
  compressDay: boolean,
  pin: string
): Promise<GasResponse> {
  return postToGas({ action: 'transfer_day', fromDate, toDate, compressDay, pin });
}

export function respondTransferInGas(
  id: string,
  accept: boolean,
  newDate?: string,
  newTime?: string
): Promise<GasResponse> {
  return postToGas({
    action: 'respond_transfer',
    id,
    accept,
    ...(newDate ? { newDate } : {}),
    ...(newTime ? { newTime } : {}),
  });
}

export function submitFeedbackInGas(payload: {
  bookingId: string;
  phone: string;
  patientCode: string;
  improvementStatus?: ImprovementStatus;
  followupNote?: string;
  rating?: number;
  reviewComment?: string;
  photo?: { base64: string; mimeType: string; fileName: string };
  audio?: { base64: string; mimeType: string; fileName: string };
}): Promise<GasResponse> {
  return postToGas({
    action: 'submit_feedback',
    bookingId: payload.bookingId,
    phone: payload.phone,
    patientCode: payload.patientCode,
    improvementStatus: payload.improvementStatus || '',
    followupNote: payload.followupNote || '',
    rating: payload.rating || '',
    reviewComment: payload.reviewComment || '',
    ...(payload.photo
      ? {
          photoBase64: payload.photo.base64,
          photoMime: payload.photo.mimeType,
          photoName: payload.photo.fileName,
        }
      : {}),
    ...(payload.audio
      ? {
          audioBase64: payload.audio.base64,
          audioMime: payload.audio.mimeType,
          audioName: payload.audio.fileName,
        }
      : {}),
  });
}

export function adminReplyFeedbackInGas(
  feedbackId: string,
  doctorReply: string,
  pin: string
): Promise<GasResponse> {
  return postToGas({ action: 'admin_reply_feedback', feedbackId, doctorReply, pin });
}

export function toggleHonorReviewInGas(
  feedbackId: string,
  showOnHonorBoard: boolean,
  pin: string
): Promise<GasResponse> {
  return postToGas({ action: 'toggle_honor_review', feedbackId, showOnHonorBoard, pin });
}

export function togglePatientCodeInGas(
  phone: string,
  blocked: boolean,
  pin: string
): Promise<GasResponse> {
  return postToGas({ action: 'toggle_patient_code', phone, blocked, pin });
}

export function postponeBookingInGas(
  id: string,
  deltaMinutes: number,
  pin?: string
): Promise<GasResponse> {
  return postToGas({ action: 'postpone', id, deltaMinutes, ...(pin ? { pin } : {}) });
}

export function cancelBookingInGas(id: string, pin?: string): Promise<GasResponse> {
  return postToGas({ action: 'cancel', id, ...(pin ? { pin } : {}) });
}

export function updateBookingStatusInGas(
  id: string,
  status: 'in_room' | 'completed',
  pin: string
): Promise<GasResponse> {
  return postToGas({ action: status, id, pin });
}

export function updatePaymentInGas(
  id: string,
  paymentStatus: PaymentStatus,
  pin: string
): Promise<GasResponse> {
  return postToGas({ action: 'update_payment', id, paymentStatus, pin });
}

export function saveSettingsInGas(
  settings: ClinicSettings,
  pin: string,
  newDoctorPin?: string
): Promise<GasResponse> {
  return postToGas({
    action: 'save_settings',
    pin,
    ...(newDoctorPin ? { newDoctorPin } : {}),
    settings: {
      bookingOpen: settings.bookingOpen,
      dailyCap: settings.dailyCap,
      maxAdvanceDays: settings.maxAdvanceDays,
      codeExpiryDays: settings.codeExpiryDays,
      followupDurationMinutes: settings.followupDurationMinutes,
      showPrices: settings.showPrices,
      serviceFees: settings.serviceFees,
      paymentEnabled: settings.paymentEnabled,
      vodafoneCashNumber: settings.vodafoneCashNumber,
      orangeCashNumber: settings.orangeCashNumber,
      etisalatCashNumber: settings.etisalatCashNumber,
      instapayHandle: settings.instapayHandle,
      dayOverrides: settings.dayOverrides || {},
      announcements: settings.announcements || null,
      honorReviews: settings.honorReviews || [],
    },
  });
}
