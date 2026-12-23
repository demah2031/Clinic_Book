import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-2xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white shadow-xl"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>أنت غير متصل بالإنترنت — يتم عرض البيانات المحفوظة مؤقتًا</span>
    </div>
  );
}
