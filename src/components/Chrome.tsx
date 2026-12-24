import { useEffect, useRef, useState } from 'react';
import { letter, siteLink } from '../data';
import { burstHearts } from '../lib';
import type { Tab } from '../lib';

const navLinks: Array<{ id: Tab; label: string }> = [
  { id: 'drawings', label: 'Drawings' },
  { id: 'murdoch', label: 'Murdoch Party' },
  { id: 'letter', label: 'Letter' },
];

const secrets = [
  'Secret found ♥ Always cheering for you, Yunn.',
  '03.11.2026 ♥ A little date worth remembering.',
  'Red roses & lilies ♥ Still wishing you the very best.',
];

export function TopBar({
  tab,
  onTab,
  onNotify,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onNotify: (msg: string) => void;
}) {
  const [pct, setPct] = useState(0);
  const eggRef = useRef({ count: 0, msgIdx: 0, resetId: 0 });

  useEffect(() => {
    const egg = eggRef.current;
    return () => {
      if (egg.resetId) window.clearTimeout(egg.resetId);
    };
  }, []);

  function onDateTap(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const egg = eggRef.current;
    if (egg.resetId) {
      window.clearTimeout(egg.resetId);
      egg.resetId = 0;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    egg.count += 1;

    if (egg.count >= 3) {
      egg.count = 0;
      burstHearts(cx, cy, 18);
      burstHearts(window.innerWidth * 0.25, 110, 10);
      burstHearts(window.innerWidth * 0.75, 110, 10);
      onNotify(secrets[egg.msgIdx % secrets.length]);
      egg.msgIdx += 1;
      return;
    }

    burstHearts(cx, cy, 2);
    egg.resetId = window.setTimeout(() => {
      egg.count = 0;
      egg.resetId = 0;
    }, 2000);
  }

  useEffect(() => {
    const sync = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setPct(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [tab]);

  return (
    <nav
      aria-label="Main navigation"
      className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--glass)] backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-[980px] items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5">
        <button
          type="button"
          onClick={() => onTab('drawings')}
          aria-label="Home"
          className="flex h-8 shrink-0 items-center justify-center px-1 font-display text-[1.05rem] italic font-semibold tracking-[0.04em] text-[var(--gold)] transition hover:text-[var(--ink)] sm:text-[1.15rem]"
        >
          Y · N
        </button>

        <div className="flex items-center gap-2.5 min-[380px]:gap-3.5 sm:gap-6">
          {navLinks.map((item) => {
            const on = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onTab(item.id)}
                className={`whitespace-nowrap border-b-[1.5px] py-1 text-[0.74rem] min-[380px]:text-[0.84rem] font-semibold tracking-[0.02em] transition duration-200 sm:text-[0.94rem] ${
                  on
                    ? 'border-[var(--rose-lt)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink-2)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onDateTap}
          aria-label="03.11.2026"
          className="inline-flex shrink-0 cursor-pointer select-none items-center whitespace-nowrap px-1 py-0.5 font-serif text-[0.78rem] font-medium italic tracking-[0.04em] text-[var(--muted)] transition hover:text-[var(--gold)] active:scale-95 sm:text-[0.94rem]"
        >
          03.11.2026
        </button>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none h-[1px] bg-[var(--rose-lt)] transition-[width] duration-150 ease-out"
        style={{ width: `${pct}%` }}
      />
    </nav>
  );
}

export function Divider() {
  return <div className="divider" aria-hidden="true" />;
}

export function Corners() {
  return (
    <>
      {(['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
        <span key={pos} className={`corner ${pos}`} aria-hidden="true" />
      ))}
    </>
  );
}

export function PageFooter() {
  return (
    <footer className="relative pt-8 text-center text-[0.86rem] text-[var(--muted)]">
      <div
        aria-hidden="true"
        className="mx-auto mb-7 h-[1px] w-full max-w-[240px] bg-[var(--line)]"
      />
      <p className="find-me">
        If we ever lose connection, you may always find me here, as long as you have this website:{' '}
        <a href={siteLink.url} target="_blank" rel="noopener noreferrer">
          {siteLink.label}
        </a>
      </p>
      <span className="inline-block font-serif text-[0.98rem] italic text-[var(--ink-2)]">
        Presented by {letter.signName} ♥ · November 3, 2026
      </span>
    </footer>
  );
}
