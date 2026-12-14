import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Heart,
  Image as ImageIcon,
  Mail,
  Smartphone,
  Sparkles,
  ZoomIn,
} from 'lucide-react';
import { editions, notes, poem, wishes } from '../data';
import { burstHearts, saveFile, saveFiles, savePoemCard, saveScreenWallpaper } from '../lib';
import type { Photo, Tab } from '../lib';
import { Corners, Divider } from './Chrome';

type GalleryProps = {
  lightboxOpen: boolean;
  coverOpen: boolean;
  onTab: (t: Tab) => void;
  onLightbox: (items: Photo[], idx?: number) => void;
  onNotify: (msg: string) => void;
};

const roman = ['I', 'II', 'III'];
const poemDelays = ['0.38s', '0.52s', '0.66s'];

const galleryPhotos: Photo[] = editions.map((ed) => ({
  src: ed.src,
  downloadName: ed.downloadName,
  alt: ed.alt,
}));

const arrowCls =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--gold)] shadow-[0_10px_24px_rgba(0,0,0,0.22)] backdrop-blur-md transition duration-200 hover:scale-110 hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-[#fff6f8] active:scale-95 sm:h-10 sm:w-10 md:h-11 md:w-11';

function delayStyle(d: string): CSSProperties {
  return { '--delay': d } as CSSProperties;
}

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

function WishJar() {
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
        <Corners />
        <div className="mb-2 flex justify-center">
          <span className="eyebrow text-[0.72rem] font-semibold uppercase tracking-[0.22em]">
            For Your New Chapter
          </span>
        </div>
        <h3 className="mb-4 font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)]">
          Wishes for Australia
        </h3>

        {!current ? (
          <p className="mx-auto mb-6 max-w-[460px] font-serif text-[1.12rem] italic leading-[1.65] text-[var(--ink-2)]">
            Whenever you need a little warmth in Australia, tap below to draw a wish from the jar.
          </p>
        ) : (
          <div key={shown?.draws} className="wish-in mx-auto mb-6 max-w-[540px]">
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

        <button
          type="button"
          onClick={drawWish}
          className="rose-btn sheen inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[0.86rem] font-semibold tracking-[0.02em] transition duration-200 hover:-translate-y-0.5 active:scale-95"
        >
          <Sparkles className="h-4 w-4 text-[var(--gold)]" />
          <span>{current ? 'Draw Another Wish' : 'Draw a Wish'}</span>
        </button>
      </div>
    </section>
  );
}

export function Gallery({ lightboxOpen, coverOpen, onTab, onLightbox, onNotify }: GalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const [savingWp, setSavingWp] = useState(false);
  const [savingPoem, setSavingPoem] = useState(false);
  const [copied, setCopied] = useState(false);

  const secretRef = useRef<HTMLDivElement | null>(null);
  const heartBtnRef = useRef<HTMLButtonElement | null>(null);
  const swapTimerRef = useRef<number | null>(null);
  const jumpTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const touchXRef = useRef<number | null>(null);

  const current = editions[selectedIdx];

  useEffect(() => {
    if (coverOpen) return;
    editions.forEach((ed) => {
      const img = new Image();
      img.src = ed.src;
    });
  }, [coverOpen]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const pickEdition = useCallback(
    (idx: number) => {
      if (idx === selectedIdx) {
        if (swapTimerRef.current) {
          window.clearTimeout(swapTimerRef.current);
          swapTimerRef.current = null;
        }
        setSwitching(false);
        return;
      }
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      setSwitching(true);
      swapTimerRef.current = window.setTimeout(() => {
        setSelectedIdx(idx);
        setSwitching(false);
        swapTimerRef.current = null;
      }, 120);
    },
    [selectedIdx],
  );

  const stepEdition = useCallback(
    (delta: number) => {
      pickEdition((selectedIdx + delta + editions.length) % editions.length);
    },
    [selectedIdx, pickEdition],
  );

  useEffect(() => {
    if (lightboxOpen || coverOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.isContentEditable) return;
      if (e.key === 'ArrowLeft') stepEdition(-1);
      else if (e.key === 'ArrowRight') stepEdition(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, coverOpen, stepEdition]);

  function unlockNotes(e?: React.MouseEvent) {
    if (unlocked) return;
    e?.stopPropagation();
    if (heartBtnRef.current) {
      const r = heartBtnRef.current.getBoundingClientRect();
      burstHearts(r.left + r.width / 2, r.top + r.height / 2, 18);
    }
    setUnlocked(true);
  }

  function jumpToNotes(e: React.MouseEvent) {
    e.stopPropagation();
    secretRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
    jumpTimerRef.current = window.setTimeout(() => {
      jumpTimerRef.current = null;
      unlockNotes();
    }, 450);
  }

  async function saveOne(url: string, filename: string, label: string) {
    await saveFile(url, filename);
    onNotify(`Saved ${label} ♥`);
  }

  async function saveAll() {
    if (busyAll) return;
    setBusyAll(true);
    try {
      await saveFiles(
        editions.map((ed) => ({ url: ed.src, filename: ed.downloadName })),
        200,
      );
      onNotify('Saved all 3 drawings ♥');
    } finally {
      setBusyAll(false);
    }
  }

  async function saveWallpaper(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    if (savingWp) return;
    const r = e.currentTarget.getBoundingClientRect();
    burstHearts(r.left + r.width / 2, r.top + r.height / 2, 6);
    setSavingWp(true);
    try {
      const res = await saveScreenWallpaper(current.src, `yunn-${current.id}`);
      if (res) {
        onNotify(`Saved ${res.width}×${res.height} wallpaper for your screen ♥`);
      } else {
        await saveOne(current.src, current.downloadName, current.label);
      }
    } finally {
      setSavingWp(false);
    }
  }

  async function copyPoem(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    const text = poem.map((pair) => pair.join('\n')).join('\n\n');
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        try {
          ta.select();
          ok = document.execCommand('copy');
        } finally {
          ta.remove();
        }
      } catch {}
    }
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
    <>
      <section className="hero-glow relative mx-auto max-w-[660px] text-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            burstHearts(r.left + r.width / 2, r.top + r.height / 2, 14);
          }}
          title="Click for a little surprise"
          aria-label="Heart burst"
          className="hero-badge mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[radial-gradient(circle,var(--tint-2)_0%,var(--tint)_60%,transparent_88%)] text-[var(--rose-lt)] shadow-[0_0_24px_rgba(228,99,129,0.24)] transition duration-300 hover:scale-110 sm:mb-4 sm:h-14 sm:w-14"
        >
          <Heart className="h-[20px] w-[20px] fill-current sm:h-[22px] sm:w-[22px]" />
        </button>

        <div className="mb-2.5 flex justify-center sm:mb-3">
          <p className="eyebrow text-[0.72rem] font-semibold uppercase tracking-[0.24em]">
            For Yunn Waddy Lwin
          </p>
        </div>
        <h1 className="hero-title mb-3 font-display text-[clamp(2.35rem,5.2vw,3.85rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[var(--ink)] sm:mb-3.5">
          A Bouquet of Red Roses
        </h1>
        <p className="mx-auto mb-5 max-w-[540px] font-serif text-[clamp(1.12rem,2.1vw,1.35rem)] font-normal leading-[1.5] text-[var(--ink-2)] sm:mb-6">
          Drawn with quiet sincerity — a farewell keepsake before you begin your new chapter in Australia.
        </p>
        <div className="quote-box mx-auto mb-5 max-w-[580px] px-4 py-3 sm:mb-6 sm:px-6 sm:py-4">
          <p className="font-serif text-[clamp(1.06rem,1.9vw,1.26rem)] italic leading-[1.58] text-[var(--blush)]">
            <span className="mr-1.5 font-display text-[1.5rem] leading-none text-[var(--gold)] opacity-80">
              &ldquo;
            </span>
            I don&apos;t draw red roses for just anyone — only for someone who truly caught my eye
            <span className="ml-1.5 font-display text-[1.5rem] leading-none text-[var(--gold)] opacity-80">
              &rdquo;
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={jumpToNotes}
          className="rose-btn sheen inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[0.84rem] font-semibold tracking-[0.015em] transition duration-200 hover:-translate-y-0.5 sm:px-6 sm:py-2.5 sm:text-[0.88rem]"
        >
          <span className="text-[var(--rose-lt)]">♥</span>
          <span>
            Why Red Roses? <strong>Tap to Unlock 4 Notes</strong>
          </span>
        </button>
      </section>

      <Divider />

      <section aria-label="Rose Drawings Gallery">
        <div className="flex flex-col items-center gap-7">
          <div className="flex w-full flex-col items-center">
            <div className="flex w-full max-w-[672px] items-center justify-center gap-1.5 sm:gap-3 md:gap-6">
              <button
                type="button"
                aria-label="Previous bouquet"
                onClick={(e) => {
                  e.stopPropagation();
                  stepEdition(-1);
                }}
                className={arrowCls}
              >
                <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <div
                onTouchStart={(e) => {
                  touchXRef.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (touchXRef.current === null) return;
                  const endX = e.changedTouches[0]?.clientX;
                  const dx = endX !== undefined ? endX - touchXRef.current : 0;
                  touchXRef.current = null;
                  if (Math.abs(dx) >= 40) stepEdition(dx < 0 ? 1 : -1);
                }}
                className="stage-glow min-w-0 flex-1 max-w-[536px] touch-pan-y"
              >
                <div className="art-frame p-2.5 sm:p-4">
                  <div className="group relative aspect-square w-full overflow-hidden rounded-[12px] bg-[#0a0608] transition duration-300">
                    <button
                      type="button"
                      onClick={() => onLightbox(galleryPhotos, selectedIdx)}
                      aria-label={`Zoom ${current.title}`}
                      className="block h-full w-full cursor-pointer"
                    >
                      <img
                        src={current.src}
                        alt={current.alt}
                        width={2000}
                        height={2000}
                        fetchPriority="high"
                        className={`block h-full w-full object-contain transition duration-150 ${
                          switching ? 'scale-[0.988] opacity-30' : 'opacity-100'
                        }`}
                      />
                      <span className="pointer-events-none absolute left-3.5 top-3.5 hidden items-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] px-3 py-1 text-[0.72rem] font-medium tracking-[0.04em] text-[var(--gold)] opacity-0 backdrop-blur-md transition duration-200 group-hover:opacity-100 sm:inline-flex">
                        Tap to zoom
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label="View full resolution"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLightbox(galleryPhotos, selectedIdx);
                      }}
                      className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition hover:scale-110 hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-white"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Next bouquet"
                onClick={(e) => {
                  e.stopPropagation();
                  stepEdition(1);
                }}
                className={arrowCls}
              >
                <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>

            <div className="mt-4 flex w-full max-w-[536px] flex-col items-center justify-center gap-3 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-[var(--rose-lt)] shadow-[0_0_10px_rgba(228,99,129,0.8)]"
                />
                <h2 className="font-display text-[1.45rem] font-semibold text-[var(--ink)]">
                  {current.title}
                </h2>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--gold-line)] bg-[var(--soft)] px-2.5 py-0.5 text-[0.72rem] font-semibold tracking-[0.06em] text-[var(--gold)]">
                  {selectedIdx + 1} / {editions.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={savingWp}
                  onClick={saveWallpaper}
                  aria-label="Save drawing as wallpaper for your screen"
                  title="Sized for your screen"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--rose-line)] bg-[var(--glass)] px-4 py-2.5 text-[0.82rem] font-semibold text-[var(--blush)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[var(--rose-lt)] hover:bg-[var(--tint-2)] disabled:opacity-60"
                >
                  <Smartphone className="h-3.5 w-3.5 text-[var(--gold)]" />
                  <span>{savingWp ? 'Saving...' : 'Wallpaper'}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    saveOne(current.src, current.downloadName, current.label);
                  }}
                  className="sheen inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[var(--gold-line)] bg-gradient-to-br from-[var(--rose)] to-[var(--rose-dark)] px-5 py-2.5 text-[0.85rem] font-semibold tracking-[0.02em] text-[#fff6f8] shadow-[0_12px_26px_rgba(124,27,51,0.34)] transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Drawing</span>
                </button>
              </div>
            </div>
          </div>

          <aside className="flex w-full max-w-[536px] flex-col items-center">
            <div className="mb-3.5 text-center">
              <span className="mb-0.5 block text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
                Select a Version
              </span>
              <h3 className="font-serif text-[1.24rem] font-medium italic text-[var(--blush)]">
                Choose Your Favorite
              </h3>
            </div>

            <div className="mb-5 grid w-full grid-cols-3 gap-2.5 sm:gap-3.5">
              {editions.map((ed, idx) => {
                const on = idx === selectedIdx;
                return (
                  <div
                    key={ed.id}
                    className={`relative flex flex-col rounded-2xl border p-1.5 transition duration-200 sm:p-2 ${
                      on
                        ? 'border-[var(--rose-lt)] bg-[var(--card)] shadow-[0_12px_26px_rgba(124,27,51,0.22)]'
                        : 'border-[var(--line)] bg-[var(--soft)] hover:-translate-y-0.5 hover:border-[var(--rose-line)]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickEdition(idx)}
                      className="flex w-full cursor-pointer flex-col gap-2 text-center"
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-[10px] bg-[#0a0608]">
                        <img
                          src={ed.src}
                          alt={ed.thumbAlt}
                          width={2000}
                          height={2000}
                          loading="lazy"
                          className="block h-full w-full object-contain transition duration-300 hover:scale-[1.03]"
                        />
                      </div>
                      <div className="w-full px-0.5 text-center">
                        <div
                          className={`font-display text-[0.84rem] font-semibold sm:text-[0.98rem] ${
                            on ? 'text-[var(--blush)]' : 'text-[var(--ink-2)]'
                          }`}
                        >
                          {ed.label}
                        </div>
                        <div className="mt-0.5 hidden text-[0.74rem] text-[var(--muted)] sm:block">
                          {ed.desc}
                        </div>
                        {on && (
                          <span
                            aria-hidden="true"
                            className="mx-auto mt-1.5 block h-1 w-1 rounded-full bg-[var(--rose-lt)] shadow-[0_0_8px_rgba(228,99,129,0.8)]"
                          />
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      title="Download this version"
                      aria-label={`Download ${ed.label} version`}
                      onClick={(e) => {
                        e.stopPropagation();
                        saveOne(ed.src, ed.downloadName, ed.label);
                      }}
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--blush)] opacity-90 transition hover:scale-110 hover:bg-[var(--rose)] hover:text-white sm:right-3 sm:top-3 sm:h-[26px] sm:w-[26px]"
                    >
                      <Download className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={saveAll}
              disabled={busyAll}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--rose-line)] bg-transparent px-5 py-2 text-[0.84rem] font-semibold text-[var(--ink-2)] transition hover:bg-[var(--rose)] hover:text-[#fff8f9] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{busyAll ? 'Downloading...' : 'Download All 3 Drawings'}</span>
            </button>
          </aside>
        </div>
      </section>

      <Divider />

      <section aria-label="Hidden Notes Behind These Roses">
        <div ref={secretRef} className="secret-box">
          {!unlocked ? (
            <div
              onClick={unlockNotes}
              className="lock-pane cursor-pointer px-6 py-12 text-center sm:py-14"
            >
              <Corners />
              <button
                ref={heartBtnRef}
                type="button"
                onClick={unlockNotes}
                aria-label="Unlock 4 hidden notes behind this drawing"
                className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[radial-gradient(circle_at_30%_25%,var(--rose-lt)_0%,var(--rose)_65%,var(--rose-dark)_100%)] text-[#fff6f8] shadow-[0_0_32px_rgba(228,99,129,0.34)] transition hover:scale-110"
              >
                <Heart className="h-[26px] w-[26px] fill-current" />
              </button>
              <p className="mb-1.5 block text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--blush)]">
                Something I Wanted to Tell You
              </p>
              <h3 className="mb-5 font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)]">
                4 Little Things Behind This Drawing
              </h3>
              <span className="inline-block rounded-full border border-[var(--rose-line)] bg-transparent px-6 py-2.5 font-serif text-[1.12rem] italic text-[var(--blush)] transition hover:-translate-y-0.5 hover:bg-[var(--rose)] hover:text-white">
                There is a hidden message behind these red roses... Tap the heart to read
              </span>
            </div>
          ) : (
            <div className="fade-up px-4 py-7 sm:px-9 sm:py-11">
              <div className="mb-8 text-center">
                <div className="mb-2 flex justify-center">
                  <span className="eyebrow text-[0.72rem] font-semibold uppercase tracking-[0.22em]">
                    Just Between Us
                  </span>
                </div>
                <h3 className="font-display text-[clamp(1.65rem,3vw,2.2rem)] font-semibold text-[var(--ink)]">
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
                          <span className="text-[0.75rem] tracking-[0.35em] text-[var(--rose-lt)] opacity-75">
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
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rose-line)] bg-[var(--glass)] px-4 py-1.5 font-sans text-[0.76rem] font-semibold tracking-[0.04em] text-[var(--blush)] transition hover:bg-[var(--rose)] hover:text-[#fff6f8]"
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
                      aria-label="Save poem as image card"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-line)] bg-[var(--tint)] px-4 py-1.5 font-sans text-[0.76rem] font-semibold tracking-[0.04em] text-[var(--blush)] transition hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-[#fff6f8] disabled:opacity-60"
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
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <Divider />

      <WishJar />

      <Divider />

      <section className="mb-12 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onTab('murdoch')}
          className="link-card group flex items-center justify-between gap-4 px-6 py-5 text-left transition duration-200 hover:-translate-y-1 hover:border-[var(--gold-line)]"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--tint)] text-[var(--blush)]">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="mb-0.5 block text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[var(--gold)]">
                Saved Memories
              </span>
              <h3 className="mb-0.5 font-display text-[1.28rem] font-semibold text-[var(--ink)]">
                Murdoch Welcome Party
              </h3>
              <p className="text-[0.84rem] text-[var(--muted)]">
                Photos &amp; video from that night — open gallery
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-[var(--blush)] transition-transform group-hover:translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() => onTab('letter')}
          className="link-card group flex items-center justify-between gap-4 px-6 py-5 text-left transition duration-200 hover:-translate-y-1 hover:border-[var(--gold-line)]"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--tint)] text-[var(--blush)]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="mb-0.5 font-display text-[1.28rem] font-semibold text-[var(--ink)]">
                Farewell Letter
              </h3>
              <p className="text-[0.84rem] text-[var(--muted)]">
                Sealed with a heart — open to read the note I wrote for you
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-[var(--blush)] transition-transform group-hover:translate-x-1" />
        </button>
      </section>
    </>
  );
}
