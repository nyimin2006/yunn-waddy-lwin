import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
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
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      ro?.disconnect();
    };
  }, [tab]);

  return (
    <nav
      aria-label="Main navigation"
      className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--glass)] backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-[980px] items-center justify-between gap-1 px-2 py-2.5 min-[380px]:gap-1.5 min-[380px]:px-2.5 sm:gap-4 sm:px-6 sm:py-3.5">
        <button
          type="button"
          onClick={() => onTab('drawings')}
          aria-label="Home"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rose-line)] bg-[var(--tint)] text-[var(--rose-lt)] shadow-[0_0_16px_rgba(228,99,129,0.22)] transition duration-200 hover:scale-110 hover:bg-[var(--rose)] hover:text-white sm:flex"
        >
          <Heart className="h-4 w-4 fill-current" />
        </button>

        <div className="nav-dock flex items-center gap-0.5 rounded-full p-0.5 sm:gap-1.5 sm:p-1">
          {navLinks.map((item) => {
            const on = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onTab(item.id)}
                className={`whitespace-nowrap rounded-full px-1.5 py-1.5 text-[0.68rem] font-semibold tracking-[0.02em] transition duration-200 min-[380px]:px-2.5 min-[380px]:text-[0.76rem] sm:px-4 sm:text-[0.84rem] sm:tracking-[0.03em] ${
                  on
                    ? 'nav-active'
                    : 'text-[var(--ink-2)] hover:bg-[var(--tint)] hover:text-[var(--ink)]'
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
          className="inline-flex shrink-0 select-none items-center whitespace-nowrap rounded-full border border-[var(--gold-line)] bg-[var(--soft)] px-1.5 py-1.5 font-serif text-[0.66rem] font-medium italic tracking-[0.04em] text-[var(--gold)] transition hover:border-[var(--rose-line)] active:scale-95 min-[380px]:px-2 min-[380px]:text-[0.72rem] sm:px-3.5 sm:py-1 sm:text-[0.94rem] sm:tracking-[0.06em]"
        >
          03.11.2026
        </button>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none h-[1.5px] bg-[linear-gradient(90deg,var(--rose-dark),var(--rose-lt),var(--gold))] transition-[width] duration-150 ease-out"
        style={{ width: `${pct}%` }}
      />
    </nav>
  );
}

export function Divider() {
  return (
    <div className="divider" aria-hidden="true">
      <svg width="44" height="18" viewBox="0 0 48 20" fill="none">
        <path
          d="M2 10c6 0 9-5 14-4 2.5.5 3.5 2.5 5 4-1.5 1.5-2.5 3.5-5 4-5 1-8-4-14-4Zm44 0c-6 0-9-5-14-4-2.5.5-3.5 2.5-5 4 1.5 1.5 2.5 3.5 5 4 5 1 8-4 14-4Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24 15.2c-.3 0-.6-.1-.8-.3C20.4 12.4 18.5 10.6 18.5 8.4a3 3 0 0 1 5.5-1.7A3 3 0 0 1 29.5 8.4c0 2.2-1.9 4-4.7 6.5-.2.2-.5.3-.8.3Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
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
    <footer className="relative z-[2] mx-auto max-w-[920px] px-3.5 pb-28 pt-8 text-center sm:px-6 sm:pb-20">
      <div
        aria-hidden="true"
        className="mx-auto mb-7 h-[1px] w-full max-w-[440px] bg-[linear-gradient(90deg,transparent,var(--gold-line),transparent)]"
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
