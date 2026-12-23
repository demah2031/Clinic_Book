import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  Megaphone,
  Play,
  Plus,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  exportBookingsToCsv,
  formatTimeArabic,
  PRIORITY_META,
} from '../data/clinicData';
import {
  Booking,
  ClinicAnnouncement,
  ClinicSettings,
  QueueEntry,
} from '../types/clinic';

interface ReceptionDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  queue: QueueEntry[];
  allBookings: Booking[];
  settings: ClinicSettings;
  announcements: ClinicAnnouncement[];
  onUpdateSettings: (next: ClinicSettings) => void;
  onCallNext: () => void;
  onMarkInRoom: (id: string) => void;
  onMarkCompleted: (id: string) => void;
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
  onUpdateSettings,
  onCallNext,
  onMarkInRoom,
  onMarkCompleted,
  onPostpone,
  onCancel,
  onAddAnnouncement,
  onDeleteAnnouncement,
}: ReceptionDashboardModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [tab, setTab] = useState<'queue' | 'updates' | 'settings'>('queue');

  // New announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState<'notice' | 'hours' | 'vaccine'>('notice');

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

  const completedCount = allBookings.filter((b) => b.status === 'completed').length;
  const cancelledCount = allBookings.filter((b) => b.status === 'cancelled').length;
  const inRoomEntry = queue.find((q) => q.status === 'in_room');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="لوحة تحكم الاستقبال والطبيب"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[2rem] bg-white shadow-2xl border border-[#0F2942]/10 animate-soft-pop">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#0F2942]/8 bg-white/95 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2942] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0F2942]">
                لوحة تحكم الاستقبال ود. رضوان
              </h2>
              <p className="text-xs text-[#4A6580]">
                إدارة الدور الحالي، إغلاق الحجز، ونشر التحديثات الفورية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة التحكم"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] hover:bg-[#E6F7F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handlePinSubmit} className="p-8 sm:p-10 max-w-md mx-auto text-center">
            <p className="font-display text-xl font-bold text-[#0F2942]">
              أدخل رمز الدخول للوحة الاستقبال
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
            {pinError && (
              <p className="mt-2.5 text-xs font-bold text-[#DC2626]">{pinError}</p>
            )}
            <button
              type="submit"
              className="mt-5 w-full rounded-full bg-[#0D9488] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0F766E] transition-colors cursor-pointer"
            >
              دخول للوحة التحكم
            </button>
          </form>
        ) : (
          <div className="p-6 sm:p-7 space-y-6">
            {/* Compact KPI row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-2xl bg-[#E6F7F5] p-3.5">
                <p className="text-[11px] font-bold text-[#0F766E]">الانتظار النشط</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {queue.length}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EAF4FF] p-3.5">
                <p className="text-[11px] font-bold text-[#0369A1]">داخل الكشف الآن</p>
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
              <div className="rounded-2xl bg-[#FEF2F2] p-3.5">
                <p className="text-[11px] font-bold text-[#B91C1C]">ملغي</p>
                <p className="font-display text-2xl font-extrabold text-[#0F2942] tabular-nums">
                  {cancelledCount}
                </p>
              </div>
            </div>

            {/* Dashboard Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#F6FBFF] p-1 border border-[#0F2942]/8">
                <button
                  type="button"
                  onClick={() => setTab('queue')}
                  className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'queue' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  قائمة الدور
                </button>
                <button
                  type="button"
                  onClick={() => setTab('updates')}
                  className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'updates' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  التحديثات والتنبيهات
                </button>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    tab === 'settings' ? 'bg-white text-[#0D9488] shadow-sm' : 'text-[#4A6580]'
                  }`}
                >
                  إعدادات الحجز
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportBookingsToCsv(allBookings)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#0D9488]/30 bg-[#F0FDFA] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0F766E] hover:bg-[#CCFBF1] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>تصدير إلى Excel (CSV)</span>
                </button>
                {tab === 'queue' && queue.length > 0 && (
                  <button
                    type="button"
                    onClick={onCallNext}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>استدعاء الدور التالي</span>
                  </button>
                )}
              </div>
            </div>

            {tab === 'queue' && (
              <div className="space-y-3">
                {queue.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#4A6580]">
                    لا توجد حجوزات نشطة في الانتظار حاليًا.
                  </p>
                ) : (
                  queue.map((item) => {
                    const isInside = item.status === 'in_room';
                    const pMeta = PRIORITY_META[item.priority];
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border p-4 ${
                          isInside
                            ? 'bg-[#E6F7F5] border-[#0D9488]/40'
                            : 'bg-[#FBFDFF] border-[#0F2942]/10'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white font-display text-lg font-extrabold text-[#0D9488] shadow-sm tabular-nums">
                            #{item.queueNumber}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-[#0F2942]">{item.childName}</p>
                              <span
                                className="text-[11px] font-bold"
                                style={{ color: pMeta.textColor }}
                              >
                                · {pMeta.label}
                              </span>
                              {isInside && (
                                <span className="text-[11px] font-bold text-[#0F766E]">
                                  · داخل الكشف الآن
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#4A6580] tabular-nums">
                              {item.serviceTitle} · {formatTimeArabic(item.appointmentTime)} ·{' '}
                              {item.phone}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isInside && (
                            <button
                              type="button"
                              onClick={() => onMarkInRoom(item.id)}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#0D9488] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0F766E] cursor-pointer"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>دخول الكشف</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onMarkCompleted(item.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#15803D] cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>تم الكشف</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPostpone(item.id, 30)}
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3 py-1.5 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] cursor-pointer"
                          >
                            +30 د
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancel(item.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#DC2626]/25 px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>إلغاء</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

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
    </div>
  );
}
