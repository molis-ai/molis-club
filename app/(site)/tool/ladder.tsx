'use client';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { toolBar, toolMark, toolReach } from '../../../content/site/tool';
import type { Box, Easel } from './easel';
import {
  advance,
  enough,
  jump,
  setCorners,
  spring,
  useReducedMotion,
} from './frame';
import { Glyph, type GlyphName } from './glyph';
import { Letter } from './letter';
import { Painting } from './painting';
import { rangeOf } from './reach';
import { sentenceAt, wordAt } from './sense';

// 第二幕：它认得出你指的是什么。
// 去掉 sticky 滚屏劫持：单屏高度，进视口自动依次推进 5 级范围（1 个词 → 整张桌面），
// 同时允许访客随时轻点 5 级范围档位停驻对比。

type Act = Extract<
  GlyphName,
  | 'translate'
  | 'explain'
  | 'tally'
  | 'decide'
  | 'reply'
  | 'table'
  | 'convert'
  | 'crop'
>;

const rungActs: readonly (readonly Act[])[] = [
  ['explain', 'tally'],
  ['translate', 'tally'],
  ['decide', 'translate'],
  ['reply', 'table'],
  ['convert', 'crop'],
];

const LAST = toolReach.rungs.length - 1;
const DWELL_MS = [1450, 1450, 1500, 1600, 2300] as const;
const DESKTOP_ZOOM = [1.26, 1.18, 1.1, 1, 1] as const;
const MOBILE_ZOOM = [1.1, 1.05, 1.02, 1, 1] as const;

export function Ladder() {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const easelRef = useRef<Easel | null>(null);
  const levelRef = useRef(1);
  const pokeRef = useRef<() => void>(() => {});

  const [level, setLevel] = useState(1);
  const [inView, setInView] = useState(false);
  const [auto, setAuto] = useState(true);
  const reduced = useReducedMotion();

  // 进视口触发自动推进，滑出视口暂停节省开销
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const watch = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? false),
      { threshold: enough(stage, 0.45) },
    );
    watch.observe(stage);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !auto || reduced) return;
    const delay = DWELL_MS[level] ?? 1500;
    const timer = window.setTimeout(() => {
      setLevel((prev) => (prev + 1) % (LAST + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [inView, auto, reduced, level]);

  // 同步当前档位给渲染循环与画架局部细化
  useEffect(() => {
    levelRef.current = level;
    const stage = stageRef.current;
    const easel = easelRef.current;
    if (stage && easel) {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (level === LAST) {
        easel.area([-30, -30, W + 30, H + 30]);
      } else if (level === 3) {
        const win = worldRef.current?.querySelector<HTMLElement>('[data-letter]');
        if (win) {
          const l = win.offsetLeft;
          const t = win.offsetTop;
          easel.area([
            l - 50,
            t - 40,
            l + win.offsetWidth + 50,
            t + win.offsetHeight + 40,
          ]);
        }
      } else {
        easel.area(null);
      }
    }
    pokeRef.current();
  }, [level]);

  // 取景框弹簧、镜头微缩放与动作条定位
  useEffect(() => {
    const stage = stageRef.current;
    const world = worldRef.current;
    const frame = frameRef.current;
    const stack = stackRef.current;
    if (!stage || !world || !frame || !stack) return;
    const win = world.querySelector<HTMLElement>('[data-letter]');
    if (!win) return;

    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const first = [
      ...win.querySelectorAll<HTMLElement>('.tl-mail-in > p'),
    ].find((p) => p.textContent?.includes('seedlings'));
    const anchor = first?.firstChild;
    if (!first || !(anchor instanceof Text)) return;
    const offset = anchor.data.indexOf('seedlings') + 2;

    const range = (at: number) => {
      if (at === 0) return rangeOf(anchor, wordAt(anchor.data, offset)!);
      if (at === 1) return rangeOf(anchor, sentenceAt(anchor.data, offset)!);
      return rangeOf(anchor, { start: 0, end: anchor.length });
    };

    const s = spring([0, 0, 0, 0]);
    const bar = spring([0, 0]);
    const zoomSpring = spring([1]);
    let zoom = 1;
    let shown = false;
    let raf = 0;
    let last = 0;

    const size = {
      W: 0,
      H: 0,
      fx: 0,
      fy: 0,
      rungs: [] as Box[],
      bar: [0, 0],
    };

    const measure = () => {
      const base = stage.getBoundingClientRect();
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const fx = W < 744 ? win.offsetLeft + win.offsetWidth * 0.46 : W;
      const fy = win.offsetTop + first.offsetTop + first.offsetHeight / 2;
      const x = (v: number) => fx + (v - base.left - fx) / zoom;
      const y = (v: number) => fy + (v - base.top - fy) / zoom;
      const rungs = [
        [3, 1],
        [5, 2],
        [9, 7],
        [10, 10],
      ].map(([dx, dy], at): Box => {
        const r = (at === 3 ? win : range(at)).getBoundingClientRect();
        return [
          x(r.left) - dx!,
          y(r.top) - dy!,
          x(r.right) + dx!,
          y(r.bottom) + dy!,
        ];
      });
      Object.assign(size, { W, H, fx, fy, rungs });
      world.style.transformOrigin = `${fx}px ${fy}px`;
    };

    const tick = (time: number) => {
      raf = 0;
      const dt = last ? time - last : 16;
      last = time;
      const now = levelRef.current;
      const { W, H, fx, fy, rungs } = size;
      if (!W || !H || !rungs.length) return;

      const targetZoom = calm
        ? 1
        : (W < 744 ? MOBILE_ZOOM[now] : DESKTOP_ZOOM[now]) ?? 1;
      if (!shown || calm) jump(zoomSpring, [targetZoom]);
      else zoomSpring.to = [targetZoom];
      let moving = advance(zoomSpring, dt, 0.11, 0.72);
      const nextZoom = zoomSpring.now[0]!;
      if (Math.abs(nextZoom - zoom) > 0.0005) {
        zoom = nextZoom;
        world.style.transform = zoom > 1.001 ? `scale(${zoom})` : 'none';
      }

      const X = (v: number) => fx + (v - fx) * zoom;
      const Y = (v: number) => fy + (v - fy) * zoom;
      const pad = W < 744 ? 10 : 14;
      const to: Box =
        now === LAST
          ? [
              fx + (pad - fx) / zoom,
              fy + (pad - fy) / zoom,
              fx + (W - pad - fx) / zoom,
              fy + (H - pad - fy) / zoom,
            ]
          : rungs[now]!;

      if (!shown || calm) jump(s, to);
      else s.to = [...to];
      moving = advance(s, dt, 0.14, 0.7) || moving;

      setCorners(frame, [
        Math.max(6, X(s.now[0]!)),
        Math.max(6, Y(s.now[1]!)),
        Math.min(W - 6, X(s.now[2]!)),
        Math.min(H - 6, Y(s.now[3]!)),
      ]);

      const [bw, bh] = size.bar as [number, number];
      const foot = Y(to[3]);
      const low = now >= 3 ? Math.min(foot, H) - bh - 18 : foot + 12;
      const bx = Math.max(
        14,
        Math.min(
          now === LAST ? 26 : X(to[0]) + (now === 3 ? 18 : 0),
          W - bw - 14,
        ),
      );
      const by = Math.max(14, Math.min(low, H - bh - 14));
      if (!shown || calm) jump(bar, [bx, by]);
      else bar.to = [bx, by];
      moving = advance(bar, dt, 0.18, 0.68) || moving;
      stack.style.transform = `translate(${bar.now[0]}px, ${bar.now[1]}px)`;

      if (!shown) {
        shown = true;
        stage.setAttribute('data-shown', '');
      }
      if (moving) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    pokeRef.current = wake;

    const fit = new ResizeObserver(() => {
      size.bar = [stack.offsetWidth, stack.offsetHeight];
      measure();
      wake();
    });
    fit.observe(stage);
    fit.observe(stack);

    measure();
    wake();
    void document.fonts.ready.then(() => {
      measure();
      wake();
    });

    return () => {
      cancelAnimationFrame(raf);
      fit.disconnect();
    };
  }, []);

  const onReady = useCallback((made: Easel | null) => {
    easelRef.current = made;
    const stage = stageRef.current;
    if (made && stage && levelRef.current === LAST) {
      made.area([-30, -30, stage.clientWidth + 30, stage.clientHeight + 30]);
    }
    pokeRef.current();
  }, []);

  const pick = (i: number) => {
    setAuto(false);
    setLevel(i);
  };

  return (
    <section className="tl-act tl-ladder" aria-labelledby="tl-ladder">
      <div className="tl-in">
        <div className="tl-head">
          <h2 id="tl-ladder">
            {toolReach.title}
            <span>{toolReach.more}</span>
          </h2>
          <fieldset className="tl-rungs" aria-label={toolReach.range}>
            {toolReach.rungs.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={i === level}
                data-auto={
                  inView && auto && !reduced && i === level ? '' : undefined
                }
                style={
                  i === level
                    ? ({ '--dwell': `${DWELL_MS[i]}ms` } as CSSProperties)
                    : undefined
                }
                onClick={() => pick(i)}
              >
                {name}
              </button>
            ))}
          </fieldset>
        </div>
        <section
          ref={stageRef}
          className="tl-stage"
          data-level={level}
          aria-label={toolReach.label}
        >
          <div className="tl-clip">
            <div ref={worldRef} className="tl-world">
              <Painting name="desk" onReady={onReady} />
              <Letter />
            </div>
          </div>
          <div ref={frameRef} className="tl-frame" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div ref={stackRef} className="tl-stack">
            <div className="tl-bar" aria-live="polite">
              <span className="tl-chip">
                <Glyph name="frame" />
                <span key={level}>{toolReach.rungs[level]}</span>
              </span>
              <span className="tl-acts" key={level}>
                {rungActs[level]!.map((name, i) => (
                  <span
                    key={name}
                    className="tl-act-item"
                    data-rec={i === 0 || undefined}
                  >
                    <Glyph name={name} />
                    {toolBar.actions[name]}
                  </span>
                ))}
              </span>
            </div>
          </div>
          <span className="tl-note">{toolMark.sketch}</span>
        </section>
      </div>
    </section>
  );
}
