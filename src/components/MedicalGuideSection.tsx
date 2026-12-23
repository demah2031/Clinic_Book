import { useState } from 'react';
import { AlertTriangle, HeartPulse, Phone, ShieldAlert } from 'lucide-react';
import {
  CLINIC_INFO,
  COMMON_ILLNESSES,
  EMERGENCY_SIGNS,
} from '../data/clinicData';
import { WaveDividerGentle } from './PlayfulShapes';

export function MedicalGuideSection() {
  const [activeTab, setActiveTab] = useState<'emergency' | 'common'>('emergency');

  return (
    <section
      id="medical-guide"
      className={`relative pt-14 sm:pt-18 transition-colors duration-300 ${
        activeTab === 'emergency' ? 'bg-[#FFF5F5]' : 'bg-[#F0F9F8]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        {/* Heading + Segmented Tab Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p
              className={`text-sm font-medium mb-2 ${
                activeTab === 'emergency' ? 'text-[#DC2626]' : 'text-[#0D9488]'
              }`}
            >
              إرشادات طبية موثقة من الأكاديمية الأمريكية لطب الأطفال ومنظمة الصحة العالمية
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              دليل الطوارئ والحالات الشائعة لطفلك
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="أقسام الدليل الطبي"
            className="inline-flex items-center gap-1 rounded-2xl bg-white p-1.5 border border-[#0F2942]/10 shadow-sm shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'emergency'}
              onClick={() => setActiveTab('emergency')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'emergency'
                  ? 'bg-[#DC2626] text-white shadow-sm'
                  : 'text-[#4A6580] hover:text-[#0F2942]'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>علامات الطوارئ</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'common'}
              onClick={() => setActiveTab('common')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'common'
                  ? 'bg-[#0D9488] text-white shadow-sm'
                  : 'text-[#4A6580] hover:text-[#0F2942]'
              }`}
            >
              <HeartPulse className="h-4 w-4 shrink-0" />
              <span>الحالات الشائعة ونصائح</span>
            </button>
          </div>
        </div>

        {activeTab === 'emergency' ? (
          <div className="space-y-6 animate-soft-pop">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#DC2626] px-6 py-4 text-white shadow-md">
              <div className="flex items-start sm:items-center gap-3">
                <AlertTriangle className="h-6 w-6 shrink-0 mt-0.5 sm:mt-0" />
                <p className="text-sm sm:text-base font-bold">
                  في حالات ضيق التنفس الشديد، التشنج، ازرقاق الشفتين، أو حرارة الرضيع أقل من 3 شهور — توجّه للطوارئ فورًا دون انتظار.
                </p>
              </div>
              <a
                href={`tel:${CLINIC_INFO.emergencyHotline}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-[#DC2626] whitespace-nowrap shrink-0 hover:bg-[#FEE2E2] transition-colors"
              >
                <Phone className="h-4 w-4" />
                <span className="tabular-nums">الإسعاف {CLINIC_INFO.emergencyHotline}</span>
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {EMERGENCY_SIGNS.map((card) => (
                <article
                  key={card.id}
                  className="rounded-3xl bg-white p-6 sm:p-7 border border-[#DC2626]/12 shadow-sm"
                >
                  <h3 className="font-display text-2xl font-extrabold text-[#991B1B]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#4A6580]">{card.summary}</p>
                  <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#0F2942]">
                    {card.signs.map((sign, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#DC2626] shrink-0" aria-hidden="true" />
                        <span>{sign}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 border-t border-[#0F2942]/8 pt-3.5 text-sm font-bold text-[#B91C1C]">
                    {card.actionText}
                  </p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-soft-pop">
            {COMMON_ILLNESSES.map((item) => (
              <article
                key={item.id}
                className="rounded-3xl bg-white p-6 sm:p-7 border border-[#0D9488]/12 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display text-2xl font-extrabold text-[#0F2942]">
                    {item.title}
                  </h3>
                  <p className="mt-4 text-xs font-bold text-[#0F766E]">الرعاية المنزلية الآمنة</p>
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#35516B]">
                    {item.homeCare.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#0D9488] shrink-0" aria-hidden="true" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-4 text-xs font-bold text-[#B45309]">أمور يجب تجنبها</p>
                  <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#78350F]">
                    {item.avoidList.map((av, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#F59E0B] shrink-0" aria-hidden="true" />
                        <span>{av}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="mt-5 border-t border-[#0F2942]/8 pt-3.5 text-xs sm:text-sm font-bold text-[#0F2942]">
                  متى تراجع الطبيب؟{' '}
                  <span className="font-medium text-[#4A6580]">{item.seeDoctorWhen}</span>
                </p>
              </article>
            ))}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-[#4A6580]">
          تنبيه طبي: هذه الإرشادات للتوعية العامة فقط ومبنية على توصيات AAP وWHO، ولا تغني عن الفحص الطبي المباشر لدى الطبيب المختص.
        </p>
      </div>

      <WaveDividerGentle
        topFill={activeTab === 'emergency' ? '#FFF5F5' : '#F0F9F8'}
        bottomFill="#FFFFFF"
      />
    </section>
  );
}
