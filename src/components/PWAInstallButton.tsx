import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#0F2942] border border-[#0F2942]/12 shadow-sm transition-all duration-200 hover:border-[#0D9488] hover:text-[#0D9488] whitespace-nowrap cursor-pointer'
            : 'inline-flex items-center gap-2.5 rounded-full bg-[#0F2942] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-[#1A3F63] hover:-translate-y-0.5 whitespace-nowrap cursor-pointer'
        }
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0" />
        )}
        <span>{isInstallable ? 'تثبيت تطبيق العيادة على الهاتف' : 'أضف التطبيق لشاشتك الرئيسية'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="طريقة تثبيت تطبيق العيادة على الهاتف"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-[#0F2942]/10 animate-soft-pop text-right">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="إغلاق الإرشادات"
              className="absolute top-4 left-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#F6FBFF] text-[#0F2942] hover:bg-[#E6F7F5] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F7F5] text-[#0D9488] mb-4">
              {isIOS ? <Share className="h-6 w-6" /> : <Smartphone className="h-6 w-6" />}
            </div>

            <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
              تثبيت تطبيق عيادة د. رضوان
            </h3>

            {isIOS ? (
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#35516B] list-decimal list-inside">
                <li>اضغط على زر <strong>المشاركة (Share)</strong> أسفل متصفح Safari.</li>
                <li>مرر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</li>
                <li>اضغط <strong>إضافة</strong> لتظهر أيقونة العيادة على هاتفك فورًا.</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#35516B] list-decimal list-inside">
                <li>افتح قائمة المتصفح (النقاط الثلاث أعلى الشاشة).</li>
                <li>اختر <strong>تثبيت التطبيق (Install App)</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                <li>بعد التثبيت يمكنك تفعيل الإشعارات الدورية لمتابعة دور طفلك بسهولة.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-full bg-[#0D9488] py-3 text-sm font-bold text-white hover:bg-[#0F766E] transition-colors cursor-pointer"
            >
              فهمت، شكرًا
            </button>
          </div>
        </div>
      )}
    </>
  );
}
