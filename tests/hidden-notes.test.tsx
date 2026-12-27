import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { HiddenNotes } from '../src/components/HiddenNotes';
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

describe('HiddenNotes', () => {
  it('moves focus to unlocked heading on unlock and copies poem with fallback', async () => {
    const notes: string[] = [];
    await act(async () => {
      root.render(<HiddenNotes onTab={() => {}} onNotify={(m) => notes.push(m)} />);
    });

    const unlockBtn = container.querySelector('button') as HTMLButtonElement;
    await act(async () => unlockBtn.click());

    const h3 = container.querySelector('h3') as HTMLHeadingElement;
    expect(h3.textContent).toContain('Why I Wanted to Draw This for You');
    expect(dom.win.document.activeElement).toBe(h3);

    const copyBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Copy Poem'),
    ) as HTMLButtonElement;
    (dom.win.document as unknown as { execCommand: (cmd: string) => boolean }).execCommand = () => true;
    await act(async () => copyBtn.click());
    expect(notes).toContain('Poem copied ♥');
  });
});