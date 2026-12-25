import { Award, MessageSquareHeart, Star } from 'lucide-react';
import { ParentReview } from '../types/clinic';
import { WaveDividerGentle } from './PlayfulShapes';

interface ParentReviewsSectionProps {
  honorReviews: ParentReview[];
}

const DEFAULT_HONOR_SAMPLE: ParentReview[] = [
  {
    id: 'demo-hon-1',
    parentName: 'والدة الطفل يوسف',
    childAge: '3 سنوات',
    serviceTitle: 'كشف عام ومتابعة أطفال',
    rating: 5,
    comment: 'نظام الانتظار في البيت ريّحنا جدًا، وصلنا قبل دورنا بـ 5 دقائق ودخلنا فورًا بدون زحمة.',
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'demo-hon-2',
    parentName: 'والد الطفلة مريم',
    childAge: '6 شهور',
    serviceTitle: 'رعاية حديثي الولادة',
    rating: 5,
    comment: 'اهتمام راقٍ وشرح هادئ ومطمئن من د. رضوان، والتنبيه الصوتي وصل في وقته بالظبط.',
    createdAt: Date.now() - 86400000 * 6,
  },
];

function formatReviewDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function ParentReviewsSection({ honorReviews }: ParentReviewsSectionProps) {
  const displayed = honorReviews.length > 0 ? honorReviews : DEFAULT_HONOR_SAMPLE;
  const averageRating =
    displayed.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, displayed.length);

  return (
    <section id="parent-reviews" className="relative bg-[#FFF9F2] pt-14 sm:pt-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] mb-2">
              <Award className="h-4 w-4" />
              <span>لوحة الشرف · تعليقات يختارها الطبيب لنشر الطاقة الإيجابية</span>
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              كلمات طيبة من أهالي أبطالنا الصغار
            </h2>
          </div>

          <div className="flex items-center gap-3 text-sm text-[#0F2942] tabular-nums">
            <span className="font-display text-3xl font-extrabold text-[#EA580C]">
              {averageRating.toFixed(1)}
            </span>
            <div>
              <div className="flex items-center gap-0.5 text-[#F59E0B]">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${n <= Math.round(averageRating) ? 'fill-current' : ''}`}
                  />
                ))}
              </div>
              <p className="text-xs text-[#4A6580]">
                {honorReviews.length > 0
                  ? `${honorReviews.length} تعليق منشور في لوحة الشرف`
                  : 'نماذج توضيحية · تضاف التعليقات من لوحة الطبيب'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayed.map((rev) => (
            <article
              key={rev.id}
              className="rounded-3xl bg-white p-6 border border-[#F97316]/15 shadow-sm flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-[#F59E0B]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${n <= rev.rating ? 'fill-current' : 'text-[#E2E8F0]'}`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-[#EA580C] bg-[#FFF1E8] px-2.5 py-0.5 rounded-full">
                    {rev.serviceTitle}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#35516B]">"{rev.comment}"</p>
              </div>

              <div className="flex items-center justify-between text-xs text-[#4A6580] border-t border-[#0F2942]/8 pt-3">
                <span className="font-bold text-[#0F2942]">{rev.parentName}</span>
                <span>{formatReviewDate(rev.createdAt)}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-white/80 border border-[#0F2942]/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A6580]">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-4 w-4 text-[#0D9488] shrink-0" />
            <span>
              بعد الكشف يمكنك إرسال تقييمك وملاحظاتك من قسم «حجزي» بكودك السري، ويختار الطبيب التعليقات البناءة لنشرها هنا.
            </span>
          </div>
          <a href="#/my-booking" className="font-bold text-[#0D9488] hover:underline">
            انتقل إلى بوابة حجزي
          </a>
        </div>
      </div>

      <WaveDividerGentle topFill="#FFF9F2" bottomFill="#F6FBFF" />
    </section>
  );
}
