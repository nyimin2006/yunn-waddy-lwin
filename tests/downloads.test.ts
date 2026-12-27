import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { saveFile, saveFiles, savePoemCard, saveScreenWallpaper } from '../src/lib';
import { mountDom } from './setup';

let dom: ReturnType<typeof mountDom>;
let origFetch: typeof globalThis.fetch;
let origCreateObjectURL: typeof URL.createObjectURL;
let origRevokeObjectURL: typeof URL.revokeObjectURL;
let origImage: typeof globalThis.Image;

beforeEach(() => {
  dom = mountDom();
  origFetch = globalThis.fetch;
  origCreateObjectURL = URL.createObjectURL;
  origRevokeObjectURL = URL.revokeObjectURL;
  origImage = globalThis.Image;
});

afterEach(() => {
  globalThis.fetch = origFetch;
  URL.createObjectURL = origCreateObjectURL;
  URL.revokeObjectURL = origRevokeObjectURL;
  globalThis.Image = origImage;
  dom.cleanup();
});

describe('download functionality', () => {
  it('saveFile fetches blob, triggers anchor download, and schedules revocation', async () => {
    const clicks: Array<{ href: string; download: string }> = [];
    const origCreate = dom.win.document.createElement.bind(dom.win.document);
    dom.win.document.createElement = ((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'a') {
        el.click = () => clicks.push({ href: el.getAttribute('href') ?? '', download: el.getAttribute('download') ?? '' });
      }
      return el;
    }) as typeof dom.win.document.createElement;

    globalThis.fetch = (async () =>
      new Response(new Blob(['img-data'], { type: 'image/jpeg' }), { status: 200 })) as typeof fetch;
    URL.createObjectURL = () => 'blob:mock-url';
    const revoked: string[] = [];
    URL.revokeObjectURL = (u: string) => revoked.push(u);

    const origSetTimeout = globalThis.setTimeout;
    const scheduled: Array<{ fn: () => void; ms: number }> = [];
    globalThis.setTimeout = ((fn: () => void, ms?: number) => {
      scheduled.push({ fn, ms: ms ?? 0 });
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout;

    try {
      const ok = await saveFile('assets/photo-yunn.jpg', 'yunn.jpg');
      expect(ok).toBe(true);
      expect(clicks).toEqual([{ href: 'blob:mock-url', download: 'yunn.jpg' }]);
      expect(revoked).toEqual([]);
      const revokeJob = scheduled.find((s) => s.ms === 60000);
      expect(revokeJob).toBeDefined();
      revokeJob?.fn();
      expect(revoked).toEqual(['blob:mock-url']);
    } finally {
      globalThis.setTimeout = origSetTimeout;
    }
  });

  it('saveFile returns false without direct link fallback on HTTP 404, and falls back on network error', async () => {
    const clicks: Array<{ href: string; download: string }> = [];
    const origCreate = dom.win.document.createElement.bind(dom.win.document);
    dom.win.document.createElement = ((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'a') {
        el.click = () => clicks.push({ href: el.getAttribute('href') ?? '', download: el.getAttribute('download') ?? '' });
      }
      return el;
    }) as typeof dom.win.document.createElement;

    globalThis.fetch = (async () => new Response(null, { status: 404 })) as typeof fetch;

    const ok404 = await saveFile('assets/photo-yunn.jpg', 'yunn.jpg');
    expect(ok404).toBe(false);
    expect(clicks).toEqual([]);

    globalThis.fetch = (async () => {
      throw new TypeError('network error');
    }) as unknown as typeof fetch;
    const okNet = await saveFile('assets/photo-yunn.jpg', 'yunn.jpg');
    expect(okNet).toBe(false);
    expect(clicks).toEqual([{ href: 'assets/photo-yunn.jpg', download: 'yunn.jpg' }]);
  });

  it('saveFiles downloads multiple items sequentially and aborts cleanly on AbortSignal', async () => {
    const downloads: string[] = [];
    const origCreate = dom.win.document.createElement.bind(dom.win.document);
    dom.win.document.createElement = ((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'a') {
        el.click = () => downloads.push(el.getAttribute('download') ?? '');
      }
      return el;
    }) as typeof dom.win.document.createElement;
    globalThis.fetch = (async () =>
      new Response(new Blob(['img'], { type: 'image/jpeg' }), { status: 200 })) as typeof fetch;
    URL.createObjectURL = () => 'blob:ok';
    URL.revokeObjectURL = () => {};

    const ok = await saveFiles(
      [
        { url: 'a.jpg', filename: 'a.jpg' },
        { url: 'b.jpg', filename: 'b.jpg' },
      ],
      1,
    );
    expect(ok).toBe(true);
    expect(downloads).toEqual(['a.jpg', 'b.jpg']);

    const ac = new AbortController();
    ac.abort();
    const aborted = await saveFiles([{ url: 'c.jpg', filename: 'c.jpg' }], 1, ac.signal);
    expect(aborted).toBe(false);
    expect(downloads).toEqual(['a.jpg', 'b.jpg']);
  });

  it('saveScreenWallpaper exports PNG sized for screen and savePoemCard handles canvas', async () => {
    class MockImage {
      decoding = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    (globalThis as Record<string, unknown>).Image = MockImage;

    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      fillRect: () => {},
      drawImage: () => {},
      save: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      closePath: () => {},
      fill: () => {},
      stroke: () => {},
      fillText: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
    };

    const origCreate = dom.win.document.createElement.bind(dom.win.document);
    dom.win.document.createElement = ((tag: string) => {
      const el = origCreate(tag);
      if (tag === 'canvas') {
        (el as unknown as HTMLCanvasElement).getContext = (() => fakeCtx) as unknown as HTMLCanvasElement['getContext'];
        (el as unknown as HTMLCanvasElement).toBlob = (cb: BlobCallback) =>
          cb(new Blob(['png'], { type: 'image/png' }));
      }
      if (tag === 'a') {
        el.click = () => {};
      }
      return el;
    }) as typeof dom.win.document.createElement;
    URL.createObjectURL = () => 'blob:canvas';
    URL.revokeObjectURL = () => {};

    Object.defineProperty(dom.win, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(dom.win, 'innerHeight', { value: 844, configurable: true });
    Object.defineProperty(dom.win, 'devicePixelRatio', { value: 2, configurable: true });

    const wp = await saveScreenWallpaper('assets/photo-yunn.jpg', 'yunn');
    expect(wp).not.toBeNull();
    expect(wp!.width).toBeGreaterThanOrEqual(1080);

    const poemOk = await savePoemCard([['Line one', 'Line two']]);
    expect(poemOk).toBe(true);
  });
});
