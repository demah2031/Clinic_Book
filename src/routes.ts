export type AppRoute =
  | 'home'
  | 'queue'
  | 'booking'
  | 'reviews'
  | 'growth'
  | 'guide'
  | 'clinic'
  | 'game'
  | 'sitemap';

export interface RouteMeta {
  id: AppRoute;
  hash: string;
  title: string;
  shortLabel: string;
  description: string;
}

export const APP_ROUTES: Record<AppRoute, RouteMeta> = {
  home: {
    id: 'home',
    hash: '#/',
    title: 'الرئيسية',
    shortLabel: 'الرئيسية',
    description: 'الصفحة الرئيسية للعيادة، الخدمات، والوصول السريع لكل الأقسام.',
  },
  queue: {
    id: 'queue',
    hash: '#/queue',
    title: 'دور الكشف المباشر',
    shortLabel: 'الدور',
    description: 'تابع ترتيب الأدوار اليومي وحالة الدخول والوقت المتوقع للانتظار.',
  },
  booking: {
    id: 'booking',
    hash: '#/my-booking',
    title: 'حجزي ومتابعتي',
    shortLabel: 'حجزي',
    description: 'استعلم برقم الهاتف عن حجزك، الكود السري، التعديل، وإرسال التقييم.',
  },
  reviews: {
    id: 'reviews',
    hash: '#/reviews',
    title: 'لوحة الشرف وآراء الأهالي',
    shortLabel: 'آراء الناس',
    description: 'عاوز تعرف الناس بتقول إيه عننا؟ اقرأ تجارب وكلمات أولياء الأمور.',
  },
  growth: {
    id: 'growth',
    hash: '#/growth',
    title: 'حاسبة نمو طفلك',
    shortLabel: 'حاسبة النمو',
    description: 'قارن وزن وطول طفلك بمنحنيات منظمة الصحة العالمية من الولادة حتى 5 سنوات.',
  },
  guide: {
    id: 'guide',
    hash: '#/guide',
    title: 'دليل الطوارئ والتطعيمات',
    shortLabel: 'الدليل الطبي',
    description: 'علامات الطوارئ، الحالات الشائعة، الأمراض الموسمية وجدول التطعيمات.',
  },
  clinic: {
    id: 'clinic',
    hash: '#/clinic',
    title: 'مواعيد العيادة والجولة',
    shortLabel: 'العيادة',
    description: 'أوقات العمل الأسبوعية، خريطة الموقع، آخر الأخبار، وصور العيادة.',
  },
  game: {
    id: 'game',
    hash: '#/game',
    title: 'لعبة الأبطال الصغار',
    shortLabel: 'لعبة',
    description: 'لعبة تطابق مجانية وهادئة تسلي طفلك أثناء الانتظار.',
  },
  sitemap: {
    id: 'sitemap',
    hash: '#/sitemap',
    title: 'خريطة الموقع',
    shortLabel: 'الخريطة',
    description: 'دليل شامل لكل صفحات وخدمات العيادة للتنقل السريع والسهل.',
  },
};

export function parseRouteFromHash(rawHash: string): AppRoute {
  const cleaned = (rawHash || '').trim().toLowerCase();
  if (!cleaned || cleaned === '#' || cleaned === '#/' || cleaned === '#top' || cleaned === '#services') {
    return 'home';
  }
  if (cleaned === '#/queue' || cleaned === '#priority') return 'queue';
  if (cleaned === '#/my-booking' || cleaned === '#my-booking') return 'booking';
  if (cleaned === '#/reviews' || cleaned === '#parent-reviews') return 'reviews';
  if (cleaned === '#/growth' || cleaned === '#growth-calculator') return 'growth';
  if (cleaned === '#/guide' || cleaned === '#medical-guide' || cleaned === '#health-board') return 'guide';
  if (cleaned === '#/clinic' || cleaned === '#clinic-hours' || cleaned === '#clinic-gallery') return 'clinic';
  if (cleaned === '#/game' || cleaned === '#kids-game') return 'game';
  if (cleaned === '#/sitemap' || cleaned === '#map') return 'sitemap';
  return 'home';
}
