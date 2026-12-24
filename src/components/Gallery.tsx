import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Mail,
  Smartphone,
  ZoomIn,
} from 'lucide-react';
import { editions } from '../data';
import { burstHearts, SAVE_RETRY_MSG, saveFile, saveFiles, saveScreenWallpaper } from '../lib';
import type { Photo, Tab } from '../lib';
import { Divider } from './Chrome';
import { HiddenNotes } from './HiddenNotes';
import type { HiddenNotesHandle } from './HiddenNotes';
import { WishJar } from './WishJar';

type GalleryProps = {
  lightboxOpen: boolean;
  coverOpen: boolean;
  onTab: (t: Tab) => void;
  onLightbox: (items: Photo[], idx?: number) => void;
  onNotify: (msg: string) => void;
};

const galleryPhotos: Photo[] = editions.map((ed) => ({
  src: ed.src,
  downloadName: ed.downloadName,
  alt: ed.alt,
}));

const arrowCls =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--gold)] transition duration-200 hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-[#fff6f8] active:scale-95 md:h-11 md:w-11';

export function Gallery({ lightboxOpen, coverOpen, onTab, onLightbox, onNotify }: GalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const [savingWp, setSavingWp] = useState(false);

  const notesRef = useRef<HiddenNotesHandle | null>(null);
  const swapTimerRef = useRef<number | null>(null);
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

  function jumpToNotes(e: React.MouseEvent) {
    e.stopPropagation();
    notesRef.current?.jumpAndUnlock();
  }

  async function saveOne(url: string, filename: string, label: string) {
    const ok = await saveFile(url, filename);
    onNotify(ok ? `Saved ${label} ♥` : SAVE_RETRY_MSG);
  }

  async function saveAll() {
    if (busyAll) return;
    setBusyAll(true);
    try {
      const ok = await saveFiles(
        editions.map((ed) => ({ url: ed.src, filename: ed.downloadName })),
        200,
      );
      onNotify(ok ? 'Saved all 3 drawings ♥' : SAVE_RETRY_MSG);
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

  return (
    <>
      <section className="relative mx-auto max-w-[640px] text-center">
        <p className="mb-2 font-serif text-[1.02rem] italic tracking-[0.04em] text-[var(--gold)]">
          For Yunn Waddy Lwin
        </p>
        <h1 className="hero-title mb-3 font-display text-[clamp(2.35rem,5.2vw,3.85rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[var(--ink)] sm:mb-3.5">
          A Bouquet of Red Roses
        </h1>
        <p className="mx-auto mb-5 max-w-[520px] font-serif text-[clamp(1.12rem,2.1vw,1.35rem)] font-normal leading-[1.5] text-[var(--ink-2)] sm:mb-6">
          A little farewell gift I drew for you before you head off to Australia.
        </p>
        <div className="quote-box mx-auto mb-6 max-w-[520px]">
          <p className="font-serif text-[clamp(1.04rem,1.8vw,1.2rem)] italic leading-[1.58] text-[var(--blush)]">
            &ldquo;I don&apos;t draw red roses for just anyone, only for someone who truly caught my eye&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={jumpToNotes}
          className="rose-btn inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-[0.84rem] font-semibold tracking-[0.015em] sm:px-6 sm:text-[0.88rem]"
        >
          <span>
            Why Red Roses? <strong>Tap to Unlock 4 Notes</strong>
          </span>
        </button>
      </section>

      <Divider />

      <section aria-label="Rose Drawings Gallery">
        <div className="flex flex-col items-center gap-7">
          <div className="flex w-full flex-col items-center">
            <div className="flex w-full max-w-[720px] items-center justify-center gap-1.5 sm:gap-3 md:gap-5">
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
                className="relative min-w-0 flex-1 max-w-[600px] touch-pan-y"
              >
                <div className="art-frame p-2 sm:p-3">
                  <div className="group relative aspect-square w-full overflow-hidden rounded-[10px] bg-[#0a0608]">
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
                    </button>
                    <button
                      type="button"
                      aria-label="View full resolution"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLightbox(galleryPhotos, selectedIdx);
                      }}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition hover:border-[var(--rose-lt)] hover:bg-[var(--rose)] hover:text-white"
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

            <div className="mt-4 flex w-full max-w-[600px] flex-col items-center justify-center gap-3 text-center">
              <div className="flex flex-wrap items-baseline justify-center gap-2.5">
                <h2 className="font-display text-[1.45rem] font-semibold text-[var(--ink)]">
                  {current.title}
                </h2>
                <span className="text-[0.76rem] font-medium tracking-[0.06em] text-[var(--muted)]">
                  {selectedIdx + 1} / {editions.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={savingWp}
                  onClick={saveWallpaper}
                  aria-label="Save drawing as wallpaper for your screen"
                  title="Sized for your screen"
                  className="rose-outline whitespace-nowrap px-4 py-2 text-[0.82rem]"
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
                  className="rose-primary whitespace-nowrap px-5 py-2 text-[0.84rem] tracking-[0.02em]"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Drawing</span>
                </button>
              </div>
            </div>
          </div>

          <aside className="flex w-full max-w-[600px] flex-col items-center">
            <h3 className="mb-3.5 font-serif text-[1.2rem] font-medium italic text-[var(--blush)]">
              Choose Your Favorite
            </h3>

            <div className="mb-5 grid w-full grid-cols-3 gap-2.5 sm:gap-3.5">
              {editions.map((ed, idx) => {
                const on = idx === selectedIdx;
                return (
                  <div
                    key={ed.id}
                    className={`relative flex flex-col rounded-lg border p-1.5 transition duration-200 sm:p-2 ${
                      on
                        ? 'border-[var(--rose-lt)] bg-[var(--card)]'
                        : 'border-[var(--line)] bg-[var(--soft)] hover:border-[var(--rose-line)]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickEdition(idx)}
                      className="flex w-full cursor-pointer flex-col gap-2 text-center"
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-md bg-[#0a0608]">
                        <img
                          src={ed.thumbSrc ?? ed.src}
                          alt={ed.thumbAlt}
                          width={600}
                          height={600}
                          loading="lazy"
                          className="block h-full w-full object-contain"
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
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--glass)] text-[var(--blush)] opacity-90 transition hover:bg-[var(--rose)] hover:text-white sm:right-3 sm:top-3 sm:h-[26px] sm:w-[26px]"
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

      <section className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onTab('murdoch')}
          className="link-card group flex items-center justify-between gap-4 px-5 py-4 text-left"
        >
          <div className="flex items-center gap-3.5">
            <ImageIcon className="h-5 w-5 shrink-0 text-[var(--gold)]" />
            <div>
              <h3 className="mb-0.5 font-display text-[1.24rem] font-semibold text-[var(--ink)]">
                Murdoch Welcome Party
              </h3>
              <p className="text-[0.84rem] text-[var(--muted)]">
                Photos &amp; video from that night
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--blush)]" />
        </button>

        <button
          type="button"
          onClick={() => onTab('letter')}
          className="link-card group flex items-center justify-between gap-4 px-5 py-4 text-left"
        >
          <div className="flex items-center gap-3.5">
            <Mail className="h-5 w-5 shrink-0 text-[var(--gold)]" />
            <div>
              <h3 className="mb-0.5 font-display text-[1.24rem] font-semibold text-[var(--ink)]">
                Farewell Letter
              </h3>
              <p className="text-[0.84rem] text-[var(--muted)]">
                Open to read the note I wrote for you.
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--blush)]" />
        </button>
      </section>
    </>
  );
}
