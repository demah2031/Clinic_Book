import { useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Sparkles, X, ZoomIn } from 'lucide-react';
import { CLINIC_GALLERY } from '../data/clinicData';
import { PlayfulStarSvg, WaveDividerGentle } from './PlayfulShapes';

export function ClinicGallerySection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const goNext = () => {
    if (activeIndex == null) return;
    setActiveIndex((activeIndex + 1) % CLINIC_GALLERY.length);
  };

  const goPrev = () => {
    if (activeIndex == null) return;
    setActiveIndex((activeIndex - 1 + CLINIC_GALLERY.length) % CLINIC_GALLERY.length);
  };

  const activePhoto = activeIndex != null ? CLINIC_GALLERY[activeIndex] : null;

  return (
    <section
      id="clinic-gallery"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F6FBFF] to-[#FFF9F2] pt-14 sm:pt-18"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-20 left-[10%] h-72 w-72 rounded-full bg-[#0EA5E9]/10 blur-3xl animate-blob-breathe" />
        <div className="absolute bottom-10 right-[6%] h-64 w-64 rounded-full bg-[#0D9488]/10 blur-3xl animate-float-slow" />
        <PlayfulStarSvg className="absolute top-12 right-[15%] w-7 text-[#F59E0B]/70 animate-spin-slow" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0D9488] mb-2">
              <Camera className="h-4 w-4" />
              <span>جولة مصورة داخل العيادة</span>
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              بيئة آمنة ومحببة صُممت لراحة طفلك
            </h2>
          </div>
          <p className="max-w-sm text-sm text-[#4A6580] leading-relaxed flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#F97316] shrink-0" />
            <span>اضغط على أي صورة لتكبيرها ومشاهدة أجواء العيادة عن قرب.</span>
          </p>
        </div>

        {/* Interactive Gallery Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {CLINIC_GALLERY.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group relative overflow-hidden rounded-[2rem] bg-white border border-[#0F2942]/10 text-right shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#0D9488]/12 cursor-pointer"
            >
              <div className="relative h-56 w-full overflow-hidden bg-[#E6F7F5]">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F2942]/65 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-95" />

                <span className="absolute top-3.5 right-3.5 rounded-full bg-white/92 backdrop-blur-sm px-3 py-1 text-xs font-extrabold text-[#0D9488] shadow-sm">
                  {item.badge}
                </span>

                <span className="absolute top-3.5 left-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#0F2942]/55 text-white opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:opacity-100 group-hover:scale-105">
                  <ZoomIn className="h-4 w-4" />
                </span>

                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <h3 className="font-display text-lg font-extrabold leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-white/85 line-clamp-2">{item.subtitle}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/80 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] bg-white shadow-2xl border border-white/20 animate-soft-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="إغلاق الصورة"
              className="absolute top-4 left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative bg-[#0F2942]">
              <img
                src={activePhoto.image}
                alt={activePhoto.title}
                className="w-full max-h-[70vh] object-contain mx-auto"
              />
              <button
                type="button"
                onClick={goPrev}
                aria-label="الصورة السابقة"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0F2942] shadow-lg hover:bg-white cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="الصورة التالية"
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0F2942] shadow-lg hover:bg-white cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#0D9488]">{activePhoto.badge}</span>
                <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                  {activePhoto.title}
                </h3>
                <p className="text-sm text-[#4A6580]">{activePhoto.subtitle}</p>
              </div>
              <span className="text-xs font-bold text-[#4A6580] tabular-nums">
                {(activeIndex ?? 0) + 1} / {CLINIC_GALLERY.length}
              </span>
            </div>
          </div>
        </div>
      )}

      <WaveDividerGentle topFill="#FFF9F2" bottomFill="#FFFFFF" />
    </section>
  );
}
