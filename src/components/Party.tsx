import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, ZoomIn } from 'lucide-react';
import { partyCollage, partyPhotos, partyShots, partyVideo } from '../data';
import { saveFile, saveFiles } from '../lib';
import type { Photo, Tab } from '../lib';
import { Divider } from './Chrome';

type PartyProps = {
  onTab: (t: Tab) => void;
  onLightbox: (items: Photo[], idx?: number, trigger?: HTMLElement | null) => void;
  onNotify: (msg: string) => void;
};

const dlBtnCls =
  'rose-primary gap-1.5 px-4 py-2 text-[0.8rem] shadow-[0_8px_18px_rgba(124,27,51,0.28)] hover:-translate-y-0.5 disabled:opacity-60';

function FadeImg({
  src,
  alt,
  className = '',
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const ready = loadedSrc === src;

  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      const img = imgRef.current;
      if (alive && (!src || (img?.complete && img.naturalWidth > 0))) {
        setLoadedSrc(src);
      }
    });
    return () => {
      alive = false;
    };
  }, [src]);

  return (
    <div className="relative h-full w-full bg-[var(--bg-2)]">
      {!ready && <div aria-hidden="true" className="shimmer absolute inset-0" />}
      <img
        ref={imgRef}
        loading={eager ? 'eager' : 'lazy'}
        src={src}
        alt={alt}
        width={1200}
        height={800}
        decoding="async"
        onLoad={() => setLoadedSrc(src)}
        onError={() => setLoadedSrc(src)}
        className={`${className} transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

function PhotoCard({
  photo,
  saveLabel,
  saving,
  eager = false,
  onOpen,
  onSave,
}: {
  photo: Photo;
  saveLabel: string;
  saving: boolean;
  eager?: boolean;
  onOpen: (trigger: HTMLElement) => void;
  onSave: () => void;
}) {
  return (
    <article className="photo-box p-2.5 pb-3 transition duration-300 hover:-translate-y-1 hover:border-[var(--rose-line)] sm:p-3">
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        aria-label={`Open ${photo.alt}`}
        className="group relative block aspect-[3/2] w-full cursor-pointer rounded-[10px]"
      >
        <span className="block h-full w-full overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--bg-2)]">
          <FadeImg
            src={photo.previewSrc ?? photo.src}
            alt={photo.alt}
            eager={eager}
            className="block h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]"
          />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition group-hover:scale-110 group-hover:bg-[var(--rose)] group-hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </span>
      </button>

      <div className="mt-2.5 flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          aria-label={`Download ${photo.alt}`}
          className={dlBtnCls}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : saveLabel}</span>
        </button>
      </div>
    </article>
  );
}

export function Party({ onTab, onLightbox, onNotify }: PartyProps) {
  const [busy, setBusy] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(new Set<string>());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      batchAbortRef.current?.abort();
      window.dispatchEvent(new Event('video-unmount'));
    };
  }, []);

  async function save(url: string, filename: string, label: string) {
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
    setBusy(true);
    try {
      const ok = await saveFiles(
        [
          { url: partyCollage.src, filename: partyCollage.downloadName },
          { url: partyVideo.src, filename: partyVideo.downloadName },
          ...partyShots.map((s) => ({ url: s.src, filename: s.downloadName })),
        ],
        240,
        ac.signal,
      );
      if (!ac.signal.aborted && mountedRef.current) {
        onNotify(ok ? 'Saved all 6 party memories ♥' : "If it didn't save, please try again");
      }
    } finally {
      if (batchAbortRef.current === ac) batchAbortRef.current = null;
      if (mountedRef.current) setBusy(false);
    }
  }

  return (
    <>
      <section className="relative mx-auto max-w-[660px] text-center">
        <div className="mb-3 flex justify-center">
          <p className="eyebrow text-[0.72rem] font-semibold uppercase tracking-[0.24em]">
            Murdoch University · 2026
          </p>
        </div>
        <h1 className="hero-title mb-3.5 font-display text-[clamp(2.35rem,5.2vw,3.85rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[var(--ink)]">
          Murdoch Welcome Party
        </h1>
        <p className="mx-auto max-w-[540px] font-serif text-[clamp(1.12rem,2.1vw,1.35rem)] font-normal text-[var(--ink-2)]">
          Photos &amp; video from that night
        </p>
      </section>

      <Divider />

      <section
        aria-label="Welcome Party Collage and Video"
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <PhotoCard
          photo={partyCollage}
          saveLabel="Download"
          saving={savingKey === partyCollage.src}
          eager
          onOpen={(trigger) => onLightbox(partyPhotos, 0, trigger)}
          onSave={() => save(partyCollage.src, partyCollage.downloadName, 'party collage')}
        />

        <article className="photo-box p-2.5 pb-3 transition duration-300 hover:-translate-y-1 hover:border-[var(--rose-line)] sm:p-3">
          <div className="aspect-[3/2] w-full overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--bg-2)]">
            <video
              controls
              muted
              playsInline
              preload="metadata"
              poster={partyVideo.poster}
              aria-label="Murdoch Welcome Party 2026 video"
              className="block h-full w-full object-cover"
            >
              <source src={partyVideo.src} type="video/mp4" />
              Your browser does not support playing this video.
            </video>
          </div>

          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              disabled={savingKey === partyVideo.src}
              onClick={() => save(partyVideo.src, partyVideo.downloadName, 'party video')}
              aria-label="Download Murdoch Welcome Party 2026 video"
              className={dlBtnCls}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{savingKey === partyVideo.src ? 'Saving...' : 'Download'}</span>
            </button>
          </div>
        </article>
      </section>

      <Divider />

      <section aria-label="Single Photo Booth Frames" className="mb-12">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="mb-1 block text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--blush)]">
              Photo Booth
            </span>
            <h2 className="font-display text-[clamp(1.5rem,2.8vw,2.1rem)] font-semibold text-[var(--ink)]">
              Single Shots
            </h2>
          </div>

          <button
            type="button"
            onClick={saveAll}
            disabled={busy}
            className="rose-outline px-5 py-2 text-[0.84rem]"
          >
            <Download className="h-4 w-4" />
            <span>{busy ? 'Downloading...' : 'Download All Memories'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {partyShots.map((shot, idx) => (
            <PhotoCard
              key={shot.src}
              photo={shot}
              saveLabel="Save"
              saving={savingKey === shot.src}
              onOpen={(trigger) => onLightbox(partyPhotos, idx + 1, trigger)}
              onSave={() => save(shot.src, shot.downloadName, `photo ${idx + 1}`)}
            />
          ))}
        </div>
      </section>

      <div className="mb-12 flex justify-center">
        <button
          type="button"
          onClick={() => onTab('drawings')}
          className="rose-outline px-6 py-2.5 text-[0.88rem]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Drawings</span>
        </button>
      </div>
    </>
  );
}
