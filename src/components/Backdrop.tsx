import { memo, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';

function rng(n: number) {
  const v = Math.sin(n * 9301 + 49297) * 233280;
  return v - Math.floor(v);
}

export const Backdrop = memo(function Backdrop({ paused = false }: { paused?: boolean }) {
  const [mobile, setMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 640,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setMobile(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const { petals, hearts, sparks } = useMemo(() => {
    const pCount = mobile ? 28 : 48;
    const hCount = mobile ? 24 : 40;
    const sCount = mobile ? 8 : 14;

    return {
      petals: Array.from({ length: pCount }, (_, i) => {
        const dur = rng(i + 201) * 9 + (mobile ? 12 : 11);
        return {
          id: i,
          alt: i % 2 === 1,
          up: i % 5 === 0,
          size: rng(i + 1) * (mobile ? 6 : 9) + (mobile ? 8 : 9),
          left: ((i + rng(i + 101)) / pCount) * 94 + 2,
          dur,
          delay: -(rng(i + 301) * dur),
          alpha: (rng(i + 401) * 0.22 + 0.34).toFixed(2),
        };
      }),
      hearts: Array.from({ length: hCount }, (_, i) => {
        const dur = rng(i + 701) * 7 + 10;
        return {
          id: i,
          up: i % 2 === 1,
          size: rng(i + 501) * (mobile ? 7 : 10) + (mobile ? 10 : 11),
          left: ((i + rng(i + 601)) / hCount) * 94 + 2,
          dur,
          delay: -(rng(i + 801) * dur),
          alpha: (rng(i + 901) * 0.26 + 0.42).toFixed(2),
        };
      }),
      sparks: Array.from({ length: sCount }, (_, i) => {
        const dur = rng(i + 1301) * 6 + 6;
        return {
          id: i,
          size: rng(i + 1001) * 2.8 + 2,
          left: ((i + rng(i + 1101)) / sCount) * 94 + 2,
          top: rng(i + 1201) * 92 + 4,
          dur,
          delay: -(rng(i + 1401) * dur),
        };
      }),
    };
  }, [mobile]);

  const pauseCls = paused ? 'backdrop-paused' : '';

  return (
    <>
      <div className={`sparks-layer ${pauseCls}`} aria-hidden="true">
        {sparks.map((s) => (
          <div
            key={s.id}
            className="spark"
            style={{
              width: `${s.size}px`,
              height: `${s.size}px`,
              left: `${s.left}%`,
              top: `${s.top}%`,
              animationDuration: `${s.dur}s`,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>

      <div className={`petals-layer ${pauseCls}`} aria-hidden="true">
        {petals.map((p) => (
          <div
            key={`p-${p.id}`}
            className={`petal ${p.alt ? 'petal-alt' : ''} ${p.up ? 'petal-up' : ''}`}
            style={
              {
                width: `${p.size}px`,
                height: `${p.size * 1.24}px`,
                left: `${p.left}%`,
                animationDuration: `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                '--petal-alpha': p.alpha,
              } as CSSProperties
            }
          />
        ))}
        {hearts.map((h) => (
          <div
            key={`h-${h.id}`}
            className={`heart-float ${h.up ? 'heart-up' : ''}`}
            style={
              {
                fontSize: `${h.size}px`,
                left: `${h.left}%`,
                animationDuration: `${h.dur}s`,
                animationDelay: `${h.delay}s`,
                '--heart-alpha': h.alpha,
              } as CSSProperties
            }
          >
            ♥
          </div>
        ))}
      </div>
    </>
  );
});
