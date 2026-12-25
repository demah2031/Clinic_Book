import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  Mic,
  Phone,
  Search,
  Send,
  ShieldCheck,
  SkipForward,
  Square,
  Star,
  Trash2,
  Unlock,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ARRIVAL_STATUS_LABEL,
  buildWhatsappMessage,
  buildWhatsappUrl,
  CLINIC_INFO,
  compressReceiptImage,
  formatTimeArabic,
  getBookedSlotsForDate,
  getDateEffectiveRules,
  getMaxBookingDateIso,
  getNextOpenDateIso,
  getSampleChildHistory,
  getTodayIso,
  getWorkingHoursForDate,
  IMPROVEMENT_STATUS_LABEL,
  isSlotPastForToday,
  normalizeEgyptianPhone,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PRIORITY_META,
} from '../data/clinicData';
import {
  Booking,
  ClinicSettings,
  ImprovementStatus,
  NotificationMode,
  NotificationPrefs,
  PatientFeedback,
  QueueEntry,
} from '../types/clinic';
import {
  buildPeriodicReminderBody,
  isNotificationsSupported,
  requestNotificationPermission,
  showClinicNotification,
} from '../utils/notificationReminder';
import { unlockAudioPlayback, triggerClinicVibration } from '../utils/soundPlayer';
import { FloatingCloudSvg } from './PlayfulShapes';

interface PatientLookupSectionProps {
  allBookings: Booking[];
  queue: QueueEntry[];
  portalBookings: Booking[];
  portalQueue: QueueEntry[];
  portalFeedbacks: PatientFeedback[];
  codeStatus: 'active' | 'blocked' | 'expired' | 'none';
  codeValid: boolean;
  codeError?: string;
  codeExpiresAt?: number;
  portalLoading?: boolean;
  savedPatientCode: string;
  settings: ClinicSettings;
  lookupPhone: string;
  notifPrefs: NotificationPrefs;
  onUpdateNotifPrefs: (next: NotificationPrefs) => void;
  onLookupPhoneChange: (val: string) => void;
  onSearchPortal: (phone: string, code?: string) => Promise<void>;
  onSavePatientCode: (code: string) => Promise<void>;
  onIssuePatientCode: () => Promise<string | void>;
  onForgetPatientCode: () => void;
  onPatientCheckin: (id: string) => Promise<void>;
  onPatientSkipTurn: (id: string) => Promise<void>;
  onRespondTransfer: (
    id: string,
    accept: boolean,
    newDate?: string,
    newTime?: string
  ) => Promise<void>;
  onSubmitFeedback: (payload: {
    bookingId: string;
    phone: string;
    patientCode: string;
    improvementStatus?: ImprovementStatus;
    followupNote?: string;
    rating?: number;
    reviewComment?: string;
    photo?: { base64: string; mimeType: string; fileName: string };
    audio?: { base64: string; mimeType: string; fileName: string };
  }) => Promise<void>;
  onPostponeBooking: (id: string, deltaMinutes: number) => Promise<void> | void;
  onCancelBooking: (id: string) => Promise<void> | void;
  onSimulateCallFor: (
    childName: string,
    appointmentTime: string,
    appointmentDate?: string
  ) => void;
  onOpenBooking: () => void;
}

export function PatientLookupSection({
  allBookings,
  queue,
  portalBookings,
  portalQueue,
  portalFeedbacks,
  codeStatus,
  codeValid,
  codeError,
  codeExpiresAt,
  portalLoading = false,
  savedPatientCode,
  settings,
  lookupPhone,
  notifPrefs,
  onUpdateNotifPrefs,
  onLookupPhoneChange,
  onSearchPortal,
  onSavePatientCode,
  onIssuePatientCode,
  onForgetPatientCode,
  onPatientCheckin,
  onPatientSkipTurn,
  onRespondTransfer,
  onSubmitFeedback,
  onPostponeBooking,
  onCancelBooking,
  onSimulateCallFor,
  onOpenBooking,
}: PatientLookupSectionProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState(savedPatientCode);
  const [showCode, setShowCode] = useState(false);
  const [issuingCode, setIssuingCode] = useState(false);
  const [secretSectionError, setSecretSectionError] = useState<string | null>(null);
  const [revealedPair, setRevealedPair] = useState<{ phone: string; code: string } | null>(null);
  const [copiedPair, setCopiedPair] = useState(false);
  const [submittedPhone, setSubmittedPhone] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Transfer reschedule state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(() => getNextOpenDateIso());
  const [rescheduleTime, setRescheduleTime] = useState('16:00');

  // Secret medical follow-up & private rating form state
  const [fbBookingId, setFbBookingId] = useState('');
  const [impStatus, setImpStatus] = useState<ImprovementStatus | ''>('');
  const [followupNote, setFollowupNote] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [photoAttach, setPhotoAttach] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    fileName: string;
  } | null>(null);

  // Voice recording (up to 60s)
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [audioAttach, setAudioAttach] = useState<{
    url: string;
    base64: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<number | null>(null);
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbNotice, setFbNotice] = useState<string | null>(null);

  useEffect(() => {
    setCodeInput(savedPatientCode);
  }, [savedPatientCode]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const normalizedSearch = submittedPhone;
  const hasSearched = submittedPhone.length === 11;

  // Auto-open results when portal data arrives for a valid 11-digit phone jumped from booking/queue
  useEffect(() => {
    const cleanInput = normalizeEgyptianPhone(lookupPhone);
    if (
      cleanInput.length === 11 &&
      submittedPhone !== cleanInput &&
      (portalBookings.some((b) => normalizeEgyptianPhone(b.phone) === cleanInput) ||
        portalQueue.some((q) => normalizeEgyptianPhone(q.phone) === cleanInput))
    ) {
      setSubmittedPhone(cleanInput);
    }
  }, [lookupPhone, portalBookings, portalQueue, submittedPhone]);

  // Prefer server-verified portal data enriched with locally computed ETA/alert fallbacks
  const queueById = new Map(queue.map((q) => [q.id, q]));
  const effectiveQueueEntries: QueueEntry[] =
    portalQueue.length > 0 && hasSearched
      ? portalQueue.map((entry) => {
          const computed = queueById.get(entry.id);
          const fallbackEnter = entry.estimatedEnterTime || computed?.estimatedEnterTime || entry.appointmentTime || '16:00';
          const patientsAhead =
            typeof entry.patientsAhead === 'number'
              ? entry.patientsAhead
              : computed?.patientsAhead ?? 0;
          return {
            ...computed,
            ...entry,
            estimatedEnterTime: fallbackEnter,
            reminderCallTime: entry.reminderCallTime || computed?.reminderCallTime || fallbackEnter,
            arriveByTime: entry.arriveByTime || computed?.arriveByTime || fallbackEnter,
            patientsAhead,
            estimatedWaitMinutes:
              typeof entry.estimatedWaitMinutes === 'number'
                ? entry.estimatedWaitMinutes
                : computed?.estimatedWaitMinutes ?? 0,
            isAlmostTurn:
              typeof entry.isAlmostTurn === 'boolean'
                ? entry.isAlmostTurn
                : computed?.isAlmostTurn ?? false,
            turnAlertLabel:
              entry.turnAlertLabel ||
              computed?.turnAlertLabel ||
              (entry.status === 'in_room' ? 'داخل الكشف الآن' : `أمامك ${patientsAhead} حالات`),
          };
        })
      : hasSearched
      ? queue.filter((q) => normalizeEgyptianPhone(q.phone) === normalizedSearch)
      : [];

  const effectiveBookings =
    portalBookings.length > 0 && hasSearched
      ? portalBookings
      : hasSearched
      ? allBookings.filter((b) => normalizeEgyptianPhone(b.phone) === normalizedSearch)
      : [];

  const matchedCancelledBookings = effectiveBookings.filter((b) => b.status === 'cancelled');
  const completedBookingsForPhone = effectiveBookings.filter((b) => b.status === 'completed');

  useEffect(() => {
    if (!fbBookingId && effectiveBookings.length > 0) {
      setFbBookingId((completedBookingsForPhone[0] || effectiveBookings[0]).id);
    }
  }, [fbBookingId, effectiveBookings, completedBookingsForPhone]);

  const samplePhones = Array.from(
    new Set(allBookings.filter((b) => b.phone).slice(0, 3).map((q) => q.phone))
  );
  const inRoomEntry = queue.find((q) => q.status === 'in_room');

  const handleSubmitSearch = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setActionError(null);
    setSecretSectionError(null);
    setConfirmCancelId(null);
    const cleanPhone = normalizeEgyptianPhone(lookupPhone);
    if (cleanPhone.length !== 11) {
      setSubmittedPhone('');
      setActionError('يرجى إدخال رقم هاتف مكون من 11 رقمًا بالضبط (مثال: 01012345678).');
      return;
    }
    setSubmittedPhone(cleanPhone);
    await onSearchPortal(cleanPhone, codeInput || undefined);
  };

  const applySamplePhone = async (phone: string) => {
    const cleanPhone = normalizeEgyptianPhone(phone);
    onLookupPhoneChange(cleanPhone);
    setFeedbackMsg(null);
    setActionError(null);
    setSecretSectionError(null);
    setConfirmCancelId(null);
    if (cleanPhone.length === 11) {
      setSubmittedPhone(cleanPhone);
      await onSearchPortal(cleanPhone, codeInput || undefined);
    }
  };

  const runAction = async (id: string, fn: () => Promise<void> | void, msg?: string) => {
    setActionError(null);
    setFeedbackMsg(null);
    setBusyActionId(id);
    try {
      await fn();
      if (msg) setFeedbackMsg(msg);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر تنفيذ الطلب، حاول مجددًا.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleNotificationModeChange = async (
    entry: QueueEntry,
    mode: NotificationMode,
    interval: 15 | 30 | 60 = notifPrefs.intervalMinutes
  ) => {
    setNotifFeedback(null);
    await unlockAudioPlayback();
    triggerClinicVibration([120, 60, 120]);

    if (mode === 'off') {
      onUpdateNotifPrefs({ ...notifPrefs, mode: 'off', enabled: false, soundUnlocked: true });
      setNotifFeedback('تم قفل التنبيهات.');
      return;
    }

    if (isNotificationsSupported() && Notification.permission === 'default') {
      await requestNotificationPermission();
    }

    const next: NotificationPrefs = {
      mode,
      enabled: true,
      phone: entry.phone || normalizedSearch,
      intervalMinutes: interval,
      soundUnlocked: true,
    };
    onUpdateNotifPrefs(next);

    if (mode === 'basic') {
      setNotifFeedback(
        'تم تفعيل التنبيهات الأساسية فقط (قبل الموعد بساعة · أمامك حالتان · جاء دورك) بدون إزعاج.'
      );
      await showClinicNotification(
        'تم تفعيل التنبيهات الأساسية',
        `سننبّهك بالصوت والاهتزاز لـ ${entry.childName} في المواعيد الثلاثة الأساسية فقط.`
      );
    } else {
      const body = buildPeriodicReminderBody(entry, inRoomEntry?.queueNumber ?? null, interval);
      await showClinicNotification('تم تفعيل جميع التنبيهات — عيادة د. رضوان', body);
      setNotifFeedback(`تم تشغيل كل التنبيهات (الأساسية + الدوري كل ${interval} دقيقة).`);
    }
  };

  const startVoiceRecording = async () => {
    setActionError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recTimerRef.current) window.clearInterval(recTimerRef.current);
        const blob = new Blob(recChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.split(',')[1] || '';
          setAudioAttach({
            url: URL.createObjectURL(blob),
            base64,
            mimeType: blob.type || 'audio/webm',
            fileName: `voice-${Date.now()}.webm`,
          });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecRef.current = rec;
      rec.start();
      setIsRecording(true);
      setRecSeconds(0);
      recTimerRef.current = window.setInterval(() => {
        setRecSeconds((prev) => {
          if (prev + 1 >= 60) {
            rec.stop();
            setIsRecording(false);
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setActionError('يرجى السماح بصلاحية الميكروفون لتسجيل الرسالة الصوتية.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
    setIsRecording(false);
    if (recTimerRef.current) window.clearInterval(recTimerRef.current);
  };

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (fbSubmitting || !fbBookingId) return;
    if (!impStatus && !followupNote.trim() && !reviewComment.trim() && !photoAttach && !audioAttach) {
      setActionError('يرجى كتابة متابعة حالة الطفل أو تقييمك قبل الإرسال.');
      return;
    }
    setFbSubmitting(true);
    setFbNotice(null);
    setActionError(null);
    try {
      await onSubmitFeedback({
        bookingId: fbBookingId,
        phone: normalizedSearch,
        patientCode: savedPatientCode || codeInput,
        improvementStatus: impStatus || undefined,
        followupNote: followupNote.trim() || undefined,
        rating,
        reviewComment: reviewComment.trim() || undefined,
        photo: photoAttach
          ? { base64: photoAttach.base64, mimeType: photoAttach.mimeType, fileName: photoAttach.fileName }
          : undefined,
        audio: audioAttach
          ? { base64: audioAttach.base64, mimeType: audioAttach.mimeType, fileName: audioAttach.fileName }
          : undefined,
      });
      setImpStatus('');
      setFollowupNote('');
      setReviewComment('');
      setPhotoAttach(null);
      setAudioAttach(null);
      setFbNotice('تم إرسال المتابعة والتقييم بسرية تامة إلى الطبيب بنجاح.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'تعذر إرسال المتابعة.');
    } finally {
      setFbSubmitting(false);
    }
  };

  return (
    <section
      id="my-booking"
      className="relative overflow-hidden bg-[#F6FBFF] pt-14 sm:pt-18 pb-20"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <FloatingCloudSvg className="absolute top-8 right-[5%] w-28 text-white/90 animate-drift" />
        <div className="absolute -bottom-24 left-[12%] h-72 w-72 rounded-full bg-[#0EA5E9]/10 blur-3xl animate-blob-breathe" />
      </div>

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-sm font-medium text-[#0284C7] mb-2">
            بوابة ولي الأمر · الانتظار في المنزل والمتابعة الخاصة
          </p>
          <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
            تابع دورك، سجّل حضورك، واطّلع على المتابعة السرية
          </h2>
          <p className="mt-3 text-base text-[#4A6580]">
            أدخل رقم هاتفك لمعرفة دورك وتأكيد وصولك للعيادة أو تخطي الدور، واستخدم كودك السري للمتابعة الخاصة مع الطبيب.
          </p>
        </div>

        <div className="rounded-[2rem] bg-white p-5 sm:p-8 shadow-xl shadow-[#0F2942]/6 border border-[#0F2942]/8">
          <form onSubmit={handleSubmitSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#4A6580]" />
              <input
                type="tel"
                inputMode="numeric"
                dir="ltr"
                maxLength={14}
                value={lookupPhone}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  const normalized = digits.startsWith('20') && digits.length >= 12 ? `0${digits.slice(2)}` : digits;
                  onLookupPhoneChange(normalized.slice(0, 11));
                  setSubmittedPhone('');
                  setFeedbackMsg(null);
                  setActionError(null);
                  setNotifFeedback(null);
                }}
                placeholder="01012345678"
                aria-label="رقم الهاتف للاستعلام عن الحجز"
                className="w-full rounded-2xl border border-[#0F2942]/15 bg-[#F6FBFF] pr-12 pl-4 py-4 text-right text-lg font-bold text-[#0F2942] tabular-nums placeholder:text-[#4A6580]/60 focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D9488]/12 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={portalLoading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0D9488] px-7 py-4 text-base font-bold text-white shadow-md shadow-[#0D9488]/20 transition-all duration-200 hover:bg-[#0F766E] whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {portalLoading ? (
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
              ) : (
                <Search className="h-5 w-5 shrink-0" />
              )}
              <span>إدخال</span>
            </button>
          </form>

          {samplePhones.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#4A6580]">
              <span>جرّب بأحد الأرقام المسجلة:</span>
              {samplePhones.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => applySamplePhone(sp)}
                  className="rounded-lg bg-[#F0F9F8] px-2.5 py-1 font-bold text-[#0D9488] tabular-nums hover:bg-[#E6F7F5] transition-colors cursor-pointer"
                >
                  {sp}
                </button>
              ))}
            </div>
          )}

          {feedbackMsg && (
            <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#F0FDF4] border border-[#16A34A]/20 px-4 py-3 text-sm font-bold text-[#15803D]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {actionError && (
            <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/20 px-4 py-3 text-sm font-bold text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {hasSearched && (
            <div className="mt-8 space-y-6 animate-soft-pop">
              {effectiveQueueEntries.length > 0 ? (
                effectiveQueueEntries.map((entry) => {
                  const pMeta = PRIORITY_META[entry.priority];
                  const waMessage = buildWhatsappMessage(entry, settings.showPrices);
                  const waUrl = buildWhatsappUrl(entry.phone || normalizedSearch, waMessage);
                  const method = entry.paymentMethod || 'clinic';
                  const payStatus = entry.paymentStatus || 'unpaid_clinic';
                  const childHistory = getSampleChildHistory(entry.phone || normalizedSearch);
                  const activeMode: NotificationMode = notifPrefs.mode || (notifPrefs.enabled ? 'basic' : 'off');
                  const aheadCount = entry.patientsAhead;

                  const graceRemainingMs =
                    entry.graceUntil && entry.graceUntil > nowTick ? entry.graceUntil - nowTick : 0;
                  const graceExpired = Boolean(entry.graceUntil && entry.graceUntil <= nowTick);
                  const graceMin = Math.floor(graceRemainingMs / 60000);
                  const graceSec = Math.floor((graceRemainingMs % 60000) / 1000);
                  const arrival = entry.arrivalStatus || 'waiting';
                  const isBusy = busyActionId === entry.id;

                  const rDayHours = getWorkingHoursForDate(rescheduleDate);
                  const rBooked = getBookedSlotsForDate(allBookings, rescheduleDate);
                  const rAvailable = rDayHours.slots.filter(
                    (s) => !rBooked.has(s) && !isSlotPastForToday(rescheduleDate, s)
                  );
                  const rRules = getDateEffectiveRules(rescheduleDate, settings);

                  return (
                    <div
                      key={entry.id}
                      className="rounded-3xl border border-[#0F2942]/10 bg-[#FBFDFF] p-5 sm:p-6 space-y-5"
                    >
                      {/* Emergency Transfer Confirmation Banner */}
                      {entry.transferPendingConfirm && (
                        <div className="rounded-2xl bg-[#FFFBEB] border-2 border-[#F59E0B]/50 p-4 space-y-3">
                          <div className="flex items-start gap-2.5 text-[#92400E]">
                            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-[#D97706]" />
                            <div>
                              <p className="font-bold text-sm">
                                إشعار هام من العيادة: تم نقل موعدك بسبب ظرف طارئ لدى الطبيب
                              </p>
                              <p className="text-xs mt-1 tabular-nums">
                                الموعد المنقول من <strong>{entry.transferredFromDate}</strong> إلى{' '}
                                <strong>{entry.date}</strong> الساعة{' '}
                                <strong>{formatTimeArabic(entry.appointmentTime)}</strong> — هل الموعد الجديد مناسب لكم؟
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(
                                  entry.id,
                                  () => onRespondTransfer(entry.id, true),
                                  'تم تأكيد حضورك في الموعد الجديد.'
                                )
                              }
                              className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D] cursor-pointer"
                            >
                              نعم، الموعد مناسب (تأكيد)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRescheduleId(rescheduleId === entry.id ? null : entry.id)
                              }
                              className="rounded-xl bg-white border border-[#92400E]/30 px-4 py-2 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                            >
                              لا، أختار يومًا وساعة أخرى
                            </button>
                          </div>

                          {rescheduleId === entry.id && (
                            <div className="rounded-xl bg-white p-3.5 border border-[#0F2942]/10 space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="date"
                                  min={getTodayIso()}
                                  max={getMaxBookingDateIso(settings)}
                                  value={rescheduleDate}
                                  onChange={(e) => setRescheduleDate(e.target.value)}
                                  className="rounded-lg border border-[#0F2942]/15 px-3 py-2 text-xs tabular-nums"
                                />
                                <select
                                  value={rAvailable.includes(rescheduleTime) ? rescheduleTime : rAvailable[0] || ''}
                                  onChange={(e) => setRescheduleTime(e.target.value)}
                                  className="rounded-lg border border-[#0F2942]/15 px-3 py-2 text-xs tabular-nums"
                                >
                                  {rRules.closed || rAvailable.length === 0 ? (
                                    <option value="">لا توجد مواعيد متاحة</option>
                                  ) : (
                                    rAvailable.map((s) => (
                                      <option key={s} value={s}>
                                        {formatTimeArabic(s)}
                                      </option>
                                    ))
                                  )}
                                </select>
                              </div>
                              <button
                                type="button"
                                disabled={isBusy || rRules.closed || rAvailable.length === 0}
                                onClick={() => {
                                  const slot = rAvailable.includes(rescheduleTime)
                                    ? rescheduleTime
                                    : rAvailable[0];
                                  runAction(
                                    entry.id,
                                    () => onRespondTransfer(entry.id, false, rescheduleDate, slot),
                                    'تم تغيير موعدك للموعد المناسب لك بنجاح.'
                                  );
                                  setRescheduleId(null);
                                }}
                                className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                              >
                                تأكيد الموعد البديل
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Doctor Grace Period Alert Banner */}
                      {(graceRemainingMs > 0 || graceExpired) &&
                        arrival !== 'present' &&
                        arrival !== 'arrived_after_grace' && (
                          <div className="rounded-2xl bg-[#FEF2F2] border-2 border-[#DC2626]/40 p-4 space-y-2 animate-soft-pop">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#B91C1C]">
                                <Clock className="h-4 w-4" />
                                <span>
                                  {graceRemainingMs > 0
                                    ? `لقد أعطاك الطبيب مهلة ${entry.graceMinutes || 5} دقائق`
                                    : 'انتهت مهلة الانتظار الممنوحة من الطبيب'}
                                </span>
                              </span>
                              {graceRemainingMs > 0 && (
                                <span className="rounded-full bg-[#DC2626] px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                                  متبقي {String(graceMin).padStart(2, '0')}:
                                  {String(graceSec).padStart(2, '0')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs leading-relaxed text-[#7F1D1D]">
                              إن لم تصل خلالها سيتم دخول اللي بعدك في أولوية الحجز، وستكون بعده. عند وصولك اضغط فورًا على زر <strong>«حاضر في العيادة»</strong> لتسجيل وصولك أمام الطبيب.
                            </p>
                          </div>
                        )}

                      {/* Almost Turn Banner */}
                      {(entry.isAlmostTurn || entry.status === 'in_room') && (
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-bold ${
                            entry.status === 'in_room'
                              ? 'bg-[#E6F7F5] text-[#0F766E] border border-[#0D9488]/30'
                              : 'bg-[#FFF1E8] text-[#C2410C] border border-[#F97316]/30'
                          }`}
                        >
                          <span>{entry.turnAlertLabel}</span>
                          {entry.status !== 'in_room' && (
                            <span className="text-xs tabular-nums">
                              الوقت المتوقع المحدّث: {formatTimeArabic(entry.estimatedEnterTime)}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Patient Header Info */}
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-[#0F2942]/8">
                        <div className="flex items-start gap-4">
                          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#E6F7F5] text-[#0D9488]">
                            <span className="text-[10px] font-bold">دورك</span>
                            <span className="font-display text-2xl font-extrabold leading-none tabular-nums">
                              #{entry.queueNumber}
                            </span>
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-2xl font-extrabold text-[#0F2942]">
                                {entry.childName}
                              </h3>
                              {entry.visitType === 'followup' && (
                                <span className="rounded-md bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
                                  (إعادة عرض)
                                </span>
                              )}
                              <span className="text-xs font-bold" style={{ color: pMeta.textColor }}>
                                · {pMeta.label}
                              </span>
                              {aheadCount > 0 && (
                                <span className="text-xs font-bold text-[#0284C7] tabular-nums">
                                  · أمامك {aheadCount} حالات
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-[#4A6580]">
                              {entry.serviceTitle} · التاريخ: {entry.date} · حالة الحضور:{' '}
                              <strong className="text-[#0F2942]">
                                {ARRIVAL_STATUS_LABEL[arrival]}
                              </strong>
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#35516B] tabular-nums">
                              طريقة الدفع: {PAYMENT_METHOD_LABEL[method]} (
                              {PAYMENT_STATUS_LABEL[payStatus]})
                              {settings.showPrices && typeof entry.feeEgp === 'number' && entry.feeEgp > 0
                                ? ` · ${entry.feeEgp} جنيه`
                                : ''}
                              {entry.paymentRef ? ` · مرجع: ${entry.paymentRef}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
                          <div className="rounded-xl bg-[#E6F7F5] px-3.5 py-2">
                            <p className="text-[11px] text-[#0F766E]">الوقت المتوقع الآن</p>
                            <p className="font-extrabold text-[#0F2942]">
                              {entry.status === 'in_room'
                                ? 'الآن'
                                : formatTimeArabic(entry.estimatedEnterTime)}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#F0F9F8] px-3.5 py-2">
                            <p className="text-[11px] text-[#4A6580]">الموعد الأصلي</p>
                            <p className="font-bold text-[#0F2942]">
                              {formatTimeArabic(entry.appointmentTime)}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#EAF4FF] px-3.5 py-2">
                            <p className="text-[11px] text-[#0369A1]">الحضور قبل 5 دقائق</p>
                            <p className="font-bold text-[#0C4A6E]">
                              {formatTimeArabic(entry.arriveByTime)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Clinic Arrival Check-in & Skip Turn Buttons */}
                      {entry.status !== 'in_room' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={
                              isBusy || arrival === 'present' || arrival === 'arrived_after_grace'
                            }
                            onClick={() =>
                              runAction(
                                entry.id,
                                () => onPatientCheckin(entry.id),
                                'تم تسجيل حضورك في العيادة بنجاح أمام الطبيب!'
                              )
                            }
                            className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm font-extrabold transition-all cursor-pointer ${
                              arrival === 'present' || arrival === 'arrived_after_grace'
                                ? 'bg-[#DCFCE7] text-[#15803D] border border-[#16A34A]/30 cursor-default'
                                : 'bg-[#16A34A] text-white shadow-md shadow-[#16A34A]/20 hover:bg-[#15803D]'
                            }`}
                          >
                            <CheckCircle2 className="h-5 w-5" />
                            <span>
                              {arrival === 'present'
                                ? 'تم تسجيل حضورك في العيادة ✓'
                                : arrival === 'arrived_after_grace'
                                ? 'حضر بعد المهلة (مسجّل للطبيب) ✓'
                                : 'حاضر في العيادة الآن'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || (entry.skipCount || 0) >= 2}
                            onClick={() =>
                              runAction(
                                entry.id,
                                () => onPatientSkipTurn(entry.id),
                                'تم تخطي دورك خطوة واحدة وإبلاغ الطبيب بتأخرك في الطريق.'
                              )
                            }
                            className="flex items-center justify-center gap-2 rounded-2xl border border-[#F97316]/35 bg-[#FFF9F2] py-3.5 px-4 text-sm font-bold text-[#C2410C] hover:bg-[#FFF1E8] disabled:opacity-50 transition-all cursor-pointer"
                          >
                            <SkipForward className="h-4 w-4" />
                            <span>
                              تخطي دوري مؤقتًا ({entry.skipCount || 0}/2)
                            </span>
                          </button>
                        </div>
                      )}

                      {/* 3-Mode Smart Notification Controls */}
                      <div className="rounded-2xl bg-[#F0F9FF] border border-[#0EA5E9]/20 p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <Bell className="h-5 w-5 text-[#0284C7] mt-0.5 shrink-0" />
                            <div>
                              <p className="text-sm font-bold text-[#0F2942]">
                                تحكم في تنبيهات الموبايل والصوت
                              </p>
                              <p className="text-xs text-[#4A6580]">
                                الأساسي = 3 تنبيهات فقط (قبل ساعة · قدامك حالتين · جاء دورك الآن)
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              await unlockAudioPlayback();
                              triggerClinicVibration([150, 70, 150]);
                              onUpdateNotifPrefs({ ...notifPrefs, soundUnlocked: true });
                              setNotifFeedback('تم تفعيل الصوت والاهتزاز لهذه الجلسة بنجاح ✓');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#0284C7]/25 px-3 py-1.5 text-xs font-bold text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>{notifPrefs.soundUnlocked ? 'الصوت مفعّل ✓' : 'تفعيل الصوت والاهتزاز'}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => handleNotificationModeChange(entry, 'basic')}
                            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                              activeMode === 'basic'
                                ? 'bg-[#0D9488] text-white shadow-sm'
                                : 'bg-white border border-[#0F2942]/12 text-[#0F2942]'
                            }`}
                          >
                            <BellRing className="h-3.5 w-3.5" />
                            <span>الأساسية فقط (3 تنبيهات)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNotificationModeChange(entry, 'all')}
                            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                              activeMode === 'all'
                                ? 'bg-[#0284C7] text-white shadow-sm'
                                : 'bg-white border border-[#0F2942]/12 text-[#0F2942]'
                            }`}
                          >
                            <Bell className="h-3.5 w-3.5" />
                            <span>تشغيل كل التنبيهات</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNotificationModeChange(entry, 'off')}
                            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer ${
                              activeMode === 'off'
                                ? 'bg-[#64748B] text-white shadow-sm'
                                : 'bg-white border border-[#0F2942]/12 text-[#4A6580]'
                            }`}
                          >
                            <BellOff className="h-3.5 w-3.5" />
                            <span>قفل التنبيهات</span>
                          </button>
                        </div>

                        {activeMode === 'all' && (
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-[#4A6580]">تكرار الإشعار الدوري:</span>
                            {([15, 30, 60] as const).map((mins) => (
                              <button
                                key={mins}
                                type="button"
                                onClick={() => handleNotificationModeChange(entry, 'all', mins)}
                                className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                                  notifPrefs.intervalMinutes === mins
                                    ? 'bg-[#0284C7] text-white'
                                    : 'bg-white border border-[#0284C7]/25 text-[#0369A1]'
                                }`}
                              >
                                كل {mins} د
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {notifFeedback && (
                        <p className="text-xs font-bold text-[#0369A1] -mt-2">{notifFeedback}</p>
                      )}

                      {childHistory && (
                        <div className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/15 p-4">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#EA580C] mb-2">
                            <ClipboardList className="h-4 w-4" />
                            <span>ملف متابعة تجريبي (للعرض والشرح)</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed text-[#35516B]">
                            <p>
                              <strong className="text-[#0F2942]">آخر زيارة:</strong>{' '}
                              {childHistory.lastVisit}
                            </p>
                            <p>
                              <strong className="text-[#0F2942]">المتابعة / التطعيم القادم:</strong>{' '}
                              {childHistory.nextVaccineOrFollowup}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Postpone & Cancel Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#0F2942]/8">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A6580] ml-1">
                            <CalendarClock className="h-4 w-4 text-[#0D9488]" />
                            تأخير الموعد:
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                entry.id,
                                () => onPostponeBooking(entry.id, 30),
                                'تم تأخير الموعد (+30 دقيقة).'
                              )
                            }
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] cursor-pointer"
                          >
                            +30 دقيقة
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                entry.id,
                                () => onPostponeBooking(entry.id, 60),
                                'تم تأخير الموعد (+ساعة).'
                              )
                            }
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] cursor-pointer"
                          >
                            +ساعة
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                entry.id,
                                () => onPostponeBooking(entry.id, 120),
                                'تم تأخير الموعد (+ساعتين).'
                              )
                            }
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] cursor-pointer"
                          >
                            +ساعتين
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              onSimulateCallFor(entry.childName, entry.appointmentTime, entry.date)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1E8] px-3.5 py-2 text-xs font-bold text-[#EA580C] hover:bg-[#FFE4D1] cursor-pointer"
                          >
                            <BellRing className="h-3.5 w-3.5" />
                            <span>تجربة التذكير</span>
                          </button>

                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>رسالة الواتساب</span>
                          </a>

                          {confirmCancelId === entry.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  runAction(
                                    entry.id,
                                    () => onCancelBooking(entry.id),
                                    'تم إلغاء الحجز وتحديث الدور.'
                                  );
                                  setConfirmCancelId(null);
                                }}
                                className="inline-flex items-center gap-1 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>تأكيد الإلغاء</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="rounded-xl px-3 py-2 text-xs font-bold text-[#4A6580] cursor-pointer"
                              >
                                تراجع
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(entry.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DC2626]/25 px-3.5 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>إلغاء الحجز</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : matchedCancelledBookings.length > 0 && completedBookingsForPhone.length === 0 ? (
                <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/15 p-6 text-center">
                  <p className="font-display text-lg font-bold text-[#991B1B]">
                    تم إلغاء الحجز المسجل بهذا الرقم ({matchedCancelledBookings[0].childName})
                  </p>
                  <button
                    type="button"
                    onClick={onOpenBooking}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
                  >
                    حجز موعد جديد
                  </button>
                </div>
              ) : completedBookingsForPhone.length === 0 ? (
                <div className="rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/10 p-6 text-center">
                  <p className="font-display text-lg font-bold text-[#0F2942]">
                    لا يوجد حجز نشط مسجل بهذا الرقم حاليًا
                  </p>
                  <button
                    type="button"
                    onClick={onOpenBooking}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
                  >
                    تسجيل حجز جديد
                  </button>
                </div>
              ) : null}

              {/* ========================================================= */}
              {/* Private Secret Code Vault: Follow-up & Private Reviews    */}
              {/* ========================================================= */}
              {effectiveBookings.length > 0 && (
                <div className="rounded-3xl border-2 border-[#0D9488]/25 bg-gradient-to-b from-[#F0FDFA] to-white p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488] text-white">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[#0F2942]">
                          القسم السري الخاص بصاحب التليفون (المتابعة وما رأيك)
                        </h3>
                        <p className="text-xs text-[#4A6580]">
                          محمي بكودك السري الشخصي — لا يطلع عليه إلا أنت والطبيب فقط
                        </p>
                      </div>
                    </div>

                    {codeValid && (
                      <button
                        type="button"
                        onClick={() => {
                          setCodeInput('');
                          onForgetPatientCode();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#4A6580] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>قفل الكود على هذا الجهاز</span>
                      </button>
                    )}
                  </div>

                  {codeStatus === 'blocked' ? (
                    <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/25 p-4 text-sm font-bold text-[#B91C1C]">
                      تم إيقاف خدمة المتابعة السرية لهذا الرقم من قِبل العيادة.
                    </div>
                  ) : codeStatus === 'expired' ? (
                    <div className="rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/30 p-4 text-sm font-bold text-[#92400E]">
                      انتهت صلاحية كود المتابعة الشخصي — يتجدد تلقائيًا في الكشف القادم.
                    </div>
                  ) : !codeValid ? (
                    <div className="rounded-2xl bg-white border border-[#0F2942]/10 p-4 space-y-3">
                      {codeStatus === 'none' ? (
                        <div className="space-y-3">
                          <p className="text-xs sm:text-sm font-bold text-[#0F2942]">
                            لا يوجد كود سري مرتبط بهذا الرقم بعد. اضغط بالأسفل لإظهار كود سري مقترن برقم هاتفك فورًا:
                          </p>
                          <button
                            type="button"
                            disabled={issuingCode}
                            onClick={async () => {
                              setActionError(null);
                              setSecretSectionError(null);
                              setFeedbackMsg(null);
                              setIssuingCode(true);
                              try {
                                const created = await onIssuePatientCode();
                                if (created) {
                                  setCodeInput(created);
                                  setRevealedPair({ phone: normalizedSearch, code: created });
                                }
                              } catch (err) {
                                setSecretSectionError(
                                  err instanceof Error ? err.message : 'تعذر إصدار الكود حاليًا.'
                                );
                              } finally {
                                setIssuingCode(false);
                              }
                            }}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
                          >
                            {issuingCode ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <KeyRound className="h-4 w-4" />
                            )}
                            <span>عاوز الرقم السري (اطلب الكود الآن)</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="text-xs sm:text-sm font-bold text-[#0F2942]">
                            حفاظًا على سرية وخصوصية بياناتك، أدخل الكود السري الخاص بك للدخول إلى المتابعة والردود الخاصة بك:
                          </p>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              onSavePatientCode(codeInput);
                            }}
                            className="flex flex-wrap gap-2"
                          >
                            <div className="relative flex-1 min-w-[170px]">
                              <KeyRound className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A6580]" />
                              <input
                                type={showCode ? 'text' : 'password'}
                                inputMode="numeric"
                                dir="ltr"
                                maxLength={4}
                                value={codeInput}
                                onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                placeholder="أدخل الكود (4 أرقام)"
                                className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-9 py-2.5 text-center text-base font-extrabold tracking-[0.25em] tabular-nums focus:border-[#0D9488] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setShowCode((v) => !v)}
                                aria-label={showCode ? 'إخفاء الكود' : 'إظهار الكود'}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#4A6580] hover:text-[#0F2942] cursor-pointer"
                              >
                                {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                            <button
                              type="submit"
                              disabled={codeInput.trim().length !== 4 || portalLoading}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
                            >
                              <Unlock className="h-4 w-4" />
                              <span>فتح المتابعة السرية</span>
                            </button>
                          </form>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                            <span className="text-[#4A6580]">نسيت الكود السري أو تريده الآن؟</span>
                            <button
                              type="button"
                              disabled={issuingCode}
                              onClick={async () => {
                                setActionError(null);
                                setSecretSectionError(null);
                                setFeedbackMsg(null);
                                setIssuingCode(true);
                                try {
                                  const created = await onIssuePatientCode();
                                  if (created) {
                                    setCodeInput(created);
                                    setRevealedPair({ phone: normalizedSearch, code: created });
                                  }
                                } catch (err) {
                                  setSecretSectionError(
                                    err instanceof Error ? err.message : 'تعذر إظهار الكود حاليًا.'
                                  );
                                } finally {
                                  setIssuingCode(false);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 font-bold text-[#0D9488] hover:underline disabled:opacity-60 cursor-pointer"
                            >
                              {issuingCode ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <KeyRound className="h-3.5 w-3.5" />
                              )}
                              <span>اطلبه من العيادة الآن</span>
                            </button>
                          </div>
                        </>
                      )}
                      {secretSectionError && (
                        <div className="flex items-start gap-2 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#B91C1C]">
                          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>{secretSectionError}</span>
                        </div>
                      )}
                      {revealedPair && revealedPair.phone === normalizedSearch && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 px-4 py-3">
                          <div className="text-xs sm:text-sm font-bold text-[#92400E] tabular-nums">
                            <span>الرقم: </span>
                            <strong className="text-[#0F2942]">{revealedPair.phone}</strong>
                            <span className="mx-2 text-[#D97706]">←</span>
                            <span>الكود السري: </span>
                            <strong className="text-base font-extrabold tracking-[0.2em] text-[#0D9488]">
                              {revealedPair.code}
                            </strong>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(revealedPair.code);
                                setCopiedPair(true);
                                setTimeout(() => setCopiedPair(false), 2000);
                              } catch {}
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#F59E0B]/40 px-2.5 py-1 text-[11px] font-bold text-[#92400E] cursor-pointer"
                          >
                            {copiedPair ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedPair ? 'تم النسخ' : 'نسخ'}</span>
                          </button>
                        </div>
                      )}
                      {codeError && codeStatus !== 'none' && (
                        <p className="text-xs font-bold text-[#DC2626]">{codeError}</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/35 px-4 py-2.5">
                        <div className="text-xs font-bold text-[#92400E] tabular-nums">
                          <span>كود المتابعة السري المقترن بالرقم </span>
                          <strong className="text-[#0F2942]">{normalizedSearch}</strong>
                          <span>: </span>
                          <strong className="text-sm font-extrabold tracking-[0.2em] text-[#0D9488]">
                            {revealedPair?.phone === normalizedSearch
                              ? revealedPair.code
                              : savedPatientCode || codeInput}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const val =
                              revealedPair?.phone === normalizedSearch
                                ? revealedPair.code
                                : savedPatientCode || codeInput;
                            try {
                              await navigator.clipboard.writeText(val);
                              setCopiedPair(true);
                              setTimeout(() => setCopiedPair(false), 2000);
                            } catch {}
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#F59E0B]/40 px-2.5 py-1 text-[11px] font-bold text-[#92400E] cursor-pointer"
                        >
                          {copiedPair ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          <span>{copiedPair ? 'تم النسخ' : 'نسخ الكود'}</span>
                        </button>
                      </div>
                      {codeExpiresAt && (
                        <p className="text-[11px] font-bold text-[#0F766E]">
                          الكود السري مفعّل · صالح حتى:{' '}
                          {new Date(codeExpiresAt).toLocaleDateString('ar-EG')}
                        </p>
                      )}

                      {/* Existing Followups & Private Doctor Replies */}
                      {portalFeedbacks.length > 0 && (
                        <div className="space-y-2.5">
                          <p className="text-xs font-extrabold text-[#0F2942]">
                            سجل متابعاتك وردود الطبيب السرية:
                          </p>
                          {portalFeedbacks.map((fb) => (
                            <div
                              key={fb.id}
                              className="rounded-2xl bg-white border border-[#0F2942]/10 p-4 space-y-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#0F2942]">
                                  {fb.childName} · {fb.serviceTitle}
                                </span>
                                {fb.improvementStatus && (
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                                      fb.improvementStatus === 'improved'
                                        ? 'bg-[#DCFCE7] text-[#15803D]'
                                        : fb.improvementStatus === 'worsened'
                                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                        : 'bg-[#FEF3C7] text-[#B45309]'
                                    }`}
                                  >
                                    {IMPROVEMENT_STATUS_LABEL[fb.improvementStatus]}
                                  </span>
                                )}
                              </div>
                              {fb.followupNote && (
                                <p className="text-[#35516B]">متابعتك: {fb.followupNote}</p>
                              )}
                              {fb.reviewComment && (
                                <p className="text-[#4A6580]">
                                  رأيك ({fb.rating || 5}★): {fb.reviewComment}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-3">
                                {fb.photoUrl && (
                                  <a
                                    href={fb.photoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-[#0284C7] underline"
                                  >
                                    عرض الصورة المرفقة
                                  </a>
                                )}
                                {fb.audioUrl && (
                                  <a
                                    href={fb.audioUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-[#EA580C] underline"
                                  >
                                    تشغيل التسجيل الصوتي
                                  </a>
                                )}
                              </div>
                              {fb.doctorReply && (
                                <div className="rounded-xl bg-[#E6F7F5] border border-[#0D9488]/25 p-3 text-[#0F2942]">
                                  <strong className="text-[#0F766E]">رد الطبيب الخاص لك: </strong>
                                  {fb.doctorReply}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Submit New Secret Follow-up + Rating */}
                      <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-[#0F2942] mb-1">
                            اختر الزيارة / الطفل
                          </label>
                          <select
                            value={fbBookingId}
                            onChange={(e) => setFbBookingId(e.target.value)}
                            className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3 py-2 text-xs font-bold"
                          >
                            {effectiveBookings.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.childName} — {b.date} — {b.serviceTitle}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Box 1: متابعة حالة الطفل (سري للطبيب) */}
                          <div className="rounded-2xl bg-white border border-[#0D9488]/20 p-4 space-y-3">
                            <p className="font-display text-sm font-extrabold text-[#0F2942]">
                              1) متابعة حالة الطفل بعد العلاج (سري)
                            </p>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(['improved', 'no_change', 'worsened'] as ImprovementStatus[]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => setImpStatus(impStatus === st ? '' : st)}
                                    className={`rounded-xl border py-2 px-1.5 text-[11px] font-bold cursor-pointer ${
                                      impStatus === st
                                        ? st === 'improved'
                                          ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                                          : st === 'worsened'
                                          ? 'border-[#DC2626] bg-[#FEE2E2] text-[#B91C1C]'
                                          : 'border-[#D97706] bg-[#FEF3C7] text-[#B45309]'
                                        : 'border-[#0F2942]/10 bg-[#F6FBFF] text-[#4A6580]'
                                    }`}
                                  >
                                    {st === 'improved'
                                      ? 'تحسن الطفل'
                                      : st === 'no_change'
                                      ? 'لا يوجد تغيير'
                                      : 'ساءت الحالة'}
                                  </button>
                                )
                              )}
                            </div>
                            <textarea
                              rows={2}
                              value={followupNote}
                              onChange={(e) => setFollowupNote(e.target.value)}
                              placeholder="اشرح الأعراض أو استفسارك للطبيب..."
                              className="w-full rounded-xl border border-[#0F2942]/12 bg-[#F6FBFF] px-3 py-2 text-xs"
                            />

                            {/* Photo & Voice Recording Controls */}
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#0284C7]/30 bg-[#F0F9FF] px-3 py-1.5 text-[11px] font-bold text-[#0369A1] cursor-pointer">
                                <Camera className="h-3.5 w-3.5" />
                                <span>{photoAttach ? 'تغيير الصورة' : 'رفع صورة'}</span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!file) return;
                                    try {
                                      const c = await compressReceiptImage(file);
                                      setPhotoAttach(c);
                                    } catch (err) {
                                      setActionError(
                                        err instanceof Error ? err.message : 'تعذر ضغط الصورة'
                                      );
                                    }
                                  }}
                                />
                              </label>

                              {!isRecording ? (
                                <button
                                  type="button"
                                  onClick={startVoiceRecording}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F97316]/35 bg-[#FFF1E8] px-3 py-1.5 text-[11px] font-bold text-[#C2410C] cursor-pointer"
                                >
                                  <Mic className="h-3.5 w-3.5" />
                                  <span>{audioAttach ? 'إعادة التسجيل' : 'تسجيل صوت (حتى 60 ث)'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={stopVoiceRecording}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-1.5 text-[11px] font-bold text-white animate-pulse cursor-pointer"
                                >
                                  <Square className="h-3.5 w-3.5" />
                                  <span>إيقاف التسجيل ({recSeconds} ث)</span>
                                </button>
                              )}
                            </div>

                            {photoAttach && (
                              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F0F9FF] p-2">
                                <img
                                  src={photoAttach.dataUrl}
                                  alt="مرفق المتابعة"
                                  className="h-10 w-10 rounded-lg object-cover"
                                />
                                <span className="text-[11px] truncate flex-1">{photoAttach.fileName}</span>
                                <button
                                  type="button"
                                  onClick={() => setPhotoAttach(null)}
                                  className="text-[#DC2626] text-xs font-bold cursor-pointer"
                                >
                                  حذف
                                </button>
                              </div>
                            )}

                            {audioAttach && (
                              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF9F2] p-2">
                                <audio controls src={audioAttach.url} className="h-8 flex-1" />
                                <button
                                  type="button"
                                  onClick={() => setAudioAttach(null)}
                                  className="text-[#DC2626] text-xs font-bold cursor-pointer"
                                >
                                  حذف
                                </button>
                              </div>
                            )}

                            <p className="text-[10px] text-[#64748B]">
                              تنبيه: هذه المتابعة ليطّلع عليها الطبيب بنفسه، والتطبيق لا يغير العلاج آليًا.
                            </p>
                          </div>

                          {/* Box 2: ما رأيك في الخدمة؟ */}
                          <div className="rounded-2xl bg-white border border-[#F59E0B]/25 p-4 space-y-3">
                            <p className="font-display text-sm font-extrabold text-[#0F2942]">
                              2) ما رأيك في الخدمة؟ (سري للطبيب)
                            </p>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setRating(n)}
                                  className={`p-1 cursor-pointer ${
                                    n <= rating ? 'text-[#F59E0B]' : 'text-[#CBD5E1]'
                                  }`}
                                >
                                  <Star className="h-5 w-5 fill-current" />
                                </button>
                              ))}
                            </div>
                            <textarea
                              rows={3}
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="اكتب رأيك وملاحظاتك الإيجابية أو مقترحاتك لتحسين العيادة..."
                              className="w-full rounded-xl border border-[#0F2942]/12 bg-[#F6FBFF] px-3 py-2 text-xs"
                            />
                            <p className="text-[10px] text-[#64748B]">
                              تبقى رسالتك خاصة للطبيب، ويمكن للطبيب نشر التعليقات البناءة في «لوحة الشرف».
                            </p>
                          </div>
                        </div>

                        {fbNotice && (
                          <p className="text-xs font-bold text-[#15803D]">{fbNotice}</p>
                        )}

                        <button
                          type="submit"
                          disabled={fbSubmitting}
                          className="inline-flex items-center gap-2 rounded-full bg-[#0F2942] px-6 py-3 text-xs sm:text-sm font-bold text-white hover:bg-[#1A3F63] cursor-pointer disabled:opacity-60"
                        >
                          {fbSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                          <span>إرسال المتابعة والتقييم بسرية للطبيب</span>
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
