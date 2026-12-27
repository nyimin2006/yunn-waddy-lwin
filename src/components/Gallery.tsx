import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Image as ImageIcon,
  Mail,
  Smartphone,
  ZoomIn,
} from 'lucide-react';
import { editions } from '../data';
import { burstHearts, saveFile, saveFiles, saveScreenWallpaper } from '../lib';
import type { Photo, Tab } from '../lib';
import { Divider } from './Chrome';
import { HiddenNotes } from './HiddenNotes';
import type { HiddenNotesHandle } from './HiddenNotes';
import { WishJar } from './WishJar';

type GalleryProps = {
  lightboxOpen: boolean;
  coverOpen: boolean;
  onTab: (t: Tab) => void;
  onLightbox: (items: Photo[], idx?: number, trigger?: HTMLElement | null) => void;
  onNotify: (msg: string) => void;
};

const galleryPhotos: Photo[] = editions.map((ed) => ({
  src: ed.src,
  downloadName: ed.downloadName,
  alt: ed.alt,
}));

const arrowCls =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--gold)] shadow-[0_10px_24px_rgba(0,0,0,0.22)] backdrop-blur-md transition duration-200 hover:scale-110 hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-[#fff6f8] active:scale-95 md:h-11 md:w-11';

export function Gallery({ lightboxOpen, coverOpen, onTab, onLightbox, onNotify }: GalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const [savingWp, setSavingWp] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const notesRef = useRef<HiddenNotesHandle | null>(null);
  const swapTimerRef = useRef<number | null>(null);
  const targetIdxRef = useRef(0);
  const touchStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const inFlightRef = useRef(new Set<string>());
  const wpRef = useRef(false);
  const batchAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const current = editions[selectedIdx];

  useEffect(() => {
    if (coverOpen) return;
    editions.forEach((ed) => {
      const img = new Image();
      img.src = ed.src;
    });
  }, [coverOpen]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      batchAbortRef.current?.abort();
    };
  }, []);

  const pickEdition = useCallback((idx: number) => {
    targetIdxRef.current = idx;
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    setSwitching(true);
    swapTimerRef.current = window.setTimeout(() => {
      setSelectedIdx(idx);
      setSwitching(false);
      swapTimerRef.current = null;
    }, 120);
  }, []);

  const stepEdition = useCallback(
    (delta: number) => {
      pickEdition((targetIdxRef.current + delta + editions.length) % editions.length);
    },
    [pickEdition],
  );

  useEffect(() => {
    if (lightboxOpen || coverOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (
        el?.tagName === 'INPUT' ||
        el?.tagName === 'TEXTAREA' ||
        el?.tagName === 'SELECT' ||
        el?.isContentEditable
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') stepEdition(-1);
      else if (e.key === 'ArrowRight') stepEdition(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, coverOpen, stepEdition]);

  function jumpToNotes(e: React.MouseEvent) {
    e.stopPropagation();
    notesRef.current?.jumpAndUnlock();
  }

  async function saveOne(url: string, filename: string, label: string) {
    if (inFlightRef.current.has(url)) return;
    inFlightRef.current.add(url);
    setSavingKey(url);
    try {
      const ok = await saveFile(url, filename);
      if (mountedRef.current) {
        onNotify(ok ? `Saved ${label} ♥` : "If it didn't save, please try again");
      }
    } finally {
      inFlightRef.current.delete(url);
      if (mountedRef.current) setSavingKey((prev) => (prev === url ? null : prev));
    }
  }

  async function saveAll() {
    if (batchAbortRef.current) return;
    const ac = new AbortController();
    batchAbortRef.current = ac;
    setBusyAll(true);
    try {
      const ok = await saveFiles(
        editions.map((ed) => ({ url: ed.src, filename: ed.downloadName })),
        200,
        ac.signal,
      );
      if (!ac.signal.aborted && mountedRef.current) {
        onNotify(ok ? 'Saved all 3 drawings ♥' : "If it didn't save, please try again");
      }
    } finally {
      if (batchAbortRef.current === ac) batchAbortRef.current = null;
      if (mountedRef.current) setBusyAll(false);
    }
  }

  async function saveWallpaper(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    if (wpRef.current) return;
    wpRef.current = true;
    const r = e.currentTarget.getBoundingClientRect();
    burstHearts(r.left + r.width / 2, r.top + r.height / 2, 6);
    setSavingWp(true);
    try {
      const res = await saveScreenWallpaper(current.src, `yunn-${current.id}`);
      if (!mountedRef.current) return;
      if (res) {
        onNotify(`Saved ${res.width}×${res.height} wallpaper for your screen ♥`);
      } else {
        await saveOne(current.src, current.downloadName, current.label);
      }
    } finally {
      wpRef.current = false;
      if (mountedRef.current) setSavingWp(false);
    }
  }

  return (
    <>
      <section className="relative mx-auto max-w-[660px] text-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            burstHearts(r.left + r.width / 2, r.top + r.height / 2, 14);
          }}
          title="Click for a little surprise"
          aria-label="Heart burst"
          className="relative mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[radial-gradient(circle,var(--tint-2)_0%,var(--tint)_60%,transparent_88%)] text-[var(--rose-lt)] shadow-[0_0_24px_rgba(228,99,129,0.24)] transition duration-300 hover:scale-110 sm:mb-4 sm:h-14 sm:w-14"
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
          A little farewell gift I drew for you before you head off to Australia.
        </p>
        <div className="quote-box mx-auto mb-5 max-w-[580px] px-4 py-3 sm:mb-6 sm:px-6 sm:py-4">
          <p className="font-serif text-[clamp(1.06rem,1.9vw,1.26rem)] italic leading-[1.58] text-[var(--blush)]">
            <span className="mr-1.5 font-display text-[1.5rem] leading-none text-[var(--gold)] opacity-80">
              &ldquo;
            </span>
            I don&apos;t draw red roses for just anyone, only for someone who truly caught my eye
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
          <span aria-hidden="true" className="text-[var(--rose-lt)]">♥</span>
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
                  if (e.touches.length !== 1) {
                    touchStartRef.current = null;
                    return;
                  }
                  const t = e.touches[0];
                  touchStartRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  const start = touchStartRef.current;
                  touchStartRef.current = null;
                  if (!start) return;
                  const t = Array.from(e.changedTouches).find((c) => c.identifier === start.id);
                  if (!t) return;
                  const dx = t.clientX - start.x;
                  const dy = t.clientY - start.y;
                  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
                    stepEdition(dx < 0 ? 1 : -1);
                  }
                }}
                onTouchCancel={() => {
                  touchStartRef.current = null;
                }}
                className="relative min-w-0 flex-1 max-w-[536px] touch-pan-y"
              >
                <div className="art-frame p-2.5 sm:p-4">
                  <div className="group relative aspect-square w-full overflow-hidden rounded-[12px] bg-[#0a0608] transition duration-300">
                    <button
                      type="button"
                      onClick={(e) => onLightbox(galleryPhotos, selectedIdx, e.currentTarget)}
                      aria-label={`Zoom ${current.title}`}
                      className="block h-full w-full cursor-pointer rounded-[12px] focus-visible:outline-offset-[-2px]"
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
                        onLightbox(galleryPhotos, selectedIdx, e.currentTarget);
                      }}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition hover:scale-110 hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-white"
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
              <div
                aria-live="polite"
                aria-atomic="true"
                className="flex flex-wrap items-center justify-center gap-2.5"
              >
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
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--rose-line)] bg-[var(--soft)] px-4 py-2.5 text-[0.82rem] font-semibold text-[var(--blush)] transition hover:-translate-y-0.5 hover:border-[var(--rose-lt)] hover:bg-[var(--tint-2)] disabled:opacity-60"
                >
                  <Smartphone className="h-3.5 w-3.5 text-[var(--gold)]" />
                  <span>{savingWp ? 'Saving...' : 'Wallpaper'}</span>
                </button>
                <button
                  type="button"
                  disabled={savingKey === current.src}
                  onClick={(e) => {
                    e.stopPropagation();
                    saveOne(current.src, current.downloadName, current.label);
                  }}
                  className="rose-primary whitespace-nowrap px-5 py-2.5 text-[0.85rem] tracking-[0.02em] shadow-[0_12px_26px_rgba(124,27,51,0.34)] hover:-translate-y-0.5 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  <span>{savingKey === current.src ? 'Saving...' : 'Download Drawing'}</span>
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
                      className="flex w-full flex-1 cursor-pointer flex-col gap-2 text-center"
                    >
                      <span className="block aspect-square w-full overflow-hidden rounded-[10px] bg-[#0a0608]">
                        <img
                          src={ed.thumbSrc ?? ed.src}
                          alt=""
                          width={600}
                          height={600}
                          loading="lazy"
                          className="block h-full w-full object-contain transition duration-300 hover:scale-[1.03]"
                        />
                      </span>
                      <span className="block w-full px-0.5 text-center">
                        <span
                          className={`block font-display text-[0.84rem] font-semibold sm:text-[0.98rem] ${
                            on ? 'text-[var(--blush)]' : 'text-[var(--ink-2)]'
                          }`}
                        >
                          {ed.label}
                        </span>
                        <span className="mt-0.5 hidden text-[0.74rem] text-[var(--muted)] sm:block">
                          {ed.desc}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={savingKey === ed.src}
                      title="Download this version"
                      aria-label={`Download ${ed.label} version`}
                      onClick={(e) => {
                        e.stopPropagation();
                        saveOne(ed.src, ed.downloadName, ed.label);
                      }}
                      className="absolute right-3 top-3 hidden h-[26px] w-[26px] items-center justify-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--blush)] opacity-90 transition hover:scale-110 hover:bg-[var(--rose)] hover:text-white disabled:opacity-50 sm:flex"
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
              className="rose-outline px-5 py-2 text-[0.84rem]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{busyAll ? 'Downloading...' : 'Download All 3 Drawings'}</span>
            </button>
          </aside>
        </div>
      </section>

      <Divider />

      <HiddenNotes ref={notesRef} onTab={onTab} onNotify={onNotify} />

      <Divider />

      <WishJar />

      <Divider />

      <section className="mb-12 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onTab('murdoch')}
          className="link-card group flex items-center justify-between gap-4 px-6 py-5 text-left transition duration-200 hover:-translate-y-1 hover:border-[var(--gold-line)]"
        >
          <span className="flex items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--tint)] text-[var(--blush)]">
              <ImageIcon className="h-5 w-5" />
            </span>
            <span className="block">
              <span className="mb-0.5 block font-display text-[1.28rem] font-semibold text-[var(--ink)]">
                Murdoch Welcome Party
              </span>
              <span className="block text-[0.84rem] text-[var(--muted)]">
                Photos &amp; video from that night
              </span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-[var(--blush)] transition-transform group-hover:translate-x-1" />
        </button>

        <button
          type="button"
          onClick={() => onTab('letter')}
          className="link-card group flex items-center justify-between gap-4 px-6 py-5 text-left transition duration-200 hover:-translate-y-1 hover:border-[var(--gold-line)]"
        >
          <span className="flex items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--tint)] text-[var(--blush)]">
              <Mail className="h-5 w-5" />
            </span>
            <span className="block">
              <span className="mb-0.5 block font-display text-[1.28rem] font-semibold text-[var(--ink)]">
                Farewell Letter
              </span>
              <span className="block text-[0.84rem] text-[var(--muted)]">
                Open to read the note I wrote for you.
              </span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-[var(--blush)] transition-transform group-hover:translate-x-1" />
        </button>
      </section>
    </>
  );
}
