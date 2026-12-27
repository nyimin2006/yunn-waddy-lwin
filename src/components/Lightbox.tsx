import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import { clampPan, lockBodyScroll, saveFile, trapDialogTab } from '../lib';
import type { Photo } from '../lib';

type LightboxProps = {
  open: boolean;
  items: Photo[];
  index: number;
  onClose: () => void;
  onIndex: (next: number) => void;
  onNotify: (msg: string) => void;
};

const arrowCls =
  'pointer-events-auto hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--rose-line)] bg-[rgba(124,27,51,0.9)] text-white shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition hover:scale-110 hover:bg-[var(--rose)] active:scale-95 sm:flex sm:h-11 sm:w-11';

const mobArrowCls =
  'flex h-8 w-8 items-center justify-center rounded-full border border-[var(--rose-line)] bg-[var(--soft)] text-[var(--blush)] transition hover:bg-[var(--tint-2)] active:scale-95 sm:hidden';

function touchDist(t: React.TouchList) {
  return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
}

export function Lightbox({ open, items, index, onClose, onIndex, onNotify }: LightboxProps) {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const multi = items.length > 1;
  const idx = items.length > 0 ? ((index % items.length) + items.length) % items.length : 0;
  const item = items[idx];
  const active = open && Boolean(item);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pinchRef = useRef<{ dist: number; base: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(
    null,
  );
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 });
  const lastTouchZoomRef = useRef(0);
  const savingRef = useRef(false);

  const setScaleSync = useCallback((next: number) => {
    scaleRef.current = next;
    setScale(next);
  }, []);

  const setPanSync = useCallback((next: { x: number; y: number }) => {
    panRef.current = next;
    setPan(next);
  }, []);

  const resetZoom = useCallback(() => {
    scaleRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    lastTapRef.current = { time: 0, x: 0, y: 0 };
    setScale(1);
    setPan({ x: 0, y: 0 });
    setDragging(false);
    dragRef.current = null;
    pinchRef.current = null;
  }, []);

  const resetAndClose = useCallback(() => {
    resetZoom();
    onClose();
  }, [onClose, resetZoom]);

  const resetAndChange = useCallback(
    (next: number) => {
      resetZoom();
      if (items.length > 0) {
        onIndex(((next % items.length) + items.length) % items.length);
      }
    },
    [items.length, onIndex, resetZoom],
  );

  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (alive) resetZoom();
    });
    return () => {
      alive = false;
    };
  }, [open, idx, item?.src, resetZoom]);

  useEffect(() => {
    if (!active) return;
    closeRef.current?.focus();
    return lockBodyScroll();
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') trapDialogTab(e, dialogRef.current);
      if (e.key === 'Escape') resetAndClose();
      if (multi && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          resetAndChange(idx - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          resetAndChange(idx + 1);
        }
      }
    };
    const onResize = () => {
      const el = stageRef.current;
      if (!el || scaleRef.current <= 1.05) return;
      setPanSync(clampPan(panRef.current.x, panRef.current.y, scaleRef.current, el.clientWidth, el.clientHeight));
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [active, multi, idx, resetAndClose, resetAndChange, setPanSync]);

  if (!active || !item) return null;

  const zoomed = scale > 1.05;

  function boundPan(nx: number, ny: number, s: number) {
    const el = stageRef.current;
    return el ? clampPan(nx, ny, s, el.clientWidth, el.clientHeight) : { x: 0, y: 0 };
  }

  function toggleZoom() {
    if (scaleRef.current > 1.05) {
      resetZoom();
    } else {
      setScaleSync(2);
      setPanSync({ x: 0, y: 0 });
    }
  }

  function clearGestures() {
    pinchRef.current = null;
    dragRef.current = null;
    touchStartRef.current = null;
    setDragging(false);
  }

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Full Image View"
    >
      <div
        className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-md"
        onClick={resetAndClose}
      />

      <div className="pointer-events-none relative z-[2] flex max-h-[90dvh] w-full max-w-[min(98vw,1040px)] items-center justify-center gap-1.5 sm:gap-4">
        {multi && (
          <button
            type="button"
            onClick={() => resetAndChange(idx - 1)}
            aria-label="Previous photo"
            className={arrowCls}
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}

        <div
          className={`pointer-events-auto pop-in relative flex max-h-[90dvh] w-full max-w-[96vw] min-w-0 flex-col items-center gap-2 rounded-2xl border border-[var(--rose-line)] bg-[var(--card)] p-2 shadow-[var(--shadow)] sm:w-auto sm:gap-3.5 sm:p-3 ${
            zoomed ? 'touch-none' : 'touch-pan-y'
          } ${
            multi
              ? 'sm:max-w-[min(80vw,860px)]'
              : 'sm:max-w-[min(92vw,680px)]'
          }`}
        >
          <div className="flex w-full justify-end sm:contents">
            <button
              ref={closeRef}
              type="button"
              onClick={resetAndClose}
              aria-label="Close"
              className="z-[5] flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rose-line)] bg-[var(--rose-dark)] text-white transition hover:bg-[var(--rose)] sm:absolute sm:-right-3.5 sm:-top-3.5 sm:h-10 sm:w-10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            ref={stageRef}
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                pinchRef.current = { dist: touchDist(e.touches), base: scaleRef.current };
                dragRef.current = null;
                touchStartRef.current = null;
                lastTapRef.current = { time: 0, x: 0, y: 0 };
                setDragging(true);
                return;
              }
              if (e.touches.length === 1) {
                const now = Date.now();
                const t = e.touches[0];
                const prev = lastTapRef.current;
                const near = t ? Math.hypot(t.clientX - prev.x, t.clientY - prev.y) < 48 : false;
                if (now - prev.time < 280 && near) {
                  lastTouchZoomRef.current = now;
                  toggleZoom();
                  lastTapRef.current = { time: 0, x: 0, y: 0 };
                  touchStartRef.current = null;
                  dragRef.current = null;
                  return;
                }
                lastTapRef.current = { time: now, x: t?.clientX ?? 0, y: t?.clientY ?? 0 };
                if (scaleRef.current > 1.05 && t) {
                  dragRef.current = {
                    startX: t.clientX,
                    startY: t.clientY,
                    baseX: panRef.current.x,
                    baseY: panRef.current.y,
                  };
                  setDragging(true);
                  touchStartRef.current = null;
                } else {
                  touchStartRef.current = multi && t ? { x: t.clientX, y: t.clientY } : null;
                }
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchRef.current) {
                const ratio = touchDist(e.touches) / Math.max(1, pinchRef.current.dist);
                const next = Number(Math.min(2.5, Math.max(1, pinchRef.current.base * ratio)).toFixed(2));
                setScaleSync(next);
                setPanSync(boundPan(panRef.current.x, panRef.current.y, next));
                return;
              }
              const t = e.touches[0];
              if (!t) return;
              if (
                lastTapRef.current.time > 0 &&
                Math.hypot(t.clientX - lastTapRef.current.x, t.clientY - lastTapRef.current.y) > 10
              ) {
                lastTapRef.current = { time: 0, x: 0, y: 0 };
              }
              if (e.touches.length === 1 && scaleRef.current > 1.05 && dragRef.current) {
                const dx = t.clientX - dragRef.current.startX;
                const dy = t.clientY - dragRef.current.startY;
                setPanSync(
                  boundPan(dragRef.current.baseX + dx, dragRef.current.baseY + dy, scaleRef.current),
                );
              }
            }}
            onTouchEnd={(e) => {
              if (e.touches.length < 2) pinchRef.current = null;
              if (e.touches.length === 1 && scaleRef.current > 1.05) {
                const rem = e.touches[0];
                if (rem) {
                  dragRef.current = {
                    startX: rem.clientX,
                    startY: rem.clientY,
                    baseX: panRef.current.x,
                    baseY: panRef.current.y,
                  };
                  setDragging(true);
                }
                touchStartRef.current = null;
                return;
              }
              if (e.touches.length === 0) {
                dragRef.current = null;
                setDragging(false);
                if (scaleRef.current <= 1.05 && scaleRef.current !== 1) {
                  setScaleSync(1);
                  setPanSync({ x: 0, y: 0 });
                }
              }
              if (!multi || scaleRef.current > 1.05 || !touchStartRef.current) {
                touchStartRef.current = null;
                return;
              }
              const start = touchStartRef.current;
              touchStartRef.current = null;
              const t = e.changedTouches[0];
              if (!t) return;
              const dx = t.clientX - start.x;
              const dy = t.clientY - start.y;
              if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
                resetAndChange(idx + (dx < 0 ? 1 : -1));
              }
            }}
            onTouchCancel={clearGestures}
            onPointerDown={(e) => {
              if (scaleRef.current <= 1.05 || e.pointerType === 'touch' || e.button !== 0) return;
              try {
                e.currentTarget.setPointerCapture?.(e.pointerId);
              } catch {}
              dragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                baseX: panRef.current.x,
                baseY: panRef.current.y,
              };
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (scaleRef.current <= 1.05 || e.pointerType === 'touch' || !dragRef.current) return;
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              setPanSync(
                boundPan(dragRef.current.baseX + dx, dragRef.current.baseY + dy, scaleRef.current),
              );
            }}
            onPointerUp={(e) => {
              if (e.pointerType === 'touch') return;
              dragRef.current = null;
              setDragging(false);
            }}
            onPointerCancel={clearGestures}
            onLostPointerCapture={clearGestures}
            className="flex min-h-0 max-h-[calc(90dvh-136px)] flex-1 items-center justify-center overflow-hidden rounded-[10px] sm:max-h-[calc(90dvh-92px)]"
          >
            <img
              src={item.previewSrc ?? item.src}
              alt={item.alt}
              draggable={false}
              onDoubleClick={() => {
                if (Date.now() - lastTouchZoomRef.current < 500) return;
                toggleZoom();
              }}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
                transformOrigin: 'center center',
              }}
              className={`block h-auto max-h-[calc(90dvh-136px)] w-auto max-w-full touch-none select-none rounded-[10px] object-contain sm:max-h-[calc(90dvh-92px)] ${
                dragging ? '' : 'transition-transform duration-150'
              } ${
                zoomed ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3">
            {multi && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => resetAndChange(idx - 1)}
                  aria-label="Previous photo"
                  className={mobArrowCls}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--soft)] px-3 py-1 text-[0.76rem] font-semibold tracking-[0.06em] text-[var(--blush)]">
                  {idx + 1} / {items.length}
                </span>
                <button
                  type="button"
                  onClick={() => resetAndChange(idx + 1)}
                  aria-label="Next photo"
                  className={mobArrowCls}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={toggleZoom}
              aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--rose-line)] bg-[var(--soft)] px-3 py-1.5 text-[0.78rem] font-semibold text-[var(--blush)] transition hover:bg-[var(--tint-2)] sm:px-3.5 sm:py-2 sm:text-[0.84rem]"
            >
              {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              <span>{zoomed ? '1x' : '2x'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (savingRef.current) return;
                savingRef.current = true;
                setSaving(true);
                try {
                  const ok = await saveFile(item.src, item.downloadName);
                  onNotify(ok ? `Saved ${item.downloadName} ♥` : "If it didn't save, please try again");
                } finally {
                  savingRef.current = false;
                  setSaving(false);
                }
              }}
              className="rose-primary whitespace-nowrap px-3.5 py-1.5 text-[0.78rem] disabled:opacity-60 sm:px-5 sm:py-2 sm:text-[0.86rem]"
            >
              <Download className="h-4 w-4" />
              <span>
                {saving ? 'Saving...' : 'Download'}
                {!saving && <span className="hidden sm:inline"> High Quality</span>}
              </span>
            </button>
          </div>
        </div>

        {multi && (
          <button
            type="button"
            onClick={() => resetAndChange(idx + 1)}
            aria-label="Next photo"
            className={arrowCls}
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
