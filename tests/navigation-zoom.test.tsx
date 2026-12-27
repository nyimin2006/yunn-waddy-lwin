import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { App } from '../src/App';
import { Gallery } from '../src/components/Gallery';
import { IntroCard } from '../src/components/IntroCard';
import { Lightbox } from '../src/components/Lightbox';
import { clampPan, trapDialogTab } from '../src/lib';
import type { Photo } from '../src/lib';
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

describe('image navigation and zoom', () => {
  it('clampPan returns zero at 1x and clamps within scaled bounds at 2x', () => {
    expect(clampPan(50, -40, 1, 400, 300)).toEqual({ x: 0, y: 0 });
    expect(clampPan(500, -500, 2, 400, 300)).toEqual({ x: 200, y: -150 });
    expect(clampPan(80, -60, 2, 400, 300)).toEqual({ x: 80, y: -60 });
  });

  it('trapDialogTab wraps focus from last to first and first to last', () => {
    const box = dom.win.document.createElement('div');
    const b1 = dom.win.document.createElement('button');
    const b2 = dom.win.document.createElement('button');
    Object.defineProperty(b1, 'offsetParent', { value: box });
    Object.defineProperty(b2, 'offsetParent', { value: box });
    box.append(b1, b2);
    dom.win.document.body.appendChild(box);

    b2.focus();
    const tabFwd = new dom.win.KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
    trapDialogTab(tabFwd as unknown as KeyboardEvent, box as unknown as HTMLElement);
    expect(dom.win.document.activeElement).toBe(b1);

    b1.focus();
    const tabBack = new dom.win.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true });
    trapDialogTab(tabBack as unknown as KeyboardEvent, box as unknown as HTMLElement);
    expect(dom.win.document.activeElement).toBe(b2);
  });

  it('Lightbox navigates wrap-around, toggles 2x/1x zoom, and closes on Escape', async () => {
    const items: Photo[] = [
      { src: 'a.jpg', downloadName: 'a.jpg', alt: 'Photo A' },
      { src: 'b.jpg', downloadName: 'b.jpg', alt: 'Photo B' },
    ];
    let currentIdx = 0;
    let closed = false;

    const render = (idx: number) =>
      act(async () => {
        root.render(
          <Lightbox
            open
            items={items}
            index={idx}
            onClose={() => {
              closed = true;
            }}
            onIndex={(next) => {
              currentIdx = next;
              void render(next);
            }}
            onNotify={() => {}}
          />,
        );
      });

    await render(0);
    const prevBtn = container.querySelector('button[aria-label="Previous photo"]') as HTMLButtonElement;
    await act(async () => prevBtn.click());
    expect(currentIdx).toBe(1);
    expect(container.textContent).toContain('2 / 2');

    const zoomBtn = container.querySelector('button[aria-label="Zoom in"]') as HTMLButtonElement;
    await act(async () => zoomBtn.click());
    expect(container.querySelector('button[aria-label="Zoom out"]')).not.toBeNull();
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img.style.transform).toContain('scale(2)');

    await act(async () => {
      dom.win.document.dispatchEvent(new dom.win.KeyboardEvent('keydown', { key: 'Escape' }) as unknown as Event);
    });
    expect(closed).toBe(true);
  });

  it('Gallery switches editions via arrows and ArrowRight key', async () => {
    await act(async () => {
      root.render(
        <Gallery
          lightboxOpen={false}
          coverOpen={false}
          onTab={() => {}}
          onLightbox={() => {}}
          onNotify={() => {}}
        />,
      );
    });

    expect(container.textContent).toContain('To Yunn Waddy Lwin');
    const nextBtn = container.querySelector('button[aria-label="Next bouquet"]') as HTMLButtonElement;
    act(() => nextBtn.click());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 150));
    });
    expect(container.textContent).toContain('To Vienna');

    act(() => {
      dom.win.window.dispatchEvent(new dom.win.KeyboardEvent('keydown', { key: 'ArrowLeft' }) as unknown as Event);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 150));
    });
    expect(container.textContent).toContain('To Yunn Waddy Lwin');
  });

  it('App syncs tab from hash, pushes history, and closes Lightbox on popstate', async () => {
    dom.win.location.hash = '#letter';
    await act(async () => {
      root.render(<App />);
    });
    expect(container.textContent).toContain('Good luck in your new journey');

    const murdochBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Murdoch Party',
    ) as HTMLButtonElement;
    await act(async () => murdochBtn.click());
    expect(dom.win.location.hash).toBe('#murdoch');

    const openBtn = container.querySelector('button[aria-label^="Open "]') as HTMLButtonElement;
    await act(async () => openBtn.click());
    expect(container.querySelector('[role="dialog"][aria-label="Full Image View"]')).not.toBeNull();

    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('popstate') as unknown as Event);
    });
    expect(container.querySelector('[role="dialog"][aria-label="Full Image View"]')).toBeNull();
  });

  it('closing Lightbox via X does not scroll to top, and Back resets 2x zoom for next photo', async () => {
    let scrollCalls = 0;
    dom.win.window.scrollTo = (() => {
      scrollCalls += 1;
    }) as typeof dom.win.window.scrollTo;

    await act(async () => {
      root.render(<App />);
    });

    const zoomOpenBtn = container.querySelector('button[aria-label^="Zoom "]') as HTMLButtonElement;
    await act(async () => zoomOpenBtn.click());
    const dialog = container.querySelector('[role="dialog"][aria-label="Full Image View"]') as HTMLElement;
    expect(dialog).not.toBeNull();

    const zoomInBtn = dialog.querySelector('button[aria-label="Zoom in"]') as HTMLButtonElement;
    await act(async () => zoomInBtn.click());
    expect(dialog.querySelector('button[aria-label="Zoom out"]')).not.toBeNull();

    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('popstate') as unknown as Event);
    });
    expect(container.querySelector('[role="dialog"][aria-label="Full Image View"]')).toBeNull();

    await act(async () => zoomOpenBtn.click());
    const reopened = container.querySelector('[role="dialog"][aria-label="Full Image View"]') as HTMLElement;
    expect(reopened.querySelector('button[aria-label="Zoom in"]')).not.toBeNull();

    const closeBtn = reopened.querySelector('button[aria-label="Close"]') as HTMLButtonElement;
    await act(async () => closeBtn.click());
    await act(async () => {
      dom.win.window.dispatchEvent(new dom.win.Event('popstate') as unknown as Event);
    });
    expect(scrollCalls).toBe(0);
  });

  it('Lightbox touch double-tap + synthetic dblclick stays zoomed at scale(2)', async () => {
    const items: Photo[] = [{ src: 'a.jpg', downloadName: 'a.jpg', alt: 'Photo A' }];
    await act(async () => {
      root.render(
        <Lightbox open items={items} index={0} onClose={() => {}} onIndex={() => {}} onNotify={() => {}} />,
      );
    });

    const img = container.querySelector('img') as HTMLImageElement;
    const stage = img.parentElement as HTMLDivElement;

    const mkTouch = (x: number, y: number) =>
      Object.assign(new dom.win.Event('touchstart', { bubbles: true, cancelable: true }), {
        touches: [{ clientX: x, clientY: y }],
      });

    await act(async () => {
      stage.dispatchEvent(mkTouch(50, 100) as unknown as Event);
    });
    await act(async () => {
      stage.dispatchEvent(mkTouch(200, 100) as unknown as Event);
    });
    expect(img.style.transform).toContain('scale(1)');

    await act(async () => {
      stage.dispatchEvent(mkTouch(100, 100) as unknown as Event);
    });
    await act(async () => {
      stage.dispatchEvent(mkTouch(100, 100) as unknown as Event);
    });
    expect(img.style.transform).toContain('scale(2)');

    await act(async () => {
      img.dispatchEvent(new dom.win.MouseEvent('dblclick', { bubbles: true }) as unknown as Event);
    });
    expect(img.style.transform).toContain('scale(2)');
  });

  it('IntroCard stacks Enter without music as a block below Tap to Enter', async () => {
    await act(async () => {
      root.render(<IntroCard onEnter={() => {}} />);
    });
    const muteBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Enter without music'),
    ) as HTMLButtonElement;
    expect(muteBtn.className).toContain('block');
    expect(muteBtn.className).not.toContain('inline-block');
  });

  it('Gallery ignores diagonal vertical scroll touches and switches on horizontal swipe', async () => {
    await act(async () => {
      root.render(
        <Gallery
          lightboxOpen={false}
          coverOpen={false}
          onTab={() => {}}
          onLightbox={() => {}}
          onNotify={() => {}}
        />,
      );
    });

    const img = container.querySelector('img[alt*="Yunn Waddy Lwin"]') as HTMLImageElement;
    const swipeBox = img.closest('.touch-pan-y') as HTMLElement;

    const mkTouch = (type: string, x: number, y: number, activeCount = 1) =>
      Object.assign(new dom.win.Event(type, { bubbles: true }), {
        touches: activeCount > 0 ? [{ identifier: 1, clientX: x, clientY: y }] : [],
        changedTouches: [{ identifier: 1, clientX: x, clientY: y }],
      });

    await act(async () => {
      swipeBox.dispatchEvent(mkTouch('touchstart', 100, 100, 1) as unknown as Event);
      swipeBox.dispatchEvent(mkTouch('touchend', 150, 260, 0) as unknown as Event);
      await new Promise((r) => setTimeout(r, 150));
    });
    expect(container.textContent).toContain('To Yunn Waddy Lwin');

    await act(async () => {
      swipeBox.dispatchEvent(mkTouch('touchstart', 200, 100, 1) as unknown as Event);
      swipeBox.dispatchEvent(mkTouch('touchend', 140, 110, 0) as unknown as Event);
      await new Promise((r) => setTimeout(r, 150));
    });
    expect(container.textContent).toContain('To Vienna');
  });

  it('App restores focus to the triggering photo button after Lightbox closes on Escape', async () => {
    await act(async () => {
      root.render(<App />);
    });

    const enterBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Enter without music'),
    ) as HTMLButtonElement;
    await act(async () => {
      enterBtn.click();
      await new Promise((r) => setTimeout(r, 700));
    });

    const zoomOpenBtn = container.querySelector('button[aria-label^="Zoom "]') as HTMLButtonElement;
    zoomOpenBtn.focus();
    expect(dom.win.document.activeElement).toBe(zoomOpenBtn);

    await act(async () => zoomOpenBtn.click());
    expect(container.querySelector('[role="dialog"][aria-label="Full Image View"]')).not.toBeNull();

    await act(async () => {
      dom.win.document.dispatchEvent(new dom.win.KeyboardEvent('keydown', { key: 'Escape' }) as unknown as Event);
    });
    expect(container.querySelector('[role="dialog"][aria-label="Full Image View"]')).toBeNull();
    expect(dom.win.document.activeElement).toBe(zoomOpenBtn);
  });

  it('Gallery advances two steps on rapid double-click within 120ms', async () => {
    await act(async () => {
      root.render(
        <Gallery
          lightboxOpen={false}
          coverOpen={false}
          onTab={() => {}}
          onLightbox={() => {}}
          onNotify={() => {}}
        />,
      );
    });

    const nextBtn = container.querySelector('button[aria-label="Next bouquet"]') as HTMLButtonElement;
    await act(async () => {
      nextBtn.click();
      nextBtn.click();
      await new Promise((r) => setTimeout(r, 160));
    });
    expect(container.textContent).toContain('Just the bouquet');
  });

  it('Lightbox ignores vertical swipe and snaps scale <= 1.05 back to 1 on release', async () => {
    const items: Photo[] = [
      { src: 'a.jpg', downloadName: 'a.jpg', alt: 'Photo A' },
      { src: 'b.jpg', downloadName: 'b.jpg', alt: 'Photo B' },
    ];
    let idx = 0;
    await act(async () => {
      root.render(
        <Lightbox
          open
          items={items}
          index={idx}
          onClose={() => {}}
          onIndex={(n) => {
            idx = n;
          }}
          onNotify={() => {}}
        />,
      );
    });

    const img = container.querySelector('img') as HTMLImageElement;
    const stage = img.parentElement as HTMLDivElement;

    const mk1 = (type: string, x: number, y: number, active = true) =>
      Object.assign(new dom.win.Event(type, { bubbles: true }), {
        touches: active ? [{ clientX: x, clientY: y }] : [],
        changedTouches: [{ clientX: x, clientY: y }],
      });

    await act(async () => {
      stage.dispatchEvent(mk1('touchstart', 100, 100, true) as unknown as Event);
      stage.dispatchEvent(mk1('touchend', 150, 260, false) as unknown as Event);
    });
    expect(idx).toBe(0);

    await act(async () => {
      stage.dispatchEvent(
        Object.assign(new dom.win.Event('touchstart', { bubbles: true }), {
          touches: [
            { clientX: 0, clientY: 0 },
            { clientX: 100, clientY: 0 },
          ],
        }) as unknown as Event,
      );
      stage.dispatchEvent(
        Object.assign(new dom.win.Event('touchmove', { bubbles: true }), {
          touches: [
            { clientX: 0, clientY: 0 },
            { clientX: 103, clientY: 0 },
          ],
        }) as unknown as Event,
      );
      stage.dispatchEvent(
        Object.assign(new dom.win.Event('touchend', { bubbles: true }), {
          touches: [],
          changedTouches: [{ clientX: 103, clientY: 0 }],
        }) as unknown as Event,
      );
    });
    expect(img.style.transform).toContain('scale(1)');
  });
});
