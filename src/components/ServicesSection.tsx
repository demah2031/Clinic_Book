import { useState } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import { getServiceFee, SERVICES } from '../data/clinicData';
import { ClinicSettings, ServiceItem } from '../types/clinic';
import {
  PlayfulStarSvg,
  ServiceMiniIllustration,
  WaveDividerGentle,
} from './PlayfulShapes';

interface ServicesSectionProps {
  settings: ClinicSettings;
  onSelectService: (service: ServiceItem) => void;
}

export function ServicesSection({ settings, onSelectService }: ServicesSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section id="services" className="relative bg-white pt-12 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0D9488] mb-2">
              <PlayfulStarSvg className="w-4 h-4 text-[#F97316]" />
              <span>خدمات العيادة للأطفال وحديثي الولادة</span>
            </div>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              كل ما يحتاجه طفلك من رعاية في مكان واحد
            </h2>
          </div>
          <p className="max-w-sm text-base text-[#4A6580] leading-relaxed">
            اختر الخدمة المناسبة ليتم توجيهك فورًا إلى الحجز وحجز دورك بأسبقية التسجيل.
          </p>
        </div>

        {/* Asymmetric Lively Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {SERVICES.map((service, index) => {
            const isFeatured = index === 0;
            const hasImage = Boolean(service.image && !failedImages[service.id]);

            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onSelectService(service)}
                className={`group relative flex flex-col overflow-hidden text-right organic-card-corner border border-[#0F2942]/8 bg-[#FBFDFF] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#0F2942]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] cursor-pointer ${
                  isFeatured ? 'md:col-span-2 lg:flex-row' : ''
                }`}
              >
                {/* Visual Area */}
                <div
                  className={`relative overflow-hidden shrink-0 ${
                    isFeatured
                      ? 'h-56 sm:h-64 lg:h-auto lg:w-[52%]'
                      : 'h-48 w-full'
                  }`}
                  style={{ backgroundColor: service.accentBg }}
                >
                  {hasImage ? (
                    <img
                      src={service.image}
                      alt={service.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [service.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <ServiceMiniIllustration
                      variant={
                        service.illustrationKey === 'emergency' ? 'emergency' : 'nutrition'
                      }
                      color={service.accentColor}
                    />
                  )}

                  {/* Subtle organic corner overlay accent */}
                  <div
                    className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full opacity-20 transition-transform duration-300 group-hover:scale-125"
                    style={{ backgroundColor: service.accentColor }}
                    aria-hidden="true"
                  />
                </div>

                {/* Content Area */}
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-[#4A6580] tabular-nums">
                      <span>{service.orderLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {service.durationMinutes} دقيقة
                      </span>
                      {settings.showPrices && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#0F2942]">
                            {getServiceFee(service.id, settings)} جنيه
                          </span>
                        </>
                      )}
                    </div>

                    <h3
                      className={`mt-2.5 font-display font-extrabold text-[#0F2942] group-hover:text-[#0D9488] transition-colors ${
                        isFeatured ? 'text-2xl sm:text-3xl' : 'text-xl'
                      }`}
                    >
                      {service.title}
                    </h3>

                    <p className="mt-2.5 text-[15px] leading-relaxed text-[#4A6580]">
                      {service.shortDesc}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#0F2942]/8 pt-4">
                    <span
                      className="font-display text-sm font-bold"
                      style={{ color: service.accentColor }}
                    >
                      احجز هذه الخدمة
                    </span>
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-x-1"
                      style={{
                        backgroundColor: service.accentBg,
                        color: service.accentColor,
                      }}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <WaveDividerGentle topFill="#FFFFFF" bottomFill="#F0F9F8" />
    </section>
  );
}
