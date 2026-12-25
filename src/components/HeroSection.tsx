import { useState, type MouseEvent } from 'react';
import { CalendarCheck2, Heart, PhoneCall, Search, Volume2 } from 'lucide-react';
import { CLINIC_IMAGES, CLINIC_INFO } from '../data/clinicData';
import {
  FloatingCloudSvg,
  HeartbeatLineSvg,
  PlayfulStarSvg,
  RainbowArcSvg,
  WaveDividerTop,
} from './PlayfulShapes';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroSectionProps {
  onOpenBooking: () => void;
  onJumpToLookup: () => void;
  onJumpToQueue?: () => void;
  onTriggerDemoCall: () => void;
  totalActiveToday: number;
}

export function HeroSection({
  onOpenBooking,
  onJumpToLookup,
  onJumpToQueue,
  onTriggerDemoCall,
  totalActiveToday,
}: HeroSectionProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 16, y: ny * 12 });
  };

  const resetParallax = () => setParallax({ x: 0, y: 0 });

  return (
    <section
      id="top"
      onMouseMove={handleMouseMove}
      onMouseLeave={resetParallax}
      className="relative overflow-hidden bg-gradient-to-b from-[#F6FBFF] via-[#EEFAF9] to-[#F6FBFF] pt-8 md:pt-14"
    >
      {/* Subtle playful ambient background shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#0EA5E9]/10 blur-3xl animate-blob-breathe"
        />
        <div
          className="absolute top-12 right-[6%] h-80 w-80 rounded-full bg-[#F97316]/10 blur-3xl animate-float-slow"
        />
        <div
          className="absolute bottom-24 left-[28%] h-72 w-72 rounded-full bg-[#0D9488]/10 blur-3xl animate-float-reverse"
        />

        {/* Subtle dotted pattern accents */}
        <div className="absolute top-16 left-8 hidden lg:block h-44 w-44 bg-clinic-dots opacity-80" />
        <div className="absolute bottom-28 right-8 hidden lg:block h-36 w-36 bg-clinic-dots opacity-70" />

        {/* Drifting clouds */}
        <FloatingCloudSvg
          className="absolute top-10 right-[12%] w-24 text-white/90 drop-shadow-sm animate-drift"
        />
        <FloatingCloudSvg
          className="absolute top-28 left-[10%] w-28 text-white/85 drop-shadow-sm animate-float-slow"
        />

        {/* Playful twinkling geometric stars */}
        <PlayfulStarSvg
          className="absolute top-20 left-[44%] w-7 text-[#F59E0B] opacity-85 animate-float-reverse"
        />
        <PlayfulStarSvg
          className="absolute bottom-36 right-[46%] w-6 text-[#F97316] opacity-75 animate-spin-slow"
        />
        <PlayfulStarSvg
          className="absolute top-44 right-[4%] w-5 text-[#0D9488] opacity-65 animate-float-slow"
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Text & Primary CTA Column */}
          <div className="lg:col-span-6 flex flex-col justify-center animate-soft-pop">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#0F766E] mb-4">
              <span>{CLINIC_INFO.doctorFullName}</span>
              <span aria-hidden="true">·</span>
              <span>{CLINIC_INFO.specialty}</span>
            </div>

            <h1 className="font-display text-balance text-[clamp(2.35rem,4.4vw,3.9rem)] font-extrabold leading-[1.18] text-[#0F2942]">
              رعاية حنونة وابتسامة آمنة لطفلك في كل خطوة
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-[1.8] text-[#35516B]">
              نستقبل أطفالكم بأجواء هادئة ومحببة، مع نظام حجز ذكي يسجل دورك حسب الأولوية،
              ويرسل لك تأكيدًا فوريًا على الواتساب، وتذكيرًا صوتيًا قبل الموعد بساعة كاملة
              لتصل بكل راحة قبل الكشف بخمس دقائق.
            </p>

            {/* Primary CTA + Quiet Secondary Lookup Action */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#0D9488] px-7 py-4 text-base font-bold text-white shadow-xl shadow-[#0D9488]/25 transition-all duration-200 hover:bg-[#0F766E] hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
              >
                <CalendarCheck2 className="h-5 w-5 shrink-0" />
                <span>احجز موعدك الآن</span>
              </button>

              <button
                type="button"
                onClick={onJumpToLookup}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-4 text-base font-bold text-[#0F2942] shadow-sm border border-[#0F2942]/12 transition-all duration-200 hover:border-[#0D9488]/40 hover:text-[#0D9488] hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span>تابع أو عدّل حجزك بالهاتف</span>
              </button>

              <PWAInstallButton compact />
            </div>

            {/* Subtle animated heartbeat line accent */}
            <div className="mt-8 flex items-center gap-4">
              <HeartbeatLineSvg className="w-56 h-10 text-[#0D9488]/70 shrink-0" />
              <span className="text-xs font-medium text-[#4A6580]">
                {CLINIC_INFO.hoursSummary}
              </span>
            </div>
          </div>

          {/* Lively Animated Hero Visual Column */}
          <div className="lg:col-span-6 relative flex items-center justify-center min-h-[380px] sm:min-h-[450px]">
            {/* Organic background halo layer */}
            <div
              style={{
                transform: `translate3d(${parallax.x * -0.5}px, ${parallax.y * -0.5}px, 0)`,
              }}
              className="pointer-events-none absolute inset-4 sm:inset-6 organic-photo-frame bg-gradient-to-tr from-[#0D9488]/25 via-[#38BDF8]/20 to-[#FDBA74]/30 transition-transform duration-300 ease-out animate-blob-breathe"
              aria-hidden="true"
            />

            {/* Decorative Rainbow Arc peeking behind top-left */}
            <RainbowArcSvg
              className="pointer-events-none absolute -top-2 left-2 sm:left-8 w-28 sm:w-36 animate-sway z-10"
            />

            {/* Main Organic Framed Photography */}
            <div
              style={{
                transform: `translate3d(${parallax.x * 0.4}px, ${parallax.y * 0.4}px, 0)`,
              }}
              className="relative z-10 w-full max-w-[540px] aspect-[4/3] organic-photo-frame overflow-hidden bg-gradient-to-br from-[#E6F7F5] to-[#EAF4FF] shadow-2xl shadow-[#0F2942]/12 ring-8 ring-white transition-transform duration-300 ease-out"
            >
              {!heroImgFailed ? (
                <img
                  src={CLINIC_IMAGES.heroClinic}
                  alt="دكتور رضوان السيد رضوان يبتسم مع طفلة ووالدتها داخل عيادة الأطفال"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center">
                  <Heart className="h-12 w-12 text-[#0D9488]" />
                  <p className="font-display text-2xl font-bold text-[#0F2942]">
                    {CLINIC_INFO.doctorFullName}
                  </p>
                  <p className="text-sm text-[#4A6580]">{CLINIC_INFO.specialty}</p>
                </div>
              )}
            </div>

            {/* Interactive Floating Action Sticker 1: Voice Reminder Preview */}
            <button
              type="button"
              onClick={onTriggerDemoCall}
              style={{
                transform: `translate3d(${parallax.x * 0.85}px, ${parallax.y * 0.75}px, 0)`,
              }}
              className="group absolute bottom-2 right-0 sm:right-2 z-20 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl shadow-[#0F2942]/10 border border-[#0F2942]/6 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl cursor-pointer animate-float-slow"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1E8] text-[#F97316] group-hover:scale-105 transition-transform">
                <Volume2 className="h-5 w-5" />
              </div>
              <div className="text-right">
                <p className="font-display text-sm font-bold text-[#0F2942] leading-tight">
                  تذكير صوتي قبل الموعد بساعة
                </p>
                <p className="text-xs text-[#F97316] font-medium mt-0.5 flex items-center gap-1">
                  <PhoneCall className="h-3 w-3" />
                  <span>اضغط لتجربة الاتصال</span>
                </p>
              </div>
            </button>

            {/* Floating Interactive Sticker 2: Live Queue Counter */}
            <a
              href="#/queue"
              onClick={(e) => {
                if (onJumpToQueue) {
                  e.preventDefault();
                  onJumpToQueue();
                }
              }}
              style={{
                transform: `translate3d(${parallax.x * -0.75}px, ${parallax.y * 0.65}px, 0)`,
              }}
              className="hidden sm:flex absolute top-8 -left-2 z-20 items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl shadow-[#0F2942]/10 border border-[#0F2942]/6 transition-all duration-200 hover:-translate-y-1 animate-float-reverse"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6F7F5] text-[#0D9488] font-display text-xl font-extrabold tabular-nums">
                {totalActiveToday}
              </div>
              <div className="text-right">
                <p className="font-display text-sm font-bold text-[#0F2942] leading-tight">
                  حجوزات اليوم النشطة
                </p>
                <p className="text-xs text-[#4A6580] mt-0.5">مرتبة حسب أولوية الحجز</p>
              </div>
            </a>
          </div>
        </div>

        {/* Full-Width 4-Column Highlights Strip below Hero Split */}
        <div className="mt-14 md:mt-16 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 border-t border-[#0F2942]/10 pt-8 pb-10">
          <div>
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D9488] tabular-nums">
              +15 سنة
            </p>
            <p className="mt-1 text-sm font-medium text-[#35516B]">خبرة في طب الأطفال وحديثي الولادة</p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#F97316] tabular-nums">
              100%
            </p>
            <p className="mt-1 text-sm font-medium text-[#35516B]">ترتيب عادل حسب أولوية الحجز</p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#16A34A] tabular-nums">
              فوري
            </p>
            <p className="mt-1 text-sm font-medium text-[#35516B]">رسالة تأكيد مباشرة عبر الواتساب</p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0284C7] tabular-nums">
              60 دقيقة
            </p>
            <p className="mt-1 text-sm font-medium text-[#35516B]">رسالة صوتية للتذكير قبل الكشف بساعة</p>
          </div>
        </div>
      </div>

      {/* Playful Lively Marquee Ribbon */}
      <div className="relative overflow-hidden bg-[#0D9488] py-3.5 text-white select-none">
        <div className="flex w-max items-center gap-10 whitespace-nowrap animate-marquee-rtl font-display text-base font-bold">
          {[...Array(2)].map((_, copyIdx) => (
            <div key={copyIdx} className="flex items-center gap-10 shrink-0">
              <span>حجز سريع برقم الهاتف</span>
              <span aria-hidden="true" className="text-[#FDE68A]">✦</span>
              <span>ترتيب تلقائي حسب أولوية الحجز</span>
              <span aria-hidden="true" className="text-[#FDE68A]">✦</span>
              <span>رسالة تأكيد فورية على الواتساب</span>
              <span aria-hidden="true" className="text-[#FDE68A]">✦</span>
              <span>رسالة صوتية قبل الموعد بساعة</span>
              <span aria-hidden="true" className="text-[#FDE68A]">✦</span>
              <span>إمكانية تأجيل أو إلغاء الموعد بسهولة</span>
              <span aria-hidden="true" className="text-[#FDE68A]">✦</span>
            </div>
          ))}
        </div>
      </div>

      <WaveDividerTop fill="#FFFFFF" />
    </section>
  );
}
