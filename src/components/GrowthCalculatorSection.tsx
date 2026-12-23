import { useMemo, useState } from 'react';
import { CalendarPlus, Ruler, Scale } from 'lucide-react';
import { WaveDividerGentle } from './PlayfulShapes';

type ChildSex = 'boy' | 'girl';
type GrowthMetric = 'weight' | 'height';

interface PercentilePoint {
  month: number;
  p3: number;
  p50: number;
  p97: number;
}

// WHO Child Growth Standards (0–60 months) anchor points: 3rd, 50th, 97th percentiles
const WHO_WEIGHT_BOYS: PercentilePoint[] = [
  { month: 0, p3: 2.5, p50: 3.3, p97: 4.3 },
  { month: 3, p3: 5.1, p50: 6.4, p97: 7.9 },
  { month: 6, p3: 6.4, p50: 7.9, p97: 9.7 },
  { month: 9, p3: 7.2, p50: 8.9, p97: 10.9 },
  { month: 12, p3: 7.8, p50: 9.6, p97: 11.8 },
  { month: 18, p3: 8.9, p50: 10.9, p97: 13.5 },
  { month: 24, p3: 9.8, p50: 12.2, p97: 15.1 },
  { month: 36, p3: 11.4, p50: 14.3, p97: 18.0 },
  { month: 48, p3: 12.9, p50: 16.3, p97: 20.9 },
  { month: 60, p3: 14.3, p50: 18.3, p97: 23.8 },
];

const WHO_WEIGHT_GIRLS: PercentilePoint[] = [
  { month: 0, p3: 2.4, p50: 3.2, p97: 4.2 },
  { month: 3, p3: 4.6, p50: 5.8, p97: 7.4 },
  { month: 6, p3: 5.8, p50: 7.3, p97: 9.2 },
  { month: 9, p3: 6.6, p50: 8.2, p97: 10.4 },
  { month: 12, p3: 7.1, p50: 8.9, p97: 11.3 },
  { month: 18, p3: 8.2, p50: 10.2, p97: 13.0 },
  { month: 24, p3: 9.2, p50: 11.5, p97: 14.6 },
  { month: 36, p3: 11.0, p50: 13.9, p97: 17.8 },
  { month: 48, p3: 12.5, p50: 16.1, p97: 21.2 },
  { month: 60, p3: 14.0, p50: 18.2, p97: 24.4 },
];

const WHO_HEIGHT_BOYS: PercentilePoint[] = [
  { month: 0, p3: 46.3, p50: 49.9, p97: 53.4 },
  { month: 3, p3: 57.6, p50: 61.4, p97: 65.3 },
  { month: 6, p3: 63.6, p50: 67.6, p97: 71.6 },
  { month: 9, p3: 67.7, p50: 72.0, p97: 76.2 },
  { month: 12, p3: 71.3, p50: 75.7, p97: 80.2 },
  { month: 18, p3: 77.2, p50: 82.3, p97: 87.3 },
  { month: 24, p3: 82.1, p50: 87.8, p97: 93.6 },
  { month: 36, p3: 89.1, p50: 96.1, p97: 103.1 },
  { month: 48, p3: 95.4, p50: 103.3, p97: 111.2 },
  { month: 60, p3: 101.2, p50: 110.0, p97: 118.7 },
];

const WHO_HEIGHT_GIRLS: PercentilePoint[] = [
  { month: 0, p3: 45.6, p50: 49.1, p97: 52.7 },
  { month: 3, p3: 55.8, p50: 59.8, p97: 63.8 },
  { month: 6, p3: 61.5, p50: 65.7, p97: 70.0 },
  { month: 9, p3: 65.6, p50: 70.1, p97: 74.7 },
  { month: 12, p3: 69.2, p50: 74.0, p97: 78.9 },
  { month: 18, p3: 75.2, p50: 80.7, p97: 86.2 },
  { month: 24, p3: 80.3, p50: 86.4, p97: 92.5 },
  { month: 36, p3: 87.9, p50: 95.1, p97: 102.2 },
  { month: 48, p3: 94.6, p50: 102.7, p97: 110.8 },
  { month: 60, p3: 100.5, p50: 109.4, p97: 118.4 },
];

function interpolate(curve: PercentilePoint[], month: number): PercentilePoint {
  const clamped = Math.max(0, Math.min(60, month));
  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i];
    const b = curve[i + 1];
    if (clamped >= a.month && clamped <= b.month) {
      const t = (clamped - a.month) / (b.month - a.month || 1);
      return {
        month: clamped,
        p3: a.p3 + (b.p3 - a.p3) * t,
        p50: a.p50 + (b.p50 - a.p50) * t,
        p97: a.p97 + (b.p97 - a.p97) * t,
      };
    }
  }
  return curve[curve.length - 1];
}

function classify(value: number, ref: PercentilePoint): {
  label: string;
  advice: string;
  tone: 'ok' | 'low' | 'high';
} {
  if (value < ref.p3) {
    return {
      label: 'أقل من المعدل المتوقع لهذا العمر',
      advice: 'يُنصح بحجز متابعة نمو وتغذية لدى الطبيب لمراجعة منحنى الطفل بدقة.',
      tone: 'low',
    };
  }
  if (value > ref.p97) {
    return {
      label: 'أعلى من المعدل المتوقع لهذا العمر',
      advice: 'قد يكون طبيعيًا حسب الطول ووراثة الأسرة، ويُفضّل مراجعة الطبيب للاطمئنان.',
      tone: 'high',
    };
  }
  return {
    label: 'ضمن النطاق الطبيعي لمنظمة الصحة العالمية',
    advice: 'مؤشر مطمئن مبدئيًا. استمر في المتابعة الدورية مع طبيب الأطفال لتتبع معدل الزيادة.',
    tone: 'ok',
  };
}

interface GrowthCalculatorSectionProps {
  onOpenBooking: () => void;
}

export function GrowthCalculatorSection({ onOpenBooking }: GrowthCalculatorSectionProps) {
  const [sex, setSex] = useState<ChildSex>('boy');
  const [ageMonths, setAgeMonths] = useState('12');
  const [weightKg, setWeightKg] = useState('9.5');
  const [heightCm, setHeightCm] = useState('75');
  const [chartMetric, setChartMetric] = useState<GrowthMetric>('weight');

  const parsedAge = Math.max(0, Math.min(60, Number(ageMonths) || 0));
  const parsedWeight = Number(weightKg);
  const parsedHeight = Number(heightCm);

  const weightCurve = sex === 'boy' ? WHO_WEIGHT_BOYS : WHO_WEIGHT_GIRLS;
  const heightCurve = sex === 'boy' ? WHO_HEIGHT_BOYS : WHO_HEIGHT_GIRLS;

  const weightRef = useMemo(() => interpolate(weightCurve, parsedAge), [weightCurve, parsedAge]);
  const heightRef = useMemo(() => interpolate(heightCurve, parsedAge), [heightCurve, parsedAge]);

  const weightEval =
    Number.isFinite(parsedWeight) && parsedWeight > 0
      ? classify(parsedWeight, weightRef)
      : null;
  const heightEval =
    Number.isFinite(parsedHeight) && parsedHeight > 0
      ? classify(parsedHeight, heightRef)
      : null;

  // Chart geometry
  const activeCurve = chartMetric === 'weight' ? weightCurve : heightCurve;
  const activeVal = chartMetric === 'weight' ? parsedWeight : parsedHeight;
  const chartW = 540;
  const chartH = 230;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const maxVal = chartMetric === 'weight' ? 26 : 124;
  const minVal = chartMetric === 'weight' ? 0 : 40;

  const xPos = (m: number) => padL + (m / 60) * (chartW - padL - padR);
  const yPos = (v: number) =>
    padT + (1 - Math.max(minVal, Math.min(maxVal, v) - minVal) / (maxVal - minVal)) * (chartH - padT - padB);

  const buildPath = (key: 'p3' | 'p50' | 'p97') =>
    activeCurve
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(pt.month).toFixed(1)} ${yPos(pt[key]).toFixed(1)}`)
      .join(' ');

  const buildBandPath = () => {
    const top = activeCurve
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(pt.month).toFixed(1)} ${yPos(pt.p97).toFixed(1)}`)
      .join(' ');
    const bottom = [...activeCurve]
      .reverse()
      .map((pt) => `L ${xPos(pt.month).toFixed(1)} ${yPos(pt.p3).toFixed(1)}`)
      .join(' ');
    return `${top} ${bottom} Z`;
  };

  const hasValidDot = Number.isFinite(activeVal) && activeVal > 0;

  return (
    <section id="growth-calculator" className="relative bg-[#F6FBFF] pt-14 sm:pt-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="max-w-3xl mb-10">
          <p className="text-sm font-medium text-[#0D9488] mb-2">
            أداة سريعة للأسرة · من الولادة حتى عمر 5 سنوات (60 شهرًا)
          </p>
          <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
            حاسبة نمو طفلك (الطول والوزن)
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#4A6580]">
            اطمئن مبدئيًا على وزن وطول طفلك مقارنة بمنحنيات منظمة الصحة العالمية، وتذكّر أن القراءة الأهم هي ثبات معدل النمو عبر الزيارات المتكررة.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Inputs + Results */}
          <div className="lg:col-span-5 rounded-3xl bg-white p-6 sm:p-7 border border-[#0F2942]/8 shadow-sm flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div>
                <span className="block text-sm font-bold text-[#0F2942] mb-2">النوع</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'boy', label: 'ولد' },
                      { id: 'girl', label: 'بنت' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSex(opt.id)}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                        sex === opt.id
                          ? 'bg-[#0D9488] text-white border-[#0D9488]'
                          : 'bg-[#F6FBFF] text-[#35516B] border-[#0F2942]/12 hover:border-[#0D9488]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                  عمر الطفل بالشهور (0 – 60)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  step={1}
                  value={ageMonths}
                  onChange={(e) => setAgeMonths(e.target.value)}
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-2.5 text-sm font-bold tabular-nums text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                    الوزن (كجم)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    step={0.1}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-2.5 text-sm font-bold tabular-nums text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0F2942] mb-1.5">
                    الطول (سم)
                  </label>
                  <input
                    type="number"
                    min={35}
                    max={140}
                    step={0.5}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-4 py-2.5 text-sm font-bold tabular-nums text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Evaluation Summary */}
              <div className="space-y-3 pt-3 border-t border-[#0F2942]/8">
                {weightEval && (
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#4A6580] flex items-center gap-1.5 tabular-nums">
                      <Scale className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span>
                        الوزن · الطبيعي لعمر {parsedAge} شهرًا: {weightRef.p3.toFixed(1)} –{' '}
                        {weightRef.p97.toFixed(1)} كجم
                      </span>
                    </p>
                    <p
                      className={`text-sm font-bold ${
                        weightEval.tone === 'ok' ? 'text-[#0F766E]' : 'text-[#B45309]'
                      }`}
                    >
                      {weightEval.label}
                    </p>
                    <p className="text-xs text-[#4A6580] leading-relaxed">{weightEval.advice}</p>
                  </div>
                )}

                {heightEval && (
                  <div className="space-y-0.5 pt-2 border-t border-[#0F2942]/6">
                    <p className="text-xs text-[#4A6580] flex items-center gap-1.5 tabular-nums">
                      <Ruler className="h-3.5 w-3.5 text-[#0284C7]" />
                      <span>
                        الطول · الطبيعي لعمر {parsedAge} شهرًا: {heightRef.p3.toFixed(1)} –{' '}
                        {heightRef.p97.toFixed(1)} سم
                      </span>
                    </p>
                    <p
                      className={`text-sm font-bold ${
                        heightEval.tone === 'ok' ? 'text-[#0F766E]' : 'text-[#B45309]'
                      }`}
                    >
                      {heightEval.label}
                    </p>
                    <p className="text-xs text-[#4A6580] leading-relaxed">{heightEval.advice}</p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenBooking}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0F766E] transition-colors cursor-pointer"
            >
              <CalendarPlus className="h-4 w-4 shrink-0" />
              <span>احجز متابعة نمو مع د. رضوان</span>
            </button>
          </div>

          {/* WHO Percentile Curve Chart */}
          <div className="lg:col-span-7 rounded-3xl bg-white p-6 sm:p-7 border border-[#0F2942]/8 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
                    منحنى منظمة الصحة العالمية ({sex === 'boy' ? 'الأولاد' : 'البنات'})
                  </h3>
                  <p className="text-xs text-[#4A6580]">
                    النطاق المظلّل يمثل الحدود الطبيعية (المئين 3 إلى المئين 97)
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 rounded-xl bg-[#F6FBFF] p-1 border border-[#0F2942]/10">
                  <button
                    type="button"
                    onClick={() => setChartMetric('weight')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      chartMetric === 'weight'
                        ? 'bg-[#0D9488] text-white'
                        : 'text-[#4A6580] hover:text-[#0F2942]'
                    }`}
                  >
                    الوزن (كجم)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('height')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      chartMetric === 'height'
                        ? 'bg-[#0284C7] text-white'
                        : 'text-[#4A6580] hover:text-[#0F2942]'
                    }`}
                  >
                    الطول (سم)
                  </button>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full min-w-[340px] h-auto block"
                  role="img"
                  aria-label="رسم بياني لمنحنيات نمو منظمة الصحة العالمية"
                >
                  {/* Grid lines */}
                  {[0, 12, 24, 36, 48, 60].map((m) => (
                    <g key={m}>
                      <line
                        x1={xPos(m)}
                        y1={padT}
                        x2={xPos(m)}
                        y2={chartH - padB}
                        stroke="#E2E8F0"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={xPos(m)}
                        y={chartH - 12}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#4A6580"
                      >
                        {m} ش
                      </text>
                    </g>
                  ))}

                  {(chartMetric === 'weight'
                    ? [0, 5, 10, 15, 20, 25]
                    : [50, 70, 90, 110]
                  ).map((v) => (
                    <g key={v}>
                      <line
                        x1={padL}
                        y1={yPos(v)}
                        x2={chartW - padR}
                        y2={yPos(v)}
                        stroke="#E2E8F0"
                      />
                      <text
                        x={padL - 8}
                        y={yPos(v) + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="#4A6580"
                      >
                        {v}
                      </text>
                    </g>
                  ))}

                  {/* Shaded normal band */}
                  <path
                    d={buildBandPath()}
                    fill={chartMetric === 'weight' ? '#CCFBF1' : '#DBEAFE'}
                    opacity="0.7"
                  />

                  {/* Curves */}
                  <path
                    d={buildPath('p97')}
                    fill="none"
                    stroke={chartMetric === 'weight' ? '#0F766E' : '#0369A1'}
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <path
                    d={buildPath('p50')}
                    fill="none"
                    stroke={chartMetric === 'weight' ? '#0D9488' : '#0284C7'}
                    strokeWidth="2.5"
                  />
                  <path
                    d={buildPath('p3')}
                    fill="none"
                    stroke={chartMetric === 'weight' ? '#0F766E' : '#0369A1'}
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />

                  {/* Child measurement marker */}
                  {hasValidDot && (
                    <g>
                      <circle
                        cx={xPos(parsedAge)}
                        cy={yPos(activeVal)}
                        r="10"
                        fill="#F97316"
                        opacity="0.22"
                      />
                      <circle
                        cx={xPos(parsedAge)}
                        cy={yPos(activeVal)}
                        r="5.5"
                        fill="#F97316"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                    </g>
                  )}
                </svg>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#0F2942]/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A6580]">
              <div className="flex flex-wrap items-center gap-4">
                <span>— المتوسط الطبيعي (50%)</span>
                <span>- - الحدود الطبيعية (3% – 97%)</span>
                <span className="font-bold text-[#EA580C]">● موقع طفلك الحالي</span>
              </div>
              <span className="tabular-nums">
                النقطة الحالية: {parsedAge} شهرًا ·{' '}
                {hasValidDot ? `${activeVal} ${chartMetric === 'weight' ? 'كجم' : 'سم'}` : '—'}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#4A6580]">
          تنبيه طبي: هذه الحاسبة إرشادية مبدئية ولا تغني عن القياس الدقيق والفحص المباشر داخل عيادة الأطفال.
        </p>
      </div>

      <WaveDividerGentle topFill="#F6FBFF" bottomFill="#FFF9F2" />
    </section>
  );
}
