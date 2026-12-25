import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CalendarArrowUp,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileImage,
  KeyRound,
  Loader2,
  Lock,
  Megaphone,
  MessageCircle,
  Minus,
  Play,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  ARRIVAL_STATUS_LABEL,
  BOOKING_STATUS_LABEL,
  buildWhatsappUrl,
  computeClinicSummary,
  exportBookingsToCsv,
  formatTimeArabic,
  getDateEffectiveRules,
  getServiceDurationMinutes,
  getServiceFee,
  getTodayIso,
  getWorkingHoursForDate,
  IMPROVEMENT_STATUS_LABEL,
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
  PatientCodeRecord,
  PatientFeedback,
  PaymentMethod,
  PaymentStatus,
  QueueEntry,
} from '../types/clinic';

interface MovedItem {
  id: string;
  childName: string;
  parentName: string;
  phone: string;
  newDate: string;
  newTime: string;
}

interface ReceptionDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticate: (pin: string) => Promise<void>;
  onFollowupSaved: (
    sourceId: string,
    date: string,
    time: string,
    pin: string,
    options?: { allowOverride?: boolean; notes?: string }
  ) => Promise<void>;
  onMarkPresentByStaff: (id: string, pin: string) => Promise<void>;
  onGrantGrace: (id: string, minutes: number, pin: string) => Promise<void>;
  onTransferDay: (
    fromDate: string,
    toDate: string,
    compressDay: boolean,
    pin: string
  ) => Promise<{ movedCount: number; movedList: MovedItem[] }>;
  onReplyFeedback: (feedbackId: string, reply: string, pin: string) => Promise<void>;
  onToggleHonorReview: (
    feedbackId: string,
    showOnHonorBoard: boolean,
    pin: string
  ) => Promise<void>;
  onTogglePatientCode: (phone: string, blocked: boolean, pin: string) => Promise<void>;
  queue: QueueEntry[];
  allBookings: Booking[];
  settings: ClinicSettings;
  announcements: ClinicAnnouncement[];
  patientCodes: PatientCodeRecord[];
  feedbacks: PatientFeedback[];
  lastQueueNotice: string | null;
  onUpdateSettings: (next: ClinicSettings, pin: string) => Promise<void> | void;
  onCallNext: (pin: string) => Promise<void> | void;
  onMarkInRoom: (id: string, pin: string) => Promise<void> | void;
  onMarkCompleted: (id: string, pin: string) => Promise<void> | void;
  onUpdatePaymentStatus: (id: string, nextStatus: PaymentStatus, pin: string) => Promise<void> | void;
  onPostpone: (id: string, deltaMinutes: number, pin: string) => Promise<void> | void;
  onCancel: (id: string, pin: string) => Promise<void> | void;
  onAddAnnouncement: (ann: Omit<ClinicAnnouncement, 'id' | 'dateLabel'>, pin: string) => Promise<void> | void;
  onDeleteAnnouncement: (id: string, pin: string) => Promise<void> | void;
}

export function ReceptionDashboardModal({
  isOpen,
  onClose,
  onAuthenticate,
  onFollowupSaved,
  onMarkPresentByStaff,
  onGrantGrace,
  onTransferDay,
  onReplyFeedback,
  onToggleHonorReview,
  onTogglePatientCode,
  queue,
  allBookings,
  settings,
  announcements,
  patientCodes,
  feedbacks,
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
  const [sessionPin, setSessionPin] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [tab, setTab] = useState<
    'queue' | 'followups' | 'reports' | 'pricing' | 'updates' | 'settings'
  >('queue');

  // Followup scheduling state
  const [followSource, setFollowSource] = useState('');
  const [followDate, setFollowDate] = useState(getTodayIso());
  const [followTime, setFollowTime] = useState('18:00');
  const [followOverride, setFollowOverride] = useState(false);
  const [followNotes, setFollowNotes] = useState('');
  const [followBusy, setFollowBusy] = useState(false);
  const [followMessage, setFollowMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Day Transfer (Emergency Clinic Schedule Change)
  const [showTransferBox, setShowTransferBox] = useState(false);
  const [transferFromDate, setTransferFromDate] = useState(getTodayIso());
  const [transferToDate, setTransferToDate] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  });
  const [transferCompressPrompt, setTransferCompressPrompt] = useState<{
    fromCount: number;
    toCount: number;
    dailyCap: number;
    totalCombined: number;
  } | null>(null);
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [movedPatientsReport, setMovedPatientsReport] = useState<MovedItem[]>([]);

  // Grace period custom picker
  const [graceTargetId, setGraceTargetId] = useState<string | null>(null);
  const [graceMinutes, setGraceMinutes] = useState(5);

  // Doctor queue filters
  const [dateFilterMode, setDateFilterMode] = useState<'today' | 'all' | 'custom'>('all');
  const [customDate, setCustomDate] = useState(getTodayIso());
  const [searchQuery, setSearchQuery] = useState('');
  const [hideFinished, setHideFinished] = useState(false);

  // Reports period switcher
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('daily');

  // Secret Feedback Replies (Inbox selector)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [fbFilter, setFbFilter] = useState<'all' | 'unreplied' | 'replied' | 'worsened'>('all');
  const [fbSearch, setFbSearch] = useState('');
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(null);
  const [replyBusyId, setReplyBusyId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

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

  // Next 14 days capacity overview strip for the doctor
  const upcomingDaysOverview = useMemo(() => {
    const list: {
      iso: string;
      dayName: string;
      dateShort: string;
      totalCount: number;
      examCount: number;
      followupCount: number;
      cap: number;
      closed: boolean;
      compressed: boolean;
    }[] = [];
    const base = new Date();
    const daysCount = Math.min(21, Math.max(7, settings.maxAdvanceDays || 14));
    for (let i = 0; i < daysCount; i++) {
      const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
      const rules = getDateEffectiveRules(iso, settings);
      const onDay = allBookings.filter((b) => b.date === iso && b.status !== 'cancelled');
      const followupCount = onDay.filter((b) => b.visitType === 'followup').length;
      list.push({
        iso,
        dayName: dt.toLocaleDateString('ar-EG', { weekday: 'short' }),
        dateShort: `${dt.getDate()}/${dt.getMonth() + 1}`,
        totalCount: onDay.length,
        examCount: onDay.length - followupCount,
        followupCount,
        cap: rules.cap,
        closed: rules.closed,
        compressed: rules.compressed,
      });
    }
    return list;
  }, [allBookings, settings]);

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
        if (a.date !== b.date) return b.date.localeCompare(b.date);
        return b.bookedAt - a.bookedAt;
      });
  }, [allBookings, hideFinished, dateFilterMode, customDate, todayIso, searchQuery, queueById]);

  const summaryReport = useMemo(
    () => computeClinicSummary(allBookings, reportPeriod, settings),
    [allBookings, reportPeriod, settings]
  );

  if (!isOpen) return null;

  const notifyAction = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3500);
  };

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authBusy || !pinInput.trim()) return;
    setAuthBusy(true);
    setPinError(null);
    const entered = pinInput.trim();
    try {
      await onAuthenticate(entered);
      setSessionPin(entered);
      setUnlocked(true);
      setPinInput('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'الرمز السري غير صحيح.');
    } finally {
      setAuthBusy(false);
    }
  };

  const saveFollowup = async (e: FormEvent) => {
    e.preventDefault();
    if (followBusy || !followSource) return;
    setFollowBusy(true);
    setFollowMessage(null);
    try {
      await onFollowupSaved(followSource, followDate, followTime, sessionPin, {
        allowOverride: followOverride,
        notes: followNotes.trim(),
      });
      setFollowSource('');
      setFollowNotes('');
      setFollowMessage({
        ok: true,
        text: `تم حجز إعادة العرض يوم ${followDate} الساعة ${formatTimeArabic(followTime)} وخصمها من طاقة اليوم.`,
      });
    } catch (err) {
      setFollowMessage({
        ok: false,
        text: err instanceof Error ? err.message : 'تعذر حجز إعادة العرض.',
      });
    } finally {
      setFollowBusy(false);
    }
  };

  const handleTransferSubmit = async (compressDay: boolean) => {
    if (transferBusy) return;
    setTransferBusy(true);
    setTransferError(null);
    try {
      const res = await onTransferDay(transferFromDate, transferToDate, compressDay, sessionPin);
      setTransferCompressPrompt(null);
      setMovedPatientsReport(res.movedList || []);
      notifyAction(`تم نقل ${res.movedCount} حالة من ${transferFromDate} إلى ${transferToDate}.`);
    } catch (err) {
      const eObj = err as Error & {
        code?: string;
        meta?: { fromCount?: number; toCount?: number; dailyCap?: number; totalCombined?: number };
      };
      if (eObj.code === 'NEEDS_COMPRESSION' && eObj.meta) {
        setTransferCompressPrompt({
          fromCount: eObj.meta.fromCount || 0,
          toCount: eObj.meta.toCount || 0,
          dailyCap: eObj.meta.dailyCap || settings.dailyCap,
          totalCombined: eObj.meta.totalCombined || 0,
        });
      } else {
        setTransferError(eObj.message || 'تعذر نقل اليوم.');
      }
    } finally {
      setTransferBusy(false);
    }
  };

  const handleCreateAnn = async (e: FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await onAddAnnouncement(
      {
        title: annTitle.trim(),
        body: annBody.trim(),
        category: annCat,
      },
      sessionPin
    );
    setAnnTitle('');
    setAnnBody('');
    notifyAction('تم نشر التحديث ومزامنته مع كل الهواتف.');
  };

  const handleFeeChange = (serviceId: string, nextVal: number) => {
    const val = Math.max(0, Math.min(50000, Math.round(nextVal)));
    onUpdateSettings(
      {
        ...settings,
        serviceFees: {
          ...settings.serviceFees,
          [serviceId]: val,
        },
      },
      sessionPin
    );
  };

  const handleRaiseAllFees = (delta: number) => {
    const nextFees: Record<string, number> = { ...settings.serviceFees };
    SERVICES.forEach((srv) => {
      nextFees[srv.id] = Math.max(0, Math.min(50000, getServiceFee(srv.id, settings) + delta));
    });
    onUpdateSettings({ ...settings, serviceFees: nextFees }, sessionPin);
  };

  const todayRules = getDateEffectiveRules(todayIso, settings);
  const todayAllCount = allBookings.filter(
    (b) => b.date === todayIso && b.status !== 'cancelled'
  ).length;
  const completedCount = allBookings.filter((b) => b.status === 'completed').length;
  const cancelledCount = allBookings.filter((b) => b.status === 'cancelled').length;
  const presentInClinicCount = queue.filter((q) => q.arrivalStatus === 'present').length;
  const paidTotalEgp = allBookings
    .filter((b) => b.status !== 'cancelled' && b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + (b.feeEgp ?? getServiceFee(b.serviceId, settings)), 0);
  const inRoomEntry = queue.find((q) => q.status === 'in_room');
  const waitingOutside = queue.filter((q) => q.status !== 'in_room');
  const totalEstMinutesRemaining = waitingOutside.reduce(
    (sum, item) => sum + getServiceDurationMinutes(item.serviceId, item.visitType, settings),
    0
  );
  const maxServiceCount = Math.max(1, ...summaryReport.topServices.map((s) => s.count));
  const followDaySlots = getWorkingHoursForDate(followDate).slots;
  const followDayCount = allBookings.filter(
    (b) => b.date === followDate && b.status !== 'cancelled'
  ).length;
  const followDayRules = getDateEffectiveRules(followDate, settings);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/55 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="واجهة الطبيب ولوحة تحكم الاستقبال"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[93vh] overflow-y-auto rounded-[2rem] bg-white shadow-2xl border border-[#0F2942]/10 animate-soft-pop">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#0F2942]/8 bg-white/95 backdrop-blur-sm px-5 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2942] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F2942]">
                واجهة الطبيب والاستقبال · د. رضوان
              </h2>
              <p className="text-xs text-[#4A6580]">
                مزامنة لحظية، تقويم الأيام، إعادة العرض، إدارة المهلة، والمتابعات السرية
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
              أدخل رمز الدخول الخاص بالطبيب والاستقبال
            </p>
            <p className="mt-1 text-xs text-[#4A6580]">
              يتم التحقق من الرمز بأمان عبر السيرفر دون كشفه في الواجهة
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
              disabled={authBusy}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0F766E] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>دخول لواجهة الطبيب</span>
            </button>
          </form>
        ) : (
          <div className="p-4 sm:p-7 space-y-5">
            {lastQueueNotice && (
              <div className="rounded-2xl bg-[#E6F7F5] border border-[#0D9488]/30 px-4 py-3 text-xs sm:text-sm font-bold text-[#0F766E]">
                {lastQueueNotice}
              </div>
            )}
            {actionToast && (
              <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/30 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#15803D]">
                {actionToast}
              </div>
            )}

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
              <div className="rounded-2xl bg-[#F0F9FF] p-3.5">
                <p className="text-[11px] font-bold text-[#0369A1]">حجوزات اليوم (كشف وإعادة)</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {todayAllCount} / {todayRules.cap}
                </p>
              </div>
              <div className="rounded-2xl bg-[#DCFCE7] p-3.5">
                <p className="text-[11px] font-bold text-[#15803D]">حاضر بالعيادة الآن</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {presentInClinicCount}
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
                <p className="text-[11px] font-bold text-[#B45309]">متابعات سرية</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {feedbacks.length}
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
                  className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'queue' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  حركة العيادة ({allBookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('followups')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'followups' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>المتابعات والأكواد ({feedbacks.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('reports')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'reports' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>التقارير</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('pricing')}
                  className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'pricing' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  الأسعار والدفع
                </button>
                <button
                  type="button"
                  onClick={() => setTab('updates')}
                  className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'updates' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  التحديثات
                </button>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#0D9488]/30 bg-[#F0FDFA] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#0F766E] hover:bg-[#CCFBF1] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Excel</span>
                </button>
                {tab === 'queue' && queue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onCallNext(sessionPin)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#0F766E] cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>استدعاء التالي وشطب السابق</span>
                  </button>
                )}
              </div>
            </div>

            {/* ======================================================= */}
            {/* Tab 1: Clinic Movement, Calendar, Followup & Transfer   */}
            {/* ======================================================= */}
            {tab === 'queue' && (
              <div className="space-y-4">
                {/* Summary Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0F2942] px-5 py-3.5 text-white text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="font-bold text-[#99F6E4]">الموقف المباشر:</span>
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTransferBox((p) => !p)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] cursor-pointer"
                    >
                      <CalendarArrowUp className="h-3.5 w-3.5" />
                      <span>نقل يوم كامل (ظرف طارئ)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHideFinished((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        hideFinished
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {hideFinished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span>{hideFinished ? 'إظهار المنتهين' : 'إخفاء المنتهين'}</span>
                    </button>
                  </div>
                </div>

                {/* Upcoming Days Calendar Overview Strip */}
                <div className="rounded-2xl border border-[#0F2942]/10 bg-[#FBFDFF] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-sm font-extrabold text-[#0F2942] flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#0D9488]" />
                      <span>نظرة سريعة على الحجوزات القادمة (اضغط على أي يوم لفلترته أو اختياره)</span>
                    </p>
                    <span className="text-[11px] font-bold text-[#4A6580]">
                      المفتوح للمرضى: {settings.maxAdvanceDays} يوم لقدام
                    </span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {upcomingDaysOverview.map((d) => {
                      const active = dateFilterMode === 'custom' && customDate === d.iso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => {
                            setCustomDate(d.iso);
                            setDateFilterMode('custom');
                            setFollowDate(d.iso);
                          }}
                          className={`min-w-[96px] shrink-0 rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                            d.closed
                              ? 'border-[#DC2626]/20 bg-[#FEF2F2]/60 text-[#991B1B]'
                              : active
                              ? 'border-[#0D9488] bg-[#E6F7F5] shadow-sm'
                              : d.compressed
                              ? 'border-[#F59E0B] bg-[#FFFBEB]'
                              : 'border-[#0F2942]/10 bg-white hover:border-[#0D9488]'
                          }`}
                        >
                          <p className="text-[11px] font-bold">
                            {d.dayName} {d.dateShort}
                          </p>
                          <p className="mt-1 font-display text-sm font-extrabold tabular-nums">
                            {d.closed ? 'مغلق' : `${d.totalCount} / ${d.cap}`}
                          </p>
                          {d.followupCount > 0 && (
                            <p className="text-[10px] font-bold text-[#B45309]">
                              منهم {d.followupCount} إعادة
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Emergency Day Transfer Tool */}
                {showTransferBox && (
                  <div className="rounded-2xl border-2 border-[#F97316]/35 bg-[#FFF9F2] p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-extrabold text-[#0F2942]">
                        نقل جميع حجوزات يوم لليوم البديل (ميزة الظرف الطارئ)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowTransferBox(false)}
                        className="text-xs font-bold text-[#4A6580] cursor-pointer"
                      >
                        إغلاق
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block text-xs font-bold text-[#0F2942] mb-1">
                          من يوم (اليوم الملغي)
                        </label>
                        <input
                          type="date"
                          value={transferFromDate}
                          onChange={(e) => {
                            setTransferFromDate(e.target.value);
                            setTransferCompressPrompt(null);
                          }}
                          className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3 py-2 text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#0F2942] mb-1">
                          إلى يوم (اليوم البديل)
                        </label>
                        <input
                          type="date"
                          value={transferToDate}
                          onChange={(e) => {
                            setTransferToDate(e.target.value);
                            setTransferCompressPrompt(null);
                          }}
                          className="w-full rounded-xl border border-[#0F2942]/15 bg-white px-3 py-2 text-xs tabular-nums"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={transferBusy}
                        onClick={() => handleTransferSubmit(false)}
                        className="rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-60 cursor-pointer"
                      >
                        {transferBusy ? 'جاري النقل...' : 'نقل الحجوزات الآن'}
                      </button>
                    </div>

                    {transferError && (
                      <p className="text-xs font-bold text-[#DC2626]">{transferError}</p>
                    )}

                    {transferCompressPrompt && (
                      <div className="rounded-xl bg-white border-2 border-[#DC2626]/35 p-4 space-y-2.5">
                        <p className="text-xs sm:text-sm font-bold text-[#991B1B]">
                          تنبيه ضغط اليوم: يوم المصدر فيه ({transferCompressPrompt.fromCount}) حالة، ويوم الوجهة فيه ({transferCompressPrompt.toCount}) حالة — الإجمالي سيكون{' '}
                          <strong>{transferCompressPrompt.totalCombined}</strong> حالة (أكبر من الحد اليومي {transferCompressPrompt.dailyCap}). هل تريد ضغط هذا اليوم؟
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={transferBusy}
                            onClick={() => handleTransferSubmit(true)}
                            className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                          >
                            نعم، اضغط اليوم وانقل ({transferCompressPrompt.totalCombined} حالة)
                          </button>
                          <button
                            type="button"
                            onClick={() => setTransferCompressPrompt(null)}
                            className="rounded-xl bg-[#F1F5F9] px-4 py-2 text-xs font-bold text-[#4A6580] cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    )}

                    {movedPatientsReport.length > 0 && (
                      <div className="rounded-xl bg-white border border-[#16A34A]/30 p-4 space-y-2.5">
                        <p className="text-xs font-extrabold text-[#15803D]">
                          قائمة المرضى المنقولين ({movedPatientsReport.length}) — ابعت لكل واحد إشعار واتساب لتأكيد اليوم الجديد أو اختيار ميعاد تاني:
                        </p>
                        <div className="max-h-48 overflow-y-auto divide-y divide-[#0F2942]/8">
                          {movedPatientsReport.map((mp) => {
                            const msg = `مرحباً ${mp.parentName}، نعتذر لحضرتك لظرف طارئ لدى د. رضوان؛ تم نقل كشف الطفل ${mp.childName} إلى يوم ${mp.newDate} الساعة ${formatTimeArabic(mp.newTime)}. برجاء الدخول على تطبيق العيادة برقم هاتفك للضغط على "نعم مناسب" أو اختيار موعد آخر يناسبك.`;
                            return (
                              <div key={mp.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                                <span>
                                  <strong>{mp.childName}</strong> ({mp.phone}) ⬅️ {mp.newDate} ·{' '}
                                  {formatTimeArabic(mp.newTime)}
                                </span>
                                <a
                                  href={buildWhatsappUrl(mp.phone, msg)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white"
                                >
                                  واتساب
                                </a>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Doctor Follow-up Scheduling Box */}
                <form
                  onSubmit={saveFollowup}
                  className="rounded-2xl border border-[#F59E0B]/35 bg-[#FFFBEB]/65 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0F2942]">
                      تحديد موعد «إعادة عرض» من الطبيب (يُخصم من طاقة اليوم المختار)
                    </h3>
                    <span className="text-xs font-bold text-[#B45309] tabular-nums">
                      حجوزات {followDate}: {followDayCount} / {followDayRules.cap}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <select
                      required
                      value={followSource}
                      onChange={(e) => setFollowSource(e.target.value)}
                      className="rounded-xl border border-[#0F2942]/15 bg-white p-2.5 text-xs font-bold"
                    >
                      <option value="">اختر الطفل / الحالة</option>
                      {allBookings
                        .filter((b) => b.status !== 'cancelled')
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.childName} — {b.date} ({b.status === 'in_room' ? 'داخل الكشف الآن' : BOOKING_STATUS_LABEL[b.status]})
                          </option>
                        ))}
                    </select>
                    <input
                      aria-label="تاريخ الإعادة"
                      type="date"
                      required
                      min={getTodayIso()}
                      value={followDate}
                      onChange={(e) => setFollowDate(e.target.value)}
                      className="rounded-xl border border-[#0F2942]/15 bg-white p-2.5 text-xs tabular-nums"
                    />
                    <select
                      aria-label="ساعة الإعادة"
                      value={followTime}
                      onChange={(e) => setFollowTime(e.target.value)}
                      className="rounded-xl border border-[#0F2942]/15 bg-white p-2.5 text-xs tabular-nums"
                    >
                      {(followDaySlots.length > 0 ? followDaySlots : ['18:00']).map((t) => (
                        <option key={t} value={t}>
                          {formatTimeArabic(t)}
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={followBusy || !followSource}
                      className="rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                    >
                      {followBusy ? 'جاري التسجيل...' : 'تأكيد إعادة العرض'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#92400E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={followOverride}
                        onChange={(e) => setFollowOverride(e.target.checked)}
                        className="rounded"
                      />
                      <span>تجاوز الطبيب (السماح بالمتابعة العاجلة بعد 3 أيام حتى لو اليوم مكتمل أو مغلق)</span>
                    </label>
                    <input
                      type="text"
                      value={followNotes}
                      onChange={(e) => setFollowNotes(e.target.value)}
                      placeholder="سبب الإعادة (مثال: متابعة الحرارة بعد 3 أيام)"
                      className="flex-1 min-w-[200px] rounded-xl border border-[#0F2942]/12 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  {followMessage && (
                    <p
                      role="status"
                      className={`text-xs font-bold ${
                        followMessage.ok ? 'text-[#15803D]' : 'text-[#DC2626]'
                      }`}
                    >
                      {followMessage.text}
                    </p>
                  )}
                </form>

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

                {/* Bookings List */}
                {filteredBookings.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#4A6580]">
                    لا توجد حجوزات مطابقة للفلاتر الحالية.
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
                      const arrival = item.arrivalStatus || 'waiting';
                      const hasGrace = Boolean(item.graceUntil && item.graceUntil > Date.now());
                      const graceExpired = Boolean(item.graceUntil && item.graceUntil <= Date.now());

                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                            isInside
                              ? 'bg-[#E6F7F5] border-[#0D9488]/45 shadow-sm'
                              : isCompleted
                              ? 'bg-[#F1F5F9] border-[#0F2942]/8 opacity-75'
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
                                {item.visitType === 'followup' && (
                                  <span className="rounded-md bg-[#FEF3C7] border border-[#F59E0B]/40 px-2 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                                    (إعادة عرض)
                                  </span>
                                )}
                                <span className="text-xs text-[#4A6580]">({item.childAge})</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                    arrival === 'present'
                                      ? 'bg-[#DCFCE7] text-[#15803D]'
                                      : arrival === 'arrived_after_grace'
                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                      : arrival === 'skipped'
                                      ? 'bg-[#F1F5F9] text-[#475569]'
                                      : 'bg-[#F0F9FF] text-[#0369A1]'
                                  }`}
                                >
                                  {ARRIVAL_STATUS_LABEL[arrival]}
                                </span>
                                {hasGrace && (
                                  <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-extrabold text-[#B91C1C]">
                                    مهلة {item.graceMinutes} د جارية
                                  </span>
                                )}
                                {graceExpired && arrival === 'waiting' && (
                                  <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                    تأخر عن المهلة
                                  </span>
                                )}
                                <span className="text-[11px] font-bold" style={{ color: pMeta.textColor }}>
                                  · {pMeta.label}
                                </span>
                                <span className="text-[11px] font-bold text-[#0F2942]/75">
                                  · {BOOKING_STATUS_LABEL[item.status]}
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
                                    </strong>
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
                                <span>الإيصال</span>
                              </button>
                            )}
                            {!isClosedRow && payStatus !== 'paid' && (
                              <button
                                type="button"
                                onClick={() => onUpdatePaymentStatus(item.id, 'paid', sessionPin)}
                                className="inline-flex items-center gap-1 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] px-2.5 py-1.5 text-xs font-bold text-[#15803D] cursor-pointer"
                              >
                                <Wallet className="h-3.5 w-3.5" />
                                <span>تأكيد الدفع</span>
                              </button>
                            )}
                            {!isClosedRow && arrival === 'waiting' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onMarkPresentByStaff(item.id, sessionPin)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-[#ECFDF5] border border-[#16A34A]/30 px-2.5 py-1.5 text-xs font-bold text-[#15803D] cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>حاضر</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGraceTargetId(graceTargetId === item.id ? null : item.id)
                                  }
                                  className="inline-flex items-center gap-1 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 px-2.5 py-1.5 text-xs font-bold text-[#B91C1C] cursor-pointer"
                                >
                                  <Clock className="h-3.5 w-3.5" />
                                  <span>منح مهلة</span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setFollowSource(item.id);
                                notifyAction(`تم اختيار ${item.childName} في نموذج إعادة العرض بالأعلى.`);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/35 px-2.5 py-1.5 text-xs font-bold text-[#B45309] cursor-pointer"
                            >
                              <Calendar className="h-3.5 w-3.5" />
                              <span>تحديد إعادة</span>
                            </button>
                            <a
                              href={buildWhatsappUrl(
                                item.phone,
                                qEntry && !isInside
                                  ? `مرحباً ${item.parentName}، تنبيه من عيادة د. رضوان بخصوص كشف الطفل ${item.childName}: ${qEntry.turnAlertLabel} — الوقت المتوقع المحدّث الآن ${formatTimeArabic(qEntry.estimatedEnterTime)}.`
                                  : `مرحباً ${item.parentName}، بخصوص كشف الطفل ${item.childName} يوم ${item.date} في عيادة د. رضوان.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-[#EAF8EE] px-2.5 py-1.5 text-xs font-bold text-[#15803D]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>واتساب</span>
                            </a>
                            {!isClosedRow && !isInside && (
                              <button
                                type="button"
                                onClick={() => onMarkInRoom(item.id, sessionPin)}
                                className="inline-flex items-center gap-1 rounded-xl bg-[#0D9488] px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>دخول الكشف</span>
                              </button>
                            )}
                            {!isClosedRow && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onMarkCompleted(item.id, sessionPin)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>تم</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onPostpone(item.id, 30, sessionPin)}
                                  className="rounded-xl bg-white border border-[#0F2942]/12 px-2.5 py-1.5 text-xs font-bold text-[#0F2942] cursor-pointer"
                                >
                                  +30 د
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCancel(item.id, sessionPin)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#DC2626]/25 px-2.5 py-1.5 text-xs font-bold text-[#DC2626] cursor-pointer"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>إلغاء</span>
                                </button>
                              </>
                            )}
                          </div>

                          {/* Grace Minutes Inline Picker */}
                          {graceTargetId === item.id && (
                            <div className="w-full lg:col-span-full mt-2 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 p-3 flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[#991B1B]">حدد مدة المهلة:</span>
                              {[5, 10, 15].map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={async () => {
                                    await onGrantGrace(item.id, m, sessionPin);
                                    setGraceTargetId(null);
                                    notifyAction(`تم منح مهلة ${m} دقائق لـ ${item.childName}.`);
                                  }}
                                  className="rounded-lg bg-white border border-[#DC2626]/30 px-3 py-1.5 font-bold text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                                >
                                  {m} دقائق
                                </button>
                              ))}
                              <input
                                type="number"
                                min={1}
                                max={60}
                                value={graceMinutes}
                                onChange={(e) => setGraceMinutes(Number(e.target.value) || 5)}
                                className="w-16 rounded-lg border px-2 py-1 text-center font-bold"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  await onGrantGrace(item.id, graceMinutes, sessionPin);
                                  setGraceTargetId(null);
                                  notifyAction(`تم منح مهلة ${graceMinutes} دقيقة لـ ${item.childName}.`);
                                }}
                                className="rounded-lg bg-[#DC2626] px-3 py-1.5 font-bold text-white cursor-pointer"
                              >
                                تأكيد المدة
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ======================================================= */}
            {/* Tab 2: Secret Follow-ups, Private Reviews & Patient PINs */}
            {/* ======================================================= */}
            {tab === 'followups' && (
              <div className="space-y-6">
                {/* Patient Secret Codes Management */}
                <div className="rounded-2xl border border-[#0F2942]/10 bg-[#F6FBFF] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-extrabold text-[#0F2942] flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#0D9488]" />
                      <span>أكواد سرية المرضى ({patientCodes.length})</span>
                    </h3>
                    <span className="text-xs text-[#4A6580]">
                      مدة الصلاحية الحالية: {settings.codeExpiryDays} يوم · يمكنك إيقاف كود أي رقم عند الإزعاج
                    </span>
                  </div>
                  {patientCodes.length === 0 ? (
                    <p className="text-xs text-[#4A6580]">
                      تُنشأ الأكواد السرية تلقائيًا لكل رقم هاتف عند تسجيل أول حجز على Google Sheets.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {patientCodes.map((pc) => (
                        <div
                          key={pc.phone}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                            pc.blocked
                              ? 'bg-[#FEF2F2] border-[#DC2626]/25'
                              : 'bg-white border-[#0F2942]/10'
                          }`}
                        >
                          <div>
                            <p className="font-bold text-[#0F2942] tabular-nums">{pc.phone}</p>
                            <p className="text-[11px] text-[#4A6580] tabular-nums">
                              الكود: <strong className="text-[#0D9488]">{pc.code}</strong> ·{' '}
                              {pc.blocked ? 'موقوف' : pc.expired ? 'منتهي' : 'نشط'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={buildWhatsappUrl(
                                pc.phone,
                                `مرحباً من عيادة د. رضوان، كودك السري الشخصي للدخول على المتابعة السرية هو: ${pc.code}`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg bg-[#EAF8EE] px-2 py-1 font-bold text-[#15803D]"
                            >
                              واتساب
                            </a>
                            <button
                              type="button"
                              onClick={() => onTogglePatientCode(pc.phone, !pc.blocked, sessionPin)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                                pc.blocked
                                  ? 'bg-[#16A34A] text-white'
                                  : 'bg-[#FEE2E2] text-[#B91C1C]'
                              }`}
                            >
                              <ShieldAlert className="h-3 w-3" />
                              <span>{pc.blocked ? 'تفعيل الكود' : 'أوقف الكود'}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Incoming Follow-ups & Reviews — Selectable Inbox */}
                {(() => {
                  const q = fbSearch.trim().toLowerCase();
                  const filteredFeedbacks = feedbacks.filter((fb) => {
                    const hasReply = Boolean(fb.doctorReply && fb.doctorReply.trim());
                    if (fbFilter === 'unreplied' && hasReply) return false;
                    if (fbFilter === 'replied' && !hasReply) return false;
                    if (fbFilter === 'worsened' && fb.improvementStatus !== 'worsened') return false;
                    if (q) {
                      const hay = `${fb.childName} ${fb.parentName} ${fb.phone} ${fb.followupNote || ''} ${fb.reviewComment || ''}`.toLowerCase();
                      if (!hay.includes(q)) return false;
                    }
                    return true;
                  });
                  const unrepliedCount = feedbacks.filter((f) => !(f.doctorReply || '').trim()).length;
                  const activeFb =
                    filteredFeedbacks.find((f) => f.id === selectedFeedbackId) ||
                    filteredFeedbacks[0] ||
                    null;

                  return (
                    <div className="space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-extrabold text-[#0F2942]">
                            متابعات المرضى السرية وآرائهم ({feedbacks.length})
                          </h3>
                          <p className="text-[11px] text-[#4A6580]">
                            اختر اسم المريض أو الرسالة من القائمة لعرض التفاصيل وإرسال رد مخصص لصاحب الرقم فقط.
                          </p>
                        </div>

                        <div className="relative w-full md:w-64">
                          <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
                          <input
                            type="text"
                            value={fbSearch}
                            onChange={(e) => setFbSearch(e.target.value)}
                            placeholder="ابحث بالاسم أو الهاتف..."
                            className="w-full rounded-xl border border-[#0F2942]/15 bg-white pr-9 pl-3 py-2 text-xs text-[#0F2942] focus:border-[#0D9488] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Filter Tabs */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'all', label: `الكل (${feedbacks.length})` },
                            { id: 'unreplied', label: `بانتظار رد (${unrepliedCount})` },
                            { id: 'replied', label: `تم الرد (${feedbacks.length - unrepliedCount})` },
                            { id: 'worsened', label: 'حالات تستدعي انتباه' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFbFilter(opt.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                              fbFilter === opt.id
                                ? 'bg-[#0D9488] text-white'
                                : 'bg-[#F6FBFF] text-[#4A6580] hover:text-[#0F2942] border border-[#0F2942]/10'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {feedbacks.length === 0 ? (
                        <p className="py-10 text-center text-sm text-[#4A6580] rounded-2xl border border-dashed border-[#0F2942]/15">
                          لم يرسل أولياء الأمور متابعات أو تقييمات سرية بعد.
                        </p>
                      ) : filteredFeedbacks.length === 0 ? (
                        <p className="py-8 text-center text-sm text-[#4A6580] rounded-2xl border border-dashed border-[#0F2942]/15">
                          لا توجد رسائل مطابقة للبحث أو التصفية الحالية.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          {/* Sender List (Master) */}
                          <div className="lg:col-span-5 space-y-2 max-h-[460px] overflow-y-auto pl-1">
                            {filteredFeedbacks.map((fb) => {
                              const isSelected = activeFb?.id === fb.id;
                              const hasReply = Boolean(fb.doctorReply && fb.doctorReply.trim());
                              const snippet =
                                fb.followupNote || fb.reviewComment || 'مرفق متابعة من ولي الأمر';
                              return (
                                <button
                                  key={fb.id}
                                  type="button"
                                  onClick={() => setSelectedFeedbackId(fb.id)}
                                  className={`w-full rounded-2xl border p-3.5 text-right transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-[#0D9488] bg-[#E6F7F5]/75 shadow-sm'
                                      : 'border-[#0F2942]/10 bg-white hover:border-[#0D9488]/40 hover:bg-[#F6FBFF]/60'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="font-bold text-sm text-[#0F2942] truncate">
                                        {fb.childName}
                                      </p>
                                      <p className="text-[11px] text-[#4A6580] truncate tabular-nums">
                                        {fb.parentName} · {fb.phone}
                                      </p>
                                    </div>
                                    <span
                                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        hasReply
                                          ? 'bg-[#DCFCE7] text-[#15803D]'
                                          : 'bg-[#FFF1E8] text-[#EA580C]'
                                      }`}
                                    >
                                      {hasReply ? 'تم الرد' : 'بانتظار رد'}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-xs text-[#35516B] line-clamp-2">
                                    {snippet}
                                  </p>
                                </button>
                              );
                            })}
                          </div>

                          {/* Selected Message Detail & Reply Composer (Detail) */}
                          {activeFb && (
                            <div className="lg:col-span-7 rounded-2xl border border-[#0D9488]/25 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
                              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#0F2942]/8">
                                <div>
                                  <p className="font-display text-lg font-extrabold text-[#0F2942]">
                                    {activeFb.childName}
                                  </p>
                                  <p className="text-xs text-[#4A6580] tabular-nums">
                                    ولي الأمر: {activeFb.parentName} · {activeFb.phone} ·{' '}
                                    {activeFb.serviceTitle}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {activeFb.improvementStatus && (
                                    <span
                                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                                        activeFb.improvementStatus === 'improved'
                                          ? 'bg-[#DCFCE7] text-[#15803D]'
                                          : activeFb.improvementStatus === 'worsened'
                                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                          : 'bg-[#FEF3C7] text-[#B45309]'
                                      }`}
                                    >
                                      {IMPROVEMENT_STATUS_LABEL[activeFb.improvementStatus]}
                                    </span>
                                  )}
                                  {activeFb.reviewComment && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onToggleHonorReview(
                                          activeFb.id,
                                          !activeFb.showOnHonorBoard,
                                          sessionPin
                                        )
                                      }
                                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                                        activeFb.showOnHonorBoard
                                          ? 'bg-[#F97316] text-white'
                                          : 'bg-[#FFF1E8] text-[#EA580C] border border-[#F97316]/30'
                                      }`}
                                    >
                                      <Award className="h-3.5 w-3.5" />
                                      <span>
                                        {activeFb.showOnHonorBoard
                                          ? 'معروض في لوحة الشرف'
                                          : 'نشر في لوحة الشرف'}
                                      </span>
                                    </button>
                                  )}
                                  {(() => {
                                    const pc = patientCodes.find((c) => c.phone === activeFb.phone);
                                    const isBlocked = Boolean(pc?.blocked);
                                    return (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onTogglePatientCode(
                                            activeFb.phone,
                                            !isBlocked,
                                            sessionPin
                                          )
                                        }
                                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                                          isBlocked
                                            ? 'bg-[#16A34A] text-white'
                                            : 'bg-[#FEE2E2] text-[#B91C1C] border border-[#DC2626]/20'
                                        }`}
                                      >
                                        <ShieldAlert className="h-3.5 w-3.5" />
                                        <span>{isBlocked ? 'تفعيل الكود' : 'أوقف الكود'}</span>
                                      </button>
                                    );
                                  })()}
                                </div>
                              </div>

                              {activeFb.followupNote && (
                                <div className="rounded-xl bg-[#F6FBFF] border border-[#0F2942]/8 p-3.5 text-sm leading-relaxed text-[#0F2942]">
                                  <p className="text-[11px] font-bold text-[#0D9488] mb-1">
                                    رسالة متابعة الحالة
                                  </p>
                                  {activeFb.followupNote}
                                </div>
                              )}

                              {activeFb.reviewComment && (
                                <div className="rounded-xl bg-[#FFF9F2] border border-[#F59E0B]/20 p-3.5 text-sm leading-relaxed text-[#35516B]">
                                  <p className="text-[11px] font-bold text-[#EA580C] mb-1">
                                    رأي ولي الأمر ({activeFb.rating || 5} نجوم)
                                  </p>
                                  {activeFb.reviewComment}
                                </div>
                              )}

                              {(activeFb.photoUrl || activeFb.audioUrl) && (
                                <div className="flex flex-wrap gap-3 text-xs">
                                  {activeFb.photoUrl && (
                                    <a
                                      href={activeFb.photoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 font-bold text-[#0284C7] underline"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                      <span>عرض الصورة المرفقة على Drive</span>
                                    </a>
                                  )}
                                  {activeFb.audioUrl && (
                                    <a
                                      href={activeFb.audioUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 font-bold text-[#EA580C] underline"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                      <span>سماع التسجيل الصوتي على Drive</span>
                                    </a>
                                  )}
                                </div>
                              )}

                              {activeFb.doctorReply && (
                                <div className="rounded-xl bg-[#ECFDF5] border border-[#059669]/20 p-3 text-xs text-[#065F46]">
                                  <strong>ردك المحفوظ حاليًا: </strong>
                                  {activeFb.doctorReply}
                                </div>
                              )}

                              {/* Reply Composer */}
                              <div className="space-y-2.5 pt-2 border-t border-[#0F2942]/8">
                                <label className="block text-xs font-bold text-[#0F2942]">
                                  الرد الخاص على {activeFb.parentName} (طفل: {activeFb.childName})
                                </label>
                                <textarea
                                  rows={3}
                                  value={replyDrafts[activeFb.id] ?? activeFb.doctorReply ?? ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [activeFb.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="اكتب ردًا سريًا يظهر لصاحب هذا التليفون فقط بالكود السري..."
                                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#FBFDFF] px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <a
                                    href={buildWhatsappUrl(
                                      activeFb.phone,
                                      `مرحبًا ${activeFb.parentName}، بخصوص متابعة الطفل ${activeFb.childName} في عيادة د. رضوان:\n${(replyDrafts[activeFb.id] ?? activeFb.doctorReply ?? '').trim()}`
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#EAF8EE] px-4 py-2 text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7] transition-colors"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    <span>إرسال الرد عبر واتساب</span>
                                  </a>

                                  <button
                                    type="button"
                                    disabled={replyBusyId === activeFb.id}
                                    onClick={async () => {
                                      const txt = (
                                        replyDrafts[activeFb.id] ??
                                        activeFb.doctorReply ??
                                        ''
                                      ).trim();
                                      if (!txt) return;
                                      setReplyBusyId(activeFb.id);
                                      try {
                                        await onReplyFeedback(activeFb.id, txt, sessionPin);
                                        notifyAction(
                                          `تم حفظ الرد السري لـ ${activeFb.parentName} (${activeFb.childName}) بنجاح.`
                                        );
                                      } finally {
                                        setReplyBusyId(null);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
                                  >
                                    {replyBusyId === activeFb.id && (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    )}
                                    <span>حفظ الرد السري لهذا المريض</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Tab 3: Reports */}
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
                  <div className="rounded-2xl bg-[#FBFDFF] border border-[#0F2942]/10 p-5 space-y-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      توزيع طرق الدفع في هذه الفترة
                    </p>
                    {(
                      ['clinic', 'vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay'] as PaymentMethod[]
                    ).map((pm) => {
                      const info = summaryReport.byPaymentMethod[pm];
                      return (
                        <div
                          key={pm}
                          className="flex items-center justify-between rounded-xl bg-white border border-[#0F2942]/8 px-4 py-3 text-sm tabular-nums"
                        >
                          <span className="font-bold text-[#0F2942]">{PAYMENT_METHOD_LABEL[pm]}</span>
                          <span className="text-xs font-bold text-[#4A6580]">
                            {info.count} حالة ·{' '}
                            <strong className="text-[#0D9488]">{info.totalEgp} ج.م</strong>
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-[#FBFDFF] border border-[#0F2942]/10 p-5 space-y-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">أكثر الخدمات طلبًا</p>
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

            {/* Tab 4: Pricing & Payment Accounts */}
            {tab === 'pricing' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/10 p-5">
                  <div>
                    <p className="font-bold text-[#0F2942]">عرض أسعار الكشف للمرضى على الموقع</p>
                    <p className="text-xs text-[#4A6580] mt-0.5">
                      عند الإخفاء، تختفي الأسعار عن الزوار مع بقائها ظاهرة لك في لوحة الطبيب.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, showPrices: !settings.showPrices }, sessionPin)
                    }
                    className={`rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer ${
                      settings.showPrices ? 'bg-[#0D9488]' : 'bg-[#64748B]'
                    }`}
                  >
                    {settings.showPrices ? 'الأسعار ظاهرة للزوار' : 'الأسعار مخفية عن الزوار'}
                  </button>
                </div>

                <div className="rounded-2xl bg-white border border-[#0F2942]/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      تسعيرة الخدمات وإعادة العرض (جنيه مصري)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRaiseAllFees(50)}
                        className="rounded-full bg-[#E6F7F5] px-3.5 py-1.5 text-xs font-bold text-[#0F766E] cursor-pointer"
                      >
                        رفع الكل +50 ج.م
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRaiseAllFees(-50)}
                        className="rounded-full bg-[#F1F5F9] px-3.5 py-1.5 text-xs font-bold text-[#4A6580] cursor-pointer"
                      >
                        خفض الكل -50 ج.م
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      ...SERVICES.map((s) => ({ id: s.id, title: s.title })),
                      { id: 'followup', title: 'إعادة عرض (كشف متابعة)' },
                    ].map((srv) => {
                      const fee = getServiceFee(srv.id, settings);
                      return (
                        <div
                          key={srv.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                            srv.id === 'followup'
                              ? 'bg-[#FFFBEB] border-[#F59E0B]/35'
                              : 'bg-[#FBFDFF] border-[#0F2942]/8'
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-bold text-[#0F2942]">
                            {srv.title}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleFeeChange(srv.id, fee - 10)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border bg-white text-[#4A6580] cursor-pointer"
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
                              className="w-16 rounded-lg border bg-white px-1.5 py-1 text-center text-sm font-bold tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => handleFeeChange(srv.id, fee + 10)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border bg-white text-[#0D9488] cursor-pointer"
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

                <div className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/20 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-display text-base font-bold text-[#0F2942]">
                      تفعيل الدفع المقدم الاختياري وأرقام المحافظ
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings(
                          { ...settings, paymentEnabled: !settings.paymentEnabled },
                          sessionPin
                        )
                      }
                      className={`rounded-full px-5 py-2 text-xs font-bold text-white cursor-pointer ${
                        settings.paymentEnabled ? 'bg-[#16A34A]' : 'bg-[#64748B]'
                      }`}
                    >
                      {settings.paymentEnabled ? 'مفعّل' : 'متوقف'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        فودافون كاش
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.vodafoneCashNumber}
                        onChange={(e) =>
                          onUpdateSettings(
                            { ...settings, vodafoneCashNumber: e.target.value },
                            sessionPin
                          )
                        }
                        className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-right text-sm font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        أورانج كاش
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.orangeCashNumber}
                        onChange={(e) =>
                          onUpdateSettings(
                            { ...settings, orangeCashNumber: e.target.value },
                            sessionPin
                          )
                        }
                        className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-right text-sm font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        اتصالات كاش
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.etisalatCashNumber}
                        onChange={(e) =>
                          onUpdateSettings(
                            { ...settings, etisalatCashNumber: e.target.value },
                            sessionPin
                          )
                        }
                        className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-right text-sm font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F2942] mb-1">
                        عنوان إنستاباي (InstaPay)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.instapayHandle}
                        onChange={(e) =>
                          onUpdateSettings(
                            { ...settings, instapayHandle: e.target.value },
                            sessionPin
                          )
                        }
                        className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-right text-sm font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 5: Announcements (Synced to Google Sheets) */}
            {tab === 'updates' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateAnn}
                  className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/20 p-5 space-y-3"
                >
                  <p className="font-display text-base font-bold text-[#0F2942] flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-[#F97316]" />
                    <span>نشر تحديث جديد يظهر لجميع الهواتف والكمبيوتر فورًا</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="عنوان التنبيه"
                      className="sm:col-span-2 rounded-xl border bg-white px-3.5 py-2.5 text-sm"
                    />
                    <select
                      value={annCat}
                      onChange={(e) =>
                        setAnnCat(e.target.value as 'notice' | 'hours' | 'vaccine')
                      }
                      className="rounded-xl border bg-white px-3 py-2.5 text-sm"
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
                    className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>نشر ومزامنة التحديث الآن</span>
                  </button>
                </form>

                <div className="space-y-2.5">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="flex items-start justify-between gap-4 rounded-2xl border bg-[#FBFDFF] p-4"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#0F2942]">{ann.title}</p>
                        <p className="text-xs text-[#4A6580] mt-1">{ann.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAnnouncement(ann.id, sessionPin)}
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

            {/* Tab 6: General Booking & Privacy Settings */}
            {tab === 'settings' && (
              <div className="space-y-5 rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/10 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">حالة استقبال الحجوزات اليوم</p>
                    <p className="text-xs text-[#4A6580]">
                      يمكنك إيقاف الحجز مؤقتًا عند اكتمال العدد أو الظروف الطارئة
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings(
                        { ...settings, bookingOpen: !settings.bookingOpen },
                        sessionPin
                      )
                    }
                    className={`rounded-full px-5 py-2.5 text-sm font-bold text-white cursor-pointer ${
                      settings.bookingOpen ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                    }`}
                  >
                    {settings.bookingOpen ? 'الحجز مفتوح حاليًا' : 'الحجز مغلق حاليًا'}
                  </button>
                </div>

                <div className="border-t border-[#0F2942]/8 pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">الحد الأقصى لحجوزات اليوم</p>
                    <p className="text-xs text-[#4A6580]">
                      إجمالي الحالات المسموح بها في اليوم (كشف جديد + إعادة عرض معًا)
                    </p>
                  </div>
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={settings.dailyCap}
                    onChange={(e) =>
                      onUpdateSettings(
                        {
                          ...settings,
                          dailyCap: Math.max(5, Math.min(80, Number(e.target.value) || 25)),
                        },
                        sessionPin
                      )
                    }
                    className="w-24 rounded-xl border bg-white px-3 py-2 text-center font-bold tabular-nums"
                  />
                </div>

                <div className="border-t border-[#0F2942]/8 pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">أقصى مدة حجز مفتوحة للمرضى لقدام (بالأيام)</p>
                    <p className="text-xs text-[#4A6580]">
                      مثلًا 7 لأسبوع، 10 أيام، أو 20 يوم (الطبيب فقط يقدر يتجاوز الحد ده في إعادة العرض)
                    </p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={settings.maxAdvanceDays}
                    onChange={(e) =>
                      onUpdateSettings(
                        {
                          ...settings,
                          maxAdvanceDays: Math.max(1, Math.min(90, Number(e.target.value) || 14)),
                        },
                        sessionPin
                      )
                    }
                    className="w-24 rounded-xl border bg-white px-3 py-2 text-center font-bold tabular-nums"
                  />
                </div>

                <div className="border-t border-[#0F2942]/8 pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">مدة كشف «إعادة العرض» بالدقائق (10 - 15 دقيقة)</p>
                    <p className="text-xs text-[#4A6580]">تُستخدم لحساب أوقات الانتظار بدقة</p>
                  </div>
                  <input
                    type="number"
                    min={10}
                    max={15}
                    value={settings.followupDurationMinutes}
                    onChange={(e) =>
                      onUpdateSettings(
                        {
                          ...settings,
                          followupDurationMinutes: Math.max(
                            10,
                            Math.min(15, Number(e.target.value) || 12)
                          ),
                        },
                        sessionPin
                      )
                    }
                    className="w-24 rounded-xl border bg-white px-3 py-2 text-center font-bold tabular-nums"
                  />
                </div>

                <div className="border-t border-[#0F2942]/8 pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#0F2942]">مدة صلاحية الكود السري للمريض (بالأيام)</p>
                    <p className="text-xs text-[#4A6580]">
                      بعد انتهاء المدة يُلغى الكود تلقائيًا لحين الكشف التالي (الافتراضي 30 يوم)
                    </p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={settings.codeExpiryDays}
                    onChange={(e) =>
                      onUpdateSettings(
                        {
                          ...settings,
                          codeExpiryDays: Math.max(1, Math.min(365, Number(e.target.value) || 30)),
                        },
                        sessionPin
                      )
                    }
                    className="w-24 rounded-xl border bg-white px-3 py-2 text-center font-bold tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment Proof Lightbox */}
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
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6FBFF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {previewProof.isExternal ? (
              <div className="rounded-2xl bg-[#F0F9FF] border border-[#0284C7]/20 p-5 text-center space-y-3">
                <p className="text-sm text-[#0F2942]">
                  تم حفظ صورة الإيصال على Google Drive ورابطها مسجّل داخل الشيت.
                </p>
                <a
                  href={previewProof.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0284C7] px-5 py-2.5 text-sm font-bold text-white"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>فتح صورة الإيصال</span>
                </a>
              </div>
            ) : (
              <img
                src={previewProof.url}
                alt={`إيصال دفع ${previewProof.childName}`}
                className="w-full max-h-[65vh] object-contain rounded-2xl border"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
