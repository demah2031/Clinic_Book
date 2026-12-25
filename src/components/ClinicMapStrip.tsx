import { Clock, MapPin, MessageCircle, Navigation } from 'lucide-react';
import { CLINIC_INFO, isClinicOpenNow } from '../data/clinicData';
import type { AppRoute } from '../routes';

interface ClinicMapStripProps {
  onNavigate?: (route: AppRoute) => void;
}

export function ClinicMapStrip({ onNavigate }: ClinicMapStripProps) {
  const openStatus = isClinicOpenNow();

  return (
    <section id="clinic-location" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="overflow-hidden rounded-[2rem] border border-[#0F2942]/10 bg-white shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Info & Quick Buttons */}
          <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] mb-2">
                <MapPin className="h-4 w-4" />
                <span>موقع العيادة ومواعيد الاستقبال</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2942] leading-snug">
                تفضل بزيارتنا في العيادة بسهولة
              </h2>
              <p className="mt-2 text-sm text-[#4A6580] leading-relaxed">
                {CLINIC_INFO.addressPlaceholder}
              </p>

              <div className="mt-4 space-y-1.5 text-xs sm:text-sm text-[#35516B] border-t border-[#0F2942]/8 pt-4">
                <p
                  className={`font-bold ${
                    openStatus.isOpen ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  {openStatus.label}
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#0D9488] shrink-0" />
                  <span>{CLINIC_INFO.hoursSummary}</span>
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={CLINIC_INFO.googleMapsDirectionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#0D9488] px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#0F766E] transition-colors"
              >
                <Navigation className="h-4 w-4" />
                <span>الاتجاهات</span>
              </a>

              <a
                href={`https://wa.me/${CLINIC_INFO.whatsappE164}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#F0FDF4] border border-[#16A34A]/25 px-4 py-2 text-xs sm:text-sm font-bold text-[#15803D] hover:bg-[#DCFCE7] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>واتساب</span>
              </a>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('clinic')}
                  className="inline-flex min-h-[42px] items-center rounded-full bg-[#F6FBFF] border border-[#0F2942]/12 px-4 py-2 text-xs sm:text-sm font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors cursor-pointer"
                >
                  كل المواعيد والأخبار
                </button>
              )}
            </div>
          </div>

          {/* Embedded Google Maps */}
          <div className="lg:col-span-7 min-h-[260px] lg:min-h-[300px] border-t lg:border-t-0 lg:border-r border-[#0F2942]/10 bg-[#E6F7F5]">
            <iframe
              title="موقع عيادة الدكتور رضوان لطب الأطفال على خرائط جوجل"
              src={CLINIC_INFO.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[260px] w-full block"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
