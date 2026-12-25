import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Clock,
  Gamepad2,
  ListOrdered,
  Lock,
  Map,
  Search,
} from 'lucide-react';
import type { AppRoute } from '../routes';

interface QuickExploreHubProps {
  onNavigate: (route: AppRoute) => void;
  onOpenDashboard: () => void;
  totalActiveToday: number;
  reviewsCount: number;
}

interface HubTile {
  id: string;
  route?: AppRoute;
  action?: () => void;
  title: string;
  subtitle: string;
  meta: string;
  icon: typeof ListOrdered;
  iconBg: string;
  iconColor: string;
  hoverBorder: string;
}

export function QuickExploreHub({
  onNavigate,
  onOpenDashboard,
  totalActiveToday,
  reviewsCount,
}: QuickExploreHubProps) {
  const tiles: HubTile[] = [
    {
      id: 'queue',
      route: 'queue',
      title: 'دور الكشف الآن',
      subtitle: 'شاهد رقمك وترتيب الانتظار المباشر لحظة بلحظة',
      meta: totalActiveToday > 0 ? `${totalActiveToday} حجوزات نشطة اليوم` : 'جدول اليوم المباشر',
      icon: ListOrdered,
      iconBg: 'bg-[#E6F7F5]',
      iconColor: 'text-[#0D9488]',
      hoverBorder: 'hover:border-[#0D9488]/45',
    },
    {
      id: 'booking',
      route: 'booking',
      title: 'حجزي وكودي السري',
      subtitle: 'تابع موعدك، سجّل حضورك، عدّل أو أرسل تقييمك',
      meta: 'دخول سريع برقم الهاتف',
      icon: Search,
      iconBg: 'bg-[#E0F2FE]',
      iconColor: 'text-[#0284C7]',
      hoverBorder: 'hover:border-[#0284C7]/45',
    },
    {
      id: 'reviews',
      route: 'reviews',
      title: 'عاوز تعرف الناس بتقول إيه عننا؟',
      subtitle: 'لوحة الشرف وكلمات أولياء الأمور بعد الكشف',
      meta: reviewsCount > 0 ? `${reviewsCount} تجربة منشورة` : 'آراء حقيقية مختارة',
      icon: Award,
      iconBg: 'bg-[#FFF1E8]',
      iconColor: 'text-[#EA580C]',
      hoverBorder: 'hover:border-[#EA580C]/45',
    },
    {
      id: 'growth',
      route: 'growth',
      title: 'حاسبة نمو طفلك',
      subtitle: 'اطمئن على الوزن والطول مقارنة بمنحنيات النمو العالمية',
      meta: 'من الولادة حتى 5 سنوات',
      icon: Activity,
      iconBg: 'bg-[#ECFDF5]',
      iconColor: 'text-[#059669]',
      hoverBorder: 'hover:border-[#059669]/45',
    },
    {
      id: 'guide',
      route: 'guide',
      title: 'دليل الطوارئ والتطعيمات',
      subtitle: 'علامات الخطر، الأمراض الموسمية، وجدول تطعيمات مصر',
      meta: 'مرجع طبي للأسرة',
      icon: BookOpen,
      iconBg: 'bg-[#FEE2E2]',
      iconColor: 'text-[#DC2626]',
      hoverBorder: 'hover:border-[#DC2626]/40',
    },
    {
      id: 'clinic',
      route: 'clinic',
      title: 'مواعيد العيادة والجولة',
      subtitle: 'أوقات العمل الأسبوعية، الخريطة، الأخبار، وصور العيادة',
      meta: 'الاتجاهات والصور',
      icon: Clock,
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#D97706]',
      hoverBorder: 'hover:border-[#D97706]/45',
    },
    {
      id: 'game',
      route: 'game',
      title: 'لعبة الأبطال الصغار',
      subtitle: 'لعبة تطابق مجانية وهادئة تسلي طفلك في وقت الانتظار',
      meta: 'مناسبة للأطفال مجانًا',
      icon: Gamepad2,
      iconBg: 'bg-[#F3E8FF]',
      iconColor: 'text-[#7C3AED]',
      hoverBorder: 'hover:border-[#7C3AED]/45',
    },
    {
      id: 'doctor-dashboard',
      action: onOpenDashboard,
      title: 'لوحة الطبيب والاستقبال',
      subtitle: 'إدارة الدور، الأكواد السرية، التقييمات، وإعدادات العيادة',
      meta: 'دخول محمي برمز الطبيب',
      icon: Lock,
      iconBg: 'bg-[#0F2942]',
      iconColor: 'text-white',
      hoverBorder: 'hover:border-[#0F2942]/60',
    },
    {
      id: 'sitemap',
      route: 'sitemap',
      title: 'خريطة الموقع',
      subtitle: 'كل صفحات وخدمات العيادة مرتبة في صفحة واحدة للتنقل',
      meta: 'وصول شامل وسريع',
      icon: Map,
      iconBg: 'bg-[#F1F5F9]',
      iconColor: 'text-[#334155]',
      hoverBorder: 'hover:border-[#0F2942]/35',
    },
  ];

  return (
    <section id="explore" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl mb-8">
        <p className="text-sm font-medium text-[#0D9488] mb-1.5">
          تصفح أسرع · كل خدمة في صفحتها المخصصة
        </p>
        <h2 className="font-display text-balance text-2xl sm:text-4xl font-extrabold text-[#0F2942]">
          أين تريد أن تبدأ الآن؟
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => (tile.action ? tile.action() : tile.route && onNavigate(tile.route))}
              className={`group flex flex-col justify-between rounded-[1.75rem] border border-[#0F2942]/8 bg-white p-5 sm:p-6 text-right shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${tile.hoverBorder} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] cursor-pointer`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div
                    className={`flex h-13 w-13 items-center justify-center rounded-2xl ${tile.iconBg} ${tile.iconColor} transition-transform duration-200 group-hover:scale-110`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <ArrowLeft className="h-5 w-5 text-[#94A3B8] transition-all duration-200 group-hover:-translate-x-1 group-hover:text-[#0F2942]" />
                </div>

                <h3 className="font-display text-lg font-extrabold text-[#0F2942] leading-snug">
                  {tile.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A6580]">{tile.subtitle}</p>
              </div>

              <p className="mt-4 pt-3 border-t border-[#0F2942]/6 text-xs font-bold text-[#35516B] tabular-nums">
                {tile.meta}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
