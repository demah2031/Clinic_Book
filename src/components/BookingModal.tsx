import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  ImagePlus,
  KeyRound,
  Loader2,
  MessageCircle,
  Phone,
  PhoneCall,
  Stethoscope,
  RefreshCw,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  buildWhatsappMessage,
  buildWhatsappUrl,
  compressReceiptImage,
  formatTimeArabic,
  getBookedSlotsForDate,
  getDateEffectiveRules,
  getMaxBookingDateIso,
  getNextOpenDateIso,
  getServiceDurationMinutes,
  getServiceFee,
  getTodayIso,
  getWorkingHoursForDate,
  isDatePast,
  isSlotPastForToday,
  normalizeEgyptianPhone,
  PAYMENT_METHOD_LABEL,
  PRIORITY_META,
  SERVICES,
} from '../data/clinicData';
import {
  Booking,
  ClinicSettings,
  PaymentMethod,
  PriorityLevel,
  QueueEntry,
} from '../types/clinic';

interface BookingCreateResult {
  entry: QueueEntry;
  patientCode?: string;
  patientCodeIsNew?: boolean;
  patientCodeBlocked?: boolean;
}

interface BookingModalProps {
  isOpen: boolean;
  initialServiceId: string | null;
  allBookings: Booking[];
  settings: ClinicSettings;
  onClose: () => void;
  onCreateBooking: (
    booking: Omit<Booking, 'id' | 'bookedAt' | 'status' | 'postponeCount'>,
    proof?: { base64: string; mimeType: string; fileName: string }
  ) => Promise<BookingCreateResult>;
  onSimulateCallFor: (
    childName: string,
    appointmentTime: string,
    appointmentDate?: string
  ) => void;
  onOpenLookup: (phone: string) => void;
}

export function BookingModal({
  isOpen,
  initialServiceId,
  allBookings,
  settings,
  onClose,
  onCreateBooking,
  onSimulateCallFor,
  onOpenLookup,
}: BookingModalProps) {
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [visitType, setVisitType] = useState<'exam' | 'followup'>('exam');
  const [serviceId, setServiceId] = useState(SERVICES[0].id);
  const [date, setDate] = useState(() => getNextOpenDateIso());
  const [appointmentTime, setAppointmentTime] = useState('16:00');
  const [priority, setPriority] = useState<PriorityLevel>('standard');
  const [paymentChoice, setPaymentChoice] = useState<'clinic' | 'prepaid'>('clinic');
  const [prepaidChannel, setPrepaidChannel] = useState<
    'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'instapay'
  >('vodafone_cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [receiptProof, setReceiptProof] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<
    'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'instapay' | null
  >(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedResult, setConfirmedResult] = useState<BookingCreateResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const bookedSlots = useMemo(
    () => getBookedSlotsForDate(allBookings, date),
    [allBookings, date]
  );

  const dayHours = useMemo(() => getWorkingHoursForDate(date), [date]);

  const availableSlots = useMemo(
    () =>
      dayHours.slots.filter(
        (s) => !bookedSlots.has(s) && !isSlotPastForToday(date, s)
      ),
    [dayHours, bookedSlots, date]
  );

  const activeForDateCount = useMemo(
    () =>
      allBookings.filter((b) => b.date === date && b.status !== 'cancelled').length,
    [allBookings, date]
  );

  const dateRules = useMemo(() => getDateEffectiveRules(date, settings), [date, settings]);
  const maxAllowedDate = useMemo(() => getMaxBookingDateIso(settings), [settings]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSubmitting(false);
    setConfirmedResult(null);
    setCopied(false);
    setCopiedSecret(false);
    setCopiedAccount(null);
    setReceiptError(null);
    setVisitType('exam');
    setDate(getNextOpenDateIso());
    if (initialServiceId) {
      setServiceId(initialServiceId);
      if (initialServiceId === 'urgent-consult') {
        setPriority('urgent');
      }
    }
  }, [isOpen, initialServiceId]);

  useEffect(() => {
    if (!isOpen || confirmedResult) return;
    if (availableSlots.length > 0 && !availableSlots.includes(appointmentTime)) {
      setAppointmentTime(availableSlots[0]);
    }
  }, [isOpen, confirmedResult, availableSlots, appointmentTime]);

  if (!isOpen) return null;

  const selectedService = SERVICES.find((s) => s.id === serviceId) || SERVICES[0];
  const isPastDate = isDatePast(date);
  const isBeyondMaxAdvance = date > maxAllowedDate;
  const isDayClosedOverride = dateRules.closed;
  const isFridaySelected = dayHours.isClosed;
  const noSlotsLeftToday =
    !isPastDate && !isDayClosedOverride && dayHours.slots.length > 0 && availableSlots.length === 0;
  const isDailyCapReached = activeForDateCount >= dateRules.cap;
  const isClosedToday = !settings.bookingOpen && date === getTodayIso();
  const isDateBlocked =
    isClosedToday ||
    isPastDate ||
    isBeyondMaxAdvance ||
    isDayClosedOverride ||
    isDailyCapReached ||
    noSlotsLeftToday;

  const effectiveServiceId = visitType === 'followup' ? 'followup' : selectedService.id;
  const effectiveServiceTitle = visitType === 'followup' ? 'إعادة عرض' : selectedService.title;
  const effectiveFee = getServiceFee(effectiveServiceId, settings);
  const effectiveDuration = getServiceDurationMinutes(effectiveServiceId, visitType, settings);
  const confirmedEntry = confirmedResult?.entry || null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (isClosedToday) {
      setError('عذرًا، تم إغلاق استقبال حجوزات اليوم من قبل العيادة. يمكنك اختيار يوم آخر.');
      return;
    }
    if (isPastDate) {
      setError('لا يمكن الحجز في تاريخ سابق. يرجى اختيار اليوم أو تاريخ قادم.');
      return;
    }
    if (isBeyondMaxAdvance) {
      setError(`الحجز متاح حاليًا حتى ${settings.maxAdvanceDays} يومًا قادمًا فقط (حتى ${maxAllowedDate}).`);
      return;
    }
    if (isDayClosedOverride) {
      setError(
        dateRules.reason
          ? `هذا اليوم مغلق (${dateRules.reason}). يرجى اختيار يوم آخر.`
          : 'يوم الجمعة إجازة أسبوعية للعيادة. يرجى اختيار يوم آخر من السبت إلى الخميس.'
      );
      return;
    }
    if (noSlotsLeftToday) {
      setError('انتهت مواعيد العمل المتاحة لهذا اليوم. يرجى اختيار أقرب يوم متاح.');
      return;
    }
    if (isDailyCapReached) {
      setError(`اكتمل الحد الأقصى لحجوزات هذا اليوم (${dateRules.cap} حالة). يرجى اختيار يوم آخر.`);
      return;
    }
    if (!childName.trim()) {
      setError('يرجى إدخال اسم الطفل.');
      return;
    }
    if (!parentName.trim()) {
      setError('يرجى إدخال اسم ولي الأمر.');
      return;
    }
    const cleanPhone = normalizeEgyptianPhone(phone);
    if (cleanPhone.length !== 11) {
      setError('يرجى إدخال رقم هاتف مكون من 11 رقمًا بالضبط (مثال: 01012345678).');
      return;
    }

    const phoneActiveSameDate = allBookings.filter(
      (b) =>
        b.date === date &&
        b.status !== 'cancelled' &&
        b.status !== 'completed' &&
        normalizeEgyptianPhone(b.phone) === cleanPhone
    ).length;

    if (phoneActiveSameDate >= 2) {
      setError('لا يمكن تسجيل أكثر من حجزين نشطين لنفس رقم الهاتف في نفس اليوم.');
      return;
    }

    if (!dayHours.slots.includes(appointmentTime)) {
      setError('الوقت المختار خارج أوقات عمل العيادة لهذا اليوم. يرجى اختيار موعد متاح.');
      return;
    }

    if (isSlotPastForToday(date, appointmentTime)) {
      setError('انتهى وقت هذا الموعد لليوم. يرجى اختيار موعد قادم أو يوم آخر.');
      return;
    }

    if (bookedSlots.has(appointmentTime)) {
      setError('هذا الموعد محجوز بالفعل، يرجى اختيار وقت متاح آخر.');
      return;
    }

    const resolvedPaymentMethod: PaymentMethod =
      settings.paymentEnabled && paymentChoice === 'prepaid' ? prepaidChannel : 'clinic';

    setSubmitting(true);
    try {
      const res = await onCreateBooking(
        {
          visitType,
          childName: childName.trim(),
          childAge: childAge.trim() || 'غير محدد',
          parentName: parentName.trim(),
          phone: cleanPhone,
          serviceId: effectiveServiceId,
          serviceTitle: effectiveServiceTitle,
          date,
          appointmentTime,
          priority: visitType === 'followup' ? 'followup' : priority,
          notes: notes.trim() || undefined,
          feeEgp: effectiveFee,
          paymentMethod: resolvedPaymentMethod,
          paymentStatus:
            resolvedPaymentMethod === 'clinic' ? 'unpaid_clinic' : 'pending_verification',
          paymentRef:
            resolvedPaymentMethod !== 'clinic' && paymentRef.trim()
              ? paymentRef.trim().slice(0, 40)
              : undefined,
          paymentProofDataUrl:
            resolvedPaymentMethod !== 'clinic' ? receiptProof?.dataUrl : undefined,
        },
        resolvedPaymentMethod !== 'clinic' && receiptProof
          ? {
              base64: receiptProof.base64,
              mimeType: receiptProof.mimeType,
              fileName: receiptProof.fileName,
            }
          : undefined
      );
      setConfirmedResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إتمام الحجز، حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiptUpload = async (file: File | undefined) => {
    if (!file) return;
    setReceiptError(null);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptProof(compressed);
    } catch (err) {
      setReceiptError(err instanceof Error ? err.message : 'تعذر رفع الصورة.');
    }
  };

  const handleCopyAccount = async (
    channel: 'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'instapay',
    value: string
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedAccount(channel);
      setTimeout(() => setCopiedAccount(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const resetAndClose = () => {
    setChildName('');
    setChildAge('');
    setParentName('');
    setPhone('');
    setNotes('');
    setPriority('standard');
    setPaymentChoice('clinic');
    setPaymentRef('');
    setReceiptProof(null);
    setReceiptError(null);
    setCopiedAccount(null);
    setConfirmedResult(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="حجز موعد جديد في عيادة الأطفال"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[2rem] bg-white shadow-2xl border border-[#0F2942]/10 animate-soft-pop">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#0F2942]/8 bg-white/95 backdrop-blur-sm px-6 py-5">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#0F2942]">
              {confirmedEntry ? 'تم تأكيد الحجز بنجاح' : 'حجز موعد جديد حسب الأولوية'}
            </h2>
            <p className="text-xs text-[#4A6580] mt-0.5 tabular-nums">
              {confirmedEntry
                ? 'تم تسجيل الدور وتجهيز رسالة الواتساب والتذكير الصوتي'
                : `المتاح في ${date}: ${Math.max(0, dateRules.cap - activeForDateCount)} من أصل ${dateRules.cap} حجز (كشف وإعادة عرض)`}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="إغلاق نافذة الحجز"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] hover:bg-[#E6F7F5] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!confirmedEntry ? (
          <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
            {error && (
              <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/20 px-4 py-3 text-sm font-bold text-[#B91C1C]">
                {error}
              </div>
            )}

            {(isClosedToday || isPastDate || isBeyondMaxAdvance || isDayClosedOverride || noSlotsLeftToday) && !error && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/30 px-4 py-3 text-sm font-bold text-[#92400E]">
                <span>
                  {isClosedToday
                    ? 'حجز اليوم مغلق مؤقتًا من العيادة — اختر تاريخًا آخر لإتمام الحجز.'
                    : isBeyondMaxAdvance
                    ? `الحجز متاح حاليًا لمدة ${settings.maxAdvanceDays} يومًا قادمًا فقط.`
                    : isPastDate
                    ? 'لا يمكن الحجز في تاريخ ماضٍ — اختر اليوم أو تاريخًا قادمًا.'
                    : isDayClosedOverride
                    ? dateRules.reason
                      ? `هذا اليوم مغلق (${dateRules.reason}) — اختر يومًا آخر.`
                      : 'يوم الجمعة إجازة أسبوعية — اختر يومًا من السبت إلى الخميس.'
                    : 'انتهت مواعيد العمل المتاحة اليوم — اختر أقرب يوم متاح.'}
                </span>
                <button
                  type="button"
                  onClick={() => setDate(getNextOpenDateIso())}
                  className="rounded-full bg-[#92400E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#78350F] transition-colors whitespace-nowrap cursor-pointer"
                >
                  اختر أقرب يوم متاح
                </button>
              </div>
            )}

            {/* Visit Type Selector: كشف جديد / إعادة عرض */}
            <div>
              <span className="block text-sm font-bold text-[#0F2942] mb-2">نوع الزيارة *</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setVisitType('exam');
                    if (priority === 'followup') setPriority('standard');
                  }}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-right transition-all cursor-pointer ${
                    visitType === 'exam'
                      ? 'border-[#0D9488] bg-[#E6F7F5] shadow-sm'
                      : 'border-[#0F2942]/12 bg-white hover:bg-[#F6FBFF]'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0D9488] shadow-sm">
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#0F2942]">كشف جديد</p>
                    <p className="text-[11px] text-[#4A6580]">حجز كشف أو خدمة طبية جديدة</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVisitType('followup');
                    setPriority('followup');
                  }}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-right transition-all cursor-pointer ${
                    visitType === 'followup'
                      ? 'border-[#D97706] bg-[#FFFBEB] shadow-sm'
                      : 'border-[#0F2942]/12 bg-white hover:bg-[#F6FBFF]'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#D97706] shadow-sm">
                    <RefreshCw className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#0F2942]">
                      إعادة عرض{' '}
                      {settings.showPrices && (
                        <span className="text-[#B45309] tabular-nums">
                          ({getServiceFee('followup', settings)} ج.م)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#4A6580] tabular-nums">
                      مدة سريعة {effectiveDuration} دقيقة · تُحسب ضمن طاقة اليوم
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                  اسم الطفل *
                </label>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="مثال: حمزة أحمد"
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                  عمر الطفل
                </label>
                <input
                  type="text"
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                  placeholder="مثال: سنتان ونصف"
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                  اسم ولي الأمر *
                </label>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                  رقم الهاتف (للواتساب والمتابعة) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={14}
                  value={phone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    const normalized = digits.startsWith('20') && digits.length >= 12 ? `0${digits.slice(2)}` : digits;
                    setPhone(normalized.slice(0, 11));
                  }}
                  placeholder="01012345678"
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-right text-sm font-bold tabular-nums text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
                />
                {phone.length > 0 && phone.length < 11 && (
                  <p className="mt-1 text-[11px] font-bold text-[#B45309] tabular-nums">
                    متبقي {11 - phone.length} أرقام (يجب أن يكون الرقم 11 خانة)
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visitType === 'exam' ? (
                <div>
                  <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                    الخدمة المطلوبة
                  </label>
                  <select
                    value={serviceId}
                    onChange={(e) => {
                      setServiceId(e.target.value);
                      if (e.target.value === 'urgent-consult') setPriority('urgent');
                    }}
                    className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-sm font-medium text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
                  >
                    {SERVICES.map((srv) => {
                      const fee = getServiceFee(srv.id, settings);
                      return (
                        <option key={srv.id} value={srv.id}>
                          {settings.showPrices ? `${srv.title} — ${fee} جنيه` : srv.title}
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <div className="rounded-xl border border-[#F59E0B]/30 bg-[#FFFBEB] px-4 py-3 flex flex-col justify-center">
                  <p className="text-xs font-bold text-[#B45309]">نوع الحجز المختار</p>
                  <p className="font-bold text-sm text-[#0F2942]">
                    إعادة عرض ({effectiveDuration} دقيقة)
                    {settings.showPrices ? ` · ${effectiveFee} جنيه` : ''}
                  </p>
                </div>
              )}
              <div>
                <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                  تاريخ الكشف{' '}
                  <span className="text-[11px] font-medium text-[#4A6580]">
                    (متاح حتى {settings.maxAdvanceDays} يومًا)
                  </span>
                </label>
                <input
                  type="date"
                  min={getTodayIso()}
                  max={maxAllowedDate}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-sm tabular-nums text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
                />
              </div>
            </div>

            {/* Smart Conflict-Free Time Slot Grid */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-sm font-bold text-[#0F2942]">
                  اختر موعدًا متاحًا (المواعيد المحجوزة والمنتهية مقفلة تلقائيًا)
                </span>
                {!isFridaySelected && !isPastDate && (
                  <span className="text-xs font-medium text-[#4A6580] tabular-nums">
                    ساعات اليوم: 4:00 م – {dayHours.closeMinutes === 21 * 60 + 30 ? '9:30 م' : '10:00 م'}
                  </span>
                )}
              </div>
              {isFridaySelected || isPastDate || noSlotsLeftToday ? (
                <div className="rounded-2xl border border-[#0F2942]/10 bg-[#F6FBFF] px-4 py-6 text-center space-y-3">
                  <p className="text-sm font-bold text-[#0F2942]">
                    {isFridaySelected
                      ? 'العيادة مغلقة يوم الجمعة (إجازة أسبوعية).'
                      : isPastDate
                      ? 'لا تتوفر مواعيد في تاريخ سابق.'
                      : 'لا توجد مواعيد متبقية متاحة في هذا اليوم.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDate(getNextOpenDateIso())}
                    className="inline-flex items-center justify-center rounded-full bg-[#0D9488] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    اختر أقرب يوم متاح
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {dayHours.slots.map((slot) => {
                    const isTaken = bookedSlots.has(slot);
                    const isPastSlot = isSlotPastForToday(date, slot);
                    const isDisabled = isTaken || isPastSlot;
                    const isSelected = appointmentTime === slot && !isDisabled;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setAppointmentTime(slot)}
                        className={`rounded-xl border py-2.5 px-2 text-xs font-bold tabular-nums transition-all ${
                          isDisabled
                            ? 'border-[#0F2942]/8 bg-[#F1F5F9] text-[#94A3B8] line-through cursor-not-allowed'
                            : isSelected
                            ? 'border-[#0D9488] bg-[#0D9488] text-white shadow-sm cursor-pointer'
                            : 'border-[#0F2942]/12 bg-white text-[#0F2942] hover:border-[#0D9488] cursor-pointer'
                        }`}
                      >
                        {formatTimeArabic(slot)}
                        {isTaken && <span className="block text-[10px] no-underline">محجوز</span>}
                        {!isTaken && isPastSlot && (
                          <span className="block text-[10px] no-underline">انتهى</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Priority Level */}
            <div>
              <span className="block text-sm font-bold text-[#0F2942] mb-2">
                مستوى الأولوية
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['standard', 'urgent', 'followup'] as PriorityLevel[]).map((lvl) => {
                  const meta = PRIORITY_META[lvl];
                  const active = priority === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPriority(lvl)}
                      className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#0D9488] bg-[#E6F7F5] shadow-sm'
                          : 'border-[#0F2942]/10 bg-white hover:bg-[#F6FBFF]'
                      }`}
                    >
                      <p
                        className="text-xs sm:text-sm font-bold"
                        style={{ color: active ? '#0F2942' : meta.textColor }}
                      >
                        {meta.label}
                      </p>
                      <p className="mt-0.5 text-[10px] sm:text-[11px] text-[#4A6580] leading-tight">
                        {meta.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Payment Selection */}
            {settings.paymentEnabled && (
              <div className="space-y-3 rounded-2xl border border-[#0F2942]/10 bg-[#FBFDFF] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F2942]">
                    <Wallet className="h-4 w-4 text-[#0D9488]" />
                    <span>طريقة الدفع (اختياري)</span>
                  </span>
                  {settings.showPrices && (
                    <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                      القيمة: {effectiveFee} جنيه
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentChoice('clinic')}
                    className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                      paymentChoice === 'clinic'
                        ? 'border-[#0D9488] bg-[#E6F7F5] text-[#0F2942] shadow-sm'
                        : 'border-[#0F2942]/10 bg-white text-[#4A6580] hover:bg-[#F6FBFF]'
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-bold">الدفع في العيادة</p>
                    <p className="mt-0.5 text-[10px] sm:text-[11px] text-[#4A6580]">
                      عند الوصول للاستقبال
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentChoice('prepaid')}
                    className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                      paymentChoice === 'prepaid'
                        ? 'border-[#0D9488] bg-[#E6F7F5] text-[#0F2942] shadow-sm'
                        : 'border-[#0F2942]/10 bg-white text-[#4A6580] hover:bg-[#F6FBFF]'
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-bold">الدفع مقدمًا</p>
                    <p className="mt-0.5 text-[10px] sm:text-[11px] text-[#4A6580]">
                      فودافون · أورانج · اتصالات · إنستاباي
                    </p>
                  </button>
                </div>

                {paymentChoice === 'prepaid' && (() => {
                  const rawAccount =
                    prepaidChannel === 'vodafone_cash'
                      ? settings.vodafoneCashNumber
                      : prepaidChannel === 'orange_cash'
                      ? settings.orangeCashNumber
                      : prepaidChannel === 'etisalat_cash'
                      ? settings.etisalatCashNumber
                      : settings.instapayHandle;
                  const cleanDigits = rawAccount.replace(/\D+/g, '');
                  const qrValue =
                    prepaidChannel === 'instapay'
                      ? rawAccount.trim()
                      : cleanDigits || rawAccount.trim();
                  const quickUssd =
                    prepaidChannel === 'vodafone_cash' && cleanDigits
                      ? `*9*7*${cleanDigits}*${effectiveFee}#`
                      : prepaidChannel === 'orange_cash'
                      ? '#115#'
                      : prepaidChannel === 'etisalat_cash'
                      ? '*777#'
                      : null;

                  const channelStyles: Record<
                    'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'instapay',
                    string
                  > = {
                    vodafone_cash: 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]',
                    orange_cash: 'border-[#EA580C] bg-[#FFF7ED] text-[#C2410C]',
                    etisalat_cash: 'border-[#16A34A] bg-[#F0FDF4] text-[#15803D]',
                    instapay: 'border-[#7C3AED] bg-[#F5F3FF] text-[#6D28D9]',
                  };

                  return (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            'vodafone_cash',
                            'orange_cash',
                            'etisalat_cash',
                            'instapay',
                          ] as const
                        ).map((ch) => {
                          const active = prepaidChannel === ch;
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => setPrepaidChannel(ch)}
                              className={`rounded-xl border py-2 px-2.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? channelStyles[ch]
                                  : 'border-[#0F2942]/10 bg-white text-[#4A6580] hover:border-[#0F2942]/25'
                              }`}
                            >
                              {ch === 'instapay' ? 'إنستاباي' : PAYMENT_METHOD_LABEL[ch]}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-white border border-[#0F2942]/10 p-4">
                        {/* Scannable QR Code */}
                        <div className="shrink-0 flex flex-col items-center rounded-xl border border-[#0F2942]/10 bg-white p-2.5">
                          <QRCodeSVG
                            value={qrValue || '01005552480'}
                            size={108}
                            level="M"
                            bgColor="#FFFFFF"
                            fgColor="#0F2942"
                          />
                          <span className="mt-1.5 text-[10px] font-bold text-[#4A6580]">
                            امسح للنسخ / الدفع
                          </span>
                        </div>

                        <div className="flex-1 w-full text-center sm:text-right space-y-2.5">
                          <div>
                            <p className="text-xs text-[#4A6580]">
                              {prepaidChannel === 'instapay'
                                ? 'عنوان إنستاباي:'
                                : `رقم محفظة ${PAYMENT_METHOD_LABEL[prepaidChannel]}:`}
                            </p>
                            <p
                              dir="ltr"
                              className="mt-0.5 text-base font-extrabold text-[#0F2942] tabular-nums sm:text-right"
                            >
                              {rawAccount}
                            </p>
                            {settings.showPrices && (
                              <p className="mt-0.5 text-xs font-bold text-[#0F766E] tabular-nums">
                                المبلغ المطلوب: {effectiveFee} جنيه مصري
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyAccount(prepaidChannel, rawAccount)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6F7F5] px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#CCFBF1] cursor-pointer"
                            >
                              {copiedAccount === prepaidChannel ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {copiedAccount === prepaidChannel ? 'تم النسخ' : 'نسخ الرقم / العنوان'}
                              </span>
                            </button>

                            {quickUssd && (
                              <a
                                href={`tel:${encodeURIComponent(quickUssd)}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F2942]/12 bg-[#F6FBFF] px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
                              >
                                <Phone className="h-3.5 w-3.5 shrink-0" />
                                <span dir="ltr" className="tabular-nums">
                                  {prepaidChannel === 'vodafone_cash' ? 'تحويل فوري' : quickUssd}
                                </span>
                              </a>
                            )}
                          </div>

                          {quickUssd && prepaidChannel === 'vodafone_cash' && (
                            <p className="text-[10px] text-[#64748B]">
                              كود التحويل السريع:{' '}
                              <span dir="ltr" className="font-bold tabular-nums">
                                {quickUssd}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                    <div>
                      <label className="block text-xs font-bold text-[#4A6580] mb-1">
                        رقم مرجع التحويل أو آخر 4 أرقام من المحفظة (اختياري)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder="مثال: 8421"
                        className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2 text-right text-sm tabular-nums text-[#0F2942] focus:border-[#0D9488] focus:outline-none"
                      />
                    </div>

                    {/* Receipt Image Proof Upload */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-[#4A6580]">
                        إثبات الدفع (صورة إيصال التحويل / لقطة الشاشة — تُحفظ في الشيت)
                      </label>
                      {receiptProof ? (
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#16A34A]/25 bg-[#F0FDF4] p-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={receiptProof.dataUrl}
                              alt="معاينة إيصال التحويل"
                              className="h-12 w-12 rounded-lg object-cover border border-black/10 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#15803D]">
                                تم إرفاق صورة الإيصال
                              </p>
                              <p className="truncate text-[11px] text-[#4A6580]">
                                {receiptProof.fileName}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReceiptProof(null)}
                            aria-label="حذف صورة الإيصال"
                            className="rounded-lg p-2 text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0D9488]/30 bg-white px-4 py-3 text-xs font-bold text-[#0F766E] hover:bg-[#F0FDFA] transition-colors">
                          <ImagePlus className="h-4 w-4 shrink-0" />
                          <span>ارفع صورة إيصال التحويل (JPG / PNG / WebP)</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => {
                              handleReceiptUpload(e.target.files?.[0]);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      )}
                      {receiptError && (
                        <p className="text-[11px] font-bold text-[#DC2626]">{receiptError}</p>
                      )}
                    </div>

                    <p className="text-[11px] text-[#4A6580] leading-relaxed">
                      {settings.showPrices
                        ? `يُراجع الدفع داخل لوحة الطبيب ويُحفظ رابط الإيصال تلقائيًا في شيت «تسجيل الكشف».`
                        : `يتم تأكيد قيمة الكشف مع الاستقبال عبر الواتساب قبل التحويل.`}
                    </p>
                  </div>
                  );
                })()}
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                ملاحظات للطبيب (اختياري)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="الأعراض الحالية أو أي حساسية معروفة..."
                className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0D9488]/12"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#0F2942]/8">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-full px-6 py-3 text-sm font-bold text-[#4A6580] hover:bg-[#F6FBFF] transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isDateBlocked || submitting}
                className={`inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-200 ${
                  isDateBlocked || submitting
                    ? 'bg-[#94A3B8] shadow-none cursor-not-allowed'
                    : 'bg-[#0D9488] shadow-[#0D9488]/25 hover:bg-[#0F766E] hover:-translate-y-0.5 cursor-pointer'
                }`}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'جاري تسجيل الحجز في الشيت...' : 'تأكيد الحجز وإصدار رسالة واتساب'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-3xl bg-gradient-to-l from-[#E6F7F5] to-[#F0F9FF] p-5 border border-[#0D9488]/20">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#0D9488] text-white shadow-lg shadow-[#0D9488]/25">
                <span className="text-[11px] font-medium">رقم الدور</span>
                <span className="font-display text-3xl font-extrabold leading-none tabular-nums">
                  #{confirmedEntry.queueNumber}
                </span>
              </div>
              <div className="text-center sm:text-right">
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E] mb-1">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    تم تسجيل أولوية الحجز للطفل {confirmedEntry.childName}{' '}
                    {confirmedEntry.visitType === 'followup' && '(إعادة عرض)'}
                  </span>
                </div>
                <p className="text-sm text-[#35516B] tabular-nums">
                  الموعد: <strong>{formatTimeArabic(confirmedEntry.appointmentTime)}</strong> ·
                  التذكير الصوتي:{' '}
                  <strong>{formatTimeArabic(confirmedEntry.reminderCallTime)}</strong> · الحضور
                  قبل الموعد بـ 5 دقائق:{' '}
                  <strong>{formatTimeArabic(confirmedEntry.arriveByTime)}</strong>
                </p>
              </div>
            </div>

            {confirmedResult?.patientCode && (
              <div className="rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#92400E]">
                      كود المتابعة السري الذي أنشأه التطبيق لك تلقائيًا (خاص بك فقط):
                    </p>
                    <p className="mt-1 text-lg font-extrabold tracking-[0.25em] text-[#0F2942] tabular-nums">
                      {confirmedResult.patientCode}
                    </p>
                    <p className="text-[11px] text-[#78350F] mt-0.5">
                      تم حفظه تلقائيًا على هذا الهاتف، واحتفظ به للدخول إلى «متابعة العلاج وردود الطبيب السرية» من أي جهاز.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(confirmedResult.patientCode || '');
                      setCopiedSecret(true);
                      setTimeout(() => setCopiedSecret(false), 2000);
                    } catch {}
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-[#F59E0B]/40 px-3.5 py-2 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7] shrink-0 cursor-pointer"
                >
                  {copiedSecret ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedSecret ? 'تم النسخ' : 'نسخ الكود'}</span>
                </button>
              </div>
            )}

            {(() => {
              const baseWaText = buildWhatsappMessage(confirmedEntry, settings.showPrices);
              const waText = confirmedResult?.patientCode
                ? `${baseWaText}\nكود المتابعة السري الخاص بك (لا تشاركه مع أحد): ${confirmedResult.patientCode}`
                : baseWaText;
              const waUrl = buildWhatsappUrl(confirmedEntry.phone, waText);
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      رسالة التأكيد الجاهزة للواتساب
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(waText)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'تم النسخ' : 'نسخ الرسالة'}</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-2xl bg-[#F0FDF4] border border-[#16A34A]/20 p-4 font-sans text-xs sm:text-sm leading-relaxed text-[#14532D] text-right">
                    {waText}
                  </pre>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-full bg-[#16A34A] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#16A34A]/20 hover:bg-[#15803D] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>إرسال / فتح في واتساب</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        const name = confirmedEntry.childName;
                        const time = confirmedEntry.appointmentTime;
                        const entryDate = confirmedEntry.date;
                        resetAndClose();
                        onSimulateCallFor(name, time, entryDate);
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FFF1E8] px-5 py-3.5 text-sm font-bold text-[#EA580C] hover:bg-[#FFE4D1] transition-colors cursor-pointer"
                    >
                      <PhoneCall className="h-4 w-4" />
                      <span>تجربة التذكير الصوتي</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F2942]/8 pt-4">
              <button
                type="button"
                onClick={() => {
                  const p = confirmedEntry.phone;
                  resetAndClose();
                  onOpenLookup(p);
                }}
                className="text-sm font-bold text-[#0D9488] hover:underline cursor-pointer"
              >
                تفعيل إشعارات كل نصف ساعة أو تعديل الحجز
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-full bg-[#0F2942] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1A3F63] transition-colors cursor-pointer"
              >
                تم
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
