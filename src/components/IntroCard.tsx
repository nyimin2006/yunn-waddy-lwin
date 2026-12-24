import { useEffect, useRef, useState } from 'react';
import { Music } from 'lucide-react';
import { track } from '../data';
import { burstHearts, trapDialogTab } from '../lib';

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
      <div className="cover-box relative mx-auto w-full max-w-[440px] px-7 py-10 text-center sm:px-10 sm:py-12">
        <p className="mb-3 font-serif text-[0.95rem] italic tracking-[0.06em] text-[var(--gold)]">
          03.11.2026
        </p>

        <h2 className="hero-title mb-3.5 font-display text-[clamp(2rem,5.2vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
          For Nyi Ma Ngal
          <span className="block">Yunn Waddy Lwin</span>
        </h2>

        <p className="mx-auto mb-7 max-w-[340px] font-serif text-[1.12rem] italic leading-[1.6] text-[var(--ink-2)] sm:text-[1.2rem]">
          A small farewell gift I drew for you before Australia.
        </p>

        <button
          ref={btnRef}
          type="button"
          onClick={(e) => enter(true, e)}
          className="rose-primary mx-auto px-7 py-3 text-[0.92rem] tracking-[0.02em]"
        >
          Tap to Enter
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
