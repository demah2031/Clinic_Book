import { useState, type FormEvent } from 'react';
import {
  Bell,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  Phone,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  buildWhatsappMessage,
  buildWhatsappUrl,
  formatTimeArabic,
  getSampleChildHistory,
  normalizeEgyptianPhone,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PRIORITY_META,
} from '../data/clinicData';
import { Booking, ClinicSettings, NotificationPrefs, QueueEntry } from '../types/clinic';
import {
  buildPeriodicReminderBody,
  isNotificationsSupported,
  requestNotificationPermission,
  showClinicNotification,
} from '../utils/notificationReminder';
import { FloatingCloudSvg } from './PlayfulShapes';

interface PatientLookupSectionProps {
  allBookings: Booking[];
  queue: QueueEntry[];
  settings: ClinicSettings;
  lookupPhone: string;
  notifPrefs: NotificationPrefs;
  onUpdateNotifPrefs: (next: NotificationPrefs) => void;
  onLookupPhoneChange: (val: string) => void;
  onPostponeBooking: (id: string, deltaMinutes: number) => void;
  onCancelBooking: (id: string) => void;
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
  settings,
  lookupPhone,
  notifPrefs,
  onUpdateNotifPrefs,
  onLookupPhoneChange,
  onPostponeBooking,
  onCancelBooking,
  onSimulateCallFor,
  onOpenBooking,
}: PatientLookupSectionProps) {
  const [submittedPhone, setSubmittedPhone] = useState(lookupPhone);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const activeSearchRaw = submittedPhone || lookupPhone;
  const normalizedSearch = normalizeEgyptianPhone(activeSearchRaw);

  const matchedQueueEntries =
    normalizedSearch.length >= 6
      ? queue.filter((q) => normalizeEgyptianPhone(q.phone) === normalizedSearch)
      : [];

  const matchedCancelledBookings =
    normalizedSearch.length >= 6
      ? allBookings.filter(
          (b) =>
            b.status === 'cancelled' && normalizeEgyptianPhone(b.phone) === normalizedSearch
        )
      : [];

  const hasSearched = normalizedSearch.length >= 6;
  const samplePhones = Array.from(new Set(queue.slice(0, 3).map((q) => q.phone)));
  const inRoomEntry = queue.find((q) => q.status === 'in_room');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedPhone(lookupPhone);
    setFeedbackMsg(null);
    setConfirmCancelId(null);
  };

  const applySamplePhone = (phone: string) => {
    onLookupPhoneChange(phone);
    setSubmittedPhone(phone);
    setFeedbackMsg(null);
    setConfirmCancelId(null);
  };

  const handlePostpone = (id: string, delta: number, label: string) => {
    onPostponeBooking(id, delta);
    setFeedbackMsg(`تم تأخير الموعد بنجاح (${label}) وتحديث ترتيب الأولوية ورسالة التذكير.`);
  };

  const handleCancel = (id: string) => {
    onCancelBooking(id);
    setConfirmCancelId(null);
    setFeedbackMsg('تم إلغاء الحجز وتحديث ترتيب الأولوية لباقي المرضى.');
  };

  const handleToggleNotifications = async (entry: QueueEntry, interval: 15 | 30 | 60) => {
    setNotifFeedback(null);
    if (
      notifPrefs.enabled &&
      normalizeEgyptianPhone(notifPrefs.phone) === normalizeEgyptianPhone(entry.phone) &&
      notifPrefs.intervalMinutes === interval
    ) {
      onUpdateNotifPrefs({ ...notifPrefs, enabled: false });
      setNotifFeedback('تم إيقاف الإشعارات الدورية لهذا الحجز.');
      return;
    }

    if (!isNotificationsSupported()) {
      setNotifFeedback('المتصفح الحالي لا يدعم إشعارات سطح المكتب — يُرجى تثبيت التطبيق على الهاتف.');
      return;
    }

    const perm = await requestNotificationPermission();
    if (perm !== 'granted') {
      setNotifFeedback('لم يتم السماح بالإشعارات. افتح إعدادات المتصفح واسمح بإشعارات العيادة.');
      return;
    }

    const next: NotificationPrefs = {
      enabled: true,
      phone: entry.phone,
      intervalMinutes: interval,
    };
    onUpdateNotifPrefs(next);

    const body = buildPeriodicReminderBody(entry, inRoomEntry?.queueNumber ?? null, interval);
    await showClinicNotification('تم تفعيل تذكير عيادة د. رضوان', body);
    setNotifFeedback(`تم تفعيل الإشعار الدوري كل ${interval} دقيقة وأرسلنا إشعارًا تجريبيًا الآن.`);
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
            بوابة ولي الأمر السريعة
          </p>
          <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
            أدخل رقم هاتفك لإظهار حجزك وملف طفلك
          </h2>
          <p className="mt-3 text-base text-[#4A6580]">
            شاهد دورك وموعد الكشف، فعّل إشعارات كل نصف ساعة على هاتفك، واطّلع على سجل الزيارات
            أو أخّر موعدك أو ألغِ الحجز حسب ظروفك.
          </p>
        </div>

        <div className="rounded-[2rem] bg-white p-6 sm:p-8 shadow-xl shadow-[#0F2942]/6 border border-[#0F2942]/8">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#4A6580]" />
              <input
                type="tel"
                dir="ltr"
                value={lookupPhone}
                onChange={(e) => {
                  onLookupPhoneChange(e.target.value);
                  setSubmittedPhone(e.target.value);
                  setFeedbackMsg(null);
                  setNotifFeedback(null);
                }}
                placeholder="01012345678"
                aria-label="رقم الهاتف للاستعلام عن الحجز"
                className="w-full rounded-2xl border border-[#0F2942]/15 bg-[#F6FBFF] pr-12 pl-4 py-4 text-right text-lg font-bold text-[#0F2942] tabular-nums placeholder:text-[#4A6580]/60 focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D9488]/12 transition-all"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0D9488] px-7 py-4 text-base font-bold text-white shadow-md shadow-[#0D9488]/20 transition-all duration-200 hover:bg-[#0F766E] whitespace-nowrap cursor-pointer"
            >
              <Search className="h-5 w-5 shrink-0" />
              <span>إظهار بياناتي</span>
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

          {hasSearched && (
            <div className="mt-8 space-y-6 animate-soft-pop">
              {matchedQueueEntries.length > 0 ? (
                matchedQueueEntries.map((entry) => {
                  const pMeta = PRIORITY_META[entry.priority];
                  const waMessage = buildWhatsappMessage(entry, settings.showPrices);
                  const waUrl = buildWhatsappUrl(entry.phone, waMessage);
                  const method = entry.paymentMethod || 'clinic';
                  const payStatus = entry.paymentStatus || 'unpaid_clinic';
                  const childHistory = getSampleChildHistory(entry.phone);
                  const isNotifOn =
                    notifPrefs.enabled &&
                    normalizeEgyptianPhone(notifPrefs.phone) === normalizeEgyptianPhone(entry.phone);
                  const aheadCount = entry.patientsAhead;

                  return (
                    <div
                      key={entry.id}
                      className="rounded-3xl border border-[#0F2942]/10 bg-[#FBFDFF] p-6 space-y-5"
                    >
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
                              <span
                                className="text-xs font-bold"
                                style={{ color: pMeta.textColor }}
                              >
                                · {pMeta.label}
                              </span>
                              {aheadCount > 0 && (
                                <span className="text-xs font-bold text-[#0284C7] tabular-nums">
                                  · أمامك {aheadCount} حالات
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-[#4A6580]">
                              {entry.serviceTitle} · عمر الطفل: {entry.childAge} · ولي الأمر:{' '}
                              {entry.parentName}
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

                      {/* Periodic Mobile/PWA Notification Controls */}
                      <div className="rounded-2xl bg-[#F0F9FF] border border-[#0EA5E9]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <Bell className="h-5 w-5 text-[#0284C7] mt-0.5 shrink-0" />
                          <div>
                            <p className="text-sm font-bold text-[#0F2942]">
                              إشعارات متابعة الدور على الموبايل
                            </p>
                            <p className="text-xs text-[#4A6580]">
                              يصلك إشعار متجدد برقم الدور وموعد الكشف أثناء فتح التطبيق المثبت
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {([15, 30, 60] as const).map((mins) => {
                            const active = isNotifOn && notifPrefs.intervalMinutes === mins;
                            return (
                              <button
                                key={mins}
                                type="button"
                                onClick={() => handleToggleNotifications(entry, mins)}
                                className={`rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                  active
                                    ? 'bg-[#0284C7] text-white shadow-sm'
                                    : 'bg-white border border-[#0284C7]/25 text-[#0369A1] hover:bg-[#E0F2FE]'
                                }`}
                              >
                                {active ? `مفعّل · كل ${mins} د` : `كل ${mins} د`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {notifFeedback && (
                        <p className="text-xs font-bold text-[#0369A1] -mt-2">{notifFeedback}</p>
                      )}

                      {/* Simple Child Medical Record & Upcoming Vaccine/Follow-up */}
                      {childHistory && (
                        <div className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/15 p-4">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#EA580C] mb-2">
                            <ClipboardList className="h-4 w-4" />
                            <span>ملف متابعة الطفل وتطعيماته</span>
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
                          <p className="mt-2 text-xs text-[#4A6580]">
                            <strong className="text-[#0F2942]">ملاحظة الطبيب:</strong>{' '}
                            {childHistory.doctorNote}
                          </p>
                        </div>
                      )}

                      {entry.notes && (
                        <p className="text-sm text-[#35516B]">
                          <strong>ملاحظات مسجلة في الحجز:</strong> {entry.notes}
                        </p>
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
                            onClick={() => handlePostpone(entry.id, 30, '+30 دقيقة')}
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
                          >
                            +30 دقيقة
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePostpone(entry.id, 60, '+ساعة')}
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
                          >
                            +ساعة
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePostpone(entry.id, 120, '+ساعتين')}
                            className="rounded-xl bg-white border border-[#0F2942]/12 px-3.5 py-2 text-xs font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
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
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1E8] px-3.5 py-2 text-xs font-bold text-[#EA580C] hover:bg-[#FFE4D1] transition-colors cursor-pointer"
                          >
                            <BellRing className="h-3.5 w-3.5" />
                            <span>تجربة التذكير</span>
                          </button>

                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D] transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>رسالة الواتساب</span>
                          </a>

                          {confirmCancelId === entry.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleCancel(entry.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>تأكيد الإلغاء</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="rounded-xl px-3 py-2 text-xs font-bold text-[#4A6580] hover:bg-[#0F2942]/6 transition-colors cursor-pointer"
                              >
                                تراجع
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(entry.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DC2626]/25 px-3.5 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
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
              ) : matchedCancelledBookings.length > 0 ? (
                <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/15 p-6 text-center">
                  <p className="font-display text-lg font-bold text-[#991B1B]">
                    تم إلغاء الحجز المسجل بهذا الرقم ({matchedCancelledBookings[0].childName})
                  </p>
                  <button
                    type="button"
                    onClick={onOpenBooking}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    حجز موعد جديد
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/10 p-6 text-center">
                  <p className="font-display text-lg font-bold text-[#0F2942]">
                    لا يوجد حجز نشط مسجل بهذا الرقم حاليًا
                  </p>
                  <p className="mt-1 text-sm text-[#4A6580]">
                    تأكد من كتابة رقم الهاتف بشكل صحيح أو احجز موعدًا جديدًا الآن.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenBooking}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    تسجيل حجز جديد
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
