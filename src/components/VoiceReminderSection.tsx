import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  MessageCircle,
  Pause,
  PhoneCall,
  Play,
  Trash2,
  Upload,
  Volume2,
  CheckCheck,
} from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';
import { UploadedAudioMeta } from '../types/clinic';
import { PlayfulStarSvg, WaveDividerGentle } from './PlayfulShapes';

interface VoiceReminderSectionProps {
  audioUrl: string | null;
  audioMeta: UploadedAudioMeta | null;
  playbackSpeed: number;
  onPlaybackSpeedChange: (speed: number) => void;
  onUploadAudio: (file: File) => Promise<void>;
  onRemoveAudio: () => Promise<void>;
  onSimulateCall: () => void;
}

const SPEED_OPTIONS = [1, 1.1, 1.2, 1.3];

export function VoiceReminderSection({
  audioUrl,
  audioMeta,
  playbackSpeed,
  onPlaybackSpeedChange,
  onUploadAudio,
  onRemoveAudio,
  onSimulateCall,
}: VoiceReminderSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.preservesPitch = true;
    }
  }, [playbackSpeed, audioUrl]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|webm|aac)$/i.test(file.name)) {
      setUploadError('يرجى اختيار ملف صوتي بصيغة MP3 أو WAV أو M4A أو OGG.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('حجم الملف كبير جدًا. الحد الأقصى المسموح 15 ميجابايت.');
      return;
    }
    await onUploadAudio(file);
  };

  const handleInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    await handleFile(e.target.files?.[0]);
    if (e.target) e.target.value = '';
  };

  const togglePlayback = () => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.playbackRate = playbackSpeed;
        audioRef.current.preservesPitch = true;
        audioRef.current.play().catch(() => setIsPlaying(false));
        setIsPlaying(true);
      }
      return;
    }

    // Friendly Arabic Speech fallback when no custom file uploaded yet
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (isPlaying) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      } else {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(CLINIC_INFO.voiceReminderScript);
        utter.lang = 'ar-EG';
        utter.rate = playbackSpeed;
        utter.onend = () => setIsPlaying(false);
        utter.onerror = () => setIsPlaying(false);
        setIsPlaying(true);
        window.speechSynthesis.speak(utter);
      }
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const barHeights = [36, 70, 48, 92, 60, 84, 42, 96, 68, 52, 80, 44, 74, 58, 86, 40];

  return (
    <section
      id="voice-reminder"
      className="relative overflow-hidden bg-[#FFF9F2] pt-14 sm:pt-18"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-12 right-[8%] h-72 w-72 rounded-full bg-[#F97316]/10 blur-3xl animate-float-slow" />
        <PlayfulStarSvg className="absolute top-16 left-[12%] w-8 text-[#F59E0B]/70 animate-spin-slow" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#EA580C] mb-2">
            التذكير الصوتي الذكي · رسالة الواتساب الفورية
          </p>
          <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
            المريض لا ينسى موعده أبدًا
          </h2>
          <p className="mt-3 text-base text-[#4A6580] leading-relaxed">
            يمكنك رفع ملف الصوت الخاص بك الآن للاستماع إليه وتجربة شكل اتصال التذكير الذي يصل
            قبل الكشف بساعة كاملة.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Voice Reminder Upload & Live Player */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-[2rem] bg-white border border-[#0F2942]/8 p-6 sm:p-8 shadow-lg shadow-[#0F2942]/5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1E8] text-[#F97316]">
                    <Volume2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                      رسالة التذكير قبل الموعد بساعة
                    </h3>
                    <p className="text-xs text-[#4A6580]">
                      {audioMeta
                        ? `تم استبداله بملف: ${audioMeta.name} · ${formatSize(audioMeta.sizeBytes)}`
                        : 'التسجيل الصوتي المعتمد للعيادة مدمج وجاهز للتشغيل'}
                    </p>
                  </div>
                </div>

                {audioMeta && (
                  <button
                    type="button"
                    onClick={onRemoveAudio}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#E6F7F5] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>استعادة التسجيل الأساسي</span>
                  </button>
                )}
              </div>

              {/* Exact Script Card */}
              <div className="rounded-2xl bg-[#FFF9F2] border border-[#F97316]/20 p-5 mb-6">
                <p className="text-xs font-bold text-[#EA580C] mb-1.5">نص الرسالة الصوتية</p>
                <p className="font-display text-lg sm:text-xl font-bold leading-relaxed text-[#0F2942]">
                  "{CLINIC_INFO.voiceReminderScript}"
                </p>
                <p className="mt-2.5 text-xs text-[#4A6580]">
                  ملاحظة: هذا التسجيل الثابت مخصص للمكالمة المجدولة قبل الموعد بساعة فقط (55–65 دقيقة قبل الكشف)، بينما يعرض لك زر «تجربة التذكير» الوقت المتبقي الفعلي لموعد كل حجز.
                </p>
              </div>

              {/* Waveform Player Row */}
              <div className="flex items-center gap-4 rounded-2xl bg-[#F6FBFF] border border-[#0F2942]/8 p-4 mb-6">
                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={isPlaying ? 'إيقاف الصوت' : 'تشغيل الرسالة الصوتية'}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F97316] text-white shadow-md shadow-[#F97316]/25 transition-transform duration-200 hover:scale-105 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 mr-0.5" />}
                </button>

                <div className="flex flex-1 items-end justify-between gap-1 h-12 px-2">
                  {barHeights.map((h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${h}%`,
                        animationDelay: `${(i % 6) * 0.12}s`,
                      }}
                      className={`w-full max-w-[10px] rounded-full transition-colors ${
                        isPlaying
                          ? 'bg-[#F97316] animate-sound-bar'
                          : 'bg-[#F97316]/35'
                      }`}
                    />
                  ))}
                </div>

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
                    onEnded={() => setIsPlaying(false)}
                    className="hidden"
                  />
                )}
              </div>

              {/* Compact Playback Speed Control */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <span className="text-xs font-bold text-[#4A6580]">سرعة تشغيل الرسالة الصوتية</span>
                <div className="inline-flex items-center gap-1 rounded-xl bg-[#F0F9F8] p-1">
                  {SPEED_OPTIONS.map((spd) => {
                    const active = Math.abs(playbackSpeed - spd) < 0.01;
                    return (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => onPlaybackSpeedChange(spd)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-[#F97316] shadow-sm'
                            : 'text-[#4A6580] hover:text-[#0F2942]'
                        }`}
                      >
                        {spd}x
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Drag & Drop Custom Audio Upload */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  await handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`rounded-2xl border-2 border-dashed p-5 text-center transition-all duration-200 cursor-pointer ${
                  isDragging
                    ? 'border-[#F97316] bg-[#FFF1E8]'
                    : 'border-[#0F2942]/18 bg-[#FBFDFF] hover:border-[#F97316] hover:bg-[#FFF9F2]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                  onChange={handleInputChange}
                  className="hidden"
                />
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1E8] text-[#F97316]">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="font-display text-base font-bold text-[#0F2942]">
                  {audioMeta ? 'اضغط لاختيار ملف صوتي آخر' : 'تريد تغيير التسجيل المعتمد؟ ارفع ملفًا بديلًا'}
                </p>
                <p className="mt-1 text-xs text-[#4A6580]">
                  يدعم ملفات MP3 · WAV · M4A · OGG ويُحفظ تلقائيًا داخل المتصفح لتجربته فورًا
                </p>
                {uploadError && (
                  <p className="mt-2 text-xs font-bold text-[#DC2626]">{uploadError}</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#0F2942]/8 pt-5">
              <p className="text-sm text-[#4A6580]">
                شاهد كيف يرن هاتف المريض وتصله الرسالة قبل الكشف بساعة.
              </p>
              <button
                type="button"
                onClick={onSimulateCall}
                className="inline-flex items-center gap-2 rounded-full bg-[#0F2942] px-5 py-3 text-sm font-bold text-white transition-all duration-200 hover:bg-[#1A3F63] hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
              >
                <PhoneCall className="h-4 w-4 text-[#FDBA74]" />
                <span>محاكاة اتصال التذكير الآن</span>
              </button>
            </div>
          </div>

          {/* WhatsApp Confirmation Live Preview */}
          <div className="lg:col-span-5 flex flex-col rounded-[2rem] bg-[#E8F5EB] border border-[#16A34A]/18 overflow-hidden shadow-lg shadow-[#16A34A]/8">
            <div className="flex items-center gap-3 bg-[#15803D] px-6 py-4 text-white">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/18">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-base font-bold leading-tight">
                  {CLINIC_INFO.brandShort}
                </p>
                <p className="text-xs text-white/85">رسالة تأكيد الحجز التلقائية عبر واتساب</p>
              </div>
            </div>

            <div className="flex-1 p-5 sm:p-6 bg-[#ECE5DD]/65 flex flex-col justify-center">
              <div className="rounded-2xl rounded-tr-sm bg-white p-5 shadow-sm border border-black/5 text-sm leading-relaxed text-[#1F2937]">
                <p className="font-bold text-[#0F2942] mb-2">
                  تم تأكيد حجزكم بنجاح ✓
                </p>
                <p>
                  مرحبًا ولي الأمر، تم تسجيل كشف الطفل <strong>(يوسف محمد)</strong> في عيادة{' '}
                  <strong>{CLINIC_INFO.doctorFullName}</strong> لطب الأطفال.
                </p>
                <div className="my-3 space-y-1.5 rounded-xl bg-[#F0FDF4] p-3 text-xs font-medium text-[#166534] tabular-nums">
                  <p>رقم الأولوية في الدور: #2</p>
                  <p>موعد الكشف المتوقع: 5:00 م</p>
                  <p>التذكير الصوتي سيصلك: 4:00 م</p>
                  <p>يرجى الحضور قبل الموعد بـ 5 دقائق: 4:55 م</p>
                </div>
                <p className="text-xs text-[#4B5563]">
                  يمكنك في أي وقت الدخول برقم هاتفك لتأخير الموعد أو إلغائه حسب ظروفك.
                </p>
                <div className="mt-2.5 flex items-center justify-end gap-1 text-[11px] text-[#6B7280] tabular-nums">
                  <span>3:15 م</span>
                  <CheckCheck className="h-3.5 w-3.5 text-[#0EA5E9]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <WaveDividerGentle topFill="#FFF9F2" bottomFill="#FFFFFF" />
    </section>
  );
}
