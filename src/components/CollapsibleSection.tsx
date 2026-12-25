import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleSectionProps {
  id?: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  accentBg?: string;
  accentText?: string;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}

export function CollapsibleSection({
  id,
  title,
  subtitle,
  icon,
  accentBg = 'bg-[#E6F7F5]',
  accentText = 'text-[#0D9488]',
  defaultOpen = false,
  children,
  className = '',
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section id={id} className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>
      <div className="overflow-hidden rounded-[2rem] border border-[#0F2942]/10 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex w-full items-center justify-between gap-4 px-5 py-5 sm:px-7 sm:py-6 text-right transition-colors hover:bg-[#F6FBFF]/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0D9488]"
        >
          <div className="flex items-center gap-4 min-w-0">
            {icon && (
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${accentBg} ${accentText} transition-transform duration-200 ${
                  isOpen ? 'scale-105' : ''
                }`}
              >
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-[#0F2942] leading-snug">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs sm:text-sm text-[#4A6580] line-clamp-2">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-xs font-bold text-[#0D9488]">
              {isOpen ? 'إخفاء' : 'عرض التفاصيل'}
            </span>
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6FBFF] text-[#0F2942] border border-[#0F2942]/8 transition-transform duration-300 ${
                isOpen ? 'rotate-180 bg-[#E6F7F5] text-[#0D9488]' : ''
              }`}
            >
              <ChevronDown className="h-5 w-5" />
            </span>
          </div>
        </button>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-[#0F2942]/8">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
