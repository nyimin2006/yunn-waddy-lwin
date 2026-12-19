import { Window } from 'happy-dom';

export function mountDom() {
  const win = new Window({ url: 'https://nyimin2006.github.io/yunn-waddy-lwin/' });
  const keys = [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLButtonElement',
    'HTMLVideoElement',
    'HTMLAudioElement',
    'HTMLImageElement',
    'Image',
    'Event',
    'KeyboardEvent',
    'MouseEvent',
    'DOMException',
    'localStorage',
    'requestAnimationFrame',
    'cancelAnimationFrame',
  ] as const;

  const prev = new Map<string, unknown>();
  for (const k of keys) {
    prev.set(k, (globalThis as Record<string, unknown>)[k]);
    const val = (win as unknown as Record<string, unknown>)[k];
    if (val !== undefined) (globalThis as Record<string, unknown>)[k] = val;
  }
  (globalThis as Record<string, unknown>).window = win;
  (globalThis as Record<string, unknown>).document = win.document;
  win.matchMedia = ((q: string) =>
    ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList) as typeof win.matchMedia;

  return {
    win,
    cleanup() {
      for (const [k, v] of prev) {
        if (v === undefined) delete (globalThis as Record<string, unknown>)[k];
        else (globalThis as Record<string, unknown>)[k] = v;
      }
      win.close();
    },
  };
}
