import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Menu, X } from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';

interface HeaderProps {
  onOpenBooking: () => void;
  onOpenDashboard: () => void;
}

const NAV_LINKS = [
  { href: '#services', label: 'الخدمات' },
  { href: '#priority', label: 'أولوية الحجز' },
  { href: '#clinic-hours', label: 'مواعيد العمل' },
  { href: '#medical-guide', label: 'دليل الطوارئ' },
  { href: '#my-booking', label: 'حجزي' },
];

export function Header({ onOpenBooking, onOpenDashboard }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile dropdown when tapping outside header or pressing Escape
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

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 w-full transition-all duration-200 ${
        scrolled
          ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-[#0F2942]/8'
          : 'bg-[#F6FBFF]/80 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16 md:h-20">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={() => setMobileMenuOpen(false)}
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 hover:text-[#0D9488] transition-colors"
        >
          {CLINIC_INFO.brandShort}
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-[15px] font-medium text-[#35516B]">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#0D9488] transition-colors after:content-[''] after:absolute after:bottom-0 after:right-0 after:h-0.5 after:w-0 after:bg-[#0D9488] after:rounded-full after:transition-all after:duration-200 hover:after:w-full"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenDashboard}
            className="relative py-1 whitespace-nowrap shrink-0 text-[#0F2942] font-bold hover:text-[#0D9488] transition-colors cursor-pointer"
          >
            لوحة الطبيب
          </button>
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenBooking();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#0D9488]/20 transition-all duration-200 hover:bg-[#0F766E] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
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

      {/* Mobile Dropdown Navigation + Tap-outside scrim */}
      {mobileMenuOpen && (
        <>
          <div
            className="md:hidden fixed inset-x-0 top-16 bottom-0 z-30 bg-[#0F2942]/15 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="md:hidden relative z-40 border-t border-[#0F2942]/10 bg-white px-4 py-4 shadow-xl">
            <nav className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-base font-medium text-[#0F2942] hover:bg-[#E6F7F5] hover:text-[#0D9488] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDashboard();
                }}
                className="text-right rounded-xl px-4 py-3 text-base font-bold text-[#0D9488] bg-[#E6F7F5]/60 hover:bg-[#E6F7F5] transition-colors cursor-pointer"
              >
                لوحة الطبيب والاستقبال
              </button>
            </nav>
          </div>
        </>
      )}
    </header>
  );
}
