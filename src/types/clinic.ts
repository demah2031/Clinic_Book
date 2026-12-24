export type PriorityLevel = 'urgent' | 'standard' | 'followup';

export type BookingStatus = 'confirmed' | 'postponed' | 'in_room' | 'completed' | 'cancelled';

export type ArrivalStatus = 'waiting' | 'present' | 'skipped' | 'arrived_after_grace';

export type PaymentMethod =
  | 'clinic'
  | 'vodafone_cash'
  | 'orange_cash'
  | 'etisalat_cash'
  | 'instapay';

export type PaymentStatus = 'unpaid_clinic' | 'pending_verification' | 'paid';

export type NotificationMode = 'basic' | 'all' | 'off';

export type ImprovementStatus = 'improved' | 'no_change' | 'worsened';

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

export interface DayOverride {
  closed?: boolean;
  cap?: number;
  compressed?: boolean;
  reason?: string;
}

export interface Booking {
  id: string;
  visitType?: 'exam' | 'followup';
  parentBookingId?: string;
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
  paymentProofUrl?: string;
  paymentProofDataUrl?: string;
  enteredAt?: number;
  completedAt?: number;
  arrivalStatus?: ArrivalStatus;
  arrivedAt?: number;
  skipCount?: number;
  graceUntil?: number;
  graceMinutes?: number;
  transferPendingConfirm?: boolean;
  transferredFromDate?: string;
  sortPriorityRank?: number;
  sortMinutes?: number;
  sortBookedAt?: number;
}

export interface QueueEntry extends Booking {
  queueNumber: number;
  reminderCallTime: string;
  arriveByTime: string;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  estimatedEnterTime: string;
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

export interface ParentReview {
  id: string;
  parentName: string;
  childAge: string;
  serviceTitle: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: number;
}

export interface PatientCodeRecord {
  phone: string;
  code: string;
  createdAt: number;
  expiresAt: number;
  blocked: boolean;
  expired: boolean;
}

export interface PatientFeedback {
  id: string;
  bookingId: string;
  phone: string;
  childName: string;
  parentName: string;
  serviceTitle: string;
  createdAt: number;
  improvementStatus?: ImprovementStatus;
  followupNote?: string;
  photoUrl?: string;
  audioUrl?: string;
  rating?: number;
  reviewComment?: string;
  doctorReply?: string;
  showOnHonorBoard?: boolean;
}

export interface ClinicSettings {
  bookingOpen: boolean;
  dailyCap: number;
  maxAdvanceDays: number;
  codeExpiryDays: number;
  followupDurationMinutes: number;
  staffPin: string;
  showPrices: boolean;
  serviceFees: Record<string, number>;
  paymentEnabled: boolean;
  vodafoneCashNumber: string;
  orangeCashNumber: string;
  etisalatCashNumber: string;
  instapayHandle: string;
  dayOverrides?: Record<string, DayOverride>;
  announcements?: ClinicAnnouncement[] | null;
  honorReviews?: ParentReview[];
}

export interface WeeklyScheduleItem {
  dayIndex: number;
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
  mode: NotificationMode;
  enabled: boolean;
  phone: string;
  intervalMinutes: 15 | 30 | 60;
  soundUnlocked?: boolean;
}
