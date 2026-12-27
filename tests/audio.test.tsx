import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { act, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MusicBar } from '../src/components/MusicBar';
import type { MusicBarHandle } from '../src/components/MusicBar';
import { mountDom } from './setup';

let dom: ReturnType<typeof mountDom>;
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  dom = mountDom();
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = dom.win.document.createElement('div');
  dom.win.document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  dom.cleanup();
});

function mockAudioElement(audio: HTMLAudioElement) {
  let paused = true;
  let vol = 1;
  Object.defineProperty(audio, 'paused', { get: () => paused, configurable: true });
  Object.defineProperty(audio, 'volume', {
    get: () => vol,
    set: (v: number) => {
      vol = v;
    },
    configurable: true,
  });
  audio.play = async () => {
    paused = false;
    audio.dispatchEvent(new dom.win.Event('play') as unknown as Event);
  };
  audio.pause = () => {
    paused = true;
    audio.dispatchEvent(new dom.win.Event('pause') as unknown as Event);
  };
}

describe('audio state transitions', () => {
  it('starts on handle.start(), pauses on background blur, and resumes on focus', async () => {
    const ref = createRef<MusicBarHandle>();
    await act(async () => {
      root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
    });

    const audio = container.querySelector('audio') as HTMLAudioElement;
    mockAudioElement(audio);

    await act(async () => {
      ref.current?.start();
    });
    expect(audio.paused).toBe(false);
    expect(container.querySelector('[data-music-toggle="true"]')?.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('blur') as unknown as Event);
    });
    expect(audio.paused).toBe(true);

    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('focus') as unknown as Event);
    });
    expect(audio.paused).toBe(false);
  });

  it('ducks audio when video plays and resumes on video-unmount', async () => {
    const ref = createRef<MusicBarHandle>();
    await act(async () => {
      root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
    });

    const audio = container.querySelector('audio') as HTMLAudioElement;
    mockAudioElement(audio);
    await act(async () => ref.current?.start());
    expect(audio.paused).toBe(false);

    const video = dom.win.document.createElement('video');
    dom.win.document.body.appendChild(video);
    await act(async () => {
      video.dispatchEvent(new dom.win.Event('play', { bubbles: false }) as unknown as Event);
    });
    expect(audio.paused).toBe(true);

    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('video-unmount') as unknown as Event);
    });
    expect(audio.paused).toBe(false);
  });

  it('mute() pauses playback and prevents background auto-resume', async () => {
    const ref = createRef<MusicBarHandle>();
    await act(async () => {
      root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
    });

    const audio = container.querySelector('audio') as HTMLAudioElement;
    mockAudioElement(audio);
    await act(async () => ref.current?.start());
    expect(audio.paused).toBe(false);

    await act(async () => ref.current?.mute());
    expect(audio.paused).toBe(true);

    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('blur') as unknown as Event);
      dom.win.window.dispatchEvent(new dom.win.Event('focus') as unknown as Event);
    });
    expect(audio.paused).toBe(true);
  });

  it('retries loading on tap after an audio error and shows user-friendly message on failure', async () => {
    const notes: string[] = [];
    await act(async () => {
      root.render(<MusicBar onNotify={(m) => notes.push(m)} waitForEnter />);
    });

    const audio = container.querySelector('audio') as HTMLAudioElement;
    let loadCalls = 0;
    audio.load = () => {
      loadCalls += 1;
    };
    audio.play = async () => {
      throw new dom.win.DOMException('network error', 'NotSupportedError');
    };

    await act(async () => {
      audio.dispatchEvent(new dom.win.Event('error') as unknown as Event);
    });

    const btn = container.querySelector('[data-music-toggle="true"]') as HTMLButtonElement;
    await act(async () => btn.click());
    expect(loadCalls).toBe(1);
    expect(notes).toContain("Couldn't load the song. Tap again to retry.");
  });

  it('start() clears prior audio error, calls load(), and starts playback', async () => {
    const ref = createRef<MusicBarHandle>();
    await act(async () => {
      root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
    });

    const audio = container.querySelector('audio') as HTMLAudioElement;
    mockAudioElement(audio);
    let loadCalls = 0;
    audio.load = () => {
      loadCalls += 1;
    };

    await act(async () => {
      audio.dispatchEvent(new dom.win.Event('error') as unknown as Event);
    });

    await act(async () => {
      ref.current?.start();
    });
    expect(loadCalls).toBe(1);
    expect(audio.paused).toBe(false);
  });

  it('does not pause background audio when a muted video plays', async () => {
    const ref = createRef<MusicBarHandle>();
    await act(async () => {
      root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
    });

    const audio = container.querySelector('audio') as HTMLAudioElement;
    mockAudioElement(audio);
    await act(async () => ref.current?.start());
    expect(audio.paused).toBe(false);

    const video = dom.win.document.createElement('video');
    video.muted = true;
    dom.win.document.body.appendChild(video);
    await act(async () => {
      video.dispatchEvent(new dom.win.Event('play', { bubbles: false }) as unknown as Event);
    });
    expect(audio.paused).toBe(false);
  });

  it('resumes automatically on focus when AudioContext.resume() takes 80ms', async () => {
    const origAC = (dom.win.window as unknown as { AudioContext?: unknown }).AudioContext;
    let ctxState: 'suspended' | 'running' = 'suspended';

    class MockAudioContext {
      currentTime = 0;
      destination = {};
      get state() {
        return ctxState;
      }
      createMediaElementSource() {
        return { connect: () => {} };
      }
      createGain() {
        return {
          gain: {
            value: 0,
            cancelScheduledValues: () => {},
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: () => {},
        };
      }
      resume() {
        return new Promise<void>((resolve) => {
          setTimeout(() => {
            ctxState = 'running';
            resolve();
          }, 80);
        });
      }
      suspend() {
        ctxState = 'suspended';
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
    }

    (dom.win.window as unknown as { AudioContext?: unknown }).AudioContext = MockAudioContext;

    try {
      const ref = createRef<MusicBarHandle>();
      await act(async () => {
        root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
      });

      const audio = container.querySelector('audio') as HTMLAudioElement;
      mockAudioElement(audio);

      await act(async () => {
        ref.current?.start();
        await new Promise((r) => setTimeout(r, 110));
      });
      expect(audio.paused).toBe(false);
      expect(ctxState).toBe('running');

      await act(async () => {
        dom.win.window.dispatchEvent(new dom.win.Event('blur') as unknown as Event);
      });
      expect(audio.paused).toBe(true);
      expect(ctxState).toBe('suspended');

      await act(async () => {
        dom.win.window.dispatchEvent(new dom.win.Event('focus') as unknown as Event);
        await new Promise((r) => setTimeout(r, 140));
      });
      expect(ctxState).toBe('running');
      expect(audio.paused).toBe(false);
    } finally {
      (dom.win.window as unknown as { AudioContext?: unknown }).AudioContext = origAC;
    }
  });

  it('cancels in-flight resume if blur fires mid-350ms AudioContext.resume()', async () => {
    const origAC = (dom.win.window as unknown as { AudioContext?: unknown }).AudioContext;
    let ctxState: 'suspended' | 'running' = 'suspended';

    class MockAudioContext {
      currentTime = 0;
      destination = {};
      get state() {
        return ctxState;
      }
      createMediaElementSource() {
        return { connect: () => {} };
      }
      createGain() {
        return {
          gain: {
            value: 0,
            cancelScheduledValues: () => {},
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: () => {},
        };
      }
      resume() {
        return new Promise<void>((resolve) => {
          setTimeout(() => {
            ctxState = 'running';
            resolve();
          }, 80);
        });
      }
      suspend() {
        ctxState = 'suspended';
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
    }

    (dom.win.window as unknown as { AudioContext?: unknown }).AudioContext = MockAudioContext;

    try {
      const ref = createRef<MusicBarHandle>();
      await act(async () => {
        root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
      });
      const audio = container.querySelector('audio') as HTMLAudioElement;
      mockAudioElement(audio);

      await act(async () => {
        ref.current?.start();
        await new Promise((r) => setTimeout(r, 110));
      });
      expect(audio.paused).toBe(false);

      await act(async () => {
        dom.win.window.dispatchEvent(new dom.win.Event('blur') as unknown as Event);
      });
      await act(async () => {
        dom.win.window.dispatchEvent(new dom.win.Event('focus') as unknown as Event);
        await new Promise((r) => setTimeout(r, 20));
        dom.win.window.dispatchEvent(new dom.win.Event('blur') as unknown as Event);
        await new Promise((r) => setTimeout(r, 100));
      });
      expect(audio.paused).toBe(true);
    } finally {
      (dom.win.window as unknown as { AudioContext?: unknown }).AudioContext = origAC;
    }
  });

  it('ducks audio when a muted playing video is unmuted via volumechange', async () => {
    const ref = createRef<MusicBarHandle>();
    await act(async () => {
      root.render(<MusicBar ref={ref} onNotify={() => {}} waitForEnter />);
    });
    const audio = container.querySelector('audio') as HTMLAudioElement;
    mockAudioElement(audio);
    await act(async () => ref.current?.start());
    expect(audio.paused).toBe(false);

    const video = dom.win.document.createElement('video');
    video.muted = true;
    Object.defineProperty(video, 'paused', { get: () => false, configurable: true });
    dom.win.document.body.appendChild(video);

    await act(async () => {
      video.muted = false;
      video.dispatchEvent(new dom.win.Event('volumechange', { bubbles: false }) as unknown as Event);
    });
    expect(audio.paused).toBe(true);
  });
});
