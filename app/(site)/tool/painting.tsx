'use client';
import { useEffect, useRef, type CSSProperties } from 'react';
import { createEasel, dismantle, prepare, type Easel } from './easel';

const at = (file: string) => `/site/tool/${file}`;

// 舞台里的画。服务端先给大笔的那一张；画架准备好以后，画布接上去。
// 没有 JS、没有 WebGL2、系统要求减少动态时，直接给画完的那一张。
export function Painting({
  name,
  alt = '',
  start,
  keep = false,
  pan = 0.24,
  narrow = pan,
  loose,
  eager = false,
  onReady,
}: {
  name: 'table' | 'desk' | 'garden' | 'bench' | 'pots' | 'dusk' | 'lamp';
  alt?: string;
  /** 一开始就画完的东西（编号） */
  start?: number[];
  /** 这几样一直画完 */
  keep?: boolean;
  /** 台面比画窄时，从左边让出几成 */
  pan?: number;
  /** 手机上让出几成 */
  narrow?: number;
  /** 底下垫的是另一幅画完的画（灯灭着的那张），收放都要快 */
  loose?: string;
  eager?: boolean;
  onReady?: (easel: Easel | null) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const ready = useRef(onReady);
  const first = useRef({ start, keep, pan, narrow, loose });
  useEffect(() => {
    ready.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const board = canvas.current;
    const holder = board?.parentElement;
    const still = image.current;
    if (!board || !holder || !still) return;
    const small = window.innerWidth < 744;
    const fine = at(small ? `${name}-s.webp` : `${name}.webp`);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      still.src = fine;
      return;
    }
    let easel: Easel | null = null;
    let turn = 0;
    // 画架趁空闲支好；快滚到时才把画搬上去，走远了就还掉显存，手机上不会同时占着几幅画
    const idle =
      window.requestIdleCallback ??
      ((run: () => void) => window.setTimeout(run, 400));
    idle(() => void prepare(board), { timeout: 4000 });
    const watch = new IntersectionObserver(
      ([entry]) => {
        const near = entry?.isIntersecting ?? false;
        if (!near) {
          turn++;
          if (!easel) return;
          easel.stop();
          easel = null;
          holder.removeAttribute('data-painted');
          ready.current?.(null);
          return;
        }
        if (easel) return;
        const mine = ++turn;
        void createEasel(board, {
          fine,
          loose: at(first.current.loose ?? `${name}-loose.webp`),
          map: at(`${name}-map.png`),
          start: first.current.start,
          keep: first.current.keep,
          pan: small ? first.current.narrow : first.current.pan,
          swift: !!first.current.loose,
        })
          .catch(() => null)
          .then((made) => {
            if (mine !== turn) return made?.stop();
            if (!made) {
              still.src = fine;
              return;
            }
            easel = made;
            holder.setAttribute('data-painted', '');
            ready.current?.(made);
          });
      },
      { rootMargin: '110% 0px' },
    );
    watch.observe(holder);
    return () => {
      turn++;
      watch.disconnect();
      easel?.stop();
      dismantle(board);
    };
  }, [name]);

  return (
    <div
      className="tl-paint"
      style={
        {
          '--pan': `${pan * 100}%`,
          '--narrow': `${narrow * 100}%`,
        } as CSSProperties
      }
    >
      <img
        ref={image}
        src={at(loose ?? `${name}-loose.webp`)}
        alt={alt}
        width={1950}
        height={1050}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
      />
      <canvas ref={canvas} aria-hidden="true" />
      <noscript>
        <img src={at(`${name}.webp`)} alt="" />
      </noscript>
    </div>
  );
}
