import { useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { wishes } from '../data';
import { burstHearts } from '../lib';
import { Corners } from './Chrome';

function shuffleWishes(avoidIdx?: number) {
  const arr = wishes.map((_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidIdx !== undefined && arr.length > 1 && arr[0] === avoidIdx) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export function WishJar() {
  const [shown, setShown] = useState<{ idx: number; draws: number } | null>(null);
  const bagRef = useRef<{ queue: number[]; lastIdx?: number }>({ queue: [] });

  if (wishes.length === 0) return null;

  function drawWish(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    if (wishes.length === 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    burstHearts(r.left + r.width / 2, r.top + r.height / 2, 8);
    if (bagRef.current.queue.length === 0) {
      bagRef.current.queue = shuffleWishes(bagRef.current.lastIdx);
    }
    const next = bagRef.current.queue.shift() ?? 0;
    bagRef.current.lastIdx = next;
    setShown((prev) => ({ idx: next, draws: (prev?.draws ?? 0) + 1 }));
  }

  const current = shown ? wishes[shown.idx] : null;
  const stepNum = shown ? ((shown.draws - 1) % wishes.length) + 1 : 0;

  return (
    <section aria-label="Wishes for Australia">
      <div className="wish-box px-5 py-8 text-center sm:px-9 sm:py-10">
        <Corners />
        <h3 className="mb-4 font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)]">
          Wishes for Australia
        </h3>

        <div
          aria-live="polite"
          aria-atomic="true"
          className="mb-6 flex min-h-[210px] flex-col items-center justify-center sm:min-h-[184px]"
        >
          {!current ? (
            <p className="mx-auto max-w-[460px] font-serif text-[1.12rem] italic leading-[1.65] text-[var(--ink-2)]">
              Whenever you miss home or just want a small note, pull a wish from the jar.
            </p>
          ) : (
            <div key={shown?.draws} className="wish-in mx-auto max-w-[540px]">
              <span className="mb-3 inline-block rounded-full border border-[var(--gold-line)] bg-[var(--tint)] px-3 py-0.5 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--gold)]">
                {current.tag}
              </span>
              <p className="font-serif text-[clamp(1.1rem,2vw,1.32rem)] italic leading-[1.65] text-[var(--ink-hi)]">
                &ldquo;{current.text}&rdquo;
              </p>
              <span className="mt-2.5 block text-[0.74rem] font-medium tracking-[0.06em] text-[var(--muted)]">
                Wish {stepNum} of {wishes.length}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={drawWish}
          className="rose-btn sheen inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[0.86rem] font-semibold tracking-[0.02em] transition duration-200 hover:-translate-y-0.5 active:scale-95"
        >
          <Heart className="h-4 w-4 fill-current text-[var(--rose-lt)]" />
          <span>{current ? 'Draw Another Wish' : 'Draw a Wish'}</span>
        </button>
      </div>
    </section>
  );
}
