'use client';

import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { still } from '../../_site/matrix/spring';
import { views } from './views';

/** 推河水一把，往下游走这么多行 */
export type Flow = (rows: number) => void;

const SIZES = '(max-width: 1160px) 1370px, 1440px';
const src = (name: string, width: number) => `/site/cli/${name}-${width}.webp`;
const set = (name: string) =>
  `${src(name, 1328)} 1328w, ${src(name, 1992)} 1992w`;

// 平时慢慢漂，推一把之后按这个快慢缓下来。
const DRIFT = 0.12;
const EASE = 1.7;

/** 一屏的背景：河谷是画，河里的字是现画的源码。没有脚本时用一张静态的字盖上。 */
export function Valley({
  id,
  ref,
  lit,
  eager = false,
}: {
  id: number;
  ref: Ref<Flow>;
  /** 夜里的灯。不给就没有这一层 */
  lit?: boolean;
  eager?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speed = useRef(DRIFT);
  const [plain, setPlain] = useState(false);
  const name = 'valley-' + (id + 1);

  useImperativeHandle(
    ref,
    () => (rows) => {
      speed.current += rows * EASE;
    },
    [],
  );

  useEffect(() => {
    const surface = canvas.current;
    const picture = surface?.previousElementSibling;
    const pen = surface?.getContext('2d');
    if (!surface || !picture || !pen) return;
    const quiet = still();
    let gone = false;
    let seen = false;
    let frame = 0;
    let last = 0;
    let scroll = 0;
    let draw: (() => void) | null = null;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      scroll += speed.current * dt;
      speed.current =
        DRIFT + (speed.current - DRIFT) * Math.exp(-EASE * dt);
      draw?.();
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      cancelAnimationFrame(frame);
      if (!draw || !seen || gone) return;
      if (quiet) return draw();
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const load = async () => {
      const [{ river }, { source }] = await Promise.all([
        import('./river-gl'),
        import('./source'),
      ]);
      const gl = river();
      if (gone) return;
      if (!gl) return setPlain(true);
      draw = () => {
        const ratio = Math.min(2, devicePixelRatio);
        const own = surface.getBoundingClientRect();
        const box = picture.getBoundingClientRect();
        const width = Math.round(own.width * ratio);
        const height = Math.round(own.height * ratio);
        if (surface.width !== width) surface.width = width;
        if (surface.height !== height) surface.height = height;
        gl.draw(
          pen,
          id,
          views[id],
          source[id],
          {
            x: (box.left - own.left) * ratio,
            y: (box.top - own.top) * ratio,
            w: box.width * ratio,
            h: box.height * ratio,
          },
          scroll,
        );
      };
      wake();
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const first = !seen && !draw;
        seen = entry.isIntersecting;
        if (seen && first) void load();
        else wake();
      },
      { rootMargin: '200px 0px' },
    );
    const resize = new ResizeObserver(() => {
      if (quiet) wake();
    });
    watch.observe(surface);
    resize.observe(surface);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      resize.disconnect();
    };
  }, [id]);

  const letters = (
    <img className="cl-code" src={`/site/cli/code-${id + 1}.webp`} alt="" />
  );
  return (
    <div className="cl-valley" data-view={id + 1} aria-hidden="true">
      <div className="cl-view">
        <img
          src={src(name, 1328)}
          srcSet={set(name)}
          sizes={SIZES}
          width={2656}
          height={1280}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          draggable={false}
        />
        {lit !== undefined && (
          <img
            className="cl-lit"
            data-on={lit}
            src={src(name + '-lit', 1328)}
            srcSet={set(name + '-lit')}
            sizes={SIZES}
            width={2656}
            height={1280}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        )}
        {plain ? letters : <noscript>{letters}</noscript>}
      </div>
      <canvas ref={canvas} />
    </div>
  );
}
