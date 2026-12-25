import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import { clampPan, saveFile, trapDialogTab } from '../lib';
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

  const multi = items.length > 1;
  const idx = items.length > 0 ? ((index % items.length) + items.length) % items.length : 0;
  const item = items[idx];

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchX = useRef<number | null>(null);
  const pinchRef = useRef<{ dist: number; base: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(
    null,
  );
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 });
  const lastTouchZoomRef = useRef(0);

  const resetZoom = useCallback(() => {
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
      onIndex(next);
    },
    [onIndex, resetZoom],
  );

  useEffect(() => {
    if (!open) return;
    const active = document.activeElement as HTMLElement | null;
    lastFocusRef.current = active && active !== document.body ? active : null;
    closeRef.current?.focus();
    return () => lastFocusRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') trapDialogTab(e, dialogRef.current);
      if (e.key === 'Escape') resetAndClose();
      if (multi && e.key === 'ArrowLeft') resetAndChange(idx - 1);
      if (multi && e.key === 'ArrowRight') resetAndChange(idx + 1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open, multi, idx, resetAndClose, resetAndChange]);

  if (!open || !item) return null;

  const zoomed = scale > 1.05;

  function boundPan(nx: number, ny: number, s: number) {
    const el = stageRef.current;
    return el ? clampPan(nx, ny, s, el.clientWidth, el.clientHeight) : { x: 0, y: 0 };
  }

  function toggleZoom() {
    if (zoomed) {
      resetZoom();
    } else {
      setScale(2);
      setPan({ x: 0, y: 0 });
    }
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

      <div className="pointer-events-none relative z-[2] flex max-h-[90vh] w-full max-w-[min(98vw,1040px)] items-center justify-center gap-1.5 sm:gap-4">
        {multi && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetAndChange(idx - 1);
            }}
            aria-label="Previous photo"
            className={arrowCls}
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}

        <div
          className={`pointer-events-auto pop-in relative flex max-h-[90vh] w-full max-w-[96vw] min-w-0 flex-col items-center gap-3 rounded-2xl border border-[var(--rose-line)] bg-[var(--card)] p-2 shadow-[var(--shadow)] sm:w-auto sm:gap-3.5 sm:p-3 ${
            zoomed ? 'touch-none' : 'touch-pan-y'
          } ${
            multi
              ? 'sm:max-w-[min(80vw,860px)]'
              : 'sm:max-w-[min(92vw,680px)]'
          }`}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="absolute right-2 top-2 z-[5] flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rose-line)] bg-[var(--rose-dark)] text-white transition hover:bg-[var(--rose)] sm:-right-3.5 sm:-top-3.5"
          >
            <X className="h-4 w-4" />
          </button>

          <div
            ref={stageRef}
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                pinchRef.current = { dist: touchDist(e.touches), base: scale };
                dragRef.current = null;
                touchX.current = null;
                setDragging(false);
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
                  touchX.current = null;
                  dragRef.current = null;
                  return;
                }
                lastTapRef.current = { time: now, x: t?.clientX ?? 0, y: t?.clientY ?? 0 };
                if (zoomed && t) {
                  dragRef.current = {
                    startX: t.clientX,
                    startY: t.clientY,
                    baseX: pan.x,
                    baseY: pan.y,
                  };
                  setDragging(true);
                  touchX.current = null;
                } else {
                  touchX.current = multi ? (t?.clientX ?? null) : null;
                }
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchRef.current) {
                const ratio = touchDist(e.touches) / Math.max(1, pinchRef.current.dist);
                const next = Number(Math.min(2.5, Math.max(1, pinchRef.current.base * ratio)).toFixed(2));
                setScale(next);
                setPan((p) => boundPan(p.x, p.y, next));
                return;
              }
              if (e.touches.length === 1 && zoomed && dragRef.current) {
                const t = e.touches[0];
                if (!t) return;
                const dx = t.clientX - dragRef.current.startX;
                const dy = t.clientY - dragRef.current.startY;
                setPan(boundPan(dragRef.current.baseX + dx, dragRef.current.baseY + dy, scale));
              }
            }}
            onTouchEnd={(e) => {
              if (e.touches.length < 2) pinchRef.current = null;
              if (e.touches.length === 0) {
                dragRef.current = null;
                setDragging(false);
              }
              if (!multi || zoomed || touchX.current === null) {
                touchX.current = null;
                return;
              }
              const endX = e.changedTouches[0]?.clientX;
              const dx = endX !== undefined ? endX - touchX.current : 0;
              touchX.current = null;
              if (Math.abs(dx) >= 40) resetAndChange(idx + (dx < 0 ? 1 : -1));
            }}
            onPointerDown={(e) => {
              if (!zoomed || e.pointerType === 'touch' || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                baseX: pan.x,
                baseY: pan.y,
              };
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (!zoomed || e.pointerType === 'touch' || !dragRef.current) return;
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              setPan(boundPan(dragRef.current.baseX + dx, dragRef.current.baseY + dy, scale));
            }}
            onPointerUp={(e) => {
              if (e.pointerType === 'touch') return;
              dragRef.current = null;
              setDragging(false);
            }}
            onPointerCancel={() => {
              dragRef.current = null;
              setDragging(false);
            }}
            className={`flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[10px] ${
              multi ? 'max-h-[calc(84vh-74px)]' : 'max-h-[calc(82vh-70px)]'
            }`}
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
              className={`block max-w-full touch-none select-none rounded-[10px] object-contain ${
                dragging ? '' : 'transition-transform duration-150'
              } ${
                zoomed ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
              } ${multi ? 'max-h-[calc(84vh-74px)]' : 'max-h-[calc(82vh-70px)]'}`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3">
            {multi && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    resetAndChange(idx - 1);
                  }}
                  aria-label="Previous photo"
                  className={mobArrowCls}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="rounded-full border border-[var(--line)] bg-[var(--soft)] px-3 py-1 text-[0.76rem] font-semibold tracking-[0.06em] text-[var(--blush)]">
                  {idx + 1} / {items.length}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    resetAndChange(idx + 1);
                  }}
                  aria-label="Next photo"
                  className={mobArrowCls}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleZoom();
              }}
              aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rose-line)] bg-[var(--soft)] px-3 py-1.5 text-[0.78rem] font-semibold text-[var(--blush)] transition hover:bg-[var(--tint-2)] sm:px-3.5 sm:py-2 sm:text-[0.84rem]"
            >
              {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              <span>{zoomed ? '1x' : '2x'}</span>
            </button>
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                const ok = await saveFile(item.src, item.downloadName);
                onNotify(ok ? `Saved ${item.downloadName} ♥` : "If it didn't save, please try again");
              }}
              className="rose-primary px-3.5 py-1.5 text-[0.78rem] sm:px-5 sm:py-2 sm:text-[0.86rem]"
            >
              <Download className="h-4 w-4" />
              <span>
                Download<span className="hidden sm:inline"> High Quality</span>
              </span>
            </button>
          </div>
        </div>

        {multi && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetAndChange(idx + 1);
            }}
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
