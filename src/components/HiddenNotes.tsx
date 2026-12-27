import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowRight, Check, Copy, Download, Heart } from 'lucide-react';
import { notes, poem } from '../data';
import { burstHearts, savePoemCard } from '../lib';
import type { Tab } from '../lib';
import { Corners } from './Chrome';

export type HiddenNotesHandle = {
  jumpAndUnlock: () => void;
};

type HiddenNotesProps = {
  onTab: (t: Tab) => void;
  onNotify: (msg: string) => void;
};

const roman = ['I', 'II', 'III'];
const poemDelays = ['0.38s', '0.52s', '0.66s'];

function delayStyle(d: string): CSSProperties {
  return { '--delay': d } as CSSProperties;
}

export const HiddenNotes = forwardRef<HiddenNotesHandle, HiddenNotesProps>(function HiddenNotes(
  { onTab, onNotify },
  ref,
) {
  const [unlocked, setUnlocked] = useState(false);
  const [savingPoem, setSavingPoem] = useState(false);
  const [copied, setCopied] = useState(false);

  const secretRef = useRef<HTMLDivElement | null>(null);
  const heartRef = useRef<HTMLSpanElement | null>(null);
  const unlockedHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const unlockedRef = useRef(false);
  const mountedRef = useRef(true);
  const jumpTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (unlocked) {
      unlockedHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [unlocked]);

  function unlockNotes(e?: React.MouseEvent) {
    if (jumpTimerRef.current) {
      window.clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }
    if (unlockedRef.current) return;
    unlockedRef.current = true;
    e?.stopPropagation();
    if (heartRef.current) {
      const r = heartRef.current.getBoundingClientRect();
      burstHearts(r.left + r.width / 2, r.top + r.height / 2, 18);
    }
    setUnlocked(true);
  }

  useImperativeHandle(ref, () => ({
    jumpAndUnlock: () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      secretRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: unlockedRef.current ? 'start' : 'center',
      });
      if (unlockedRef.current) {
        unlockedHeadingRef.current?.focus({ preventScroll: true });
        return;
      }
      if (reduced) {
        unlockNotes();
        return;
      }
      if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = window.setTimeout(() => {
        jumpTimerRef.current = null;
        unlockNotes();
      }, 450);
    },
  }));

  async function copyPoem(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const trigger = e.currentTarget;
    const restoreFocus = document.activeElement === trigger;
    const r = trigger.getBoundingClientRect();
    const text = poem.map((pair) => pair.join('\n')).join('\n\n');
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {}
    if (!mountedRef.current) return;
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.readOnly = false;
        ta.contentEditable = 'true';
        ta.style.cssText =
          'position:fixed;top:0;left:0;font-size:16px;opacity:0;pointer-events:none';
        document.body.appendChild(ta);
        try {
          ta.focus({ preventScroll: true });
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(ta);
            sel.removeAllRanges();
            sel.addRange(range);
          }
          ta.setSelectionRange(0, text.length);
          ok = document.execCommand('copy');
        } finally {
          ta.remove();
          if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
        }
      } catch {}
    }
    if (!mountedRef.current) return;
    if (!ok) {
      onNotify('Could not copy poem');
      return;
    }
    burstHearts(r.left + r.width / 2, r.top + r.height / 2, 8);
    setCopied(true);
    onNotify('Poem copied ♥');
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2200);
  }

  async function savePoem(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    if (savingPoem) return;
    const r = e.currentTarget.getBoundingClientRect();
    burstHearts(r.left + r.width / 2, r.top + r.height / 2, 8);
    setSavingPoem(true);
    try {
      const ok = await savePoemCard(poem);
      if (ok) onNotify('Saved poem card ♥');
      else onNotify('Could not save poem card');
    } finally {
      setSavingPoem(false);
    }
  }

  return (
    <section aria-label="Hidden Notes Behind These Roses">
      <div ref={secretRef} className="secret-box scroll-mt-20">
        {!unlocked ? (
          <div className="lock-pane group relative px-6 py-12 text-center sm:py-14">
            <Corners />
            <span
              ref={heartRef}
              aria-hidden="true"
              className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[radial-gradient(circle_at_30%_25%,var(--rose-lt)_0%,var(--rose)_65%,var(--rose-dark)_100%)] text-[#fff6f8] shadow-[0_0_32px_rgba(228,99,129,0.34)] transition group-hover:scale-110"
            >
              <Heart className="h-[26px] w-[26px] fill-current" />
            </span>
            <p className="mb-1.5 block text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--blush)]">
              Something I Wanted to Tell You
            </p>
            <h3 className="mb-5 font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)]">
              4 Little Things Behind This Drawing
            </h3>
            <button
              type="button"
              onClick={unlockNotes}
              className="inline-block rounded-2xl border border-[var(--rose-line)] bg-transparent px-6 py-2.5 font-serif text-[1.12rem] italic text-[var(--blush)] transition after:absolute after:inset-0 after:content-[''] hover:bg-[var(--rose)] hover:text-white sm:rounded-full"
            >
              There is a hidden message behind these red roses... Tap the heart to read
            </button>
          </div>
        ) : (
          <div className="fade-up px-4 py-7 sm:px-9 sm:py-11">
            <div className="mb-8 text-center">
              <h3
                ref={unlockedHeadingRef}
                tabIndex={-1}
                className="font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)] focus:outline-none"
              >
                Why I Wanted to Draw This for You
              </h3>
            </div>

            <div className="mx-auto flex max-w-[660px] flex-col">
              <div className="flex flex-col gap-4">
                {notes.map((n, idx) => (
                  <article
                    key={n.title}
                    style={delayStyle(`${0.08 + idx * 0.1}s`)}
                    className="stagger note-box px-4 py-5 sm:px-6 sm:py-6"
                  >
                    <div className="mb-2.5 flex items-center gap-3">
                      <span className="note-num">{roman[idx] ?? idx + 1}</span>
                      <h4 className="font-display text-[1.35rem] font-semibold text-[var(--blush)] sm:text-[1.42rem]">
                        {n.title}
                      </h4>
                    </div>
                    <p className="text-[0.95rem] leading-[1.82] text-[var(--ink-2)] sm:text-[0.98rem]">
                      {n.body}
                    </p>
                  </article>
                ))}
              </div>

              <article className="poem-box mt-8 px-4 py-7 text-center sm:px-9 sm:py-11">
                <Corners />

                <span
                  aria-hidden="true"
                  className="mb-2 block text-[0.74rem] tracking-[0.36em] text-[var(--gold)] opacity-85"
                >
                  ✦ ♥ ✦
                </span>

                <h4 className="poem-title mb-6 font-display text-[1.52rem] font-semibold text-[var(--blush)]">
                  A Little Poem
                </h4>

                <div className="poem-sheet relative mx-auto flex w-full max-w-[500px] flex-col items-center space-y-5 font-serif text-[1.08rem] italic leading-[1.82] sm:text-[1.34rem] sm:leading-[1.85]">
                  {poem.map((pair, idx) => (
                    <Fragment key={pair[0]}>
                      {idx > 0 && (
                        <span
                          aria-hidden="true"
                          className="text-[0.75rem] tracking-[0.35em] text-[var(--rose-lt)] opacity-75"
                        >
                          · ♥ ·
                        </span>
                      )}
                      <p className="stagger poem-line" style={delayStyle(poemDelays[idx] ?? '0.66s')}>
                        {pair[0]}
                        <br />
                        {pair[1]}
                      </p>
                    </Fragment>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={copyPoem}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rose-line)] bg-[var(--glass)] px-4 py-2.5 font-sans text-[0.76rem] font-semibold tracking-[0.04em] text-[var(--blush)] transition hover:bg-[var(--rose)] hover:text-[#fff6f8] sm:py-1.5"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied ♥</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Poem</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={savingPoem}
                    onClick={savePoem}
                    aria-busy={savingPoem}
                    aria-label={savingPoem ? 'Saving poem card' : 'Save Card as image'}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-line)] bg-[var(--tint)] px-4 py-2.5 font-sans text-[0.76rem] font-semibold tracking-[0.04em] text-[var(--blush)] transition hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-[#fff6f8] disabled:opacity-60 sm:py-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{savingPoem ? 'Saving...' : 'Save Card'}</span>
                  </button>
                </div>
              </article>
            </div>

            <div className="mt-7 text-center">
              <button
                type="button"
                onClick={() => onTab('letter')}
                className="rose-btn sheen inline-flex items-center gap-2 rounded-full px-6 py-2.5 font-serif text-[1.12rem] italic transition hover:-translate-y-0.5"
              >
                <span>Ready for the farewell letter?</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});
