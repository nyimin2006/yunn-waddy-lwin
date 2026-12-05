import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, ZoomIn } from 'lucide-react';
import { partyCollage, partyPhotos, partyShots, partyVideo } from '../data';
import { saveFile, saveFiles } from '../lib';
import type { Photo, Tab } from '../lib';
import { Divider } from './Chrome';

type PartyProps = {
  onTab: (t: Tab) => void;
  onLightbox: (items: Photo[], idx?: number) => void;
  onNotify: (msg: string) => void;
};

const dlBtnCls =
  'sheen inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-line)] bg-gradient-to-br from-[var(--rose)] to-[var(--rose-dark)] px-4 py-2 text-[0.8rem] font-semibold text-[#fff6f8] shadow-[0_8px_18px_rgba(124,27,51,0.28)] transition hover:-translate-y-0.5 hover:brightness-110';

function FadeImg({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [ready, setReady] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (alive && imgRef.current?.complete) setReady(true);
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
        src={src}
        alt={alt}
        width={1200}
        height={800}
        loading="lazy"
        decoding="async"
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
        className={`${className} transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

function PhotoCard({
  photo,
  zoomLabel,
  saveLabel,
  onOpen,
  onSave,
}: {
  photo: Photo;
  zoomLabel: string;
  saveLabel: string;
  onOpen: () => void;
  onSave: () => void;
}) {
  return (
    <article className="photo-box p-2.5 pb-3 transition duration-300 hover:-translate-y-1 hover:border-[var(--rose-line)] sm:p-3">
      <div className="group relative aspect-[3/2] w-full overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--bg-2)]">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${photo.alt}`}
          className="block h-full w-full cursor-pointer"
        >
          <FadeImg
            src={photo.previewSrc ?? photo.src}
            alt={photo.alt}
            className="block h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]"
          />
        </button>
        <button
          type="button"
          aria-label={zoomLabel}
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="absolute bottom-2.5 right-2.5 flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition hover:scale-110 hover:bg-[var(--rose)] hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex justify-end">
        <button type="button" onClick={onSave} className={dlBtnCls}>
          <Download className="h-3.5 w-3.5" />
          <span>{saveLabel}</span>
        </button>
      </div>
    </article>
  );
}

export function Party({ onTab, onLightbox, onNotify }: PartyProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      window.dispatchEvent(new Event('video-unmount'));
    };
  }, []);

  async function save(url: string, filename: string, label: string) {
    await saveFile(url, filename);
    onNotify(`Saved ${label} ♥`);
  }

  async function saveAll() {
    if (busy) return;
    setBusy(true);
    try {
      await saveFiles(
        [
          { url: partyCollage.src, filename: partyCollage.downloadName },
          { url: partyVideo.src, filename: partyVideo.downloadName },
          ...partyShots.map((s) => ({ url: s.src, filename: s.downloadName })),
        ],
        240,
      );
      onNotify('Saved all 6 party memories ♥');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="hero-glow relative mx-auto max-w-[660px] text-center">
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
          zoomLabel="View full photo"
          saveLabel="Download"
          onOpen={() => onLightbox(partyPhotos, 0)}
          onSave={() => save(partyCollage.src, partyCollage.downloadName, 'party collage')}
        />

        <article className="photo-box p-2.5 pb-3 transition duration-300 hover:-translate-y-1 hover:border-[var(--rose-line)] sm:p-3">
          <div className="aspect-[3/2] w-full overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--bg-2)]">
            <video
              controls
              playsInline
              preload="metadata"
              poster={partyVideo.poster}
              className="block h-full w-full object-cover"
            >
              <source src={partyVideo.src} type="video/mp4" />
              Your browser does not support playing this video.
            </video>
          </div>

          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => save(partyVideo.src, partyVideo.downloadName, 'party video')}
              className={dlBtnCls}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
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
            className="inline-flex items-center gap-2 rounded-full border border-[var(--rose-line)] bg-transparent px-5 py-2 text-[0.84rem] font-semibold text-[var(--ink-2)] transition hover:bg-[var(--rose)] hover:text-[#fff8f9] disabled:opacity-60"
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
              zoomLabel={`View Frame ${idx + 1}`}
              saveLabel="Save"
              onOpen={() => onLightbox(partyPhotos, idx + 1)}
              onSave={() => save(shot.src, shot.downloadName, `photo ${idx + 1}`)}
            />
          ))}
        </div>
      </section>

      <div className="mb-12 flex justify-center">
        <button
          type="button"
          onClick={() => onTab('drawings')}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--rose-line)] bg-transparent px-6 py-2.5 text-[0.88rem] font-semibold text-[var(--ink-2)] transition hover:bg-[var(--rose)] hover:text-[#fff8f9]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Drawings</span>
        </button>
      </div>
    </>
  );
}
