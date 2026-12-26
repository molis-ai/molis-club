'use client';

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { enterprise } from '../../../content/site/enterprise';
import type { PersonId } from '../../../content/site/enterprise-studio';
import { useOnScreen, useStill } from '../../_site/cue';
import type { Vars } from '../../_site/ui';
import { fly, tones, type Place, type Slip } from './flights';
import {
  cats,
  desksIn,
  project,
  screenMatrix,
  screenRatio,
  screensOf,
  views,
  type Shape,
  type V3,
  type ViewId,
} from './views';

// 一屏的底：退后看的一整间屋子。底图是画画程序画的（specs/enterprise-rebuild/painter/），没有用图像生成。
// 每块屏里有一个小工作台，斜着贴在屏上；人、猫、植物挡住的地方由画画程序输出的遮罩（*-screens.webp）裁掉。
// 桌面上窗口叠在画上；手机换一张取景更近的图，窗口排在画下面。

const dir = '/site/enterprise';

export function Paint({ view, eager }: { view: ViewId; eager?: boolean }) {
  const { wide, tall, alt } = views[view];
  return (
    <picture className="en-paint">
      <source
        media="(max-width: 700px)"
        srcSet={`${dir}/${view}-tall-1000.webp`}
        width={tall.w}
        height={tall.h}
      />
      <img
        src={`${dir}/${view}-1328.webp`}
        srcSet={`${dir}/${view}-1328.webp 1328w, ${dir}/${view}-${wide.w}.webp ${wide.w}w`}
        sizes={view === 'night' ? '100vw' : '(max-width: 1440px) 94vw, 1440px'}
        width={wide.w}
        height={wide.h}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
      />
    </picture>
  );
}

// ---------- 屏里的小工作台 ----------

type Kind = 'list' | 'chart' | 'pics' | 'doc' | 'table' | 'chat';
const kinds: Record<PersonId, Kind[]> = {
  me: ['list', 'chart', 'list'],
  lin: ['pics', 'doc'],
  zhou: ['list', 'table', 'chart'],
  su: ['chat', 'list'],
  chen: ['pics', 'doc'],
};
const mute = '#6f6557';
const swatches = [
  '#d98f6a',
  '#7fa3bd',
  '#86ac8f',
  '#dcc07a',
  '#b99bc4',
  '#c7765f',
];

type Bar = {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  opacity: number;
  /** 一直在动的：做到几成 */
  live?: { t: string; d: string };
};

/** 一块屏的界面，宽 100。数字都由种子算出来，服务端和浏览器画得一样 */
function sketch(person: PersonId, index: number): Bar[] {
  const tall = 100 * screenRatio(person, index);
  const tone = tones[person];
  let seed = 7 + desksIn.indexOf(person) * 31 + index * 101;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out: Bar[] = [];
  const bar = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    opacity: number,
    live = false,
  ) =>
    out.push({
      x,
      y,
      w,
      h,
      fill,
      opacity,
      live: live
        ? {
            t: `${(7 + rnd() * 8).toFixed(1)}s`,
            d: `-${(rnd() * 9).toFixed(1)}s`,
          }
        : undefined,
    });
  bar(0, 0, 100, 8.5, tone, 0.34);
  bar(4, 3, 16, 2.6, tone, 0.9);
  bar(0, 8.5, 15, tall - 8.5, tone, 0.13);
  for (let k = 0; k < 4; k += 1)
    bar(4, 14 + k * 7, 7, 2.4, tone, k === index ? 0.9 : 0.4);
  const top = 26;
  /** 一行：一个圆点、一句话 */
  const line = (y: number) => {
    bar(21, y + 0.6, 5, 5, tone, 0.75);
    bar(29, y + 0.4, 34 + rnd() * 18, 2.2, mute, 0.6);
  };
  const draw: Record<Kind, () => void> = {
    list: () => {
      for (let y = top; y < tall - 6; y += 9.6) {
        line(y);
        bar(29, y + 4.2, 58, 1.7, mute, 0.18);
        bar(29, y + 4.2, 58 * (0.4 + rnd() * 0.6), 1.7, tone, 0.85, true);
      }
    },
    chat: () => {
      for (let n = 0; top + n * 9.6 < tall - 6; n += 1)
        if (n % 2) bar(50, top + n * 9.6, 42, 6.4, tone, 0.3);
        else line(top + n * 9.6);
    },
    doc: () => {
      for (let n = 0; top + n * 6.2 < tall - 6; n += 1)
        bar(
          21,
          top + n * 6.2,
          n % 5 === 4 ? 34 : 60 + rnd() * 12,
          2.3,
          mute,
          0.5,
          n % 4 === 1,
        );
    },
    chart: () => {
      for (let n = 0; n < 7; n += 1) {
        const v = (tall - top - 8) * (0.25 + rnd() * 0.7);
        bar(
          22 + n * 10.6,
          tall - 6 - v,
          6.8,
          v,
          n === 5 ? tone : mute,
          n === 5 ? 0.85 : 0.34,
        );
      }
      bar(21, tall - 5, 74, 1.2, mute, 0.5);
    },
    table: () => {
      for (let y = top; y < tall - 5; y += 7)
        for (let x = 0; x < 4; x += 1)
          bar(
            21 + x * 19,
            y,
            16,
            4.6,
            x === 3 ? tone : mute,
            x === 3 ? 0.55 : x ? 0.2 : 0.3,
          );
    },
    pics: () => {
      const rows = Math.max(2, Math.round((tall - top) / 26));
      const step = (tall - top - 4) / rows;
      for (let n = 0; n < rows * 3; n += 1)
        bar(
          21 + (n % 3) * 25,
          top + Math.floor(n / 3) * step,
          22,
          step - 3,
          swatches[n % 6],
          0.7,
        );
    },
  };
  draw[kinds[person][index]]();
  return out;
}

const minis = desksIn.flatMap((person) =>
  Array.from({ length: screensOf(person) }, (_, index) => ({
    id: `en-${person}-${index}`,
    tall: 100 * screenRatio(person, index),
    bars: sketch(person, index),
  })),
);

/** 十二块屏的界面只画一遍，七个机位都引用它 */
export function ScreenDefs() {
  return (
    <svg className="en-defs" width="0" height="0" aria-hidden="true">
      <defs>
        {minis.map(({ id, tall, bars }) => (
          <g key={id} id={id}>
            <rect width="100" height={tall.toFixed(1)} fill="#fbf3e4" />
            {bars.map(({ x, y, w, h, fill, opacity, live }, index) => (
              <rect
                key={index}
                x={x.toFixed(1)}
                y={y.toFixed(1)}
                width={w.toFixed(1)}
                height={h.toFixed(1)}
                rx={Math.min(1.4, h / 2).toFixed(1)}
                fill={fill}
                fillOpacity={opacity}
                className={live ? 'en-live' : undefined}
                style={
                  live ? ({ '--t': live.t, '--d': live.d } as Vars) : undefined
                }
              />
            ))}
          </g>
        ))}
        <filter id="en-chalk" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".05 .07"
            numOctaves="2"
            seed="4"
          />
          <feDisplacementMap in="SourceGraphic" scale="4" />
        </filter>
      </defs>
    </svg>
  );
}

function Screens({ view, shape }: { view: ViewId; shape: Shape }) {
  const { w, h } = views[view][shape];
  const mask = `url(${dir}/${view}${shape === 'tall' ? '-tall' : ''}-screens.webp)`;
  return (
    <svg
      className="en-screens"
      data-shape={shape}
      viewBox={`0 0 ${w} ${h}`}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      aria-hidden="true"
    >
      {desksIn.flatMap((person) =>
        Array.from({ length: screensOf(person) }, (_, index) => {
          const id = `${person}-${index}`;
          return (
            <g
              key={id}
              data-scr={id}
              transform={`matrix(${screenMatrix(view, person, index, shape)})`}
            >
              <use href={`#en-${id}`} />
              <rect
                className="en-row"
                x="19"
                y="12"
                width="76"
                height="5.2"
                rx="1.4"
              />
              <rect
                className="en-row"
                x="19"
                y="18.6"
                width="76"
                height="5.2"
                rx="1.4"
              />
              <rect
                className="en-wash"
                width="100"
                height={(100 * screenRatio(person, index)).toFixed(1)}
              />
            </g>
          );
        }),
      )}
    </svg>
  );
}

// ---------- 落在画上的东西 ----------

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** 屋里一点对应的样式变量：横幅与竖版各一套百分比；keep 让名牌不出画 */
export function place(view: ViewId, point: V3, keep = 0): Vars {
  const wide = project(view, point, 'wide');
  const tall = project(view, point, 'tall');
  return {
    '--x': clamp(wide.x, keep, 100 - keep).toFixed(2),
    '--y': wide.y.toFixed(2),
    '--tx': clamp(tall.x, keep * 1.7, 100 - keep * 1.7).toFixed(2),
    '--ty': tall.y.toFixed(2),
  };
}

/** 画上的一只猫：摸一下会呼噜。只是个小彩蛋，不进键盘顺序也不影响内容 */
function Cat({ view, index }: { view: ViewId; index: number }) {
  const [purr, setPurr] = useState(0);
  useEffect(() => {
    if (!purr) return;
    const timer = window.setTimeout(() => setPurr(0), 1800);
    return () => window.clearTimeout(timer);
  }, [purr]);
  return (
    <button
      type="button"
      className="en-cat"
      style={place(view, cats[view][index])}
      tabIndex={-1}
      aria-label={enterprise.pet}
      onClick={() => setPurr(purr + 1)}
    >
      {purr ? <span key={purr}>{enterprise.purr}</span> : null}
    </button>
  );
}

// ---------- 一屏的状态 ----------

export type Stage = {
  ref: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLDivElement | null>;
  /** 露出来过 */
  seen: boolean;
  /** 正看得见，又没有要求减少动态：可以动 */
  live: boolean;
  /** 没人碰过，可以自己演 */
  idle: boolean;
  touch: () => void;
  /** 屋里递一样东西；减少动态时直接当作到了 */
  send: (
    from: Place,
    to: Place,
    slip?: Slip,
    signal?: AbortSignal,
  ) => Promise<void>;
};

/** 进入视口才开始；访客一碰就停止自己演。减少动态和没有 JS 时，页面停在落定的样子 */
export function useStage(view: ViewId, threshold = 0.35): Stage {
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const still = useStill();
  const here = useOnScreen(canvas, threshold);
  const [seen, setSeen] = useState(false);
  const [touched, setTouched] = useState(false);
  if (here && !seen) setSeen(true);
  return {
    ref,
    canvas,
    seen,
    live: here && !still,
    idle: here && !still && !touched,
    touch: () => setTouched(true),
    send: async (from, to, slip, signal) => {
      if (still || !ref.current) return;
      await fly(ref.current, view, from, to, slip, signal);
    },
  };
}

/** 没被点名的屏也在互相递东西：隔一会儿一张，轻一点，不写字 */
function useHum(
  view: ViewId,
  ref: RefObject<HTMLDivElement | null>,
  live: boolean,
  calm: boolean,
) {
  useEffect(() => {
    if (!live) return;
    const stop = new AbortController();
    let timer = 0;
    const all = desksIn.flatMap((person) =>
      Array.from(
        { length: screensOf(person) },
        (_, index) => `${person}-${index}` as Place,
      ),
    );
    const pick = () => all[Math.floor(Math.random() * all.length)] as string;
    const next = () => {
      timer = window.setTimeout(
        () => {
          const from = pick();
          let to = pick();
          while (to.split('-')[0] === from.split('-')[0]) to = pick();
          if (ref.current && !document.hidden)
            void fly(
              ref.current,
              view,
              from as Place,
              to as Place,
              {
                ms: 2200 + Math.random() * 900,
                lift: 0.7 + Math.random() * 0.5,
              },
              stop.signal,
            );
          next();
        },
        (calm ? 3000 : 1700) + Math.random() * 1100,
      );
    };
    next();
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, [view, ref, live, calm]);
}

export function Scene({
  view,
  stage: { ref, canvas, seen, live },
  eager,
  children,
  below,
  near,
}: {
  view: ViewId;
  stage: Stage;
  eager?: boolean;
  /** 落在画上的东西：名牌、桌子、便签 */
  children?: ReactNode;
  /** 窗口和卡片：桌面叠在画上，手机排在画下面 */
  below?: ReactNode;
  /** 正走近看一张桌子：完整工作台展开着 */
  near?: boolean;
}) {
  useHum(view, ref, live, view === 'night');
  return (
    <div
      className="en-set"
      data-view={view}
      data-seen={seen || undefined}
      data-near={near || undefined}
      ref={ref}
    >
      <div className="en-canvas" ref={canvas}>
        <Paint view={view} eager={eager} />
        <Screens view={view} shape="wide" />
        <Screens view={view} shape="tall" />
        <div className="en-on">
          {cats[view].map((_, index) => (
            <Cat key={index} view={view} index={index} />
          ))}
          {children}
        </div>
        <svg className="en-trails" aria-hidden="true">
          <g />
        </svg>
        <div className="en-air" aria-hidden="true" />
      </div>
      {below ? <div className="en-over">{below}</div> : null}
      <span className="en-note">{enterprise.note}</span>
    </div>
  );
}

/** 演一次：先回到开头，过一会儿再落定 */
export function useOnce(
  idle: boolean,
  rewind: () => void,
  settle: () => void,
  wait = 1500,
) {
  const played = useRef(false);
  const steps = useRef({ rewind, settle });
  useEffect(() => {
    steps.current = { rewind, settle };
  });
  useEffect(() => {
    if (!idle || played.current) return;
    steps.current.rewind();
    const timer = window.setTimeout(() => {
      played.current = true;
      steps.current.settle();
    }, wait);
    return () => window.clearTimeout(timer);
  }, [idle, wait]);
}
