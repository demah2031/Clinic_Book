import { Clock, Lock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';
import type { AppRoute } from '../routes';
import { WaveDividerTop } from './PlayfulShapes';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onOpenDashboard: () => void;
}

const FOOTER_LINKS: Array<{ route: AppRoute; label: string }> = [
  { route: 'queue', label: 'دور الكشف' },
  { route: 'booking', label: 'حجزي' },
  { route: 'reviews', label: 'لوحة الشرف وآراء الأهالي' },
  { route: 'growth', label: 'حاسبة النمو' },
  { route: 'guide', label: 'الدليل والتطعيمات' },
  { route: 'clinic', label: 'المواعيد والصور' },
  { route: 'game', label: 'لعبة الأطفال' },
  { route: 'sitemap', label: 'خريطة الموقع' },
];

export function Footer({ onNavigate, onOpenDashboard }: FooterProps) {
  return (
    <footer className="relative bg-[#F6FBFF] pt-4 pb-14 md:pb-0">
      <WaveDividerTop fill="#0F2942" />
      <div className="bg-[#0F2942] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div>
              <p className="font-display text-2xl font-extrabold text-white">
                {CLINIC_INFO.brandShort}
              </p>
              <p className="mt-2 text-sm text-white/75 leading-relaxed max-w-xs">
                {CLINIC_INFO.doctorFullName} · {CLINIC_INFO.specialty}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2.5">
                {FOOTER_LINKS.map((link) => (
                  <button
                    key={link.route}
                    type="button"
                    onClick={() => onNavigate(link.route)}
                    className="text-xs font-bold text-[#FDBA74] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {link.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#99F6E4] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>دخول الاستقبال والطبيب</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 text-sm text-white/80">
              <div className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-[#2DD4BF] mt-0.5 shrink-0" />
                <span>{CLINIC_INFO.hoursSummary}</span>
              </div>
              <a
                href={CLINIC_INFO.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2.5 hover:text-white transition-colors"
              >
                <MapPin className="h-4 w-4 text-[#FDBA74] mt-0.5 shrink-0" />
                <span>{CLINIC_INFO.addressPlaceholder} (افتح الخريطة)</span>
              </a>
              <a
                href={`tel:${CLINIC_INFO.emergencyHotline}`}
                className="flex items-start gap-2.5 text-[#FCA5A5] hover:text-white transition-colors"
              >
                <Phone className="h-4 w-4 mt-0.5 shrink-0" />
                <span className="tabular-nums">طوارئ الأطفال / الإسعاف: {CLINIC_INFO.emergencyHotline}</span>
              </a>
            </div>

            <div className="md:text-left">
              <a
                href={`https://wa.me/${CLINIC_INFO.whatsappE164}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#16A34A] px-5 py-3 text-sm font-bold text-white hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  واتساب العيادة:{' '}
                  <span dir="ltr" className="tabular-nums">
                    {CLINIC_INFO.whatsappDisplay}
                  </span>
                </span>
              </a>
              <p className="mt-4 text-xs text-white/55">
                جميع الحقوق محفوظة © {new Date().getFullYear()} {CLINIC_INFO.doctorFullName}
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
