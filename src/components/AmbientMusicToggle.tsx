import { useEffect, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
import { ambientMusic } from '../utils/ambientMusic';

export function AmbientMusicToggle() {
  const [userEnabled, setUserEnabled] = useState(() => ambientMusic.isEnabledByUser());
  const [isPlaying, setIsPlaying] = useState(() => ambientMusic.getIsPlaying());

  useEffect(() => {
    const unsub = ambientMusic.subscribe((playing) => {
      setIsPlaying(playing);
      setUserEnabled(ambientMusic.isEnabledByUser());
    });
    return unsub;
  }, []);

  const handleToggle = async () => {
    const next = await ambientMusic.toggle();
    setUserEnabled(next);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={userEnabled}
      title={userEnabled ? 'إيقاف الموسيقى الهادئة' : 'تشغيل موسيقى هادئة في الخلفية'}
      className={`fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-[45] inline-flex min-h-[42px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
        userEnabled
          ? 'border-[#0D9488]/35 bg-[#0D9488] text-white shadow-[#0D9488]/25'
          : 'border-[#0F2942]/12 bg-white/92 text-[#0F2942] hover:border-[#0D9488]/40 hover:text-[#0D9488]'
      }`}
    >
      {userEnabled ? (
        <Music className={`h-4 w-4 shrink-0 ${isPlaying ? 'animate-pulse' : ''}`} />
      ) : (
        <VolumeX className="h-4 w-4 shrink-0 text-[#64748B]" />
      )}
      <span className="whitespace-nowrap">
        {userEnabled ? (isPlaying ? 'موسيقى هادئة شغالة' : 'متوقفة أثناء التنبيه') : 'موسيقى هادئة'}
      </span>
    </button>
  );
}
