'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { homeClosing } from '../../../content/site/home';
import { ABOUT, ENTERPRISE, ESSAYS } from '../routes';
import { mediaOf } from '../ui';
import { Ware } from './ware';

// 末屏雾海、桨板与三个入口延续原构图；随滚动从三屏柔和接力浮现，标题居中交错排布。
const href = { enterprise: ENTERPRISE, essays: ESSAYS, about: ABOUT };

function smoothstep(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function Closing() {
  const close = homeClosing;
  const photo = mediaOf('home-close');
  const secRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = secRef.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 900px)');
    let raf = 0;
    let lastVal = '';

    const setIn = (val: string) => {
      if (val === lastVal) return;
      lastVal = val;
      el.style.setProperty('--cl-in', val);
    };

    const update = () => {
      raf = 0;
      if (reduce.matches || narrow.matches) {
        setIn('1');
        return;
      }
      const vh = window.innerHeight || 900;
      const rect = el.getBoundingClientRect();
      // 从底部进入视口（top = vh）到完全落位（top <= 0.08 * vh）顺滑推满 0 → 1
      const raw = (vh - rect.top) / Math.max(1, vh * 0.92);
      setIn(smoothstep(raw).toFixed(4));
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    el.setAttribute('data-cl-js', '');
    update();
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    reduce.addEventListener('change', kick);
    narrow.addEventListener('change', kick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      reduce.removeEventListener('change', kick);
      narrow.removeEventListener('change', kick);
    };
  }, []);

  return (
    <section
      ref={secRef}
      className="m-close"
      data-tone="paper"
      aria-labelledby="m-close-title"
      style={{ '--avg': photo.avg } as CSSProperties}
    >
      <div className="m-close-sky">
        <img
          className="m-close-photo"
          src={photo.src}
          srcSet={photo.srcset.map(([src, w]) => `${src} ${w}w`).join(', ')}
          sizes="(max-width: 900px) 135vw, 100vw"
          width={photo.width}
          height={photo.height}
          alt={close.photoAlt}
          loading="lazy"
          decoding="async"
        />
        <div className="m-close-head m-wrap">
          <Ware />
        </div>
      </div>
      <div className="m-close-in m-wrap">
        <ul className="m-close-doors">
          {close.paths.map((path, index) => (
            <li
              key={path.id}
              className="m-close-door-item"
              style={{ '--k': index } as CSSProperties}
            >
              <Link
                className="m-close-door"
                href={href[path.id]}
                aria-label={path.label}
              >
                <span className="m-close-door-top">
                  <span className="m-close-door-head">{path.label}</span>
                  <span className="m-close-door-go" aria-hidden="true">
                    <ArrowRight size={13.5} strokeWidth={1.75} />
                  </span>
                </span>
                <span className="m-close-door-title">
                  {path.title.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
