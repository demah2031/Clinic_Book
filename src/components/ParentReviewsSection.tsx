import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { SERVICES } from '../data/clinicData';
import { ParentReview } from '../types/clinic';
import { WaveDividerGentle } from './PlayfulShapes';

const REVIEWS_STORAGE_KEY = 'radwan_pediatric_reviews_v1';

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

export function ParentReviewsSection() {
  const [reviews, setReviews] = useState<ParentReview[]>(() => {
    try {
      const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ParentReview[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Empty initial state
    }
    return [];
  });

  const [parentName, setParentName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [serviceTitle, setServiceTitle] = useState(SERVICES[0].title);
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // Ignore storage errors
    }
  }, [reviews]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / reviews.length;
  }, [reviews]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedNotice(false);

    if (!parentName.trim()) {
      setError('يرجى كتابة الاسم.');
      return;
    }
    if (comment.trim().length < 6) {
      setError('يرجى كتابة تعليق مختصر عن تجربتك (6 أحرف على الأقل).');
      return;
    }

    const created: ParentReview = {
      id: `rev-${Date.now()}`,
      parentName: parentName.trim(),
      childAge: childAge.trim() || 'ولي أمر',
      serviceTitle,
      rating,
      comment: comment.trim(),
      createdAt: Date.now(),
    };

    setReviews((prev) => [created, ...prev]);
    setParentName('');
    setChildAge('');
    setComment('');
    setRating(5);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 3500);
  };

  const handleDelete = (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <section id="parent-reviews" className="relative bg-[#FFF9F2] pt-14 sm:pt-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#EA580C] mb-2">
              تجارب أولياء الأمور · شفافية كاملة
            </p>
            <h2 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
              آراء الأهالي بعد زيارة العيادة
            </h2>
          </div>

          {reviews.length > 0 && (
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
                <p className="text-xs text-[#4A6580]">بناءً على {reviews.length} تقييم</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Submission Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-3xl bg-white p-6 sm:p-7 border border-[#F97316]/15 shadow-sm space-y-4"
          >
            <h3 className="font-display text-xl font-extrabold text-[#0F2942]">
              شارك تجربتك مع د. رضوان
            </h3>

            {error && (
              <p className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/20 px-4 py-2.5 text-xs font-bold text-[#B91C1C]">
                {error}
              </p>
            )}
            {submittedNotice && (
              <p className="rounded-xl bg-[#F0FDF4] border border-[#16A34A]/20 px-4 py-2.5 text-xs font-bold text-[#15803D]">
                شكرًا لمشاركتك! تم إضافة تقييمك بنجاح.
              </p>
            )}

            <div>
              <span className="block text-sm font-bold text-[#0F2942] mb-2">تقييمك</span>
              <div className="flex items-center gap-1.5" role="group" aria-label="اختر عدد النجوم">
                {([1, 2, 3, 4, 5] as const).map((starVal) => {
                  const active = starVal <= rating;
                  return (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      aria-label={`${starVal} نجوم`}
                      className={`p-1.5 rounded-lg transition-transform hover:scale-110 cursor-pointer ${
                        active ? 'text-[#F59E0B]' : 'text-[#CBD5E1]'
                      }`}
                    >
                      <Star className={`h-6 w-6 ${active ? 'fill-current' : ''}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F2942] mb-1">
                  اسم ولي الأمر *
                </label>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="مثال: أم يوسف"
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F2942] mb-1">
                  عمر الطفل (اختياري)
                </label>
                <input
                  type="text"
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                  placeholder="مثال: 3 سنوات"
                  className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F2942] mb-1">نوع الخدمة</label>
              <select
                value={serviceTitle}
                onChange={(e) => setServiceTitle(e.target.value)}
                className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
              >
                {SERVICES.map((srv) => (
                  <option key={srv.id} value={srv.title}>
                    {srv.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F2942] mb-1">تعليقك *</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="احكِ لنا باختصار عن تجربتك في الكشف أو التنظيم أو المتابعة..."
                className="w-full rounded-xl border border-[#0F2942]/15 bg-[#F6FBFF] px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#0D9488] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#C2410C] transition-colors cursor-pointer"
            >
              إرسال التقييم
            </button>

            <p className="text-[11px] text-[#4A6580] text-center">
              تُحفظ التقييمات داخل هذا المتصفح حاليًا ويمكن ربطها لاحقًا بتبويب خاص داخل الشيت.
            </p>
          </form>

          {/* Reviews List */}
          <div className="lg:col-span-7">
            {reviews.length === 0 ? (
              <div className="rounded-3xl bg-white border border-[#0F2942]/8 p-10 sm:p-14 text-center">
                <p className="font-display text-2xl font-extrabold text-[#0F2942]">
                  كن أول ولي أمر يشارك تجربته
                </p>
                <p className="mt-2 text-sm text-[#4A6580] max-w-md mx-auto leading-relaxed">
                  لا نعرض تقييمات مصطنعة؛ كل رأي يظهر هنا يُكتب مباشرة من أولياء الأمور بعد زيارة العيادة لمساعدة غيرهم من الأسر.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-3xl bg-white p-6 border border-[#0F2942]/8 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-0.5 text-[#F59E0B]">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`h-4 w-4 ${n <= rev.rating ? 'fill-current' : 'text-[#E2E8F0]'}`}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(rev.id)}
                          aria-label="حذف التقييم"
                          className="text-[#94A3B8] hover:text-[#DC2626] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="text-sm leading-relaxed text-[#0F2942]">{rev.comment}</p>
                    </div>

                    <div className="pt-3 border-t border-[#0F2942]/8 text-xs text-[#4A6580]">
                      <p className="font-bold text-[#0F2942]">{rev.parentName}</p>
                      <p className="mt-0.5">
                        {rev.serviceTitle} · {rev.childAge} · {formatReviewDate(rev.createdAt)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <WaveDividerGentle topFill="#FFF9F2" bottomFill="#F6FBFF" />
    </section>
  );
}
