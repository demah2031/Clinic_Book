import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  CalendarPlus,
  Clock,
  Gamepad2,
  Home,
  ListOrdered,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';
import type { AppRoute } from '../routes';

interface SitemapPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
  onOpenDashboard: () => void;
}

interface SitemapGroup {
  heading: string;
  items: Array<{
    route: AppRoute;
    title: string;
    desc: string;
    icon: typeof Home;
    accent: string;
  }>;
}

const GROUPS: SitemapGroup[] = [
  {
    heading: 'الحجز والمتابعة اليومية',
    items: [
      {
        route: 'home',
        title: 'الصفحة الرئيسية',
        desc: 'نبذة عن العيادة والخدمات والوصول السريع لكل الأقسام.',
        icon: Home,
        accent: 'text-[#0D9488] bg-[#E6F7F5]',
      },
      {
        route: 'queue',
        title: 'دور الكشف المباشر',
        desc: 'جدول الأولوية الحالي وعدد الحالات المنتظرة والوقت المتوقع.',
        icon: ListOrdered,
        accent: 'text-[#0D9488] bg-[#E6F7F5]',
      },
      {
        route: 'booking',
        title: 'حجزي ومتابعتي',
        desc: 'الاستعلام برقم الهاتف، الكود السري، تسجيل الحضور، وتقييم الزيارة.',
        icon: Search,
        accent: 'text-[#0284C7] bg-[#E0F2FE]',
      },
    ],
  },
  {
    heading: 'صحة طفلك والتوعية',
    items: [
      {
        route: 'growth',
        title: 'حاسبة نمو طفلك',
        desc: 'قياس الوزن والطول مقارنة بمنحنيات منظمة الصحة العالمية.',
        icon: Activity,
        accent: 'text-[#059669] bg-[#ECFDF5]',
      },
      {
        route: 'guide',
        title: 'دليل الطوارئ والتطعيمات',
        desc: 'علامات الطوارئ، الحالات الشائعة، الأمراض الموسمية وجدول التطعيمات.',
        icon: BookOpen,
        accent: 'text-[#DC2626] bg-[#FEE2E2]',
      },
    ],
  },
  {
    heading: 'عن العيادة وآراء الأهالي',
    items: [
      {
        route: 'reviews',
        title: 'لوحة الشرف وآراء الأهالي',
        desc: 'عاوز تعرف الناس بتقول إيه عننا؟ اقرأ تجارب الأسر.',
        icon: Award,
        accent: 'text-[#EA580C] bg-[#FFF1E8]',
      },
      {
        route: 'clinic',
        title: 'مواعيد العيادة والجولة المصورة',
        desc: 'أوقات العمل الأسبوعية، خريطة العيادة، الأخبار، والصور.',
        icon: Clock,
        accent: 'text-[#D97706] bg-[#FEF3C7]',
      },
      {
        route: 'game',
        title: 'لعبة الأبطال الصغار',
        desc: 'لعبة تطابق مجانية وممتعة للأطفال أثناء الانتظار.',
        icon: Gamepad2,
        accent: 'text-[#7C3AED] bg-[#F3E8FF]',
      },
    ],
  },
];

export function SitemapPage({
  onNavigate,
  onOpenBooking,
  onOpenDashboard,
}: SitemapPageProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="max-w-2xl mb-10">
        <p className="text-sm font-medium text-[#0D9488] mb-1.5">دليل التنقل الكامل</p>
        <h1 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
          خريطة الموقع
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#4A6580] leading-relaxed">
          اختر الصفحة التي تحتاجها مباشرة للوصول السريع إلى كل خدمات العيادة وأدوات الأسرة.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {GROUPS.map((group) => (
          <div
            key={group.heading}
            className="rounded-[2rem] bg-white border border-[#0F2942]/8 p-6 shadow-sm"
          >
            <h2 className="font-display text-xl font-extrabold text-[#0F2942] mb-4 pb-3 border-b border-[#0F2942]/8">
              {group.heading}
            </h2>
            <div className="space-y-3">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="group flex w-full items-start gap-3.5 rounded-2xl p-3 text-right transition-colors hover:bg-[#F6FBFF] cursor-pointer"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-extrabold text-[#0F2942] group-hover:text-[#0D9488] transition-colors">
                          {item.title}
                        </span>
                        <ArrowLeft className="h-4 w-4 text-[#94A3B8] shrink-0 transition-transform group-hover:-translate-x-1 group-hover:text-[#0D9488]" />
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4A6580]">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions Strip */}
      <div className="mt-8 rounded-[2rem] bg-white border border-[#0F2942]/8 p-6 shadow-sm">
        <h2 className="font-display text-lg font-extrabold text-[#0F2942] mb-4">
          إجراءات سريعة وتواصل مباشر
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F766E] transition-colors cursor-pointer"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>احجز موعدًا جديدًا</span>
          </button>

          <a
            href={`https://wa.me/${CLINIC_INFO.whatsappE164}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F0FDF4] border border-[#16A34A]/25 px-5 py-2.5 text-sm font-bold text-[#15803D] hover:bg-[#DCFCE7] transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            <span>واتساب العيادة</span>
          </a>

          <a
            href={CLINIC_INFO.googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F6FBFF] border border-[#0F2942]/12 px-5 py-2.5 text-sm font-bold text-[#0F2942] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
          >
            <MapPin className="h-4 w-4" />
            <span>موقع العيادة على الخريطة</span>
          </a>

          <a
            href={`tel:${CLINIC_INFO.emergencyHotline}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FEF2F2] border border-[#DC2626]/20 px-5 py-2.5 text-sm font-bold text-[#DC2626] hover:bg-[#FEE2E2] transition-colors tabular-nums"
          >
            <Phone className="h-4 w-4" />
            <span>طوارئ الإسعاف {CLINIC_INFO.emergencyHotline}</span>
          </a>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F1F5F9] px-5 py-2.5 text-sm font-bold text-[#0F2942] hover:bg-[#E2E8F0] transition-colors cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            <span>دخول لوحة الطبيب والاستقبال</span>
          </button>
        </div>
      </div>
    </section>
  );
}
