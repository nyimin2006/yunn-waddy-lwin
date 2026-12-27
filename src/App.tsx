import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Moon, Sun } from 'lucide-react';
import { Backdrop } from './components/Backdrop';
import { PageFooter, TopBar } from './components/Chrome';
import { Gallery } from './components/Gallery';
import { IntroCard } from './components/IntroCard';
import { Letter } from './components/Letter';
import { Lightbox } from './components/Lightbox';
import { MusicBar } from './components/MusicBar';
import type { MusicBarHandle } from './components/MusicBar';
import { Party } from './components/Party';
import { applyTheme, burstHearts, hasStoredTheme, readTheme, storeTheme } from './lib';
import type { Photo, Tab, Theme } from './lib';

const fabCls =
  'fixed right-3.5 z-[60] flex h-10 items-center justify-center rounded-full border border-[var(--rose-line)] bg-[var(--glass)] text-[var(--blush)] shadow-[0_10px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--rose)] hover:text-[#fff6f8] sm:right-5';

function tabFromHash(h: string): Tab {
  if (h === '#murdoch') return 'murdoch';
  if (h === '#letter') return 'letter';
  return 'drawings';
}

function scrollTop() {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
}

export function App() {
  const [tab, setTab] = useState<Tab>(() => tabFromHash(window.location.hash));
  const [theme, setTheme] = useState<Theme>(() => readTheme());
  const [toast, setToast] = useState({ id: 0, msg: '' });
  const [showTop, setShowTop] = useState(false);
  const [entered, setEntered] = useState(false);
  const [showCover, setShowCover] = useState(true);
  const [lb, setLb] = useState<{ open: boolean; items: Photo[]; idx: number }>({
    open: false,
    items: [],
    idx: 0,
  });

  const toastTimer = useRef<number | null>(null);
  const coverTimer = useRef<number | null>(null);
  const musicRef = useRef<MusicBarHandle | null>(null);
  const lbOpenRef = useRef(false);
  const lbPushedRef = useRef(false);
  const ignoringPopRef = useRef(false);
  const tabRef = useRef(tab);
  const lbTriggerRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const manualThemeRef = useRef(false);

  useEffect(() => {
    lbOpenRef.current = lb.open;
    if (!lb.open && lbTriggerRef.current) {
      const el = lbTriggerRef.current;
      lbTriggerRef.current = null;
      if (el.isConnected) el.focus({ preventScroll: true });
    }
  }, [lb.open]);

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  useEffect(() => {
    const onPop = () => {
      if (ignoringPopRef.current) {
        ignoringPopRef.current = false;
        const hashTab = tabFromHash(window.location.hash);
        if (lbOpenRef.current) {
          window.history.pushState({ tab: tabRef.current, lb: true }, '', window.location.href);
          lbPushedRef.current = true;
          return;
        }
        if (hashTab !== tabRef.current) {
          const url =
            tabRef.current === 'drawings'
              ? window.location.pathname + window.location.search
              : `#${tabRef.current}`;
          window.history.pushState({ tab: tabRef.current }, '', url);
        }
        return;
      }
      if (lbOpenRef.current) {
        lbOpenRef.current = false;
        lbPushedRef.current = false;
        setLb((p) => ({ ...p, open: false }));
        return;
      }
      const next = tabFromHash(window.location.hash);
      if (next !== tabRef.current) {
        setTab(next);
        scrollTop();
      }
    };
    const onHash = () => {
      if (lbOpenRef.current) {
        lbOpenRef.current = false;
        lbPushedRef.current = false;
        setLb((p) => ({ ...p, open: false }));
      }
      setTab(tabFromHash(window.location.hash));
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (coverTimer.current) window.clearTimeout(coverTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => {
      if (!manualThemeRef.current && !hasStoredTheme()) {
        setTheme(e.matches ? 'light' : 'dark');
      }
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [tab]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest('a, button, video, input, [role="button"], [role="dialog"]')) return;
      if (e.clientX && e.clientY) burstHearts(e.clientX, e.clientY, 3);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast((prev) => ({ id: prev.id + 1, msg }));
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(
      () => setToast((prev) => ({ ...prev, msg: '' })),
      2200,
    );
  }, []);

  function switchTab(next: Tab) {
    if (next !== tab) {
      const url = next === 'drawings' ? window.location.pathname + window.location.search : `#${next}`;
      window.history.pushState({ tab: next }, '', url);
      const gc = (window as { goatcounter?: { count?: (opts: { path: string }) => void } }).goatcounter;
      gc?.count?.({ path: next === 'drawings' ? '/' : `/${next}` });
    }
    setTab(next);
    scrollTop();
  }

  function flipTheme() {
    manualThemeRef.current = true;
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    storeTheme(next);
  }

  function openLightbox(items: Photo[], idx = 0, trigger?: HTMLElement | null) {
    if (!lbOpenRef.current) {
      const active = document.activeElement as HTMLElement | null;
      lbTriggerRef.current = trigger ?? (active && active !== document.body ? active : null);
      if (!window.history.state?.lb) {
        window.history.pushState({ tab, lb: true }, '', window.location.href);
      }
      lbPushedRef.current = true;
      lbOpenRef.current = true;
    }
    setLb({ open: true, items, idx });
  }

  function closeLightbox() {
    lbOpenRef.current = false;
    setLb((p) => ({ ...p, open: false }));
    if (lbPushedRef.current) {
      lbPushedRef.current = false;
      ignoringPopRef.current = true;
      window.history.back();
    }
  }

  function enterSite(withMusic: boolean) {
    setEntered(true);
    if (withMusic) musicRef.current?.start();
    else musicRef.current?.mute();
    if (coverTimer.current) window.clearTimeout(coverTimer.current);
    const ms = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 680;
    if (ms === 0) {
      setShowCover(false);
    } else {
      coverTimer.current = window.setTimeout(() => setShowCover(false), ms);
    }
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }

  const light = theme === 'light';

  return (
    <>
      <Backdrop paused={lb.open} />

      <div inert={!entered || lb.open}>
        <TopBar tab={tab} onTab={switchTab} onNotify={notify} />

        <main
          ref={mainRef}
          tabIndex={-1}
          className="relative z-[2] mx-auto max-w-[920px] px-3.5 pt-7 focus:outline-none sm:px-6 sm:pt-11"
        >
          <div key={tab} className="fade-tab">
            {tab === 'drawings' && (
              <Gallery
                lightboxOpen={lb.open}
                coverOpen={!entered}
                onTab={switchTab}
                onLightbox={openLightbox}
                onNotify={notify}
              />
            )}
            {tab === 'murdoch' && (
              <Party onTab={switchTab} onLightbox={openLightbox} onNotify={notify} />
            )}
            {tab === 'letter' && <Letter onTab={switchTab} />}
          </div>
        </main>

        <PageFooter />

        {showTop && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              scrollTop();
            }}
            aria-label="Scroll to top"
            className={`${fabCls} bottom-[62px] w-10 sm:bottom-16`}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}

        <MusicBar ref={musicRef} onNotify={notify} waitForEnter={!entered} />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            flipTheme();
          }}
          aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'}
          className={`${fabCls} bottom-3.5 w-10 gap-1.5 p-0 text-[0.82rem] font-semibold tracking-[0.03em] sm:bottom-5 sm:h-auto sm:w-auto sm:px-3.5 sm:py-2`}
        >
          {light ? <Moon className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <Sun className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
          <span className="hidden sm:inline">{light ? 'Dark' : 'Light'}</span>
        </button>
      </div>

      {lb.open && (
        <Lightbox
          open
          items={lb.items}
          index={lb.idx}
          onClose={closeLightbox}
          onIndex={(idx) => setLb((p) => ({ ...p, idx }))}
          onNotify={notify}
        />
      )}

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-28 left-1/2 z-[110] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-[var(--rose-line)] bg-[var(--glass)] px-5 py-2 text-center text-[0.8rem] font-semibold tracking-[0.02em] text-[var(--ink-hi)] shadow-[0_12px_30px_rgba(0,0,0,0.34)] backdrop-blur-md sm:bottom-6 sm:whitespace-nowrap sm:text-[0.84rem] ${
          toast.msg ? 'toast-in opacity-100' : 'opacity-0'
        }`}
      >
        {toast.msg ? <span key={toast.id} className="inline-block">{toast.msg}</span> : null}
      </div>

      {showCover && <IntroCard onEnter={enterSite} />}
    </>
  );
}

export default App;
