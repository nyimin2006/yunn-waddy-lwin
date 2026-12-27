export type Tab = 'drawings' | 'murdoch' | 'letter';
export type Theme = 'dark' | 'light';

export type Edition = {
  id: string;
  src: string;
  thumbSrc?: string;
  downloadName: string;
  title: string;
  alt: string;
  label: string;
  desc: string;
  thumbAlt: string;
};

export type Photo = {
  src: string;
  previewSrc?: string;
  downloadName: string;
  alt: string;
};

const THEME_KEY = 'site-theme';
const REVOKE_MS = 60000;

let bodyLockCount = 0;
let savedBodyOverflow = '';

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (bodyLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  bodyLockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    bodyLockCount = Math.max(0, bodyLockCount - 1);
    if (bodyLockCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}

export function hasStoredTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark';
  } catch {
    return false;
  }
}

export function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch {}
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  document.documentElement.classList.toggle('dark', t === 'dark');
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', t === 'light' ? '#efe1dc' : '#0f090c');
}

export function storeTheme(t: Theme) {
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {}
}

function clickLink(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function saveFile(url: string, name: string, signal?: AbortSignal): Promise<boolean> {
  if (!url || signal?.aborted) return false;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return false;
    const objUrl = URL.createObjectURL(await res.blob());
    if (signal?.aborted) {
      URL.revokeObjectURL(objUrl);
      return false;
    }
    clickLink(objUrl, name);
    setTimeout(() => URL.revokeObjectURL(objUrl), REVOKE_MS);
    return true;
  } catch {
    if (signal?.aborted) return false;
    clickLink(url, name);
    return false;
  }
}

export async function saveFiles(
  items: Array<{ url: string; filename: string }>,
  gap = 200,
  signal?: AbortSignal,
): Promise<boolean> {
  let allOk = true;
  for (let i = 0; i < items.length; i++) {
    if (signal?.aborted) return false;
    const item = items[i];
    if (!(await saveFile(item.url, item.filename, signal))) allOk = false;
    if (signal?.aborted) return false;
    if (i < items.length - 1) {
      await new Promise<void>((resolve) => {
        const id = setTimeout(() => {
          signal?.removeEventListener('abort', onAbort);
          resolve();
        }, gap);
        const onAbort = () => {
          clearTimeout(id);
          resolve();
        };
        signal?.addEventListener('abort', onAbort, { once: true });
      });
    }
  }
  return allOk;
}

export async function saveScreenWallpaper(
  src: string,
  prefix: string,
): Promise<{ width: number; height: number } | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('load failed'));
      el.src = src;
    });

    const vw = window.innerWidth || 390;
    const vh = window.innerHeight || 844;
    const sw = window.screen?.width || vw;
    const sh = window.screen?.height || vh;
    const sameOrient = vh > vw === sh > sw;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const baseW = sameOrient ? sw : coarse ? sh : vw;
    const baseH = sameOrient ? sh : coarse ? sw : vh;
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));

    let w = baseW * dpr;
    let h = baseH * dpr;
    const minSide = Math.min(w, h);
    if (minSide < 1080) {
      const k = 1080 / minSide;
      w *= k;
      h *= k;
    }
    const maxSide = Math.max(w, h);
    if (maxSide > 2560) {
      const k = 2560 / maxSide;
      w *= k;
      h *= k;
    }
    const cw = Math.round(w);
    const ch = Math.round(h);

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const size =
      ch > cw
        ? Math.round(Math.min(cw * 0.94, ch * 0.64))
        : Math.round(Math.min(ch * 0.86, cw * 0.72));
    const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const dw = ratio >= 1 ? size : Math.round(size * ratio);
    const dh = ratio >= 1 ? Math.round(size / ratio) : size;
    const x = Math.round((cw - dw) / 2);
    const y = ch > cw ? Math.round(ch * 0.57 - dh * 0.5) : Math.round((ch - dh) / 2);
    ctx.drawImage(img, x, y, dw, dh);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return null;

    const url = URL.createObjectURL(blob);
    clickLink(url, `${prefix}-wallpaper-${cw}x${ch}.png`);
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_MS);
    return { width: cw, height: ch };
  } catch {
    return null;
  }
}

function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function savePoemCard(
  stanzas: ReadonlyArray<readonly [string, string]>,
): Promise<boolean> {
  try {
    if (document.fonts?.load) {
      await Promise.race([
        Promise.allSettled([
          document.fonts.load('600 66px "Cormorant Garamond"'),
          document.fonts.load('italic 600 35px "Cormorant Garamond"'),
          document.fonts.load('italic 400 30px "Cormorant Garamond"'),
          document.fonts.load('600 18px "Plus Jakarta Sans"'),
        ]),
        new Promise<void>((r) => window.setTimeout(r, 1500)),
      ]);
    } else if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((r) => window.setTimeout(r, 1500)),
      ]);
    }

    const light = document.documentElement.dataset.theme === 'light';
    const w = 1080;
    const h = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.fillStyle = light ? '#efe1dc' : '#0f090c';
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w / 2, 220, 40, w / 2, 340, 760);
    if (light) {
      glow.addColorStop(0, 'rgba(206, 82, 114, 0.24)');
      glow.addColorStop(0.55, 'rgba(246, 216, 222, 0.25)');
      glow.addColorStop(1, 'rgba(239, 225, 220, 0)');
    } else {
      glow.addColorStop(0, 'rgba(194, 54, 88, 0.28)');
      glow.addColorStop(0.55, 'rgba(124, 27, 51, 0.14)');
      glow.addColorStop(1, 'rgba(15, 9, 12, 0)');
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.font = '24px Georgia, serif';
    ctx.fillStyle = light ? 'rgba(160, 29, 64, 0.18)' : 'rgba(228, 99, 129, 0.22)';
    ctx.textAlign = 'center';
    for (const [hx, hy] of [
      [118, 152],
      [962, 186],
      [104, 1296],
      [968, 1268],
      [540, 62],
    ]) {
      ctx.fillText('♥', hx, hy);
    }
    ctx.restore();

    rrect(ctx, 76, 84, 928, 1272, 32);
    const frameBg = ctx.createLinearGradient(76, 84, 1004, 1356);
    if (light) {
      frameBg.addColorStop(0, 'rgba(255, 251, 250, 0.86)');
      frameBg.addColorStop(1, 'rgba(246, 228, 224, 0.86)');
    } else {
      frameBg.addColorStop(0, 'rgba(28, 15, 22, 0.84)');
      frameBg.addColorStop(1, 'rgba(18, 10, 14, 0.90)');
    }
    ctx.fillStyle = frameBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = light ? 'rgba(160, 29, 64, 0.34)' : 'rgba(232, 201, 193, 0.28)';
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = light ? 'rgba(160, 29, 64, 0.5)' : 'rgba(232, 201, 193, 0.44)';
    ctx.lineWidth = 2.5;
    const arm = 24;
    for (const [cx, cy, sx, sy] of [
      [104, 112, 1, 1],
      [976, 112, -1, 1],
      [104, 1328, 1, -1],
      [976, 1328, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + arm * sx, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + arm * sy);
      ctx.stroke();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = light ? '#7c2038' : '#e8c9c1';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('✦   ♥   ✦', w / 2, 174);

    ctx.fillStyle = light ? '#6e4252' : '#d4c2c7';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('F O R   Y U N N   W A D D Y   L W I N', w / 2, 222);

    ctx.fillStyle = light ? '#7c1632' : '#f3cbd4';
    ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('A Little Poem', w / 2, 298);

    const rule = ctx.createLinearGradient(w / 2 - 90, 0, w / 2 + 90, 0);
    const ruleMid = light ? '#be2b52' : '#e46381';
    rule.addColorStop(0, 'transparent');
    rule.addColorStop(0.5, ruleMid);
    rule.addColorStop(1, 'transparent');
    ctx.strokeStyle = rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 90, 334);
    ctx.lineTo(w / 2 + 90, 334);
    ctx.stroke();

    rrect(ctx, 136, 384, 808, 690, 24);
    const sheetBg = ctx.createLinearGradient(136, 384, 944, 1074);
    if (light) {
      sheetBg.addColorStop(0, 'rgba(255, 253, 252, 0.74)');
      sheetBg.addColorStop(1, 'rgba(252, 232, 237, 0.72)');
    } else {
      sheetBg.addColorStop(0, 'rgba(194, 54, 88, 0.16)');
      sheetBg.addColorStop(1, 'rgba(124, 27, 51, 0.12)');
    }
    ctx.fillStyle = sheetBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = light ? 'rgba(160, 29, 64, 0.30)' : 'rgba(232, 201, 193, 0.24)';
    ctx.stroke();

    const count = Math.max(1, stanzas.length);
    const step = count <= 3 ? 206 : Math.floor(590 / count);
    const lineGap = count <= 3 ? 50 : Math.min(50, Math.round(step * 0.34));
    const fontPx = count <= 3 ? 35 : Math.max(24, Math.min(35, Math.round(step * 0.24)));
    let curY = count <= 3 ? 472 : Math.round(430 + (590 - step * (count - 1) - lineGap) / 2);
    stanzas.forEach((pair, idx) => {
      ctx.fillStyle = light ? '#640f27' : '#ffcad9';
      ctx.font = `italic 600 ${fontPx}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(pair[0], w / 2, curY, 748);
      ctx.fillText(pair[1], w / 2, curY + lineGap, 748);
      if (idx < stanzas.length - 1) {
        ctx.fillStyle = light ? 'rgba(160, 29, 64, 0.72)' : 'rgba(228, 99, 129, 0.78)';
        ctx.font = '20px Georgia, serif';
        ctx.fillText('·  ♥  ·', w / 2, curY + lineGap + Math.round((step - lineGap) * 0.45));
      }
      curY += step;
    });

    const sigRule = ctx.createLinearGradient(w / 2 - 180, 0, w / 2 + 180, 0);
    sigRule.addColorStop(0, 'transparent');
    sigRule.addColorStop(0.5, light ? 'rgba(160, 29, 64, 0.28)' : 'rgba(232, 201, 193, 0.25)');
    sigRule.addColorStop(1, 'transparent');
    ctx.strokeStyle = sigRule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 180, 1146);
    ctx.lineTo(w / 2 + 180, 1146);
    ctx.stroke();

    ctx.fillStyle = light ? '#532a39' : '#d4c2c7';
    ctx.font = 'italic 400 30px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Presented by Nyi Min Htet ♥', w / 2, 1212);

    ctx.fillStyle = light ? '#7c2038' : '#e8c9c1';
    ctx.font = 'italic 600 24px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('03.11.2026', w / 2, 1258);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    clickLink(url, 'yunn-little-poem-card.png');
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_MS);
    return true;
  } catch {
    return false;
  }
}

export function burstHearts(x: number, y: number, n = 4) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');
    el.textContent = '♥';
    const size = Math.random() * 11 + 13;
    const dx = (Math.random() - 0.5) * (n > 6 ? 170 : 72);
    const dy = -(Math.random() * (n > 6 ? 160 : 90) + 42);
    const rot = (Math.random() - 0.5) * 46;

    Object.assign(el.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      fontSize: `${size}px`,
      color: i % 2 === 0 ? '#e05a78' : '#f5c2cd',
      textShadow: '0 0 10px rgba(224, 90, 120, 0.45)',
      pointerEvents: 'none',
      userSelect: 'none',
      zIndex: '9999',
      transform: 'translate(-50%, -50%) scale(0.5)',
      opacity: '1',
      transition: 'transform 1.15s cubic-bezier(0.16, 1, 0.3, 1), opacity 1.15s ease',
    });

    document.body.appendChild(el);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.12) rotate(${rot}deg)`;
        el.style.opacity = '0';
      });
    });

    setTimeout(() => el.remove(), 1200);
  }
}

export function clampPan(nx: number, ny: number, scale: number, width: number, height: number) {
  if (scale <= 1.05) return { x: 0, y: 0 };
  const maxX = Math.max(0, (width * (scale - 1)) / 2);
  const maxY = Math.max(0, (height * (scale - 1)) / 2);
  return {
    x: Math.max(-maxX, Math.min(maxX, nx)),
    y: Math.max(-maxY, Math.min(maxY, ny)),
  };
}

const focusSel =
  'button:not(:disabled), a[href], area[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

function isVisibleFocusable(el: HTMLElement): boolean {
  if (el.closest('[hidden], [inert]')) return false;
  const cs = typeof getComputedStyle === 'function' ? getComputedStyle(el) : null;
  if (cs) {
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') {
      return false;
    }
    if (el.offsetParent === null) {
      if (cs.position !== 'fixed') return false;
      let p: HTMLElement | null = el.parentElement;
      while (p) {
        if (getComputedStyle(p).display === 'none') return false;
        p = p.parentElement;
      }
    }
    return true;
  }
  return el.offsetParent !== null;
}

export function trapDialogTab(e: KeyboardEvent, box: HTMLElement | null) {
  if (e.key !== 'Tab' || !box) return;
  const list = Array.from(box.querySelectorAll<HTMLElement>(focusSel)).filter(isVisibleFocusable);
  if (list.length === 0) {
    e.preventDefault();
    return;
  }
  const first = list[0];
  const last = list[list.length - 1];
  const active = document.activeElement as HTMLElement | null;
  if (!active || !list.includes(active)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
    return;
  }
  if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}
