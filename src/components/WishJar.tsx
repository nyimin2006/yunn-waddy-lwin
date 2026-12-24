import { useRef, useState } from 'react';
import { wishes } from '../data';
import { burstHearts } from '../lib';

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
  const bagRef = useRef<number[]>([]);

  function drawWish(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    burstHearts(r.left + r.width / 2, r.top + r.height / 2, 8);
    if (bagRef.current.length === 0) {
      bagRef.current = shuffleWishes(shown?.idx);
    }
    const next = bagRef.current.shift() ?? 0;
    setShown((prev) => ({ idx: next, draws: (prev?.draws ?? 0) + 1 }));
  }

  const current = shown ? wishes[shown.idx] : null;
  const stepNum = shown ? ((shown.draws - 1) % wishes.length) + 1 : 0;

  return (
    <section aria-label="Wishes for Australia">
      <div className="wish-box px-5 py-8 text-center sm:px-9 sm:py-10">
        <h3 className="mb-4 font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)]">
          Wishes for Australia
        </h3>

        {!current ? (
          <p className="mx-auto mb-6 max-w-[460px] font-serif text-[1.12rem] italic leading-[1.65] text-[var(--ink-2)]">
            Whenever you miss home or just want a small note, pull a wish from the jar.
          </p>
        ) : (
          <div key={shown?.draws} className="wish-in mx-auto mb-6 max-w-[540px]">
            <p className="mb-2 font-serif text-[0.95rem] italic text-[var(--gold)]">
              {current.tag}
            </p>
            <p className="font-serif text-[clamp(1.1rem,2vw,1.32rem)] italic leading-[1.65] text-[var(--ink-hi)]">
              &ldquo;{current.text}&rdquo;
            </p>
            <span className="mt-2.5 block text-[0.74rem] font-medium tracking-[0.06em] text-[var(--muted)]">
              Wish {stepNum} of {wishes.length}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={drawWish}
          className="rose-btn inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-[0.86rem] font-semibold tracking-[0.02em]"
        >
          {current ? 'Draw Another Wish' : 'Draw a Wish'}
        </button>
      </div>
    </section>
  );
}
