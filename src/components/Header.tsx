import { useEffect, useRef, useState } from 'react';
import {
  Award,
  CalendarPlus,
  Home,
  ListOrdered,
  Map,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';
import type { AppRoute } from '../routes';

interface HeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
  onOpenDashboard: () => void;
}

const DESKTOP_NAV: Array<{ route: AppRoute; label: string }> = [
  { route: 'queue', label: 'دور الكشف' },
  { route: 'booking', label: 'حجزي' },
  { route: 'reviews', label: 'آراء الناس' },
  { route: 'sitemap', label: 'خريطة الموقع' },
];

const MOBILE_DRAWER_NAV: Array<{ route: AppRoute; label: string }> = [
  { route: 'home', label: 'الصفحة الرئيسية' },
  { route: 'queue', label: 'دور الكشف المباشر' },
  { route: 'booking', label: 'حجزي وكودي السري' },
  { route: 'reviews', label: 'لوحة الشرف وآراء الأهالي' },
  { route: 'growth', label: 'حاسبة نمو طفلك' },
  { route: 'guide', label: 'دليل الطوارئ والتطعيمات' },
  { route: 'clinic', label: 'مواعيد العيادة والجولة' },
  { route: 'game', label: 'لعبة الأبطال الصغار' },
  { route: 'sitemap', label: 'خريطة الموقع' },
];

const MOBILE_TABS: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: 'home', label: 'الرئيسية', icon: Home },
  { route: 'queue', label: 'الدور', icon: ListOrdered },
  { route: 'booking', label: 'حجزي', icon: Search },
  { route: 'reviews', label: 'الآراء', icon: Award },
  { route: 'sitemap', label: 'الخريطة', icon: Map },
];

export function Header({
  activeRoute,
  onNavigate,
  onOpenBooking,
  onOpenDashboard,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 w-full transition-all duration-200 ${
          scrolled
            ? 'bg-white/92 backdrop-blur-md shadow-sm border-b border-[#0F2942]/8'
            : 'bg-[#F6FBFF]/88 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-14 md:h-18">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home');
            }}
            className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 hover:text-[#0D9488] transition-colors"
          >
            {CLINIC_INFO.brandShort}
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-[15px] font-medium text-[#35516B]">
            {DESKTOP_NAV.map((link) => {
              const isActive = activeRoute === link.route;
              return (
                <button
                  key={link.route}
                  type="button"
                  onClick={() => handleNavClick(link.route)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer after:content-[''] after:absolute after:bottom-0 after:right-0 after:h-0.5 after:bg-[#0D9488] after:rounded-full after:transition-all after:duration-200 ${
                    isActive
                      ? 'text-[#0D9488] font-bold after:w-full'
                      : 'hover:text-[#0D9488] after:w-0 hover:after:w-full'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenDashboard}
              className="relative py-1 whitespace-nowrap shrink-0 text-[#0F2942] font-extrabold hover:text-[#0D9488] transition-colors cursor-pointer after:content-[''] after:absolute after:bottom-0 after:right-0 after:h-0.5 after:w-0 after:bg-[#0D9488] after:rounded-full after:transition-all after:duration-200 hover:after:w-full"
            >
              لوحة الطبيب
            </button>
          </nav>

          {/* Zone 3: Single primary CTA + mobile menu toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenBooking();
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#0D9488] px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-[#0D9488]/20 transition-all duration-200 hover:bg-[#0F766E] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CalendarPlus className="h-4 w-4 shrink-0" />
              <span>احجز الآن</span>
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#0F2942] hover:bg-[#E6F7F5] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Full Drawer */}
        {mobileMenuOpen && (
          <>
            <div
              className="md:hidden fixed inset-x-0 top-14 bottom-0 z-30 bg-[#0F2942]/18 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="md:hidden relative z-40 max-h-[75vh] overflow-y-auto border-t border-[#0F2942]/10 bg-white px-4 py-4 shadow-xl">
              <nav className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDashboard();
                  }}
                  className="mb-1 text-right rounded-xl px-4 py-3 text-sm font-extrabold text-white bg-[#0F2942] hover:bg-[#1A3F63] transition-colors cursor-pointer"
                >
                  لوحة الطبيب والاستقبال
                </button>
                {MOBILE_DRAWER_NAV.map((link) => {
                  const isActive = activeRoute === link.route;
                  return (
                    <button
                      key={link.route}
                      type="button"
                      onClick={() => handleNavClick(link.route)}
                      className={`text-right rounded-xl px-4 py-3 text-sm font-bold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#E6F7F5] text-[#0D9488]'
                          : 'text-[#0F2942] hover:bg-[#F6FBFF]'
                      }`}
                    >
                      {link.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </>
        )}
      </header>

      {/* Mobile Compact Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="التنقل السريع"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-[#0F2942]/10 bg-white/95 backdrop-blur-md shadow-[0_-4px_18px_rgba(15,41,66,0.06)]"
      >
        <div className="grid h-full grid-cols-5 items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeRoute === tab.route;
            return (
              <button
                key={tab.route}
                type="button"
                onClick={() => handleNavClick(tab.route)}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive ? 'text-[#0D9488]' : 'text-[#64748B] hover:text-[#0F2942]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
