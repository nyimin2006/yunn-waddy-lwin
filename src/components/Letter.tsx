import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { letter } from '../data';
import { burstHearts } from '../lib';
import type { Tab } from '../lib';
import { Corners, Divider } from './Chrome';

function inkDelay(d: string): CSSProperties {
  return { '--ink-delay': d } as CSSProperties;
}

export function Letter({ onTab }: { onTab: (t: Tab) => void }) {
  const [open, setOpen] = useState(false);
  const [sigFailed, setSigFailed] = useState(false);
  const sealRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLElement | null>(null);

  function openLetter() {
    if (open) return;
    if (sealRef.current) {
      const r = sealRef.current.getBoundingClientRect();
      burstHearts(r.left + r.width / 2, r.top + r.height / 2, 18);
    }
    setOpen(true);
    requestAnimationFrame(() => paperRef.current?.focus({ preventScroll: true }));
  }

  return (
    <div className="mx-auto flex max-w-[780px] flex-col items-center">
      <header className="relative mb-6 text-center sm:mb-7">
        <div className="mb-3 flex justify-center">
          <p className="eyebrow text-[0.72rem] font-semibold uppercase tracking-[0.24em]">
            For Yunn Waddy Lwin
          </p>
        </div>
        <h1 className="hero-title mb-4 font-display text-[clamp(2.35rem,5.2vw,3.85rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[var(--ink)] sm:mb-5">
          Good luck in your new journey
        </h1>

        <div inert={open} className={`cta-fold ${open ? 'is-hidden' : ''}`}>
          <div className="min-h-0 overflow-hidden">
            <div className="py-1">
              <button
                type="button"
                onClick={openLetter}
                className="rose-btn sheen inline-flex items-center gap-2 rounded-full px-6 py-2 font-serif text-[1.12rem] italic transition hover:scale-105"
              >
                <Heart className="h-4 w-4 fill-current text-[var(--rose-lt)]" />
                <span>Tap the envelope to open</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="w-full">
        <Divider />
      </div>

      <section
        onClick={() => !open && openLetter()}
        className={`env-wrap ${open ? 'is-open cursor-default' : 'cursor-pointer'}`}
      >
        <div className={`env ${open ? 'is-open' : ''}`}>
          <div className="env-back" />
          <div className="env-flap" />

          <div
            ref={sealRef}
            role="button"
            tabIndex={open ? -1 : 0}
            aria-hidden={open}
            aria-label="Break wax seal to open letter"
            onClick={(e) => {
              e.stopPropagation();
              openLetter();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                openLetter();
              }
            }}
            className="seal"
          >
            <Heart className="h-6 w-6 fill-current text-[#f9eff2]" />
          </div>

          <div inert={!open} aria-hidden={!open} className="paper-slot">
            <div className="paper-inner">
              <article ref={paperRef} tabIndex={-1} className="paper focus:outline-none">
                <Corners />
                <div className="relative z-[1]">
                  <div className="ink-line mb-2 text-right" style={inkDelay('0.98s')}>
                    <span className="inline-block rotate-[1.2deg] font-hand text-[1.12rem] text-[var(--muted)]">
                      {letter.signDate}
                    </span>
                  </div>
                  <div className="ink-line mb-6 text-center" style={inkDelay('1.05s')}>
                  <span
                    aria-hidden="true"
                    className="mb-2 block text-[0.72rem] tracking-[0.34em] text-[var(--gold)] opacity-80"
                  >
                    ✦ ♥ ✦
                  </span>
                  <span className="mb-2.5 block font-display text-[1.58rem] font-semibold text-[var(--blush)]">
                    {letter.recipient}
                  </span>
                  <div className="mx-auto h-[1.5px] w-[76px] bg-[linear-gradient(90deg,transparent,var(--gold),transparent)]" />
                </div>

                <div className="flex flex-col space-y-4 text-[var(--ink)]">
                  <p
                    lang="my"
                    className="ink-line font-myanmar text-[0.94rem] leading-[1.9] text-[var(--ink)] sm:text-[1rem]"
                    style={inkDelay('1.20s')}
                  >
                    {letter.myanmarFirst}
                  </p>

                  <p
                    className="ink-line font-serif text-[1.1rem] leading-[1.74] text-[var(--ink-en)] sm:text-[1.2rem]"
                    style={inkDelay('1.34s')}
                  >
                    {letter.englishFirst}
                  </p>

                  <p
                    className="ink-line border-y border-[var(--rose-line)] bg-[var(--tint)] px-4 py-3.5 text-center font-display text-[1.26rem] font-medium italic text-[var(--ink-hi)]"
                    style={inkDelay('1.48s')}
                  >
                    {letter.highlightQuote}
                  </p>

                  <p
                    lang="my"
                    className="ink-line font-myanmar text-[0.94rem] leading-[1.9] text-[var(--ink)] sm:text-[1rem]"
                    style={inkDelay('1.62s')}
                  >
                    {letter.myanmarSecond}
                  </p>

                  <div
                    className="ink-line rounded-xl border border-dashed border-[var(--rose-line)] bg-[var(--tint)] px-3.5 py-4 text-center"
                    style={inkDelay('1.76s')}
                  >
                    <p lang="my" className="mb-1 font-myanmar text-[1.06rem] font-semibold text-[var(--blush)]">
                      {letter.farewellMyanmar}
                    </p>
                    <p className="font-serif text-[1.16rem] italic text-[var(--ink-en)]">
                      {letter.hopeEnglish}
                    </p>
                  </div>
                </div>

                <div
                  className="ink-line mt-7 border-t border-[var(--line)] pt-5 text-right"
                  style={inkDelay('1.90s')}
                >
                  <span className="mb-1 block font-serif text-[0.82rem] italic tracking-[0.06em] text-[var(--muted)]">
                    {letter.signLabel}
                  </span>
                  <div className="inline-flex flex-col items-end">
                    {letter.signatureSrc && !sigFailed ? (
                      <>
                        <img
                          src={letter.signatureSrc}
                          alt={`${letter.signName} signature`}
                          onError={() => setSigFailed(true)}
                          className="sig-img -rotate-[1.5deg]"
                        />
                        <span className="mt-1 font-serif text-[0.98rem] italic text-[var(--blush)]">
                          {letter.signName}
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="-rotate-[1.5deg] font-hand text-[2.25rem] font-semibold leading-none text-[var(--blush)] sm:text-[2.55rem]">
                          {letter.signName}
                        </div>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 140 12"
                          fill="none"
                          className="-mt-0.5 h-3 w-[124px] text-[var(--rose-lt)] opacity-80"
                        >
                          <path
                            d="M3 8.5C34 2.5 92 2.2 137 6.8"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                        </svg>
                      </>
                    )}
                    <span className="mt-0.5 inline-block rotate-[1deg] font-hand text-[1.15rem] text-[var(--rose-lt)]">
                      {letter.signDate}
                    </span>
                  </div>
                </div>

                <div className="ink-line ps-box" style={inkDelay('2.04s')}>
                  <strong className="font-hand text-[1.28rem]">P.S. ♥</strong> {letter.psText}
                </div>
                </div>
              </article>
            </div>
          </div>

          <div className="env-front" />
        </div>
      </section>

      <div inert={!open} className={`acts-fold w-full ${open ? 'is-open' : ''}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="mb-12 flex flex-wrap items-center justify-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                requestAnimationFrame(() => sealRef.current?.focus({ preventScroll: true }));
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--rose-line)] bg-[var(--soft)] px-5 py-2.5 text-[0.86rem] font-semibold text-[var(--ink-2)] transition hover:bg-[var(--tint-2)] hover:text-[var(--ink)]"
            >
              Close Envelope
            </button>
            <button
              type="button"
              onClick={() => onTab('drawings')}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--gold-line)] bg-gradient-to-br from-[var(--rose)] to-[var(--rose-dark)] px-5 py-2.5 text-[0.86rem] font-semibold text-[#fff6f8] transition hover:brightness-110"
            >
              <span>View Drawings Gallery</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
