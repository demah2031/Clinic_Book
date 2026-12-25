import { useEffect, useState } from 'react';
import {
  Check,
  CheckCheck,
  ClipboardCheck,
  MessageCircle,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { CLINIC_INFO } from '../data/clinicData';
import { UploadedAudioMeta } from '../types/clinic';
import { playClinicSound, stopClinicAudio } from '../utils/soundPlayer';

interface VoiceReminderSectionProps {
  audioUrl: string | null;
  audioMeta: UploadedAudioMeta | null;
  playbackSpeed: number;
  onSimulateCall: () => void;
}

const CHECKLIST_STORAGE_KEY = 'radwan_visit_prep_checklist_v1';

const PREP_ITEMS: Array<{ id: string; label: string; hint: string }> = [
  {
    id: 'vaccines',
    label: 'كارت أو دفتر التطعيمات',
    hint: 'لمراجعة الجرعات السابقة والمواعيد القادمة',
  },
  {
    id: 'labs',
    label: 'التحاليل أو الأشعة السابقة',
    hint: 'خصوصًا لو كان الكشف متابعة أو حالة متكررة',
  },
  {
    id: 'meds',
    label: 'أسماء الأدوية الحالية والجرعات',
    hint: 'صوّر علب الأدوية بهاتفك لسهولة العرض على الطبيب',
  },
  {
    id: 'temp',
    label: 'قياس درجة حرارة الطفل قبل الخروج',
    hint: 'اكتب آخر قراءة ووقت إعطاء خافض الحرارة إن وُجد',
  },
  {
    id: 'questions',
    label: 'أسئلتك وملاحظاتك للطبيب',
    hint: 'مثل الشهية، النوم، السعال، أو تغير السلوك',
  },
  {
    id: 'bag',
    label: 'مياه ومناديل وحفاضة أو وجبة خفيفة',
    hint: 'لراحة طفلك طوال فترة الكشف والعودة',
  },
];

export function VoiceReminderSection({
  audioUrl,
  audioMeta,
  playbackSpeed,
  onSimulateCall,
}: VoiceReminderSectionProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setIsPlaying(false);
  }, [audioUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {}
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetChecklist = () => setCheckedIds([]);

  const togglePlayback = () => {
    if (isPlaying) {
      stopClinicAudio();
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    const useCustom = Boolean(audioMeta && audioUrl);
    playClinicSound(useCustom && audioUrl ? audioUrl : 'reminder_1_hour', {
      speed: playbackSpeed,
      isCustomUrl: useCustom,
      fallbackSpeech: CLINIC_INFO.voiceReminderScript,
    }).then(() => {
      setIsPlaying(false);
    });
  };

  const doneCount = checkedIds.length;
  const totalCount = PREP_ITEMS.length;
  const progressPct = Math.round((doneCount / totalCount) * 100);

  return (
    <div id="voice-reminder" className="p-5 sm:p-8 bg-[#FFF9F2]/50">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Useful Interactive Visit Preparation Checklist */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl bg-white border border-[#0F2942]/8 p-5 sm:p-7 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E6F7F5] text-[#0D9488]">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0F2942]">
                    حقيبة الاستعداد قبل الكشف
                  </h3>
                  <p className="text-xs text-[#4A6580] tabular-nums">
                    جهّزت {doneCount} من {totalCount} عناصر · يُحفظ تلقائيًا على جهازك
                  </p>
                </div>
              </div>

              {doneCount > 0 && (
                <button
                  type="button"
                  onClick={resetChecklist}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-[#4A6580] hover:bg-[#F6FBFF] hover:text-[#0F2942] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>مسح</span>
                </button>
              )}
            </div>

            {/* Clean Progress Bar */}
            <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[#E6F7F5]">
              <div
                className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PREP_ITEMS.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-pressed={checked}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-right transition-all duration-200 cursor-pointer ${
                      checked
                        ? 'border-[#0D9488]/35 bg-[#E6F7F5]/65'
                        : 'border-[#0F2942]/10 bg-[#FBFDFF] hover:border-[#0D9488]/35'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        checked
                          ? 'border-[#0D9488] bg-[#0D9488] text-white'
                          : 'border-[#94A3B8] bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold leading-snug ${
                          checked ? 'text-[#0F766E] line-through' : 'text-[#0F2942]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-[#4A6580] leading-relaxed">{item.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Reminder Preview Row */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#0F2942]/8 pt-4">
            <button
              type="button"
              onClick={togglePlayback}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#FFF1E8] px-4 py-2 text-xs sm:text-sm font-bold text-[#EA580C] hover:bg-[#FFEDD5] transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <Volume2 className="h-4 w-4" />
              <span>{isPlaying ? 'إيقاف رسالة التذكير' : 'استمع لرسالة التذكير (قبل ساعة)'}</span>
            </button>

            <button
              type="button"
              onClick={onSimulateCall}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0F2942] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#1A3F63] transition-colors cursor-pointer"
            >
              <PhoneCall className="h-4 w-4 text-[#FDBA74]" />
              <span>جرّب مكالمة التذكير</span>
            </button>
          </div>
        </div>

        {/* WhatsApp Confirmation Preview */}
        <div className="lg:col-span-5 flex flex-col rounded-3xl bg-[#E8F5EB] border border-[#16A34A]/18 overflow-hidden shadow-sm">
          <div className="flex items-center gap-3 bg-[#15803D] px-5 py-3.5 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/18">
              <MessageCircle className="h-4 w-4" />
            </div>
            <div>
              <p className="font-display text-sm sm:text-base font-bold leading-tight">
                {CLINIC_INFO.brandShort}
              </p>
              <p className="text-xs text-white/85">نموذج رسالة تأكيد الحجز على واتساب</p>
            </div>
          </div>

          <div className="flex-1 p-5 bg-[#ECE5DD]/65 flex flex-col justify-center">
            <div className="rounded-2xl rounded-tr-sm bg-white p-4 sm:p-5 shadow-sm border border-black/5 text-sm leading-relaxed text-[#1F2937]">
              <p className="font-bold text-[#0F2942] mb-2">تم تأكيد حجزكم بنجاح</p>
              <p className="text-xs sm:text-sm">
                مرحبًا ولي الأمر، تم تسجيل كشف الطفل <strong>(يوسف محمد)</strong> في عيادة{' '}
                <strong>{CLINIC_INFO.doctorFullName}</strong> لطب الأطفال.
              </p>
              <div className="my-3 space-y-1 rounded-xl bg-[#F0FDF4] p-3 text-xs font-medium text-[#166534] tabular-nums">
                <p>رقم الأولوية في الدور: #2</p>
                <p>موعد الكشف المتوقع: 5:00 م</p>
                <p>التذكير الصوتي سيصلك: 4:00 م</p>
                <p>يرجى الحضور قبل الموعد بـ 5 دقائق</p>
              </div>
              <div className="flex items-center justify-end gap-1 text-[11px] text-[#6B7280] tabular-nums">
                <span>3:15 م</span>
                <CheckCheck className="h-3.5 w-3.5 text-[#0EA5E9]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
