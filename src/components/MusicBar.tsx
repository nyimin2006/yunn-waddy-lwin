import { forwardRef, useImperativeHandle } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { track } from '../data';
import { useBackgroundAudio } from '../useAudio';

export type MusicBarHandle = {
  start: () => void;
  mute: () => void;
};

type MusicBarProps = {
  onNotify: (msg: string) => void;
  waitForEnter?: boolean;
};

export const MusicBar = forwardRef<MusicBarHandle, MusicBarProps>(function MusicBar(
  { onNotify, waitForEnter = false },
  ref,
) {
  const {
    audioRef,
    playing,
    promptTap,
    progress,
    start,
    mute,
    toggle,
    onAudioPlay,
    onAudioPause,
    onAudioTimeUpdate,
    onAudioError,
  } = useBackgroundAudio({ onNotify, waitForEnter });

  useImperativeHandle(ref, () => ({ start, mute }), [start, mute]);

  return (
    <>
      <audio
        ref={audioRef}
        src={track.src}
        loop
        preload="metadata"
        onPlay={onAudioPlay}
        onPause={onAudioPause}
        onTimeUpdate={onAudioTimeUpdate}
        onError={onAudioError}
      />

      <button
        type="button"
        data-music-toggle="true"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
        className={`fixed bottom-3.5 left-3.5 z-[60] inline-flex h-10 w-10 items-center justify-center gap-2 rounded-full border border-[var(--rose-line)] bg-[var(--glass)] p-0 text-[0.72rem] font-semibold tracking-[0.02em] text-[var(--blush)] shadow-[0_10px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[var(--rose-lt)] sm:bottom-5 sm:left-5 sm:h-auto sm:w-auto sm:justify-start sm:gap-2.5 sm:py-1.5 sm:pl-1.5 sm:pr-3.5 sm:text-[0.8rem] ${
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
          <span className="hidden sm:inline-flex" aria-hidden="true">
            <span className="eq">
              <span className="eq-b" />
              <span className="eq-b" />
              <span className="eq-b" />
            </span>
          </span>
        ) : (
          <Music className="hidden h-3.5 w-3.5 shrink-0 text-[var(--gold)] opacity-80 sm:block" />
        )}

        <span className="hidden whitespace-nowrap sm:inline">{track.title}</span>
      </button>
    </>
  );
});
