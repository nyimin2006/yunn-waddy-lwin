import { useEffect, useRef, useState } from 'react';
import { Heart, Music } from 'lucide-react';
import { track } from '../data';
import { burstHearts, trapDialogTab } from '../lib';
import { Corners } from './Chrome';

export function IntroCard({ onEnter }: { onEnter: (withMusic: boolean) => void }) {
  const [leaving, setLeaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    btnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') trapDialogTab(e, dialogRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  function enter(withMusic: boolean, e?: React.MouseEvent | React.KeyboardEvent) {
    if (leaving) return;
    e?.stopPropagation();
    onEnter(withMusic);
    if (btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      burstHearts(r.left + r.width / 2, r.top + r.height / 2, 18);
    }
    setLeaving(true);
  }

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="For Nyi Ma Ngal Yunn Waddy Lwin"
      className={`cover-bg ${leaving ? 'is-leaving' : ''}`}
    >
      <div className="cover-box relative mx-auto w-full max-w-[460px] px-6 py-10 text-center sm:px-9 sm:py-12">
        <Corners />

        <div className="hero-badge mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[radial-gradient(circle,var(--tint-2)_0%,var(--tint)_60%,transparent_88%)] text-[var(--rose-lt)] shadow-[0_0_26px_rgba(228,99,129,0.28)]">
          <Heart className="h-[22px] w-[22px] fill-current" />
        </div>

        <div className="mb-3 flex justify-center">
          <p className="eyebrow text-[0.72rem] font-semibold uppercase tracking-[0.24em]">
            03.11.2026
          </p>
        </div>

        <h2 className="hero-title mb-3.5 font-display text-[clamp(2rem,5.2vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
          For Nyi Ma Ngal
          <span className="block">Yunn Waddy Lwin</span>
        </h2>

        <p className="mx-auto mb-7 max-w-[340px] font-serif text-[1.12rem] italic leading-[1.6] text-[var(--ink-2)] sm:text-[1.2rem]">
          A little farewell keepsake, drawn with quiet sincerity.
        </p>

        <button
          ref={btnRef}
          type="button"
          onClick={(e) => enter(true, e)}
          className="rose-btn sheen mx-auto inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3 text-[0.92rem] font-semibold tracking-[0.02em] transition duration-200 hover:-translate-y-0.5 active:scale-95"
        >
          <Heart className="h-4 w-4 fill-current text-[var(--rose-lt)]" />
          <span>Tap to Enter</span>
        </button>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[0.76rem] text-[var(--muted)]">
          <Music className="h-3.5 w-3.5 text-[var(--gold)]" />
          <span>{track.title}</span>
        </div>

        <button
          type="button"
          onClick={(e) => enter(false, e)}
          className="mt-3 inline-block text-[0.74rem] font-medium text-[var(--muted)] underline decoration-[var(--rose-line)] underline-offset-4 transition hover:text-[var(--ink)]"
        >
          Enter without music
        </button>
      </div>
    </div>
  );
}
