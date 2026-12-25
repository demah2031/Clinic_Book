import {
  ArrowUpRight,
  BellRing,
  ListOrdered,
  Lock,
  MessageCircle,
  PlusCircle,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { formatTimeArabic, PRIORITY_META } from '../data/clinicData';
import { QueueEntry } from '../types/clinic';
import { FloatingCloudSvg, WaveDividerGentle } from './PlayfulShapes';

interface PriorityQueueSectionProps {
  queue: QueueEntry[];
  bookingOpen: boolean;
  isRefreshing?: boolean;
  syncError?: string | null;
  onRefresh?: () => void;
  onOpenBooking: () => void;
  onQuickLookup: (phone: string) => void;
  onOpenDashboard: () => void;
}

export function PriorityQueueSection({
  queue,
  bookingOpen,
  isRefreshing = false,
  syncError = null,
  onRefresh,
  onOpenBooking,
  onQuickLookup,
  onOpenDashboard,
}: PriorityQueueSectionProps) {
  const steps = [
    {
      num: '01',
      title: 'حجز يُسجل حسب الأولوية',
      desc: 'الحالات العاجلة أولًا، ثم يترتب كل مريض تلقائيًا حسب أسبقية الحجز مع منع تكرار الموعد.',
      color: '#0D9488',
      bg: '#E6F7F5',
      icon: ListOrdered,
    },
    {
      num: '02',
      title: 'رسالة تأكيد على الواتساب',
      desc: 'فور إتمام الحجز تجهز رسالة واتساب رسمية باسم الطفل ورقم الدور وموعد الكشف والحضور.',
      color: '#16A34A',
      bg: '#EAF8EE',
      icon: MessageCircle,
    },
    {
      num: '03',
      title: 'تذكير صوتي قبل الموعد بساعة',
      desc: 'تصل للمريض رسالة صوتية معتمدة تنبهه بالاستعداد والحضور قبل موعد الكشف بخمس دقائق.',
      color: '#F97316',
      bg: '#FFF1E8',
      icon: BellRing,
    },
  ];

  const todayQueue = queue.slice(0, 10);
  const inRoom = queue.find((q) => q.status === 'in_room');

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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#0D9488] mb-2">
              رحلة الحجز الذكي · شفافية كاملة في ترتيب الدور
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              كيف يُنظم دور طفلك حسب أولوية الحجز؟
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
                {inRoom
                  ? `الطفل ${inRoom.childName} — ${inRoom.serviceTitle}`
                  : 'في انتظار استدعاء الحالة التالية'}
              </p>
            </div>
          </div>

          <div className="text-sm text-white/85 tabular-nums">
            <span>إجمالي الحالات في الانتظار: </span>
            <strong className="text-[#FDE68A] text-lg">{queue.length}</strong>
            {!bookingOpen && (
              <span className="block text-xs font-bold text-[#FCA5A5] mt-0.5">
                ملاحظة: الحجز مغلق مؤقتًا لليوم
              </span>
            )}
          </div>
        </div>

        {/* 3-Step Animated Flow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#0F2942]/8 px-6 sm:px-8 py-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold text-[#0F2942]">
                قائمة الأولوية الحالية لليوم
              </h3>
              <p className="mt-1 text-sm text-[#4A6580]">
                الأوقات المتوقعة تتغير تلقائيًا كلما ضغط الطبيب على المريض التالي داخل العيادة
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isRefreshing}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0F2942]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#0F2942] transition-colors hover:border-[#0D9488] hover:text-[#0D9488] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>تحديث</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#0F766E] hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4 shrink-0" />
                <span>أضف حجزًا وشاهد الترتيب</span>
              </button>
            </div>
          </div>

          {syncError && (
            <div className="border-b border-[#DC2626]/15 bg-[#FEF2F2] px-6 sm:px-8 py-3 text-xs sm:text-sm font-bold text-[#B91C1C]">
              {syncError}
            </div>
          )}

          {todayQueue.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="font-display text-xl font-bold text-[#0F2942]">
                لا توجد حجوزات نشطة حاليًا
              </p>
              <p className="mt-1 text-sm text-[#4A6580]">
                كن أول من يحجز موعده لتأخذ الأولوية رقم #1.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-right">
                <thead>
                  <tr className="bg-[#F6FBFF] text-xs font-bold text-[#4A6580] border-b border-[#0F2942]/8">
                    <th className="py-3.5 px-6 whitespace-nowrap">رقم الدور</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">اسم الطفل</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الخدمة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الأولوية / التنبيه</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الوقت المتوقع الآن</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الموعد الأصلي</th>
                    <th className="py-3.5 px-6 whitespace-nowrap">إدارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F2942]/6 text-sm">
                  {todayQueue.map((item) => {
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
                              isInside
                                ? 'bg-[#0D9488] text-white'
                                : 'bg-[#E6F7F5] text-[#0D9488]'
                            }`}
                          >
                            #{item.queueNumber}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-bold text-[#0F2942]">{item.childName}</p>
                          <p className="text-xs text-[#4A6580]">{item.childAge}</p>
                        </td>
                        <td className="py-4 px-4 text-[#35516B]">{item.serviceTitle}</td>
                        <td className="py-4 px-4">
                          <span
                            className="font-bold text-xs"
                            style={{ color: pMeta.textColor }}
                          >
                            {pMeta.label}
                          </span>
                          {isInside ? (
                            <span className="block text-[11px] font-bold text-[#0F766E] mt-0.5">
                              داخل الكشف الآن
                            </span>
                          ) : (
                            <span
                              className={`block text-[11px] font-bold mt-0.5 tabular-nums ${
                                item.isAlmostTurn ? 'text-[#EA580C]' : 'text-[#4A6580]'
                              }`}
                            >
                              {item.turnAlertLabel}
                            </span>
                          )}
                          {item.status === 'postponed' && (
                            <span className="text-[11px] text-[#D97706]">مؤجل</span>
                          )}
                        </td>
                        <td className="py-4 px-4 font-extrabold text-[#0D9488] tabular-nums whitespace-nowrap">
                          {isInside ? 'الآن' : formatTimeArabic(item.estimatedEnterTime)}
                        </td>
                        <td className="py-4 px-4 text-[#4A6580] tabular-nums whitespace-nowrap">
                          {formatTimeArabic(item.appointmentTime)}
                        </td>
                        <td className="py-4 px-6">
                          <button
                            type="button"
                            onClick={() => onQuickLookup(item.phone)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>فتح بياناته</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <WaveDividerGentle topFill="#F0F9F8" bottomFill="#FFF9F2" />
    </section>
  );
}
