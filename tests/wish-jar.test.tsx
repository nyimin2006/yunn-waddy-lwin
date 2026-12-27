import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { WishJar } from '../src/components/WishJar';
import { wishes } from '../src/data';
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

describe('WishJar', () => {
  it('draws all 9 unique wishes, avoids boundary repeat on batched clicks, and keeps aria-live mounted', async () => {
    await act(async () => {
      root.render(<WishJar />);
    });

    const live = container.querySelector('[aria-live="polite"]') as HTMLElement;
    expect(live).not.toBeNull();

    const btn = container.querySelector('button') as HTMLButtonElement;
    const seen = new Set<string>();
    for (let i = 0; i < wishes.length; i++) {
      await act(async () => btn.click());
      const p = live.querySelector('p')?.textContent ?? '';
      seen.add(p);
      expect(live.textContent).toContain(`Wish ${i + 1} of ${wishes.length}`);
    }
    expect(seen.size).toBe(wishes.length);
    const ninth = live.querySelector('p')?.textContent ?? '';

    await act(async () => btn.click());
    const tenth = live.querySelector('p')?.textContent ?? '';
    expect(tenth).not.toBe(ninth);
    expect(live.textContent).toContain(`Wish 1 of ${wishes.length}`);
    expect(container.querySelector('[aria-live="polite"]')).toBe(live);
  });
});