import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Volume2, X } from 'lucide-react';
import {
  CLINIC_INFO,
  formatTimeArabic,
  getRemainingTimeArabic,
  getTodayIso,
  shiftTime,
} from '../data/clinicData';

interface IncomingCallPreviewProps {
  isOpen: boolean;
  childName: string;
  appointmentTime: string;
  appointmentDate?: string;
  audioUrl: string | null;
  playbackSpeed: number;
  hasCustomAudio: boolean;
  onClose: () => void;
}

export function IncomingCallPreview({
  isOpen,
  childName,
  appointmentTime,
  appointmentDate,
  audioUrl,
  playbackSpeed,
  hasCustomAudio,
  onClose,
}: IncomingCallPreviewProps) {
  const [phase, setPhase] = useState<'ringing' | 'answered'>('ringing');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mode, setMode] = useState<'fixed_1h' | 'dynamic'>('fixed_1h');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const effectiveDate = appointmentDate || getTodayIso();
  const remaining = getRemainingTimeArabic(effectiveDate, appointmentTime);
  const reminderCallTime = shiftTime(appointmentTime, -60);

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const playForMode = (targetMode: 'fixed_1h' | 'dynamic') => {
    stopAllAudio();
    if (targetMode === 'fixed_1h' && audioUrl && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.preservesPitch = true;
      audioRef.current.play().catch(() => {});
      return;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const sentence =
        targetMode === 'dynamic' ? remaining.spokenSentence : CLINIC_INFO.voiceReminderScript;
      const utter = new SpeechSynthesisUtterance(sentence);
      utter.lang = 'ar-EG';
      utter.rate = playbackSpeed;
      window.speechSynthesis.speak(utter);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopAllAudio();
      setPhase('ringing');
      setElapsedSec(0);
      return;
    }
    setPhase('ringing');
    setElapsedSec(0);
    setMode('fixed_1h');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || phase !== 'answered') return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, phase]);

  const handleAnswer = () => {
    setPhase('answered');
    playForMode(mode);
  };

  const handleSwitchMode = (nextMode: 'fixed_1h' | 'dynamic') => {
    setMode(nextMode);
    if (phase === 'answered') {
      playForMode(nextMode);
    }
  };

  const handleHangup = () => {
    stopAllAudio();
    onClose();
  };

  if (!isOpen) return null;

  const formattedElapsed = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(
    elapsedSec % 60
  ).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/65 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="محاكاة اتصال التذكير الصوتي قبل الموعد بساعة"
    >
      <div className="relative w-full max-w-sm rounded-[2.75rem] bg-gradient-to-b from-[#0F2942] via-[#123859] to-[#0B1F33] p-8 text-center text-white shadow-2xl border border-white/15 animate-soft-pop overflow-hidden">
        {/* Ambient ripples when ringing */}
        <div
          className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 h-40 w-40 rounded-full border-2 border-[#2DD4BF]/40 animate-ripple-ring"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 h-40 w-40 rounded-full border-2 border-[#FDBA74]/30 animate-ripple-ring"
          style={{ animationDelay: '0.6s' }}
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={handleHangup}
          aria-label="إغلاق المحاكاة"
          className="absolute top-5 left-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium text-[#99F6E4]">
          {phase === 'ringing' ? 'مكالمة تذكير واردة قبل الموعد بساعة' : 'جاري تشغيل الرسالة الصوتية'}
        </p>

        <div className="relative mx-auto mt-8 mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#0D9488] to-[#0EA5E9] shadow-xl shadow-[#0D9488]/30">
          {phase === 'ringing' ? (
            <Phone className="h-10 w-10 text-white animate-ring-shake" />
          ) : (
            <Volume2 className="h-10 w-10 text-white" />
          )}
        </div>

        <h3 className="font-display text-2xl font-extrabold">{CLINIC_INFO.brandShort}</h3>
        <p className="mt-1 text-sm text-white/80 tabular-nums">
          تذكير بكشف {childName} · {effectiveDate} · {formatTimeArabic(appointmentTime)}
        </p>
        <p className="mt-2 inline-flex items-center rounded-full bg-white/12 px-3 py-1 text-xs font-bold text-[#99F6E4] tabular-nums">
          {remaining.text}
        </p>

        {/* Playback Mode Toggle */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-white/10 p-1 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => handleSwitchMode('fixed_1h')}
            className={`rounded-xl py-2 px-2 transition-colors cursor-pointer ${
              mode === 'fixed_1h'
                ? 'bg-[#0D9488] text-white shadow-sm'
                : 'text-white/75 hover:text-white'
            }`}
          >
            تسجيل قبل ساعة
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('dynamic')}
            className={`rounded-xl py-2 px-2 transition-colors cursor-pointer ${
              mode === 'dynamic'
                ? 'bg-[#F97316] text-white shadow-sm'
                : 'text-white/75 hover:text-white'
            }`}
          >
            الوقت المتبقي الفعلي
          </button>
        </div>

        {phase === 'answered' ? (
          <div className="mt-5 space-y-4">
            <p className="font-mono text-lg font-bold text-[#FDE68A] tabular-nums">
              {formattedElapsed}
            </p>
            <div className="flex items-end justify-center gap-1.5 h-10">
              {[40, 85, 60, 100, 75, 45, 90, 55].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }}
                  className="w-1.5 rounded-full bg-[#2DD4BF] animate-sound-bar"
                />
              ))}
            </div>
            <div className="rounded-2xl bg-white/10 p-4 text-sm leading-relaxed text-white/95">
              "{mode === 'dynamic' ? remaining.spokenSentence : CLINIC_INFO.voiceReminderScript}"
            </div>
            <p className="text-[11px] text-white/70 leading-relaxed tabular-nums">
              {mode === 'dynamic'
                ? 'يتم نطق الرسالة بالوقت المتبقي الفعلي حتى موعد الكشف عبر المتصفح.'
                : hasCustomAudio
                ? `ملف الصوت البديل — مجدول للإرسال الساعة ${formatTimeArabic(reminderCallTime)} (قبل الموعد بساعة).`
                : `التسجيل المعتمد — مجدول للاتصال الساعة ${formatTimeArabic(reminderCallTime)} (قبل الموعد بساعة فقط).`}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-xs leading-relaxed text-white/75 tabular-nums">
            {mode === 'fixed_1h'
              ? `هذا التسجيل مخصص للمكالمة المجدولة قبل الموعد بساعة (${formatTimeArabic(reminderCallTime)}). اضغط "رد" للتجربة أو بدّل إلى "الوقت المتبقي الفعلي".`
              : 'سيتم نطق رسالة صوتية ديناميكية توضح الوقت المتبقي الفعلي من الآن حتى موعد الكشف.'}
          </p>
        )}

        {audioUrl && (
          <audio
            key={audioUrl}
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            onLoadedMetadata={(e) => {
              e.currentTarget.playbackRate = playbackSpeed;
              e.currentTarget.preservesPitch = true;
            }}
            className="hidden"
          />
        )}

        <div className="mt-8 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={handleHangup}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-[#DC2626] text-white shadow-lg hover:bg-[#B91C1C] transition-transform hover:scale-105 cursor-pointer"
            aria-label="إنهاء المكالمة"
          >
            <PhoneOff className="h-7 w-7" />
          </button>

          {phase === 'ringing' && (
            <button
              type="button"
              onClick={handleAnswer}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg hover:bg-[#15803D] transition-transform hover:scale-105 animate-pulse cursor-pointer"
              aria-label="رد على الاتصال"
            >
              <Phone className="h-7 w-7" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
