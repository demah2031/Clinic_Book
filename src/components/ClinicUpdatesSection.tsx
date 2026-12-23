import { Clock, MapPin, Megaphone, MessageCircle, Navigation } from 'lucide-react';
import {
  CLINIC_IMAGES,
  CLINIC_INFO,
  isClinicOpenNow,
  WEEKLY_SCHEDULE,
} from '../data/clinicData';
import { ClinicAnnouncement } from '../types/clinic';
import { PWAInstallButton } from './PWAInstallButton';
import { WaveDividerGentle } from './PlayfulShapes';

interface ClinicUpdatesSectionProps {
  announcements: ClinicAnnouncement[];
}

export function ClinicUpdatesSection({ announcements }: ClinicUpdatesSectionProps) {
  const openStatus = isClinicOpenNow();
  const todayIdx = new Date().getDay();

  return (
    <section id="clinic-hours" className="relative bg-white pt-14 sm:pt-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#0D9488] mb-2">
              مواعيد العمل · آخر التحديثات · الوصول السريع
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              أوقات العيادة وآخر أخبارها وتنبيهاتها
            </h2>
          </div>
          <PWAInstallButton />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Weekly Working Hours Card */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-[2rem] bg-[#F6FBFF] border border-[#0F2942]/8 p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F7F5] text-[#0D9488]">
                    <Clock className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                    مواعيد العمل الأسبوعية
                  </h3>
                </div>
                <span
                  className={`text-xs font-bold ${
                    openStatus.isOpen ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  {openStatus.label}
                </span>
              </div>

              <div className="divide-y divide-[#0F2942]/8">
                {WEEKLY_SCHEDULE.map((item) => {
                  const isToday = item.dayIndex === todayIdx;
                  return (
                    <div
                      key={item.dayIndex}
                      className={`flex items-center justify-between gap-4 py-3 text-sm ${
                        isToday ? 'font-bold text-[#0F2942]' : 'text-[#35516B]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span>{item.dayName}</span>
                        {isToday && (
                          <span className="text-xs font-bold text-[#0D9488]">· اليوم</span>
                        )}
                      </div>
                      <div className="text-left">
                        <span
                          className={`tabular-nums ${
                            item.isClosed ? 'text-[#DC2626] font-bold' : ''
                          }`}
                        >
                          {item.hours}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Google Maps–style Clinic Card with Photo, Hours & Embedded Map */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#0F2942]/10 bg-white shadow-sm">
              <div className="flex flex-col sm:flex-row items-stretch">
                <div className="sm:w-40 h-32 sm:h-auto shrink-0 overflow-hidden bg-[#E6F7F5]">
                  <img
                    src={CLINIC_IMAGES.heroClinic}
                    alt="عيادة الدكتور رضوان لطب الأطفال"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex-1 p-4 text-right flex flex-col justify-between">
                  <div>
                    <p className="font-display text-base font-extrabold text-[#0F2942]">
                      عيادة الدكتور رضوان لطب الأطفال
                    </p>
                    <p className="text-xs text-[#4A6580] mt-0.5">
                      {CLINIC_INFO.addressPlaceholder}
                    </p>
                    <p
                      className={`text-xs font-bold mt-1.5 ${
                        openStatus.isOpen ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      {openStatus.label} · {CLINIC_INFO.hoursSummary}
                    </p>
                  </div>
                </div>
              </div>

              <iframe
                title="موقع عيادة الدكتور رضوان لطب الأطفال على الخريطة"
                src={CLINIC_INFO.mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-44 w-full border-t border-[#0F2942]/8 block"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#0F2942]/8 pt-5">
              <a
                href={CLINIC_INFO.googleMapsDirectionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F766E] transition-colors"
              >
                <Navigation className="h-4 w-4 shrink-0" />
                <span>الاتجاهات إلى العيادة</span>
              </a>
              <a
                href={CLINIC_INFO.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white border border-[#0F2942]/12 px-5 py-2.5 text-sm font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
              >
                <MapPin className="h-4 w-4 shrink-0" />
                <span>عرض على Google Maps</span>
              </a>
              <a
                href={`https://wa.me/${CLINIC_INFO.whatsappE164}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white border border-[#0F2942]/12 px-5 py-2.5 text-sm font-bold text-[#0F2942] hover:border-[#16A34A] hover:text-[#15803D] transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>تواصل واتساب</span>
              </a>
            </div>
          </div>

          {/* Latest Clinic Updates / Announcements */}
          <div className="lg:col-span-6 flex flex-col rounded-[2rem] bg-[#FFF9F2] border border-[#F97316]/15 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1E8] text-[#F97316]">
                <Megaphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                  آخر التحديثات من العيادة
                </h3>
                <p className="text-xs text-[#4A6580]">
                  يحدّثها الطبيب والاستقبال مباشرة لتنبيه أولياء الأمور
                </p>
              </div>
            </div>

            {announcements.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-10 text-sm text-[#4A6580]">
                لا توجد تنبيهات جديدة حاليًا.
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.map((ann) => (
                  <article
                    key={ann.id}
                    className="rounded-2xl bg-white p-5 border border-[#0F2942]/6 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-[#4A6580] mb-1.5">
                      <span className="font-bold text-[#EA580C]">
                        {ann.category === 'vaccine'
                          ? 'التطعيمات'
                          : ann.category === 'hours'
                          ? 'المواعيد'
                          : 'تنبيه العيادة'}
                      </span>
                      <span>{ann.dateLabel}</span>
                    </div>
                    <h4 className="font-display text-lg font-bold text-[#0F2942]">
                      {ann.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4A6580]">
                      {ann.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <WaveDividerGentle topFill="#FFFFFF" bottomFill="#FFF5F5" />
    </section>
  );
}
