import { useMemo, useState } from 'react';
import {
  Baby,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Globe,
  Leaf,
  Search,
  Snowflake,
  Sun,
  Syringe,
  ThermometerSun,
} from 'lucide-react';
import {
  CHILDHOOD_ILLNESSES,
  computeDueDate,
  EGYPT_VACCINE_SCHEDULE,
  formatArabicDate,
  getCurrentSeason,
  OPTIONAL_VACCINES_NOTE,
  OUTBREAK_ALERTS,
  OutbreakRegion,
  SEASON_META,
  SEASONAL_ILLNESSES,
  SeasonKey,
  TEETHING_NORMAL_SIGNS,
  TEETHING_NOT_NORMAL_SIGNS,
  TEETHING_STAGES,
  TEETHING_TIPS,
} from '../data/healthBoardData';
import { WaveDividerGentle } from './PlayfulShapes';

type BoardTab = 'seasonal' | 'outbreaks' | 'teething' | 'childhood' | 'vaccines';

interface HealthAwarenessBoardProps {
  onOpenBooking: () => void;
}

const TABS: Array<{ id: BoardTab; label: string; icon: typeof Sun }> = [
  { id: 'seasonal', label: 'الأمراض الموسمية', icon: ThermometerSun },
  { id: 'outbreaks', label: 'الأوبئة حسب المكان', icon: Globe },
  { id: 'teething', label: 'التسنين', icon: Baby },
  { id: 'childhood', label: 'أمراض الطفولة', icon: BookOpen },
  { id: 'vaccines', label: 'مواعيد التطعيمات', icon: Syringe },
];

const REGION_FILTERS: Array<{ id: OutbreakRegion; label: string }> = [
  { id: 'all', label: 'كل المناطق' },
  { id: 'egypt', label: 'مصر' },
  { id: 'mena', label: 'الشرق الأوسط وأفريقيا' },
  { id: 'global', label: 'عالميًا' },
];

const SEASON_ORDER: SeasonKey[] = ['winter', 'spring', 'summer', 'autumn'];

function SeasonIcon({ season, className }: { season: SeasonKey; className?: string }) {
  if (season === 'winter') return <Snowflake className={className} />;
  if (season === 'summer') return <Sun className={className} />;
  return <Leaf className={className} />;
}

export function HealthAwarenessBoard({ onOpenBooking }: HealthAwarenessBoardProps) {
  const currentSeason = useMemo(() => getCurrentSeason(), []);
  const [activeTab, setActiveTab] = useState<BoardTab>('seasonal');
  const [selectedSeason, setSelectedSeason] = useState<SeasonKey>(currentSeason);
  const [regionFilter, setRegionFilter] = useState<OutbreakRegion>('all');
  const [childhoodQuery, setChildhoodQuery] = useState('');
  const [birthDateIso, setBirthDateIso] = useState('');
  const [selectedTeethingId, setSelectedTeethingId] = useState(TEETHING_STAGES[0].id);

  const visibleSeasonal = useMemo(
    () => SEASONAL_ILLNESSES.filter((item) => item.season === selectedSeason),
    [selectedSeason]
  );

  const visibleOutbreaks = useMemo(() => {
    if (regionFilter === 'all') return OUTBREAK_ALERTS;
    if (regionFilter === 'global') return OUTBREAK_ALERTS;
    return OUTBREAK_ALERTS.filter(
      (item) =>
        item.regionKey === regionFilter ||
        (regionFilter === 'egypt' && item.id === 'ob-flu')
    );
  }, [regionFilter]);

  const visibleChildhood = useMemo(() => {
    const q = childhoodQuery.trim();
    if (!q) return CHILDHOOD_ILLNESSES;
    return CHILDHOOD_ILLNESSES.filter(
      (item) =>
        item.title.includes(q) ||
        item.category.includes(q) ||
        item.symptoms.some((s) => s.includes(q)) ||
        item.homeCare.some((h) => h.includes(q))
    );
  }, [childhoodQuery]);

  const activeSeasonMeta = SEASON_META[selectedSeason];
  const selectedTeething =
    TEETHING_STAGES.find((t) => t.id === selectedTeethingId) || TEETHING_STAGES[0];

  const vaccineRows = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    let nextHighlighted = false;

    return EGYPT_VACCINE_SCHEDULE.map((milestone) => {
      const dueDate = computeDueDate(birthDateIso, milestone.ageMonths);
      let statusLabel = '';
      let statusTone: 'neutral' | 'past' | 'upcoming' | 'next' = 'neutral';

      if (dueDate) {
        const dueCopy = new Date(dueDate);
        dueCopy.setHours(0, 0, 0, 0);
        if (dueCopy < todayStart) {
          statusLabel = 'تجاوز الموعد — تأكد من تسجيله';
          statusTone = 'past';
        } else if (!nextHighlighted) {
          nextHighlighted = true;
          statusLabel = 'الموعد القادم لطفلك';
          statusTone = 'next';
        } else {
          statusLabel = 'موعد مستقبلي';
          statusTone = 'upcoming';
        }
      }

      return { ...milestone, dueDate, statusLabel, statusTone };
    });
  }, [birthDateIso]);

  return (
    <section id="health-board" className="relative bg-white pt-14 sm:pt-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        {/* Header */}
        <div className="max-w-3xl mb-8">
          <p className="text-sm font-medium text-[#0D9488] mb-2">
            لوحة توعية الأسرة · مبنية على إرشادات منظمة الصحة العالمية ووزارة الصحة المصرية
          </p>
          <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
            صحة طفلك حسب الموسم والمنطقة والعمر
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4A6580]">
            مرجع سريع لأبرز الأمراض الموسمية والأوبئة المرجعية حول العالم، بالإضافة إلى دليل التسنين وأمراض الطفولة وجدول التطعيمات الإجبارية في مصر.
          </p>
        </div>

        {/* Scrollable single-line segmented tab bar */}
        <div className="mb-8 overflow-x-auto pb-1">
          <div
            role="tablist"
            aria-label="أقسام لوحة التوعية الصحية"
            className="inline-flex items-center gap-1 rounded-2xl bg-[#F6FBFF] p-1.5 border border-[#0F2942]/8 min-w-max"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0D9488] text-white shadow-sm'
                      : 'text-[#4A6580] hover:text-[#0F2942] hover:bg-white/70'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Seasonal Illnesses */}
        {activeTab === 'seasonal' && (
          <div className="space-y-6 animate-soft-pop">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {SEASON_ORDER.map((seasonKey) => {
                  const meta = SEASON_META[seasonKey];
                  const isActive = selectedSeason === seasonKey;
                  const isNow = currentSeason === seasonKey;
                  return (
                    <button
                      key={seasonKey}
                      type="button"
                      onClick={() => setSelectedSeason(seasonKey)}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition-all cursor-pointer border ${
                        isActive
                          ? 'text-white border-transparent shadow-sm'
                          : 'bg-white text-[#35516B] border-[#0F2942]/12 hover:border-[#0F2942]/30'
                      }`}
                      style={isActive ? { backgroundColor: meta.accent } : undefined}
                    >
                      <SeasonIcon season={seasonKey} className="h-4 w-4 shrink-0" />
                      <span>{meta.label}{isNow ? ' (الحالي)' : ''}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#4A6580] tabular-nums">
                فترة الموسم: {activeSeasonMeta.monthsLabel}
              </p>
            </div>

            <div
              className="rounded-3xl p-6 sm:p-7 border border-[#0F2942]/6"
              style={{ backgroundColor: activeSeasonMeta.softBg }}
            >
              <p className="text-xs font-bold mb-1" style={{ color: activeSeasonMeta.accent }}>
                ملخص موسم {activeSeasonMeta.label}
                {selectedSeason === currentSeason ? ' · الموسم الحالي الآن' : ''}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F2942]">
                {activeSeasonMeta.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#35516B] max-w-3xl">
                {activeSeasonMeta.tip}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleSeasonal.map((item) => (
                <article
                  key={item.id}
                  className="rounded-3xl bg-[#F6FBFF] p-6 sm:p-7 border border-[#0F2942]/8 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs text-[#4A6580] mb-1.5">
                      {activeSeasonMeta.label} · {item.ageGroup}
                    </p>
                    <h4 className="font-display text-xl font-extrabold text-[#0F2942]">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4A6580]">{item.summary}</p>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#0F2942]/8">
                      <div>
                        <p className="text-xs font-bold text-[#0F2942] mb-2">أبرز الأعراض</p>
                        <ul className="space-y-1.5 text-sm text-[#35516B]">
                          {item.symptoms.map((sym, idx) => (
                            <li key={idx} className="leading-snug">
                              – {sym}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#0F766E] mb-2">الوقاية والعناية</p>
                        <ul className="space-y-1.5 text-sm text-[#35516B]">
                          {item.careAndPrevention.map((tip, idx) => (
                            <li key={idx} className="leading-snug">
                              – {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 pt-3.5 border-t border-[#0F2942]/8 text-xs sm:text-sm font-bold text-[#B45309]">
                    راجع الطبيب:{' '}
                    <span className="font-medium text-[#35516B]">{item.seeDoctorWhen}</span>
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: Outbreaks by Region */}
        {activeTab === 'outbreaks' && (
          <div className="space-y-6 animate-soft-pop">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {REGION_FILTERS.map((region) => {
                  const isActive = regionFilter === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => setRegionFilter(region.id)}
                      className={`rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                        isActive
                          ? 'bg-[#0F2942] text-white border-[#0F2942]'
                          : 'bg-white text-[#35516B] border-[#0F2942]/12 hover:border-[#0F2942]/35'
                      }`}
                    >
                      {region.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#4A6580]">
                ملخص مرجعي توعوي دوري · ليس عدّاد إصابات لحظيًا
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleOutbreaks.map((alert) => {
                const levelColor =
                  alert.alertLevel === 'انتباه مرتفع'
                    ? '#B91C1C'
                    : alert.alertLevel === 'موسمي'
                    ? '#0F766E'
                    : '#B45309';
                return (
                  <article
                    key={alert.id}
                    className="rounded-3xl bg-[#F6FBFF] p-6 sm:p-7 border border-[#0F2942]/8 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-2">
                        <span className="font-bold" style={{ color: levelColor }}>
                          مستوى المتابعة: {alert.alertLevel}
                        </span>
                        <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                        <span className="text-[#4A6580]">{alert.regionLabel}</span>
                      </div>

                      <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                        {alert.disease}
                      </h3>
                      <p className="mt-1 text-xs text-[#4A6580]">
                        الفئة الأكثر عرضة: {alert.affectedGroup} · {alert.seasonNote}
                      </p>

                      <div className="mt-4 pt-4 border-t border-[#0F2942]/8">
                        <p className="text-xs font-bold text-[#0F2942] mb-2">الأعراض المميزة</p>
                        <ul className="space-y-1.5 text-sm text-[#35516B]">
                          {alert.symptoms.map((sym, idx) => (
                            <li key={idx}>– {sym}</li>
                          ))}
                        </ul>
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-[#0F2942]">
                        <strong className="font-bold text-[#0F766E]">التوجيه الوقائي: </strong>
                        {alert.guidance}
                      </p>
                    </div>

                    <p className="mt-4 pt-3 border-t border-[#0F2942]/8 text-xs text-[#4A6580]">
                      {alert.sourceLabel}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Teething */}
        {activeTab === 'teething' && (
          <div className="space-y-8 animate-soft-pop">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-[#E6F7F5]/65 p-6 sm:p-7 border border-[#0D9488]/15">
                <h3 className="font-display text-xl font-extrabold text-[#0F766E]">
                  أعراض التسنين الطبيعية
                </h3>
                <p className="mt-1 text-xs text-[#35516B]">
                  أعراض بسيطة ومؤقتة تستمر عادة أيامًا قليلة مع بروز السن
                </p>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#0F2942]">
                  {TEETHING_NORMAL_SIGNS.map((sign, i) => (
                    <li key={i}>– {sign}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl bg-[#FFF5F5] p-6 sm:p-7 border border-[#DC2626]/15">
                <h3 className="font-display text-xl font-extrabold text-[#991B1B]">
                  أعراض ليست بسبب التسنين (راجع الطبيب)
                </h3>
                <p className="mt-1 text-xs text-[#7F1D1D]">
                  كثيرًا ما يُنسب مرض آخر بالخطأ للتسنين مما يؤخر العلاج الصحيح
                </p>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#0F2942]">
                  {TEETHING_NOT_NORMAL_SIGNS.map((sign, i) => (
                    <li key={i}>– {sign}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive Teething Timeline */}
            <div className="rounded-3xl bg-[#F6FBFF] p-6 sm:p-8 border border-[#0F2942]/8">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F2942] mb-1">
                الجدول الزمني التقريبي لظهور الأسنان اللبنية
              </h3>
              <p className="text-sm text-[#4A6580] mb-5">
                اختر المرحلة العمرية للاطلاع على الأسنان المتوقعة (قد تختلف المواعيد قليلًا من طفل لآخر)
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-6">
                {TEETHING_STAGES.map((stage) => {
                  const isActive = stage.id === selectedTeething.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setSelectedTeethingId(stage.id)}
                      className={`rounded-2xl px-3 py-3 text-right transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-[#0D9488] text-white border-[#0D9488] shadow-sm'
                          : 'bg-white text-[#0F2942] border-[#0F2942]/10 hover:border-[#0D9488]/50'
                      }`}
                    >
                      <span
                        className={`block text-[11px] font-bold tabular-nums ${
                          isActive ? 'text-[#CCFBF1]' : 'text-[#0D9488]'
                        }`}
                      >
                        المرحلة {stage.orderNumber}
                      </span>
                      <span className="mt-1 block text-xs sm:text-sm font-bold tabular-nums">
                        {stage.ageLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-white p-5 sm:p-6 border border-[#0F2942]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#4A6580] tabular-nums">
                    العمر التقريبي: {selectedTeething.ageLabel} · {selectedTeething.position}
                  </p>
                  <h4 className="mt-1 font-display text-xl font-extrabold text-[#0F2942]">
                    {selectedTeething.teethName}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#35516B]">
                    {selectedTeething.note}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-[#F6FBFF] p-6 border border-[#0F2942]/8">
                <h4 className="font-display text-lg font-extrabold text-[#0F766E] mb-3">
                  طرق آمنة لتهدئة لثة الطفل
                </h4>
                <ul className="space-y-2 text-sm text-[#35516B] leading-relaxed">
                  {TEETHING_TIPS.safe.map((t, i) => (
                    <li key={i}>– {t}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-3xl bg-[#FFF9F2] p-6 border border-[#F97316]/15">
                <h4 className="font-display text-lg font-extrabold text-[#B45309] mb-3">
                  أمور يجب تجنبها أثناء التسنين
                </h4>
                <ul className="space-y-2 text-sm text-[#78350F] leading-relaxed">
                  {TEETHING_TIPS.avoid.map((t, i) => (
                    <li key={i}>– {t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Childhood Illnesses */}
        {activeTab === 'childhood' && (
          <div className="space-y-6 animate-soft-pop">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-[#4A6580] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={childhoodQuery}
                  onChange={(e) => setChildhoodQuery(e.target.value)}
                  placeholder="ابحث باسم المرض أو العرض (مثال: حرارة، طفح، كحة)"
                  className="w-full rounded-full border border-[#0F2942]/15 bg-[#F6FBFF] pr-11 pl-4 py-2.5 text-sm text-[#0F2942] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <p className="text-xs text-[#4A6580] tabular-nums">
                عرض {visibleChildhood.length} من {CHILDHOOD_ILLNESSES.length} أمراض شائعة
              </p>
            </div>

            {visibleChildhood.length === 0 ? (
              <div className="rounded-3xl bg-[#F6FBFF] px-6 py-12 text-center border border-[#0F2942]/8">
                <p className="font-display text-lg font-bold text-[#0F2942]">
                  لا توجد نتائج مطابقة للبحث
                </p>
                <p className="mt-1 text-sm text-[#4A6580]">
                  جرّب البحث بكلمة أخرى مثل «إسهال» أو «حلق» أو «عين».
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {visibleChildhood.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-3xl bg-[#F6FBFF] p-6 sm:p-7 border border-[#0F2942]/8 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-[#4A6580] mb-1.5">
                        {item.category} · {item.incubation}
                      </p>
                      <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                        {item.title}
                      </h3>

                      <div className="mt-4 pt-4 border-t border-[#0F2942]/8 space-y-3">
                        <div>
                          <p className="text-xs font-bold text-[#0F2942] mb-1.5">الأعراض</p>
                          <ul className="space-y-1 text-sm text-[#35516B]">
                            {item.symptoms.map((sym, idx) => (
                              <li key={idx}>– {sym}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#0F766E] mb-1.5">
                            العناية المنزلية
                          </p>
                          <ul className="space-y-1 text-sm text-[#35516B]">
                            {item.homeCare.map((c, idx) => (
                              <li key={idx}>– {c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 pt-3 border-t border-[#0F2942]/8 text-xs sm:text-sm font-bold text-[#B45309]">
                      متى تراجع الطبيب:{' '}
                      <span className="font-medium text-[#35516B]">{item.seeDoctorWhen}</span>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Vaccination Schedule */}
        {activeTab === 'vaccines' && (
          <div className="space-y-6 animate-soft-pop">
            <div className="rounded-3xl bg-[#E6F7F5]/65 p-6 sm:p-7 border border-[#0D9488]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F2942]">
                  احسب مواعيد تطعيمات طفلك الإجبارية تلقائيًا
                </h3>
                <p className="mt-1 text-sm text-[#35516B]">
                  أدخل تاريخ ميلاد الطفل لتظهر لك التواريخ المتوقعة لكل جرعة حسب جدول وزارة الصحة المصرية
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <label className="flex items-center gap-2 rounded-full bg-white border border-[#0F2942]/15 px-4 py-2 text-sm text-[#0F2942]">
                  <CalendarDays className="h-4 w-4 text-[#0D9488] shrink-0" />
                  <input
                    type="date"
                    aria-label="تاريخ ميلاد الطفل"
                    value={birthDateIso}
                    onChange={(e) => setBirthDateIso(e.target.value)}
                    className="bg-transparent focus:outline-none text-sm font-bold tabular-nums"
                  />
                </label>
                {birthDateIso && (
                  <button
                    type="button"
                    onClick={() => setBirthDateIso('')}
                    className="text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    مسح التاريخ
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#0F2942]/10 bg-white">
              <table className="w-full min-w-[680px] text-right">
                <thead>
                  <tr className="bg-[#F6FBFF] text-xs font-bold text-[#4A6580] border-b border-[#0F2942]/8">
                    <th className="py-3.5 px-5 whitespace-nowrap">العمر</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">التطعيمات الإجبارية</th>
                    {birthDateIso && (
                      <th className="py-3.5 px-4 whitespace-nowrap">الموعد المتوقع</th>
                    )}
                    <th className="py-3.5 px-5 whitespace-nowrap">إرشادات للأسرة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F2942]/6 text-sm">
                  {vaccineRows.map((row) => (
                    <tr
                      key={row.id}
                      className={
                        row.statusTone === 'next' ? 'bg-[#E6F7F5]/65' : 'hover:bg-[#F6FBFF]/60'
                      }
                    >
                      <td className="py-4 px-5 align-top font-bold text-[#0F2942] whitespace-nowrap">
                        {row.ageLabel}
                      </td>
                      <td className="py-4 px-4 align-top text-[#0F2942]">
                        <ul className="space-y-1">
                          {row.vaccines.map((v, i) => (
                            <li key={i}>– {v}</li>
                          ))}
                        </ul>
                      </td>
                      {birthDateIso && (
                        <td className="py-4 px-4 align-top whitespace-nowrap">
                          <p className="font-bold text-[#0F2942] tabular-nums">
                            {row.dueDate ? formatArabicDate(row.dueDate) : '—'}
                          </p>
                          <p
                            className={`mt-1 text-xs font-bold ${
                              row.statusTone === 'next'
                                ? 'text-[#0F766E]'
                                : row.statusTone === 'past'
                                ? 'text-[#B45309]'
                                : 'text-[#4A6580]'
                            }`}
                          >
                            {row.statusLabel}
                          </p>
                        </td>
                      )}
                      <td className="py-4 px-5 align-top text-xs sm:text-sm leading-relaxed text-[#4A6580]">
                        {row.notes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-3xl bg-[#FFF9F2] p-6 sm:p-7 border border-[#F97316]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <h4 className="font-display text-lg font-extrabold text-[#0F2942] mb-2">
                  تطعيمات إضافية اختيارية يُنصح بمناقشتها مع الطبيب
                </h4>
                <ul className="space-y-1.5 text-sm text-[#35516B] leading-relaxed">
                  {OPTIONAL_VACCINES_NOTE.map((line, i) => (
                    <li key={i}>– {line}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarPlus className="h-4 w-4 shrink-0" />
                <span>احجز استشارة تطعيم</span>
              </button>
            </div>
          </div>
        )}

        <p className="mt-8 text-center text-xs text-[#4A6580]">
          تنبيه مهم: المعلومات المعروضة مرجعية للتثقيف الصحي العام ومبنية على إرشادات منظمة الصحة العالمية ووزارة الصحة المصرية والأكاديمية الأمريكية لطب الأطفال، ولا تُغني عن الكشف الطبي المباشر.
        </p>
      </div>

      <WaveDividerGentle topFill="#FFFFFF" bottomFill="#F6FBFF" />
    </section>
  );
}
