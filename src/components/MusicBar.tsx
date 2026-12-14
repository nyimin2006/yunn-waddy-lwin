import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { track } from '../data';

export type MusicBarHandle = {
  start: () => void;
  mute: () => void;
};

type MusicBarProps = {
  onNotify: (msg: string) => void;
  waitForEnter?: boolean;
};

const VOL = 0.18;
const FADE_SEC = 2.6;
const FADE_MS = 2600;
const STEP_MS = 40;
const MISSING_MSG = 'Add public/assets/i-think-they-call-this-love.mp3 to play ♥';

export const MusicBar = forwardRef<MusicBarHandle, MusicBarProps>(function MusicBar(
  { onNotify, waitForEnter = false },
  ref,
) {
  const [playing, setPlaying] = useState(false);
  const [promptTap, setPromptTap] = useState(false);
  const [progress, setProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const notifyRef = useRef(onNotify);
  const st = useRef({
    userPaused: false,
    byVideo: false,
    byBg: false,
    missing: false,
    fadingOut: false,
    gestureStart: false,
    fadeId: 0,
    pauseOutTimer: 0,
    ctx: null as AudioContext | null,
    gain: null as GainNode | null,
    srcEl: null as HTMLAudioElement | null,
  });

  useEffect(() => {
    notifyRef.current = onNotify;
  }, [onNotify]);

  const stopFade = useCallback(() => {
    st.current.fadingOut = false;
    if (st.current.fadeId) {
      window.clearInterval(st.current.fadeId);
      st.current.fadeId = 0;
    }
    if (st.current.pauseOutTimer) {
      window.clearTimeout(st.current.pauseOutTimer);
      st.current.pauseOutTimer = 0;
    }
  }, []);

  useEffect(() => {
    const s = st.current;
    return () => {
      stopFade();
      const ctx = s.ctx;
      s.ctx = null;
      s.gain = null;
      s.srcEl = null;
      if (ctx) void ctx.close().catch(() => {});
    };
  }, [stopFade]);

  const getGraph = useCallback((audio: HTMLAudioElement, create: boolean) => {
    const s = st.current;
    if (s.ctx && s.gain && s.srcEl === audio) {
      return { ctx: s.ctx, gain: s.gain };
    }
    if (!create) return null;

    const AudioCtx =
      window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const src = ctx.createMediaElementSource(audio);
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      src.connect(gain);
      gain.connect(ctx.destination);
      audio.volume = 1;
      s.ctx = ctx;
      s.gain = gain;
      s.srcEl = audio;
      return { ctx, gain };
    } catch {
      return null;
    }
  }, []);

  const fadeVolume = useCallback(
    (audio: HTMLAudioElement, fromCurrent = false) => {
      stopFade();
      const startVol = fromCurrent ? audio.volume : 0;
      if (!fromCurrent) audio.volume = 0;
      const steps = Math.max(1, Math.round(FADE_MS / STEP_MS));
      let n = 0;
      st.current.fadeId = window.setInterval(() => {
        n += 1;
        const p = Math.min(1, n / steps);
        const eased = p * p * (3 - 2 * p);
        audio.volume = Math.min(VOL, startVol + (VOL - startVol) * eased);
        if (p >= 1) stopFade();
      }, STEP_MS);
    },
    [stopFade],
  );

  const playSong = useCallback(
    async (warnMissing: boolean, gesture = false): Promise<boolean> => {
      const resumingFade = st.current.fadingOut;
      stopFade();
      const audio = audioRef.current;
      if (!audio) return false;
      if (!audio.paused && !resumingFade) return true;
      if (st.current.missing) {
        if (warnMissing) notifyRef.current(MISSING_MSG);
        return false;
      }

      const graph = getGraph(audio, gesture);
      try {
        if (graph) {
          const t = graph.ctx.currentTime;
          const startGain = resumingFade ? Math.max(0.0001, graph.gain.gain.value) : 0.0001;
          graph.gain.gain.cancelScheduledValues(t);
          graph.gain.gain.setValueAtTime(startGain, t);
          graph.gain.gain.exponentialRampToValueAtTime(VOL, t + FADE_SEC);

          const resume = graph.ctx.state === 'suspended' ? graph.ctx.resume() : Promise.resolve();
          if (gesture) {
            await Promise.all([resume, audio.play()]);
            const ok = graph.ctx.state === 'running' && !audio.paused;
            if (ok && resumingFade) setPlaying(true);
            return ok;
          }

          if (graph.ctx.state === 'suspended') {
            await Promise.race([
              resume.catch(() => {}),
              new Promise<void>((r) => window.setTimeout(r, 40)),
            ]);
          }
          if (graph.ctx.state !== 'running') return false;
          await audio.play();
          if (resumingFade) setPlaying(true);
          return true;
        }

        if (!resumingFade) audio.volume = 0;
        await audio.play();
        if (resumingFade) setPlaying(true);
        fadeVolume(audio, resumingFade);
        return true;
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (warnMissing && name !== 'AbortError' && name !== 'NotAllowedError') {
          notifyRef.current(MISSING_MSG);
        }
        return false;
      }
    },
    [fadeVolume, getGraph, stopFade],
  );

  const pauseSong = useCallback(() => {
    stopFade();
    const audio = audioRef.current;
    if (audio && !audio.paused) audio.pause();
  }, [stopFade]);

  const fadeOutPause = useCallback(() => {
    stopFade();
    const audio = audioRef.current;
    if (!audio || audio.paused) return;
    st.current.fadingOut = true;

    const { ctx, gain } = st.current;
    if (ctx && gain && ctx.state === 'running') {
      const t = ctx.currentTime;
      const cur = Math.max(0.0002, gain.gain.value);
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(cur, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      st.current.pauseOutTimer = window.setTimeout(() => {
        st.current.pauseOutTimer = 0;
        st.current.fadingOut = false;
        audio.pause();
      }, 290);
      return;
    }

    const startVol = audio.volume;
    const steps = 7;
    let n = 0;
    st.current.fadeId = window.setInterval(() => {
      n += 1;
      const p = Math.min(1, n / steps);
      audio.volume = Math.max(0, startVol * (1 - p));
      if (p >= 1) {
        stopFade();
        audio.pause();
      }
    }, STEP_MS);
  }, [stopFade]);

  const pauseForBackground = useCallback(() => {
    stopFade();
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      st.current.byBg = true;
      audio.pause();
    }
    const { ctx, gain } = st.current;
    if (ctx && gain) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(0.0001, t);
    }
    if (ctx && ctx.state === 'running') {
      void ctx.suspend().catch(() => {});
    }
  }, [stopFade]);

  const resumeFromBackground = useCallback(() => {
    const s = st.current;
    if (s.byBg && !s.userPaused && !s.byVideo && !s.missing && !document.hidden) {
      s.byBg = false;
      void playSong(false, false).then((ok) => {
        if (!ok && !s.userPaused) setPromptTap(true);
      });
    }
  }, [playSong]);

  useImperativeHandle(
    ref,
    () => ({
      start: () => {
        const s = st.current;
        s.userPaused = false;
        s.byVideo = false;
        s.byBg = false;
        s.gestureStart = true;
        setPromptTap(false);
        void playSong(false, true).then((ok) => {
          if (!ok && !s.userPaused && !s.missing) setPromptTap(true);
        });
      },
      mute: () => {
        const s = st.current;
        s.userPaused = true;
        s.byVideo = false;
        s.byBg = false;
        setPromptTap(false);
        pauseSong();
      },
    }),
    [pauseSong, playSong],
  );

  useEffect(() => {
    const s = st.current;
    if (waitForEnter || s.userPaused || s.missing) return;

    let dead = false;
    let armed = false;
    let busy = false;
    let moved = false;

    const onStart = () => {
      moved = false;
    };
    const onMove = () => {
      moved = true;
    };
    const disarm = () => {
      if (!armed) return;
      armed = false;
      window.removeEventListener('touchstart', onStart, true);
      window.removeEventListener('touchmove', onMove, true);
      window.removeEventListener('touchend', onUnlock, true);
      window.removeEventListener('click', onUnlock, true);
      window.removeEventListener('keydown', onUnlock, true);
    };
    const onUnlock = (e: Event) => {
      if (dead || s.userPaused || s.missing) {
        disarm();
        return;
      }
      if (e.type === 'touchend' && moved) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('video, [data-music-toggle="true"]') || busy) return;
      busy = true;
      void playSong(false, true).then((ok) => {
        busy = false;
        if (ok || dead || s.userPaused || s.missing) {
          if (ok) setPromptTap(false);
          disarm();
        }
      });
    };

    const arm = () => {
      if (armed || dead) return;
      armed = true;
      const opts = { capture: true, passive: true };
      window.addEventListener('touchstart', onStart, opts);
      window.addEventListener('touchmove', onMove, opts);
      window.addEventListener('touchend', onUnlock, opts);
      window.addEventListener('click', onUnlock, opts);
      window.addEventListener('keydown', onUnlock, opts);
    };

    if (promptTap) {
      arm();
    } else if (!s.gestureStart) {
      void playSong(false, false).then((ok) => {
        if (!dead && !ok && !s.userPaused && !s.missing) {
          setPromptTap(true);
          arm();
        }
      });
    }

    return () => {
      dead = true;
      disarm();
    };
  }, [waitForEnter, promptTap, playSong]);

  useEffect(() => {
    const onPlay = (e: Event) => {
      if (!(e.target instanceof HTMLVideoElement)) return;
      if (audioRef.current && !audioRef.current.paused) {
        st.current.byVideo = true;
        pauseSong();
      }
    };
    const onStop = (e: Event) => {
      if (e.type !== 'video-unmount' && !(e.target instanceof HTMLVideoElement)) return;
      if (st.current.byVideo && !st.current.userPaused) {
        st.current.byVideo = false;
        if (document.hidden || document.visibilityState !== 'visible') {
          st.current.byBg = true;
          return;
        }
        void playSong(false, true);
      }
    };
    document.addEventListener('play', onPlay, true);
    document.addEventListener('pause', onStop, true);
    document.addEventListener('ended', onStop, true);
    window.addEventListener('video-unmount', onStop);
    return () => {
      document.removeEventListener('play', onPlay, true);
      document.removeEventListener('pause', onStop, true);
      document.removeEventListener('ended', onStop, true);
      window.removeEventListener('video-unmount', onStop);
    };
  }, [pauseSong, playSong]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden || document.visibilityState !== 'visible') {
        pauseForBackground();
      } else if (document.hasFocus()) {
        resumeFromBackground();
      }
    };
    const onShow = () => {
      if (!document.hidden && document.hasFocus()) resumeFromBackground();
    };

    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('freeze', pauseForBackground);
    window.addEventListener('pagehide', pauseForBackground);
    window.addEventListener('beforeunload', pauseForBackground);
    window.addEventListener('blur', pauseForBackground);
    window.addEventListener('focus', resumeFromBackground);
    window.addEventListener('pageshow', onShow);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('freeze', pauseForBackground);
      window.removeEventListener('pagehide', pauseForBackground);
      window.removeEventListener('beforeunload', pauseForBackground);
      window.removeEventListener('blur', pauseForBackground);
      window.removeEventListener('focus', resumeFromBackground);
      window.removeEventListener('pageshow', onShow);
    };
  }, [pauseForBackground, resumeFromBackground]);

  async function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const s = st.current;
    s.byVideo = false;
    s.byBg = false;
    if (playing) {
      s.userPaused = true;
      setPromptTap(false);
      setPlaying(false);
      fadeOutPause();
      return;
    }
    s.userPaused = false;
    setPromptTap(false);
    await playSong(true, true);
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={track.src}
        loop
        preload="metadata"
        onPlay={() => {
          setPlaying(true);
          setPromptTap(false);
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const d = e.currentTarget.duration;
          setProgress(d > 0 ? Math.min(1, e.currentTarget.currentTime / d) : 0);
        }}
        onError={() => {
          st.current.missing = true;
          stopFade();
          setPlaying(false);
          setPromptTap(false);
          setProgress(0);
        }}
      />

      <button
        type="button"
        data-music-toggle="true"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
        className={`fixed bottom-3.5 left-3.5 z-[60] inline-flex items-center gap-2 rounded-full border border-[var(--rose-line)] bg-[var(--glass)] py-1.5 pl-1.5 pr-3 text-[0.72rem] font-semibold tracking-[0.02em] text-[var(--blush)] shadow-[0_10px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[var(--rose-lt)] sm:bottom-5 sm:left-5 sm:gap-2.5 sm:py-1.5 sm:pl-1.5 sm:pr-3.5 sm:text-[0.8rem] ${
          playing ? 'pill-playing' : ''
        }`}
      >
        <span
          className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--gold-line)] bg-[var(--tint-2)] text-[var(--rose-lt)] sm:h-7 sm:w-7 ${
            !playing && promptTap ? 'pill-pulse' : ''
          }`}
        >
          {(playing || progress > 0) && (
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="pointer-events-none absolute -inset-0.5 h-[calc(100%+4px)] w-[calc(100%+4px)] -rotate-90"
            >
              <circle cx="16" cy="16" r="14" fill="none" strokeWidth="1.75" className="ring-track" />
              <circle
                cx="16"
                cy="16"
                r="14"
                fill="none"
                strokeWidth="1.75"
                strokeDasharray={87.96}
                strokeDashoffset={87.96 * (1 - progress)}
                strokeLinecap="round"
                className="ring-fill"
              />
            </svg>
          )}
          {playing ? (
            <Pause className="h-3 w-3 fill-current" />
          ) : (
            <Play className="ml-0.5 h-3 w-3 fill-current" />
          )}
        </span>

        {playing ? (
          <span className="eq" aria-hidden="true">
            <span className="eq-b" />
            <span className="eq-b" />
            <span className="eq-b" />
          </span>
        ) : (
          <Music className="h-3.5 w-3.5 shrink-0 text-[var(--gold)] opacity-80" />
        )}

        <span className="whitespace-nowrap">{track.title}</span>
      </button>
    </>
  );
});
