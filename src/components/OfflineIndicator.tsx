import { RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { triggerClinicVibration } from '../utils/soundPlayer';

interface OfflineIndicatorProps {
  syncStatus?: 'online' | 'syncing' | 'error' | 'offline';
  syncError?: string | null;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function OfflineIndicator({
  syncStatus = 'online',
  syncError,
  onRetry,
  isRetrying = false,
}: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  const prevDisconnectedRef = useRef(false);

  const isDeviceOffline = !isOnline || syncStatus === 'offline';
  const isServerUnreachable = !isDeviceOffline && (syncStatus === 'error' || Boolean(syncError));
  const showDisconnectedAlert = isDeviceOffline || isServerUnreachable;

  useEffect(() => {
    if (showDisconnectedAlert && !prevDisconnectedRef.current) {
      triggerClinicVibration([220, 90, 220]);
    }
    prevDisconnectedRef.current = showDisconnectedAlert;
  }, [showDisconnectedAlert]);

  if (!showDisconnectedAlert) return null;

  return (
    <>
      {/* Full-screen unmistakable red border frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[75] border-[5px] sm:border-[6px] border-[#DC2626] shadow-[inset_0_0_28px_rgba(220,38,38,0.42)]"
      />

      {/* Sticky Top Red Warning Banner */}
      <div
        role="alert"
        aria-live="assertive"
        className="fixed inset-x-2 sm:inset-x-4 top-2 z-[80] mx-auto max-w-4xl rounded-2xl border-2 border-[#FCA5A5] bg-[#B91C1C] px-4 py-3 text-white shadow-2xl animate-soft-pop"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FEE2E2] animate-pulse">
              <WifiOff className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm sm:text-base font-extrabold leading-snug">
                {isDeviceOffline
                  ? 'انتبه: الإنترنت غير متصل الآن (البيانات أو الواي فاي مقفولة)!'
                  : 'انتبه: لا يمكن الوصول لسيرفر العيادة عبر الإنترنت الآن!'}
              </p>
              <p className="mt-0.5 text-xs text-[#FEE2E2] leading-relaxed">
                {isDeviceOffline
                  ? 'بدون إنترنت لن تصلك تحديثات الدور ولا تنبيهات الطبيب — افتح بيانات الهاتف أو الواي فاي فورًا لتعمل الخدمة.'
                  : `${syncError || 'تأكد من وجود إنترنت فعّال على خطك'} — البيانات الظاهرة قديمة ولن تصلك التنبيهات حتى يعود الاتصال.`}
              </p>
            </div>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#B91C1C] shadow-sm hover:bg-[#FEE2E2] disabled:opacity-60 shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
              <span>{isRetrying ? 'جاري الفحص...' : 'تحديث الاتصال الآن'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Compact Badge so status stays obvious even after scrolling */}
      <div
        role="status"
        className="fixed bottom-16 md:bottom-4 left-3 z-[76] inline-flex items-center gap-2 rounded-full border border-[#FCA5A5] bg-[#DC2626] px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-xl"
      >
        <WifiOff className="h-3.5 w-3.5 shrink-0" />
        <span>{isDeviceOffline ? 'الإنترنت مقطوع — لا توجد تحديثات' : 'فشل الاتصال بالعيادة'}</span>
      </div>
    </>
  );
}
