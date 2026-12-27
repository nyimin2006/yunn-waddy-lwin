import { useCallback, useEffect, useRef, useState } from 'react';

const VOL = 0.18;
const FADE_SEC = 2.6;
const FADE_MS = 2600;
const STEP_MS = 40;
const MISSING_MSG = "Couldn't load the song. Tap again to retry.";

export function useBackgroundAudio({
  onNotify,
  waitForEnter = false,
}: {
  onNotify: (msg: string) => void;
  waitForEnter?: boolean;
}) {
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
    starting: false,
    opId: 0,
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
    if (s.ctx && s.gain && s.srcEl === audio && s.ctx.state !== 'closed') {
      audio.volume = 1;
      return { ctx: s.ctx, gain: s.gain };
    }
    if (!create) return null;

    if (s.ctx) {
      const old = s.ctx;
      s.ctx = null;
      s.gain = null;
      s.srcEl = null;
      if (old.state !== 'closed') void old.close().catch(() => {});
    }

    const nav = navigator as Navigator & { audioSession?: { type: string } };
    try {
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {}

    const AudioCtx =
      window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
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
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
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
      const id = ++st.current.opId;
      st.current.starting = true;
      const resumingFade = st.current.fadingOut;
      stopFade();
      const audio = audioRef.current;
      if (!audio) {
        st.current.starting = false;
        return false;
      }
      if (!audio.paused && !resumingFade && (!st.current.ctx || st.current.ctx.state === 'running')) {
        st.current.starting = false;
        return true;
      }
      if (st.current.missing) {
        st.current.starting = false;
        if (warnMissing) notifyRef.current(MISSING_MSG);
        return false;
      }

      const cancelled = () =>
        st.current.opId !== id || st.current.userPaused || st.current.missing || document.hidden;

      const graph = getGraph(audio, gesture);
      try {
        if (graph) {
          const t = graph.ctx.currentTime;
          const startGain = resumingFade ? Math.max(0.0001, graph.gain.gain.value) : 0.0001;
          graph.gain.gain.cancelScheduledValues(t);
          graph.gain.gain.setValueAtTime(startGain, t);
          graph.gain.gain.exponentialRampToValueAtTime(VOL, t + FADE_SEC);

          const resume = graph.ctx.state !== 'running' ? graph.ctx.resume() : Promise.resolve();
          if (gesture) {
            const playP = audio.play();
            await Promise.all([
              Promise.race([
                resume.catch(() => {}),
                new Promise<void>((r) => window.setTimeout(r, 500)),
              ]),
              playP,
            ]);
            if (cancelled() || graph.ctx.state !== 'running') {
              if (!audio.paused) audio.pause();
              if (document.hidden && graph.ctx.state === 'running') {
                void graph.ctx.suspend().catch(() => {});
              }
              return false;
            }
            if (resumingFade) setPlaying(true);
            return true;
          }

          if (graph.ctx.state !== 'running') {
            await Promise.race([
              resume.catch(() => {}),
              new Promise<void>((r) => window.setTimeout(r, 350)),
            ]);
          }
          if (cancelled() || graph.ctx.state !== 'running') {
            if (document.hidden && graph.ctx.state === 'running') {
              void graph.ctx.suspend().catch(() => {});
            }
            return false;
          }
          await audio.play();
          if (cancelled() || graph.ctx.state !== 'running') {
            if (!audio.paused) audio.pause();
            if (document.hidden && graph.ctx.state === 'running') {
              void graph.ctx.suspend().catch(() => {});
            }
            return false;
          }
          if (resumingFade) setPlaying(true);
          return true;
        }

        if (!resumingFade) audio.volume = 0;
        await audio.play();
        if (cancelled()) {
          if (!audio.paused) audio.pause();
          return false;
        }
        if (resumingFade) setPlaying(true);
        fadeVolume(audio, resumingFade);
        return true;
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name !== 'AbortError' && name !== 'NotAllowedError') {
          st.current.missing = true;
          if (warnMissing) notifyRef.current(MISSING_MSG);
        }
        return false;
      } finally {
        if (st.current.opId === id) st.current.starting = false;
      }
    },
    [fadeVolume, getGraph, stopFade],
  );

  const pauseSong = useCallback(() => {
    st.current.opId += 1;
    st.current.starting = false;
    stopFade();
    const audio = audioRef.current;
    if (audio && !audio.paused) audio.pause();
  }, [stopFade]);

  const fadeOutPause = useCallback(() => {
    st.current.opId += 1;
    st.current.starting = false;
    stopFade();
    const audio = audioRef.current;
    if (!audio || audio.paused) return;

    const { ctx, gain } = st.current;
    if (ctx && gain) {
      if (ctx.state !== 'running') {
        audio.pause();
        return;
      }
      st.current.fadingOut = true;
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

    st.current.fadingOut = true;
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
    st.current.opId += 1;
    const wasStarting = st.current.starting;
    st.current.starting = false;
    stopFade();
    const audio = audioRef.current;
    if (((audio && !audio.paused) || wasStarting) && !st.current.userPaused) {
      st.current.byBg = true;
    }
    if (audio && !audio.paused) {
      audio.pause();
    }
    const { ctx, gain } = st.current;
    if (ctx && gain) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(0.0001, t);
    }
    if (ctx && ctx.state !== 'closed') {
      void ctx.suspend().catch(() => {});
    }
  }, [stopFade]);

  const resumeFromBackground = useCallback(() => {
    const s = st.current;
    if (s.byBg && !s.userPaused && !s.byVideo && !s.missing && !document.hidden) {
      s.byBg = false;
      void playSong(false, false).then((ok) => {
        if (!ok && !s.userPaused && !s.byBg && !s.missing) setPromptTap(true);
      });
    }
  }, [playSong]);

  const start = useCallback(() => {
    const s = st.current;
    s.userPaused = false;
    s.byVideo = false;
    s.byBg = false;
    s.gestureStart = true;
    setPromptTap(false);
    if (s.missing) {
      s.missing = false;
      audioRef.current?.load();
    }
    void playSong(false, true).then((ok) => {
      if (!ok && !s.userPaused && !s.missing) setPromptTap(true);
    });
  }, [playSong]);

  const mute = useCallback(() => {
    const s = st.current;
    s.userPaused = true;
    s.byVideo = false;
    s.byBg = false;
    setPromptTap(false);
    pauseSong();
  }, [pauseSong]);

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
      if (
        e instanceof KeyboardEvent &&
        (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Shift' || e.key === 'Escape')
      ) {
        return;
      }
      const raw = e.target;
      const el = raw instanceof Element ? raw : (raw as Node | null)?.parentElement;
      if (el?.closest('video, [data-music-toggle="true"]') || busy) return;
      s.gestureStart = true;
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
        if (!dead && !ok && !s.userPaused && !s.missing && !s.gestureStart) {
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
      if (!(e.target instanceof HTMLVideoElement) || e.target.muted || e.target.volume === 0) return;
      if (audioRef.current && (!audioRef.current.paused || st.current.starting)) {
        st.current.byVideo = true;
        pauseSong();
      }
    };
    const onStop = (e: Event) => {
      if (e.type !== 'video-unmount' && !(e.target instanceof HTMLVideoElement)) return;
      if (st.current.byVideo && !st.current.userPaused) {
        st.current.byVideo = false;
        if (document.hidden || document.visibilityState !== 'visible' || !document.hasFocus()) {
          st.current.byBg = true;
          return;
        }
        void playSong(false, e.type !== 'ended').then((ok) => {
          if (!ok && !st.current.userPaused && !st.current.byBg && !st.current.missing) {
            setPromptTap(true);
          }
        });
      }
    };
    const onVolume = (e: Event) => {
      if (!(e.target instanceof HTMLVideoElement) || e.target.paused) return;
      if (e.target.muted || e.target.volume === 0) {
        onStop(e);
      } else {
        onPlay(e);
      }
    };
    document.addEventListener('play', onPlay, true);
    document.addEventListener('pause', onStop, true);
    document.addEventListener('ended', onStop, true);
    document.addEventListener('volumechange', onVolume, true);
    window.addEventListener('video-unmount', onStop);
    return () => {
      document.removeEventListener('play', onPlay, true);
      document.removeEventListener('pause', onStop, true);
      document.removeEventListener('ended', onStop, true);
      document.removeEventListener('volumechange', onVolume, true);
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
    window.addEventListener('blur', pauseForBackground);
    window.addEventListener('focus', resumeFromBackground);
    window.addEventListener('pageshow', onShow);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('freeze', pauseForBackground);
      window.removeEventListener('pagehide', pauseForBackground);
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
    s.gestureStart = true;
    setPromptTap(false);
    if (s.missing || audioRef.current?.error) {
      s.missing = false;
      audioRef.current?.load();
    }
    await playSong(true, true);
  }

  return {
    audioRef,
    playing,
    promptTap,
    progress,
    start,
    mute,
    toggle,
    onAudioPlay: () => {
      const s = st.current;
      if (!s.fadingOut && !s.starting && s.ctx && s.gain && s.ctx.state !== 'closed') {
        s.userPaused = false;
        if (s.ctx.state !== 'running') void s.ctx.resume().catch(() => {});
        const t = s.ctx.currentTime;
        const cur = Math.max(0.0001, s.gain.gain.value);
        s.gain.gain.cancelScheduledValues(t);
        s.gain.gain.setValueAtTime(cur, t);
        s.gain.gain.exponentialRampToValueAtTime(VOL, t + FADE_SEC);
      }
      setPlaying(true);
      setPromptTap(false);
    },
    onAudioPause: () => setPlaying(false),
    onAudioTimeUpdate: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const d = e.currentTarget.duration;
      setProgress(d > 0 ? Math.min(1, e.currentTarget.currentTime / d) : 0);
    },
    onAudioError: () => {
      st.current.opId += 1;
      st.current.starting = false;
      st.current.missing = true;
      stopFade();
      setPlaying(false);
      setPromptTap(false);
      setProgress(0);
    },
  };
}
