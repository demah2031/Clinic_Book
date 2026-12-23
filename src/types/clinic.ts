export type PriorityLevel = 'urgent' | 'standard' | 'followup';

export type BookingStatus = 'confirmed' | 'postponed' | 'in_room' | 'completed' | 'cancelled';

export type PaymentMethod =
  | 'clinic'
  | 'vodafone_cash'
  | 'orange_cash'
  | 'etisalat_cash'
  | 'instapay';

export type PaymentStatus = 'unpaid_clinic' | 'pending_verification' | 'paid';

export interface ServiceItem {
  id: string;
  orderLabel: string;
  title: string;
  shortDesc: string;
  durationMinutes: number;
  feeEgp: number;
  image?: string;
  accentBg: string;
  accentColor: string;
  illustrationKey: 'checkup' | 'newborn' | 'vaccine' | 'growth' | 'nutrition' | 'emergency';
  featured?: boolean;
}

export interface Booking {
  id: string;
  childName: string;
  childAge: string;
  parentName: string;
  phone: string;
  serviceId: string;
  serviceTitle: string;
  date: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm 24h
  priority: PriorityLevel;
  bookedAt: number;
  status: BookingStatus;
  notes?: string;
  postponeCount: number;
  feeEgp?: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentRef?: string;
  paymentProofUrl?: string; // Drive link stored in Google Sheets
  paymentProofDataUrl?: string; // Local preview thumbnail (compressed JPEG)
  enteredAt?: number; // When doctor tapped "دخول الكشف"
  completedAt?: number; // When patient finished & was crossed off
}

export interface QueueEntry extends Booking {
  queueNumber: number;
  reminderCallTime: string; // HH:mm (1 hour before)
  arriveByTime: string; // HH:mm (5 minutes before)
  patientsAhead: number;
  estimatedWaitMinutes: number;
  estimatedEnterTime: string; // HH:mm dynamic live estimate
  isAlmostTurn: boolean;
  turnAlertLabel: string;
}

export interface UploadedAudioMeta {
  name: string;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: number;
}

export interface ClinicAnnouncement {
  id: string;
  title: string;
  body: string;
  dateLabel: string;
  category: 'hours' | 'vaccine' | 'notice';
}

export interface ClinicSettings {
  bookingOpen: boolean;
  dailyCap: number;
  staffPin: string;
  showPrices: boolean;
  serviceFees: Record<string, number>;
  paymentEnabled: boolean;
  vodafoneCashNumber: string;
  orangeCashNumber: string;
  etisalatCashNumber: string;
  instapayHandle: string;
}

export interface ParentReview {
  id: string;
  parentName: string;
  childAge: string;
  serviceTitle: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: number;
}

export interface WeeklyScheduleItem {
  dayIndex: number; // 0 = Sun ... 6 = Sat
  dayName: string;
  hours: string;
  isClosed?: boolean;
  note?: string;
}

export interface EmergencyGuideItem {
  id: string;
  title: string;
  summary: string;
  signs: string[];
  actionText: string;
}

export interface CommonIllnessItem {
  id: string;
  title: string;
  homeCare: string[];
  avoidList: string[];
  seeDoctorWhen: string;
}

export interface NotificationPrefs {
  enabled: boolean;
  phone: string;
  intervalMinutes: 15 | 30 | 60;
}
