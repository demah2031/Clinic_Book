import { ArrowRight, Map } from 'lucide-react';
import { APP_ROUTES, type AppRoute } from '../routes';

interface PageHeaderBarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function PageHeaderBar({ route, onNavigate }: PageHeaderBarProps) {
  const meta = APP_ROUTES[route];

  return (
    <div className="border-b border-[#0F2942]/8 bg-white/85 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#F6FBFF] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#0F2942] border border-[#0F2942]/10 transition-all hover:border-[#0D9488]/40 hover:text-[#0D9488] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4 shrink-0" />
            <span>الرئيسية</span>
          </button>
          <span className="text-[#CBD5E1]" aria-hidden="true">/</span>
          <span className="font-display text-sm sm:text-base font-extrabold text-[#0F2942] truncate">
            {meta.title}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('sitemap')}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#4A6580] hover:bg-[#F6FBFF] hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Map className="h-4 w-4 shrink-0" />
          <span>خريطة الموقع</span>
        </button>
      </div>
    </div>
  );
}
