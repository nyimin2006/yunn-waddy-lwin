import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { applyTheme, hasStoredTheme, readTheme, storeTheme } from '../src/lib';
import { mountDom } from './setup';

let dom: ReturnType<typeof mountDom>;

beforeEach(() => {
  dom = mountDom();
});

afterEach(() => {
  dom.cleanup();
});

describe('theme persistence', () => {
  it('defaults to dark when nothing is stored and prefers-color-scheme is not light', () => {
    expect(hasStoredTheme()).toBe(false);
    expect(readTheme()).toBe('dark');
  });

  it('falls back to light when prefers-color-scheme: light matches', () => {
    dom.win.matchMedia = ((q: string) =>
      ({
        matches: q.includes('light'),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList) as typeof dom.win.matchMedia;

    expect(readTheme()).toBe('light');
  });

  it('persists and reads stored theme values', () => {
    storeTheme('light');
    expect(hasStoredTheme()).toBe(true);
    expect(readTheme()).toBe('light');

    storeTheme('dark');
    expect(readTheme()).toBe('dark');
  });

  it('handles localStorage errors gracefully', () => {
    Object.defineProperty(dom.win, 'localStorage', {
      value: {
        getItem() {
          throw new Error('blocked');
        },
        setItem() {
          throw new Error('blocked');
        },
      },
    });
    (globalThis as Record<string, unknown>).localStorage = dom.win.localStorage;

    expect(hasStoredTheme()).toBe(false);
    expect(() => storeTheme('light')).not.toThrow();
    expect(readTheme()).toBe('dark');
  });

  it('applies dataset.theme, dark class, and theme-color meta', () => {
    const meta = dom.win.document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    dom.win.document.head.appendChild(meta);

    applyTheme('light');
    expect(dom.win.document.documentElement.dataset.theme).toBe('light');
    expect(dom.win.document.documentElement.classList.contains('dark')).toBe(false);
    expect(meta.getAttribute('content')).toBe('#efe1dc');

    applyTheme('dark');
    expect(dom.win.document.documentElement.dataset.theme).toBe('dark');
    expect(dom.win.document.documentElement.classList.contains('dark')).toBe(true);
    expect(meta.getAttribute('content')).toBe('#0f090c');
  });
});
