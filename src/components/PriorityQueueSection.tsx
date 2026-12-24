import { useState } from 'react';
import {
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Clock,
  ListOrdered,
  Lock,
  MessageCircle,
  PlusCircle,
  RefreshCw,
  SkipForward,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { formatTimeArabic, getTodayIso, PRIORITY_META } from '../data/clinicData';
import { QueueEntry } from '../types/clinic';
import { FloatingCloudSvg, WaveDividerGentle } from './PlayfulShapes';

interface PriorityQueueSectionProps {
  queue: QueueEntry[];
  bookingOpen: boolean;
  isRefreshing?: boolean;
  syncStatus?: 'online' | 'syncing' | 'error' | 'offline';
  lastSyncAt?: number;
  onRefresh?: () => void;
  onOpenBooking: () => void;
  onQuickLookup: () => void;
  onOpenDashboard: () => void;
}

export function PriorityQueueSection({
  queue,
  bookingOpen,
  isRefreshing = false,
  syncStatus = 'online',
  lastSyncAt,
  onRefresh,
  onOpenBooking,
  onQuickLookup,
  onOpenDashboard,
}: PriorityQueueSectionProps) {
  const [scope, setScope] = useState<'today' | 'all'>('today');
  const todayIso = getTodayIso();

  const steps = [
    {
      num: '01',
      title: 'حجز يُسجل حسب الأولوية',
      desc: 'كشف جديد أو إعادة عرض في قائمة واحدة، مع منع تكرار الساعة وحساب طاقة اليوم بدقة.',
      color: '#0D9488',
      bg: '#E6F7F5',
      icon: ListOrdered,
    },
    {
      num: '02',
      title: 'انتظر في البيت بهدوء',
      desc: 'شاهد دورك والحالات أمامك لحظة بلحظة من تليفونك، وعند وصولك اضغط «حاضر في العيادة».',
      color: '#16A34A',
      bg: '#EAF8EE',
      icon: MessageCircle,
    },
    {
      num: '03',
      title: 'تنبيهات ذكية بدون إزعاج',
      desc: 'تنبيهات أساسية قبل الموعد بساعة، وعند وجود حالتين، وعند دخولك — مع اهتزاز وصوت لطيف.',
      color: '#F97316',
      bg: '#FFF1E8',
      icon: BellRing,
    },
  ];

  const todayAll = queue.filter((q) => q.date === todayIso);
  const displayedQueue = (scope === 'today' ? todayAll : queue).slice(0, 15);
  const inRoom = todayAll.find((q) => q.status === 'in_room') || queue.find((q) => q.status === 'in_room');

  const syncLabel = (() => {
    if (syncStatus === 'offline') return 'غير متصل بالإنترنت — البيانات قد لا تكون محدثة';
    if (syncStatus === 'error') return 'تعذر تحديث البيانات حاليًا';
    if (!lastSyncAt) return 'جاري المزامنة مع العيادة...';
    const sec = Math.max(0, Math.floor((Date.now() - lastSyncAt) / 1000));
    return sec < 5 ? 'متصل بالشيت الآن' : `متصل · آخر تحديث منذ ${sec} ث`;
  })();

  const renderArrivalBadge = (item: QueueEntry) => {
    if (item.arrivalStatus === 'present') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
          <CheckCircle2 className="h-3 w-3" />
          حاضر بالعيادة
        </span>
      );
    }
    if (item.arrivalStatus === 'arrived_after_grace') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
          <Clock className="h-3 w-3" />
          حضر بعد المهلة
        </span>
      );
    }
    if (item.arrivalStatus === 'skipped') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
          <SkipForward className="h-3 w-3" />
          تخطى دوره
        </span>
      );
    }
    if (item.graceUntil && item.graceUntil > Date.now()) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
          <Clock className="h-3 w-3" />
          مهلة جارية
        </span>
      );
    }
    return null;
  };

  return (
    <section
      id="priority"
      className="relative overflow-hidden bg-[#F0F9F8] pt-14 sm:pt-18"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <FloatingCloudSvg className="absolute top-10 left-[6%] w-28 text-white/70 animate-drift" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#0D9488]/10 blur-3xl animate-blob-breathe" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        {/* Heading + Subtle Staff Link */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#0D9488] mb-2">
              رحلة الحجز الذكي · شفافية كاملة في ترتيب الدور
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              متابعة الدور المباشرة لحظة بلحظة
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex items-center gap-2 rounded-full bg-white border border-[#0F2942]/12 px-4 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>لوحة الاستقبال والطبيب</span>
          </button>
        </div>

        {/* Prominent Live Now Serving Strip */}
        <div className="mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl bg-[#0F2942] px-6 sm:px-8 py-5 text-white shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0D9488] text-white font-display text-2xl font-extrabold tabular-nums">
              {inRoom ? `#${inRoom.queueNumber}` : '—'}
            </div>
            <div>
              <p className="text-xs font-medium text-[#99F6E4] flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5" />
                <span>الدور الحالي داخل غرفة الكشف الآن</span>
              </p>
              <p className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">
                {inRoom ? (
                  <>
                    الطفل {inRoom.childName}{' '}
                    {inRoom.visitType === 'followup' && (
                      <span className="text-sm font-bold text-[#FDE68A]">(إعادة عرض)</span>
                    )}
                  </>
                ) : (
                  'في انتظار استدعاء الحالة التالية'
                )}
              </p>
            </div>
          </div>

          <div className="text-sm text-white/85 tabular-nums space-y-1">
            <div>
              <span>حالات اليوم في الانتظار: </span>
              <strong className="text-[#FDE68A] text-lg">{todayAll.length}</strong>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              {syncStatus === 'offline' || syncStatus === 'error' ? (
                <WifiOff className="h-3.5 w-3.5 text-[#FCA5A5]" />
              ) : (
                <Wifi className="h-3.5 w-3.5 text-[#5EEAD4]" />
              )}
              <span className={syncStatus === 'offline' || syncStatus === 'error' ? 'text-[#FCA5A5]' : 'text-[#99F6E4]'}>
                {syncLabel}
              </span>
            </div>
            {!bookingOpen && (
              <span className="block text-xs font-bold text-[#FCA5A5]">
                ملاحظة: الحجز مغلق مؤقتًا لليوم
              </span>
            )}
          </div>
        </div>

        {/* 3-Step Animated Flow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="relative rounded-3xl bg-white p-7 shadow-sm border border-[#0F2942]/8 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#0F2942]/6"
              >
                <div className="flex items-center justify-between mb-5">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: step.bg, color: step.color }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="font-display text-2xl font-extrabold text-[#0F2942]/18 tabular-nums">
                    {step.num}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#0F2942]">{step.title}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#4A6580]">{step.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Live Priority Queue Board */}
        <div className="rounded-[2rem] bg-white border border-[#0F2942]/8 shadow-lg shadow-[#0F2942]/5 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#0F2942]/8 px-5 sm:px-8 py-5">
            <div>
              <h3 className="font-display text-2xl font-extrabold text-[#0F2942]">
                {scope === 'today' ? 'قائمة الأولوية الحالية لليوم' : 'جميع المواعيد النشطة القادمة'}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#4A6580]">
                يُعرض الاسم المختصر حفاظًا على الخصوصية · يتحدث الدور تلقائيًا كل 6 ثوانٍ
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <div className="inline-flex rounded-full bg-[#F6FBFF] p-1 border border-[#0F2942]/10 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setScope('today')}
                  className={`rounded-full px-3 py-1.5 transition-colors cursor-pointer ${
                    scope === 'today' ? 'bg-[#0D9488] text-white' : 'text-[#4A6580]'
                  }`}
                >
                  اليوم ({todayAll.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`rounded-full px-3 py-1.5 transition-colors cursor-pointer ${
                    scope === 'all' ? 'bg-[#0D9488] text-white' : 'text-[#4A6580]'
                  }`}
                >
                  كل القادمة ({queue.length})
                </button>
              </div>

              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isRefreshing}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0F2942]/15 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#0F2942] transition-colors hover:border-[#0D9488] hover:text-[#0D9488] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>تحديث</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#0F766E] hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4 shrink-0" />
                <span>احجز الآن</span>
              </button>
            </div>
          </div>

          {displayedQueue.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="font-display text-xl font-bold text-[#0F2942]">
                {scope === 'today' ? 'لا توجد حجوزات نشطة لليوم حاليًا' : 'لا توجد حجوزات نشطة حاليًا'}
              </p>
              <p className="mt-1 text-sm text-[#4A6580]">
                كن أول من يحجز موعده لتأخذ الأولوية رقم #1.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Friendly Card Layout */}
              <div className="md:hidden divide-y divide-[#0F2942]/8">
                {displayedQueue.map((item) => {
                  const pMeta = PRIORITY_META[item.priority];
                  const isInside = item.status === 'in_room';
                  return (
                    <div
                      key={item.id}
                      className={`p-4 space-y-2.5 ${isInside ? 'bg-[#E6F7F5]/75' : 'bg-white'}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold tabular-nums ${
                              isInside ? 'bg-[#0D9488] text-white' : 'bg-[#E6F7F5] text-[#0D9488]'
                            }`}
                          >
                            #{item.queueNumber}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-bold text-[#0F2942]">{item.childName}</p>
                              {item.visitType === 'followup' && (
                                <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                                  (إعادة عرض)
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#4A6580]">
                              {item.serviceTitle} ·{' '}
                              <span className="font-bold" style={{ color: pMeta.textColor }}>
                                {pMeta.label}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="text-left tabular-nums shrink-0">
                          <p className="text-xs font-extrabold text-[#0D9488]">
                            {isInside ? 'داخل الكشف الآن' : formatTimeArabic(item.estimatedEnterTime)}
                          </p>
                          <p className="text-[11px] text-[#4A6580]">
                            {scope === 'all' ? `${item.date} · ` : ''}
                            {formatTimeArabic(item.appointmentTime)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[11px] font-bold ${
                              isInside
                                ? 'text-[#0F766E]'
                                : item.isAlmostTurn
                                ? 'text-[#EA580C]'
                                : 'text-[#4A6580]'
                            }`}
                          >
                            {isInside ? 'داخل غرفة الكشف' : item.turnAlertLabel}
                          </span>
                          {renderArrivalBadge(item)}
                        </div>
                        <button
                          type="button"
                          onClick={onQuickLookup}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] cursor-pointer"
                        >
                          <span>تابع حجزي</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right">
                  <thead>
                    <tr className="bg-[#F6FBFF] text-xs font-bold text-[#4A6580] border-b border-[#0F2942]/8">
                      <th className="py-3.5 px-6 whitespace-nowrap">رقم الدور</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الطفل</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الخدمة / النوع</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الأولوية والحضور</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الوقت المتوقع الآن</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">الموعد المسجل</th>
                      <th className="py-3.5 px-6 whitespace-nowrap">بوابة المريض</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0F2942]/6 text-sm">
                    {displayedQueue.map((item) => {
                      const pMeta = PRIORITY_META[item.priority];
                      const isInside = item.status === 'in_room';
                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${
                            isInside ? 'bg-[#E6F7F5]/65' : 'hover:bg-[#F6FBFF]/80'
                          }`}
                        >
                          <td className="py-4 px-6">
                            <span
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl font-display text-base font-extrabold tabular-nums ${
                                isInside ? 'bg-[#0D9488] text-white' : 'bg-[#E6F7F5] text-[#0D9488]'
                              }`}
                            >
                              #{item.queueNumber}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-bold text-[#0F2942]">{item.childName}</p>
                              {item.visitType === 'followup' && (
                                <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                                  (إعادة عرض)
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#4A6580]">{item.childAge}</p>
                          </td>
                          <td className="py-4 px-4 text-[#35516B]">{item.serviceTitle}</td>
                          <td className="py-4 px-4 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-xs" style={{ color: pMeta.textColor }}>
                                {pMeta.label}
                              </span>
                              {renderArrivalBadge(item)}
                            </div>
                            {isInside ? (
                              <span className="block text-[11px] font-bold text-[#0F766E]">
                                داخل الكشف الآن
                              </span>
                            ) : (
                              <span
                                className={`block text-[11px] font-bold tabular-nums ${
                                  item.isAlmostTurn ? 'text-[#EA580C]' : 'text-[#4A6580]'
                                }`}
                              >
                                {item.turnAlertLabel}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 font-extrabold text-[#0D9488] tabular-nums whitespace-nowrap">
                            {isInside ? 'الآن' : formatTimeArabic(item.estimatedEnterTime)}
                          </td>
                          <td className="py-4 px-4 text-[#4A6580] tabular-nums whitespace-nowrap">
                            {scope === 'all' ? `${item.date} · ` : ''}
                            {formatTimeArabic(item.appointmentTime)}
                          </td>
                          <td className="py-4 px-6">
                            <button
                              type="button"
                              onClick={onQuickLookup}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <span>إدارة حجزي</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <WaveDividerGentle topFill="#F0F9F8" bottomFill="#FFF9F2" />
    </section>
  );
}
