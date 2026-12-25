import { useEffect, useMemo, useState } from 'react';
import {
  Apple,
  Cloud,
  Flower2,
  Gamepad2,
  Heart,
  Moon,
  RotateCcw,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Trophy,
} from 'lucide-react';
import type { AppRoute } from '../routes';

interface KidsWaitingGameProps {
  onNavigate: (route: AppRoute) => void;
}

type Difficulty = 'easy' | 'medium';

interface CardDef {
  pairId: string;
  label: string;
  icon: typeof Star;
  bg: string;
  color: string;
}

interface GameCard extends CardDef {
  uid: string;
  flipped: boolean;
  matched: boolean;
}

const DECK_POOL: CardDef[] = [
  { pairId: 'star', label: 'نجمة', icon: Star, bg: 'bg-[#FEF3C7]', color: 'text-[#D97706]' },
  { pairId: 'heart', label: 'قلب', icon: Heart, bg: 'bg-[#FEE2E2]', color: 'text-[#DC2626]' },
  { pairId: 'sun', label: 'شمس', icon: Sun, bg: 'bg-[#FFEDD5]', color: 'text-[#EA580C]' },
  { pairId: 'cloud', label: 'سحابة', icon: Cloud, bg: 'bg-[#E0F2FE]', color: 'text-[#0284C7]' },
  { pairId: 'apple', label: 'تفاحة', icon: Apple, bg: 'bg-[#DCFCE7]', color: 'text-[#16A34A]' },
  { pairId: 'moon', label: 'قمر', icon: Moon, bg: 'bg-[#EDE9FE]', color: 'text-[#7C3AED]' },
  { pairId: 'flower', label: 'زهرة', icon: Flower2, bg: 'bg-[#FCE7F3]', color: 'text-[#DB2777]' },
  {
    pairId: 'stethoscope',
    label: 'سماعة',
    icon: Stethoscope,
    bg: 'bg-[#CCFBF1]',
    color: 'text-[#0D9488]',
  },
];

const BEST_SCORE_PREFIX = 'radwan_kids_game_best_v1_';

function buildShuffledDeck(difficulty: Difficulty): GameCard[] {
  const pairCount = difficulty === 'easy' ? 4 : 6;
  const chosen = DECK_POOL.slice(0, pairCount);
  const doubled: GameCard[] = chosen.flatMap((def) => [
    { ...def, uid: `${def.pairId}-a`, flipped: false, matched: false },
    { ...def, uid: `${def.pairId}-b`, flipped: false, matched: false },
  ]);
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function readBestScore(difficulty: Difficulty): number | null {
  try {
    const raw = localStorage.getItem(BEST_SCORE_PREFIX + difficulty);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

export function KidsWaitingGame({ onNavigate }: KidsWaitingGameProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [cards, setCards] = useState<GameCard[]>(() => buildShuffledDeck('easy'));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [locked, setLocked] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(() => readBestScore('easy'));

  const isWon = useMemo(() => cards.length > 0 && cards.every((c) => c.matched), [cards]);

  useEffect(() => {
    if (isWon || moves === 0) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isWon, moves]);

  useEffect(() => {
    if (!isWon || moves <= 0) return;
    const currentBest = readBestScore(difficulty);
    if (currentBest === null || moves < currentBest) {
      setBestScore(moves);
      try {
        localStorage.setItem(BEST_SCORE_PREFIX + difficulty, String(moves));
      } catch {}
    }
  }, [isWon, moves, difficulty]);

  const startNewGame = (nextDifficulty: Difficulty = difficulty) => {
    setDifficulty(nextDifficulty);
    setCards(buildShuffledDeck(nextDifficulty));
    setSelectedIds([]);
    setMoves(0);
    setSeconds(0);
    setLocked(false);
    setBestScore(readBestScore(nextDifficulty));
  };

  const handleCardTap = (uid: string) => {
    if (locked) return;
    const target = cards.find((c) => c.uid === uid);
    if (!target || target.flipped || target.matched) return;

    const flippedCards = cards.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    const nextSelected = [...selectedIds, uid];
    setCards(flippedCards);
    setSelectedIds(nextSelected);

    if (nextSelected.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [firstId, secondId] = nextSelected;
      const first = flippedCards.find((c) => c.uid === firstId);
      const second = flippedCards.find((c) => c.uid === secondId);

      if (first && second && first.pairId === second.pairId) {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.uid === firstId || c.uid === secondId ? { ...c, matched: true } : c
            )
          );
          setSelectedIds([]);
          setLocked(false);
        }, 320);
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.uid === firstId || c.uid === secondId ? { ...c, flipped: false } : c
            )
          );
          setSelectedIds([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7C3AED] mb-1.5">
            <Gamepad2 className="h-4 w-4" />
            <span>ركن الأبطال الصغار · لعبة مجانية وقت الانتظار</span>
          </p>
          <h1 className="font-display text-balance text-3xl sm:text-4xl font-extrabold text-[#0F2942]">
            لعبة تطابق الصور السريعة
          </h1>
          <p className="mt-2 text-sm text-[#4A6580]">
            اضغط على بطاقتين متشابهتين واجمع كل الأزواج قبل أن يحين دور بطلنا الصغير.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-white p-1 border border-[#0F2942]/10 shadow-sm shrink-0">
          <button
            type="button"
            onClick={() => startNewGame('easy')}
            className={`rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              difficulty === 'easy'
                ? 'bg-[#7C3AED] text-white'
                : 'text-[#4A6580] hover:text-[#0F2942]'
            }`}
          >
            سهل (4 أزواج)
          </button>
          <button
            type="button"
            onClick={() => startNewGame('medium')}
            className={`rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              difficulty === 'medium'
                ? 'bg-[#7C3AED] text-white'
                : 'text-[#4A6580] hover:text-[#0F2942]'
            }`}
          >
            متوسط (6 أزواج)
          </button>
        </div>
      </div>

      {/* Compact Stats Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white border border-[#0F2942]/8 px-5 py-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-5 text-sm text-[#35516B] tabular-nums">
          <span>
            الحركات: <strong className="text-[#0F2942]">{moves}</strong>
          </span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span>
            الوقت: <strong className="text-[#0F2942]">{formatTimer(seconds)}</strong>
          </span>
          {bestScore !== null && (
            <>
              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#D97706] font-bold">
                <Trophy className="h-4 w-4" />
                أفضل نتيجة: {bestScore} حركة
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => startNewGame()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F6FBFF] px-3.5 py-2 text-xs font-bold text-[#0F2942] border border-[#0F2942]/10 hover:border-[#7C3AED]/40 hover:text-[#7C3AED] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>إعادة اللعب</span>
        </button>
      </div>

      {/* Celebration Banner */}
      {isWon && (
        <div className="mb-6 rounded-3xl bg-[#ECFDF5] border border-[#059669]/25 p-6 text-center animate-soft-pop">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#059669] text-white">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[#065F46]">
            ممتاز يا بطل! أنهيت التحدي بنجاح
          </h2>
          <p className="mt-1 text-sm text-[#047857] tabular-nums">
            أتممت اللعبة في {moves} حركة خلال {formatTimer(seconds)}.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startNewGame()}
              className="rounded-full bg-[#059669] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#047857] transition-colors cursor-pointer"
            >
              العب مرة أخرى
            </button>
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="rounded-full bg-white border border-[#059669]/30 px-5 py-2.5 text-sm font-bold text-[#065F46] hover:bg-[#D1FAE5] transition-colors cursor-pointer"
            >
              متابعة دور الكشف
            </button>
          </div>
        </div>
      )}

      {/* Cards Board */}
      <div
        className={`grid gap-3 sm:gap-4 ${
          difficulty === 'easy' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'
        }`}
      >
        {cards.map((card) => {
          const Icon = card.icon;
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardTap(card.uid)}
              aria-label={revealed ? card.label : 'بطاقة مغلقة'}
              className={`group flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] ${
                revealed
                  ? `${card.bg} border-transparent shadow-sm ${
                      card.matched ? 'opacity-85 scale-[0.98]' : 'scale-100'
                    }`
                  : 'bg-white border-[#0F2942]/12 hover:-translate-y-1 hover:border-[#7C3AED]/45 hover:shadow-md'
              }`}
            >
              {revealed ? (
                <>
                  <Icon className={`h-10 w-10 sm:h-12 sm:w-12 ${card.color}`} />
                  <span className={`font-display text-sm sm:text-base font-extrabold ${card.color}`}>
                    {card.label}
                  </span>
                </>
              ) : (
                <Smile className="h-9 w-9 text-[#CBD5E1] transition-colors group-hover:text-[#7C3AED]/60" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
