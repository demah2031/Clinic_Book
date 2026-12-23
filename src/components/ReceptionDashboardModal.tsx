import { useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileImage,
  Lock,
  Megaphone,
  MessageCircle,
  Minus,
  Play,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  BOOKING_STATUS_LABEL,
  buildWhatsappUrl,
  computeClinicSummary,
  exportBookingsToCsv,
  formatTimeArabic,
  getServiceDurationMinutes,
  getServiceFee,
  getTodayIso,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PRIORITY_META,
  type ReportPeriod,
  SERVICES,
} from '../data/clinicData';
import {
  Booking,
  ClinicAnnouncement,
  ClinicSettings,
  PaymentMethod,
  PaymentStatus,
  QueueEntry,
} from '../types/clinic';

interface ReceptionDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  queue: QueueEntry[];
  allBookings: Booking[];
  settings: ClinicSettings;
  announcements: ClinicAnnouncement[];
  lastQueueNotice: string | null;
  onUpdateSettings: (next: ClinicSettings) => void;
  onCallNext: () => void;
  onMarkInRoom: (id: string) => void;
  onMarkCompleted: (id: string) => void;
  onUpdatePaymentStatus: (id: string, nextStatus: PaymentStatus) => void;
  onPostpone: (id: string, deltaMinutes: number) => void;
  onCancel: (id: string) => void;
  onAddAnnouncement: (ann: Omit<ClinicAnnouncement, 'id' | 'dateLabel'>) => void;
  onDeleteAnnouncement: (id: string) => void;
}

export function ReceptionDashboardModal({
  isOpen,
  onClose,
  queue,
  allBookings,
  settings,
  announcements,
  lastQueueNotice,
  onUpdateSettings,
  onCallNext,
  onMarkInRoom,
  onMarkCompleted,
  onUpdatePaymentStatus,
  onPostpone,
  onCancel,
  onAddAnnouncement,
  onDeleteAnnouncement,
}: ReceptionDashboardModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [tab, setTab] = useState<'queue' | 'reports' | 'pricing' | 'updates' | 'settings'>(
    'queue'
  );

  // Doctor queue filters
  const [dateFilterMode, setDateFilterMode] = useState<'today' | 'all' | 'custom'>('all');
  const [customDate, setCustomDate] = useState(getTodayIso());
  const [searchQuery, setSearchQuery] = useState('');
  const [hideFinished, setHideFinished] = useState(false);

  // Reports period switcher
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('daily');

  // Receipt preview overlay
  const [previewProof, setPreviewProof] = useState<{
    childName: string;
    url: string;
    isExternal: boolean;
  } | null>(null);

  // New announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState<'notice' | 'hours' | 'vaccine'>('notice');

  const todayIso = getTodayIso();

  const queueById = useMemo(() => {
    const map: Record<string, QueueEntry> = {};
    queue.forEach((q) => {
      map[q.id] = q;
    });
    return map;
  }, [queue]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBookings
      .filter((b) => {
        if (hideFinished && (b.status === 'completed' || b.status === 'cancelled')) return false;
        if (dateFilterMode === 'today' && b.date !== todayIso) return false;
        if (dateFilterMode === 'custom' && b.date !== customDate) return false;
        if (!q) return true;
        return (
          b.childName.toLowerCase().includes(q) ||
          b.parentName.toLowerCase().includes(q) ||
          b.phone.includes(q) ||
          b.serviceTitle.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        const rA = queueById[a.id]?.queueNumber ?? 9999;
        const rB = queueById[b.id]?.queueNumber ?? 9999;
        if (rA !== rB) return rA - rB;
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.bookedAt - a.bookedAt;
      });
  }, [allBookings, hideFinished, dateFilterMode, customDate, todayIso, searchQuery, queueById]);

  const summaryReport = useMemo(
    () => computeClinicSummary(allBookings, reportPeriod, settings),
    [allBookings, reportPeriod, settings]
  );

  if (!isOpen) return null;

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === settings.staffPin) {
      setUnlocked(true);
      setPinError(null);
      setPinInput('');
    } else {
      setPinError('الرمز السري غير صحيح. (الرمز التجريبي الافتراضي: 1234)');
    }
  };

  const handleCreateAnn = (e: FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    onAddAnnouncement({
      title: annTitle.trim(),
      body: annBody.trim(),
      category: annCat,
    });
    setAnnTitle('');
    setAnnBody('');
  };

  const handleFeeChange = (serviceId: string, nextVal: number) => {
    const val = Math.max(0, Math.min(50000, Math.round(nextVal)));
    onUpdateSettings({
      ...settings,
      serviceFees: {
        ...settings.serviceFees,
        [serviceId]: val,
      },
    });
  };

  const handleRaiseAllFees = (delta: number) => {
    const nextFees: Record<string, number> = { ...settings.serviceFees };
    SERVICES.forEach((srv) => {
      nextFees[srv.id] = Math.max(0, Math.min(50000, getServiceFee(srv.id, settings) + delta));
    });
    onUpdateSettings({ ...settings, serviceFees: nextFees });
  };

  const todayAllCount = allBookings.filter(
    (b) => b.date === todayIso && b.status !== 'cancelled'
  ).length;
  const completedCount = allBookings.filter((b) => b.status === 'completed').length;
  const cancelledCount = allBookings.filter((b) => b.status === 'cancelled').length;
  const pendingVerifyCount = allBookings.filter(
    (b) => b.status !== 'cancelled' && b.paymentStatus === 'pending_verification'
  ).length;
  const paidTotalEgp = allBookings
    .filter((b) => b.status !== 'cancelled' && b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + (b.feeEgp ?? getServiceFee(b.serviceId, settings)), 0);
  const inRoomEntry = queue.find((q) => q.status === 'in_room');
  const waitingOutside = queue.filter((q) => q.status !== 'in_room');
  const totalEstMinutesRemaining = waitingOutside.reduce(
    (sum, item) => sum + getServiceDurationMinutes(item.serviceId),
    0
  );

  const maxServiceCount = Math.max(1, ...summaryReport.topServices.map((s) => s.count));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="واجهة الطبيب ولوحة تحكم الاستقبال"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-[2rem] bg-white shadow-2xl border border-[#0F2942]/10 animate-soft-pop">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#0F2942]/8 bg-white/95 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2942] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0F2942]">
                واجهة الطبيب والاستقبال · د. رضوان
              </h2>
              <p className="text-xs text-[#4A6580]">
                حركة العيادة المباشرة، التقارير المالية، التحكم في الأسعار، ومراجعة إيصالات الدفع
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق واجهة الطبيب"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] hover:bg-[#E6F7F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handlePinSubmit} className="p-8 sm:p-10 max-w-md mx-auto text-center">
            <p className="font-display text-xl font-bold text-[#0F2942]">
              أدخل رمز الدخول لواجهة الطبيب
            </p>
            <p className="mt-1 text-sm text-[#4A6580]">
              الرمز التجريبي الحالي: <strong className="tabular-nums">1234</strong>
            </p>
            <input
              type="password"
              dir="ltr"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(null);
              }}
              placeholder="••••"
              className="mt-5 w-full rounded-2xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-3.5 text-center text-2xl font-bold tracking-[0.4em] text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D9488]/12"
            />
            {pinError && <p className="mt-2.5 text-xs font-bold text-[#DC2626]">{pinError}</p>}
            <button
              type="submit"
              className="mt-5 w-full rounded-full bg-[#0D9488] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0F766E] transition-colors cursor-pointer"
            >
              دخول لواجهة الطبيب
            </button>
          </form>
        ) : (
          <div className="p-6 sm:p-7 space-y-5">
            {/* Live Queue Action Notice */}
            {lastQueueNotice && (
              <div className="rounded-2xl bg-[#E6F7F5] border border-[#0D9488]/30 px-4 py-3 text-xs sm:text-sm font-bold text-[#0F766E]">
                {lastQueueNotice}
              </div>
            )}

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
              <div className="rounded-2xl bg-[#F0F9FF] p-3.5">
                <p className="text-[11px] font-bold text-[#0369A1]">حجوزات اليوم</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {todayAllCount}
                </p>
              </div>
              <div className="rounded-2xl bg-[#E6F7F5] p-3.5">
                <p className="text-[11px] font-bold text-[#0F766E]">اللي قاعدين بالخارج</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {waitingOutside.length}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EAF4FF] p-3.5">
                <p className="text-[11px] font-bold text-[#0369A1]">داخل الكشف</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {inRoomEntry ? `#${inRoomEntry.queueNumber}` : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F0FDF4] p-3.5">
                <p className="text-[11px] font-bold text-[#15803D]">تم الكشف</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {completedCount}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFFBEB] p-3.5">
                <p className="text-[11px] font-bold text-[#B45309]">تحويلات للمراجعة</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {pendingVerifyCount}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FEF2F2] p-3.5">
                <p className="text-[11px] font-bold text-[#B91C1C]">ملغي</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {cancelledCount}
                </p>
              </div>
            </div>

            {paidTotalEgp > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F0FDF4] border border-[#16A34A]/20 px-4 py-2.5 text-xs font-bold text-[#15803D]">
                <span>إجمالي التحويلات والمدفوعات المؤكدة:</span>
                <span className="text-sm tabular-nums">{paidTotalEgp} جنيه</span>
              </div>
            )}

            {/* Dashboard Tabs + Export/Call Next */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F6FBFF] p-1 border border-[#0F2942]/8">
                <button
                  type="button"
                  onClick={() => setTab('queue')}
                  className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'queue' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  حركة العيادة ({allBookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('reports')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'reports' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>التقارير والملخص</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('pricing')}
                  className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'pricing' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  الأسعار والدفع
                </button>
                <button
                  type="button"
                  onClick={() => setTab('updates')}
                  className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'updates' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  التحديثات
                </button>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'settings' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  إعدادات
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportBookingsToCsv(allBookings)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#0D9488]/30 bg-[#F0FDFA] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#0F766E] hover:bg-[#CCFBF1] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>تصدير Excel</span>
                </button>
                {tab === 'queue' && queue.length > 0 && (
                  <button
                    type="button"
                    onClick={onCallNext}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>استدعاء الدور التالي وشطب السابق</span>
                  </button>
                )}
              </div>
            </div>

            {/* Tab 1: Clinic Movement & Queue List */}
            {tab === 'queue' && (
              <div className="space-y-4">
                {/* Summary Strip of Waiting Patients */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0F2942] px-5 py-3.5 text-white text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="font-bold text-[#99F6E4]">ملخص اللي قاعدين حاليًا:</span>
                    <span>
                      <strong>{waitingOutside.length}</strong> في الانتظار
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      داخل الكشف:{' '}
                      <strong>{inRoomEntry ? inRoomEntry.childName : 'لا يوجد حاليًا'}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      الوقت المتوقع لإنهائهم: <strong>{totalEstMinutesRemaining} دقيقة</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHideFinished((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      hideFinished
                        ? 'bg-[#F97316] text-white'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {hideFinished ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>إظهار اللي كشفوا ومشيوا</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>إخفاء اللي كشفوا ومشيوا</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Search & Date Filter Row */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A6580]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث باسم الطفل، ولي الأمر، الهاتف، أو الخدمة..."
                      className="w-full rounded-xl border border-[#0F2942]/12 bg-[#F6FBFF] pr-10 pl-3 py-2.5 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {([
                      { id: 'all', label: 'الكل' },
                      { id: 'today', label: 'اليوم فقط' },
                      { id: 'custom', label: 'تاريخ محدد' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDateFilterMode(opt.id)}
                        className={`rounded-xl px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                          dateFilterMode === opt.id
                            ? 'border-[#0D9488] bg-[#E6F7F5] text-[#0F766E]'
                            : 'border-[#0F2942]/12 bg-white text-[#4A6580]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    {dateFilterMode === 'custom' && (
                      <input
                        type="date"
                        value={customDate}
                        onChange={(e) => setCustomDate(e.target.value)}
                        className="rounded-xl border border-[#0F2942]/15 bg-white px-3 py-1.5 text-xs tabular-nums text-[#0F2942]"
                      />
                    )}
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#4A6580]">
                    {hideFinished
                      ? 'لا يوجد منتظرون حاليًا — تم إخفاء كل الحالات التي انتهت.'
                      : 'لا توجد حجوزات مطابقة للفلاتر الحالية.'}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredBookings.map((item) => {
                      const qEntry = queueById[item.id];
                      const rank = qEntry?.queueNumber;
                      const isInside = item.status === 'in_room';
                      const isCompleted = item.status === 'completed';
                      const isClosedRow = item.status === 'cancelled' || isCompleted;
                      const pMeta = PRIORITY_META[item.priority];
                      const method = item.paymentMethod || 'clinic';
                      const payStatus = item.paymentStatus || 'unpaid_clinic';
                      const fee = item.feeEgp ?? getServiceFee(item.serviceId, settings);
                      const proofUrl = item.paymentProofUrl || item.paymentProofDataUrl || '';

                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                            isInside
                              ? 'bg-[#E6F7F5] border-[#0D9488]/45 shadow-sm'
                              : isCompleted
                              ? 'bg-[#F1F5F9] border-[#0F2942]/8 opacity-70'
                              : isClosedRow
                              ? 'bg-[#FEF2F2]/50 border-[#DC2626]/15 opacity-70'
                              : 'bg-[#FBFDFF] border-[#0F2942]/10'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <span
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-base font-extrabold shadow-sm tabular-nums ${
                                isInside
                                  ? 'bg-[#0D9488] text-white'
                                  : rank
                                  ? 'bg-white text-[#0D9488]'
                                  : 'bg-white text-[#94A3B8]'
                              }`}
                            >
                              {isCompleted ? '✓' : rank ? `#${rank}` : '—'}
                            </span>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p
                                  className={`font-bold text-[#0F2942] ${
                                    isCompleted ? 'line-through text-[#64748B]' : ''
                                  }`}
                                >
                                  {item.childName}
                                </p>
                                <span className="text-xs text-[#4A6580]">({item.childAge})</span>
                                <span
                                  className="text-[11px] font-bold"
                                  style={{ color: pMeta.textColor }}
                                >
                                  · {pMeta.label}
                                </span>
                                <span className="text-[11px] font-bold text-[#0F2942]/75">
                                  ·{' '}
                                  {isCompleted
                                    ? 'تم الكشف والانصراف'
                                    : BOOKING_STATUS_LABEL[item.status]}
                                </span>
                              </div>
                              <p className="text-xs text-[#4A6580] tabular-nums">
                                ولي الأمر: {item.parentName} · {item.phone} · {item.serviceTitle}
                              </p>
                              <p className="text-xs font-medium text-[#35516B] tabular-nums">
                                التاريخ: <strong>{item.date}</strong> · الأصلي:{' '}
                                <strong>{formatTimeArabic(item.appointmentTime)}</strong>
                                {qEntry && !isInside && (
                                  <>
                                    {' '}
                                    · المتوقع الآن:{' '}
                                    <strong className="text-[#0D9488]">
                                      {formatTimeArabic(qEntry.estimatedEnterTime)}
                                    </strong>{' '}
                                    ({qEntry.turnAlertLabel})
                                  </>
                                )}
                              </p>
                              <p className="text-xs font-medium text-[#35516B] tabular-nums">
                                {fee} جنيه · {PAYMENT_METHOD_LABEL[method]} (
                                <strong
                                  className={
                                    payStatus === 'paid'
                                      ? 'text-[#15803D]'
                                      : payStatus === 'pending_verification'
                                      ? 'text-[#B45309]'
                                      : 'text-[#4A6580]'
                                  }
                                >
                                  {PAYMENT_STATUS_LABEL[payStatus]}
                                </strong>
                                )
                                {item.paymentRef ? ` · مرجع: ${item.paymentRef}` : ''}
                              </p>
                              {item.notes && (
                                <p className="text-[11px] text-[#4A6580]">ملاحظة: {item.notes}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {proofUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewProof({
                                    childName: item.childName,
                                    url: proofUrl,
                                    isExternal: /^https?:\/\//i.test(proofUrl),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-[#0284C7]/30 bg-[#F0F9FF] px-2.5 py-1.5 text-xs font-bold text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
                              >
                                <FileImage className="h-3.5 w-3.5" />
                                <span>عرض الإيصال</span>
                              </button>
                            )}
                            {!isClosedRow && payStatus !== 'paid' && (
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(item.id, 'paid')}
                                className="inline-flex items-center gap-1 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] px-2.5 py-1.5 text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
                              >
                                <Wallet className="h-3.5 w-3.5" />
                                <span>تأكيد الدفع</span>
                              </button>
                            )}
                            <a
                              href={buildWhatsappUrl(
                                item.phone,
                                qEntry && !isInside
                                  ? `مرحباً ${item.parentName}، تنبيه من عيادة د. رضوان بخصوص كشف الطفل ${item.childName}: ${qEntry.turnAlertLabel} — الوقت المتوقع المحدّث الآن ${formatTimeArabic(qEntry.estimatedEnterTime)}. يرجى التوجه للاستقبال.`
                                  : `مرحباً ${item.parentName}، بخصوص كشف الطفل ${item.childName} يوم ${item.date} في عيادة د. رضوان.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-[#EAF8EE] px-2.5 py-1.5 text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>{qEntry?.isAlmostTurn ? 'نبّه واتساب' : 'واتساب'}</span>
                            </a>
                            {!isClosedRow && !isInside && (
                              <button
                                type="button"
                                onClick={() => onMarkInRoom(item.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-[#0D9488] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#0F766E] cursor-pointer"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>دخول الكشف</span>
                              </button>
                            )}
                            {!isClosedRow && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onMarkCompleted(item.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#15803D] cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>تم</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onPostpone(item.id, 30)}
                                  className="rounded-xl bg-white border border-[#0F2942]/12 px-2.5 py-1.5 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] cursor-pointer"
                                >
                                  +30 د
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCancel(item.id)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#DC2626]/25 px-2.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>إلغاء</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Daily / Weekly / Monthly / Yearly Reports */}
            {tab === 'reports' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-display text-lg font-extrabold text-[#0F2942]">
                    {summaryReport.periodLabel}
                  </p>
                  <div className="inline-flex items-center gap-1 rounded-xl bg-[#F6FBFF] p-1 border border-[#0F2942]/8">
                    {([
                      { id: 'daily', label: 'يومي' },
                      { id: 'weekly', label: 'أسبوعي' },
                      { id: 'monthly', label: 'شهري' },
                      { id: 'yearly', label: 'سنوي' },
                    ] as const).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setReportPeriod(p.id)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                          reportPeriod === p.id
                            ? 'bg-white text-[#0D9488] shadow-sm'
                            : 'text-[#4A6580]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Report KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
                  <div className="rounded-2xl bg-[#F0F9FF] p-4">
                    <p className="text-[11px] font-bold text-[#0369A1]">إجمالي الحالات</p>
                    <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums mt-1">
                      {summaryReport.totalBookings}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F0FDF4] p-4">
                    <p className="text-[11px] font-bold text-[#15803D]">تم الكشف</p>
                    <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums mt-1">
                      {summaryReport.completedCount}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#E6F7F5] p-4">
                    <p className="text-[11px] font-bold text-[#0F766E]">انتظار + كشف</p>
                    <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums mt-1">
                      {summaryReport.waitingCount + summaryReport.inRoomCount}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FEF2F2] p-4">
                    <p className="text-[11px] font-bold text-[#B91C1C]">ملغي</p>
                    <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums mt-1">
                      {summaryReport.cancelledCount}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#ECFDF5] p-4">
                    <p className="text-[11px] font-bold text-[#047857]">دخل مؤكد / مكتمل</p>
                    <p className="font-display text-xl font-extrabold text-[#065F46] tabular-nums mt-1">
                      {summaryReport.paidRevenueEgp} ج.م
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FFFBEB] p-4">
                    <p className="text-[11px] font-bold text-[#B45309]">الإجمالي المتوقع</p>
                    <p className="font-display text-xl font-extrabold text-[#92400E] tabular-nums mt-1">
                      {summaryReport.expectedRevenueEgp} ج.م
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Payment Method Breakdown */}
                  <div className="rounded-2xl bg-[#FBFDFF] border border-[#0F2942]/10 p-5 space-y-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      توزيع طرق الدفع في هذه الفترة
                    </p>
                    {(['clinic', 'vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay'] as PaymentMethod[]).map((pm) => {
                      const info = summaryReport.byPaymentMethod[pm];
                      return (
                        <div
                          key={pm}
                          className="flex items-center justify-between rounded-xl bg-white border border-[#0F2942]/8 px-4 py-3 text-sm tabular-nums"
                        >
                          <span className="font-bold text-[#0F2942]">
                            {PAYMENT_METHOD_LABEL[pm]}
                          </span>
                          <span className="text-xs font-bold text-[#4A6580]">
                            {info.count} حالة ·{' '}
                            <strong className="text-[#0D9488]">{info.totalEgp} ج.م</strong>
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Top Services Bar Breakdown */}
                  <div className="rounded-2xl bg-[#FBFDFF] border border-[#0F2942]/10 p-5 space-y-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      أكثر الخدمات طلبًا
                    </p>
                    {summaryReport.topServices.length === 0 ? (
                      <p className="text-sm text-[#4A6580]">لا توجد حالات مسجلة في هذه الفترة.</p>
                    ) : (
                      <div className="space-y-3">
                        {summaryReport.topServices.map((srv) => {
                          const pct = Math.max(10, Math.round((srv.count / maxServiceCount) * 100));
                          return (
                            <div key={srv.serviceId} className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                                <span className="text-[#0F2942]">{srv.title}</span>
                                <span className="text-[#4A6580]">
                                  {srv.count} حالة · {srv.totalEgp} ج.م
                                </span>
                              </div>
                              <div className="h-2.5 w-full rounded-full bg-[#E6F7F5] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Pricing Visibility, Service Fees & Payment Accounts */}
            {tab === 'pricing' && (
              <div className="space-y-5">
                {/* Show/Hide Prices Switch */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/10 p-5">
                  <div className="flex items-start gap-3">
                    {settings.showPrices ? (
                      <Eye className="h-5 w-5 text-[#0D9488] mt-0.5 shrink-0" />
                    ) : (
                      <EyeOff className="h-5 w-5 text-[#64748B] mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="font-bold text-[#0F2942]">عرض أسعار الكشف للمرضى على الموقع</p>
                      <p className="text-xs text-[#4A6580] mt-0.5">
                        عند الإخفاء، تختفي الأسعار من قسم الخدمات ونافذة الحجز ورسالة الواتساب مع
                        بقائها ظاهرة لك في لوحة الطبيب.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, showPrices: !settings.showPrices })
                    }
                    className={`rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer ${
                      settings.showPrices
                        ? 'bg-[#0D9488] hover:bg-[#0F766E]'
                        : 'bg-[#64748B] hover:bg-[#475569]'
                    }`}
                  >
                    {settings.showPrices ? 'الأسعار ظاهرة للزوار' : 'الأسعار مخفية عن الزوار'}
                  </button>
                </div>

                {/* Per-Service Fee Editor */}
                <div className="rounded-2xl bg-white border border-[#0F2942]/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      تعديل أو رفع تسعيرة الخدمات (جنيه مصري)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRaiseAllFees(50)}
                        className="rounded-full bg-[#E6F7F5] px-3.5 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#CCFBF1] cursor-pointer"
                      >
                        رفع كل الأسعار +50 ج.م
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRaiseAllFees(-50)}
                        className="rounded-full bg-[#F1F5F9] px-3.5 py-1.5 text-xs font-bold text-[#4A6580] hover:bg-[#E2E8F0] cursor-pointer"
                      >
                        خفض الكل -50 ج.م
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SERVICES.map((srv) => {
                      const fee = getServiceFee(srv.id, settings);
                      return (
                        <div
                          key={srv.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#FBFDFF] border border-[#0F2942]/8 px-3.5 py-2.5"
                        >
                          <span className="text-xs sm:text-sm font-bold text-[#0F2942]">
                            {srv.title}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label="خفض السعر 10 جنيه"
                              onClick={() => handleFeeChange(srv.id, fee - 10)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0F2942]/12 bg-white text-[#4A6580] hover:border-[#0D9488] cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              step={10}
                              value={fee}
                              onChange={(e) =>
                                handleFeeChange(srv.id, Number(e.target.value) || 0)
                              }
                              className="w-16 rounded-lg border border-[#0F2942]/15 bg-white px-1.5 py-1 text-center text-sm font-bold tabular-nums focus:border-[#0D9488] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label="رفع السعر 10 جنيه"
                              onClick={() => handleFeeChange(srv.id, fee + 10)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0F2942]/12 bg-white text-[#0D9488] hover:border-[#0D9488] cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-xs text-[#4A6580] mr-0.5">ج.م</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Prepaid Payment Accounts */}
                <div className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/20 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-base font-bold text-[#0F2942]">
                        تفعيل الدفع المقدم الاختياري (فودافون كاش / إنستاباي)
                      </p>
                      <p className="text-xs text-[#4A6580] mt-0.5">
                        يتيح للعميل اختيار «الدفع في العيادة» أو «الدفع مقدمًا» مع رفع صورة إثبات
                        الدفع لتُسجل على الشيت.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          paymentEnabled: !settings.paymentEnabled,
                        })
                      }
                      className={`rounded-full px-5 py-2 text-xs font-bold text-white transition-colors cursor-pointer ${
                        settings.paymentEnabled
                          ? 'bg-[#16A34A] hover:bg-[#15803D]'
                          : 'bg-[#64748B] hover:bg-[#475569]'
                      }`}
                    >
                      {settings.paymentEnabled ? 'مفعّل' : 'متوقف'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        رقم محفظة فودافون كاش (عدّله برقمك الفعلي)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.vodafoneCashNumber}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            vodafoneCashNumber: e.target.value,
                          })
                        }
                        placeholder="0100 000 0000"
                        className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2.5 text-right text-sm font-bold tabular-nums focus:border-[#0D9488] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        رقم محفظة أورانج كاش
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.orangeCashNumber}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            orangeCashNumber: e.target.value,
                          })
                        }
                        placeholder="0120 000 0000"
                        className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2.5 text-right text-sm font-bold tabular-nums focus:border-[#0D9488] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        رقم محفظة اتصالات كاش
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.etisalatCashNumber}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            etisalatCashNumber: e.target.value,
                          })
                        }
                        placeholder="0110 000 0000"
                        className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2.5 text-right text-sm font-bold tabular-nums focus:border-[#0D9488] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        عنوان إنستاباي (InstaPay IPA)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.instapayHandle}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            instapayHandle: e.target.value,
                          })
                        }
                        placeholder="username@instapay"
                        className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2.5 text-right text-sm font-bold focus:border-[#0D9488] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Clinic Announcements */}
            {tab === 'updates' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateAnn}
                  className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/20 p-5 space-y-3"
                >
                  <p className="font-display text-base font-bold text-[#0F2942] flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-[#F97316]" />
                    <span>نشر تحديث جديد يظهر لجميع المرضى</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="عنوان التنبيه (مثال: تعديل مواعيد الغد)"
                      className="sm:col-span-2 rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                    />
                    <select
                      value={annCat}
                      onChange={(e) =>
                        setAnnCat(e.target.value as 'notice' | 'hours' | 'vaccine')
                      }
                      className="rounded-xl border border-[#0F2942]/15 bg-white px-3 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                    >
                      <option value="notice">تنبيه عام</option>
                      <option value="hours">مواعيد العمل</option>
                      <option value="vaccine">تطعيمات</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="اكتب نص التحديث القصير..."
                    className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-5 py-2 text-xs font-bold text-white hover:bg-[#EA580C] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>نشر التحديث الآن</span>
                  </button>
                </form>

                <div className="space-y-2.5">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-[#0F2942]/10 bg-[#FBFDFF] p-4"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#0F2942]">{ann.title}</p>
                        <p className="text-xs text-[#4A6580] mt-1">{ann.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAnnouncement(ann.id)}
                        aria-label="حذف التحديث"
                        className="rounded-lg p-2 text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 5: General Booking Settings */}
            {tab === 'settings' && (
              <div className="space-y-5 rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/10 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">حالة استقبال الحجوزات اليوم</p>
                    <p className="text-xs text-[#4A6580]">
                      يمكنك إيقاف الحجز مؤقتًا عند اكتمال العدد أو في الظروف الطارئة
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, bookingOpen: !settings.bookingOpen })
                    }
                    className={`rounded-full px-5 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer ${
                      settings.bookingOpen
                        ? 'bg-[#16A34A] hover:bg-[#15803D]'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    }`}
                  >
                    {settings.bookingOpen ? 'الحجز مفتوح حاليًا' : 'الحجز مغلق حاليًا'}
                  </button>
                </div>

                <div className="border-t border-[#0F2942]/8 pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">الحد الأقصى لحجوزات اليوم</p>
                    <p className="text-xs text-[#4A6580]">
                      يمنع النظام تسجيل حجوزات إضافية بعد الوصول لهذا العدد
                    </p>
                  </div>
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={settings.dailyCap}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        dailyCap: Math.max(5, Math.min(80, Number(e.target.value) || 25)),
                      })
                    }
                    className="w-24 rounded-xl border border-[#0F2942]/15 bg-white px-3 py-2 text-center font-bold tabular-nums focus:border-[#0D9488] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment Proof Receipt Preview Lightbox */}
      {previewProof && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="relative max-w-md w-full rounded-3xl bg-white p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="font-display text-lg font-bold text-[#0F2942]">
                إثبات دفع: {previewProof.childName}
              </p>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {previewProof.isExternal ? (
              <div className="rounded-2xl bg-[#F0F9FF] border border-[#0284C7]/20 p-5 text-center space-y-3">
                <p className="text-sm text-[#0F2942]">
                  تم حفظ صورة الإيصال على Google Drive ورابطها مسجّل داخل شيت «تسجيل الكشف».
                </p>
                <a
                  href={previewProof.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0284C7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0369A1]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>فتح صورة الإيصال</span>
                </a>
              </div>
            ) : (
              <img
                src={previewProof.url}
                alt={`إيصال دفع ${previewProof.childName}`}
                className="w-full max-h-[65vh] object-contain rounded-2xl border border-[#0F2942]/10 bg-[#F8FAFC]"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
