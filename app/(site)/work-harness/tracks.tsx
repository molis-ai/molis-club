'use client';

import { Lock } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  tracks,
  type TrackView,
} from '../../../content/site/work-harness-tracks';
import { useReducedMotion } from '../../_site/motion';
import { FigCap, FigNo, Photo, Seg } from './parts';

// 图 4：两张账页被一条写着「总分」的腰封捆在一起。腰封盖住的正好是两张纸的抬头和声明。
// 画面只由一个进度决定：--tk-t，0 是合成一张，1 是分开看，0.5 是腰封撕到一半。
// 开关和拖拽都只是在改这个数；位移、转角、腰封的去向全部写在 tracks.css 里。
// 没有 JavaScript 时样式里的默认值就是 1（分开看）；减少动态时直接跳到两端，不经过中间。

const DRAG_SPAN = 150; // 拖多远算从一端到另一端（像素）
const ease = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** 逐帧把一个数从 from 带到 to；返回取消函数。 */
function tween(
  from: number,
  to: number,
  duration: number,
  onFrame: (value: number) => void,
  onDone: () => void,
) {
  let frame = 0;
  const begin = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - begin) / duration);
    onFrame(from + (to - from) * ease(k));
    if (k < 1) frame = requestAnimationFrame(step);
    else onDone();
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

function Band({ side }: { side: 'a' | 'b' }) {
  const [glyph, caps] = tracks[side].band;
  // 两半的锯齿是同一条折线：A 的右缘、B 的左缘。并在一起时严丝合缝。
  const teeth = Array.from({ length: 12 }, (_, i) => [i % 2 ? 0 : 10, i * 12]);
  const edge =
    side === 'a'
      ? `M0 0H${409 + teeth[0][0]}${teeth
          .slice(1)
          .map(([x, y]) => `L${409 + x} ${y}`)
          .join('')}H0Z`
      : `M${teeth[0][0]} 0H419V132H${teeth[11][0]}${teeth
          .slice(0, 11)
          .reverse()
          .map(([x, y]) => `L${x} ${y}`)
          .join('')}Z`;
  const tear = teeth
    .map(([x, y], i) => `${i ? 'L' : 'M'}${(side === 'a' ? 409 : 0) + x} ${y}`)
    .join('');
  return (
    <div className="m-wh-tk-band" data-side={side}>
      <div className="m-wh-tk-band-in">
        <svg viewBox="0 0 419 132" preserveAspectRatio="none">
          <path d={edge} fill="#1e1d1b" />
          <path
            d={side === 'a' ? 'M12 7H398M12 125H398' : 'M21 7H407M21 125H407'}
            stroke="#fbfaf7"
            strokeOpacity=".2"
            strokeWidth=".8"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={tear}
            fill="none"
            stroke="#fbfaf7"
            strokeOpacity=".26"
            strokeWidth=".8"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <b>{glyph}</b>
        <small lang="en">{caps}</small>
      </div>
      <i />
    </div>
  );
}

function Blank() {
  return (
    <>
      <i className="m-wh-hatch" />
      <span className="sr-only">{tracks.blank}</span>
    </>
  );
}

function Sheet({
  side,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  sheetRef,
}: {
  side: 'a' | 'b';
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  sheetRef?: RefObject<HTMLDivElement | null>;
}) {
  const sheet = tracks[side];
  return (
    <div
      className="m-wh-tk-sheet"
      data-side={side}
      ref={sheetRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="m-wh-tk-page">
        <h3 lang="en">{sheet.name}</h3>
        <p className="m-wh-tk-sub">{sheet.sub}</p>
        <span className="m-wh-tk-slot m-wh-hatch">{tracks.slot}</span>
        <p className="m-wh-tk-decl">
          <em>{sheet.declare}</em>
          {sheet.chips.map((chip) => (
            <span key={chip}>
              {side === 'b' ? (
                <Lock size={11} strokeWidth={1.9} aria-hidden="true" />
              ) : null}
              {chip}
            </span>
          ))}
        </p>
        <div className="m-wh-tk-table">
          <table>
            <caption className="sr-only">
              {sheet.name} · {sheet.sub}（{tracks.sheetLabel}）
            </caption>
            <thead>
              <tr>
                <th scope="col">{sheet.head}</th>
                {tracks.columns.map((column) => (
                  <th scope="col" key={column}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {side === 'a'
                ? Array.from({ length: tracks.a.rows }, (_, row) => (
                    <tr key={row}>
                      <th scope="row">
                        <span aria-hidden="true">—</span>
                        <small>
                          {tracks.a.fill[0]} <u />　{tracks.a.fill[1]} <u />{' '}
                          {tracks.a.fill[2]}
                        </small>
                      </th>
                      {tracks.columns.map((column) => (
                        <td key={column}>
                          <Blank />
                        </td>
                      ))}
                    </tr>
                  ))
                : tracks.b.rows.map((name) => (
                    <tr key={name}>
                      <th scope="row">{name}</th>
                      {tracks.columns.map((column) => (
                        <td key={column}>
                          <Blank />
                        </td>
                      ))}
                    </tr>
                  ))}
              {side === 'b' ? (
                <tr className="m-wh-tk-open">
                  <th scope="row">
                    {tracks.b.open[0]}
                    <small>{tracks.b.open[1]}</small>
                  </th>
                  {tracks.columns.map((column) => (
                    <td key={column}>
                      <i />
                      <span className="sr-only">{tracks.b.open[1]}</span>
                    </td>
                  ))}
                </tr>
              ) : null}
            </tbody>
          </table>
          <span className="m-wh-tk-strike" aria-hidden="true" />
          {side === 'a' ? (
            <span className="m-wh-tk-gone" aria-hidden="true">
              {tracks.gone[0]}
            </span>
          ) : null}
        </div>
        <div className="m-wh-tk-boxes">
          {sheet.boxes.map((box) => (
            <div className="m-wh-tk-box" key={box}>
              <b>{box}</b>
              <Blank />
              <Blank />
            </div>
          ))}
          <span className="m-wh-tk-strike" aria-hidden="true" />
          {side === 'a' ? (
            <span className="m-wh-tk-gone" aria-hidden="true">
              {tracks.gone[1]}
            </span>
          ) : null}
        </div>
        <p className="m-wh-tk-foot">
          <span>{tracks.foot[0]}</span>
          <span>{tracks.foot[1]}</span>
        </p>
      </div>
    </div>
  );
}

export function Tracks() {
  const title = useId();
  const root = useRef<HTMLElement>(null);
  const sheetA = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const still = useRef(reduced);
  const progress = useRef(1);
  const stop = useRef<() => void>(() => {});
  const settle = useRef(0);
  const drag = useRef<{
    id: number;
    from: number;
    start: number;
    sign: number;
    moved: boolean;
  } | null>(null);
  const [view, setView] = useState<TrackView>('split');
  const [struck, setStruck] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    still.current = reduced;
  }, [reduced]);

  const paint = useCallback((value: number) => {
    progress.current = value;
    root.current?.style.setProperty('--tk-t', value.toFixed(4));
  }, []);

  const halt = useCallback(() => {
    stop.current();
    window.clearTimeout(settle.current);
  }, []);

  const glide = useCallback(
    (to: number) => {
      halt();
      const from = progress.current;
      if (to !== 0) setStruck(false);
      // 合成一张之后稍等一下，那几处「没有了」的地方才被划掉
      const land = () => {
        if (to !== 0) return;
        settle.current = window.setTimeout(
          () => setStruck(true),
          still.current ? 0 : 200,
        );
      };
      if (still.current || from === to) {
        paint(to);
        land();
        return;
      }
      stop.current = tween(
        from,
        to,
        Math.max(260, 800 * Math.abs(to - from)),
        paint,
        land,
      );
    },
    [halt, paint],
  );

  const choose = useCallback(
    (next: TrackView) => {
      setView(next);
      glide(next === 'split' ? 1 : 0);
    },
    [glide],
  );

  useEffect(() => halt, [halt]);

  // 窄屏上两张纸叠成一摞：要知道上面那张有多高，才能把下面那张整张收到它底下
  useEffect(() => {
    const node = sheetA.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      root.current?.style.setProperty('--tk-h', `${node.offsetHeight}px`);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 按住任意一张纸往外拖：纸跟手，腰封跟着裂开；松手回到较近的一端。窄屏上下叠放时不接管触摸，留给原生滚动。
  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || still.current) return;
      if (matchMedia('(max-width: 780px)').matches) return;
      drag.current = {
        id: event.pointerId,
        from: progress.current,
        start: event.clientX,
        sign: event.currentTarget.dataset.side === 'a' ? -1 : 1,
        moved: false,
      };
    },
    [],
  );
  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const state = drag.current;
      if (!state || state.id !== event.pointerId) return;
      const delta = (event.clientX - state.start) * state.sign;
      if (!state.moved) {
        if (Math.abs(delta) < 5) return;
        state.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        halt();
        setStruck(false);
        setDragging(true);
      }
      const next = clamp(state.from + delta / DRAG_SPAN);
      paint(next);
      setView(next >= 0.5 ? 'split' : 'merged');
    },
    [halt, paint],
  );
  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const state = drag.current;
      if (!state || state.id !== event.pointerId) return;
      drag.current = null;
      if (!state.moved) return;
      setDragging(false);
      choose(progress.current >= 0.5 ? 'split' : 'merged');
    },
    [choose],
  );
  const sheetProps = { onPointerDown, onPointerMove, onPointerUp };

  const merged = view === 'merged';
  return (
    <section
      className="m-wh-screen m-wh-wrap m-wh-tracks"
      id="wh-fig4"
      aria-labelledby={title}
      ref={root}
      data-view={view}
      data-struck={struck || undefined}
      data-drag={dragging || undefined}
    >
      <div className="m-wh-tk-col">
        <div className="m-wh-tk-say">
          <FigNo no={4} />
          <h2 className="m-wh-h2" id={title}>
            {tracks.title.map((part) => (
              <span key={part}>{part}</span>
            ))}
          </h2>
          <p className="m-wh-lead">{tracks.lead}</p>
          <Seg
            label={tracks.switchLabel}
            name="wh-tracks-view"
            options={tracks.views}
            value={view}
            onChange={choose}
          />
        </div>
        <div className="m-wh-tk-list" aria-live="polite" aria-atomic="true">
          <h3>
            <span key={view} data-fresh>
              {merged ? tracks.lost : tracks.shown}
            </span>
          </h3>
          <ul>
            {tracks.items.map((item) => (
              <li key={item}>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p
            className="m-wh-tk-after"
            data-js
            aria-hidden={!merged || undefined}
          >
            {tracks.after}
          </p>
        </div>
      </div>

      <figure className="m-wh-tk-fig">
        <div className="m-wh-desk m-wh-tk-desk">
          <Photo
            name="ex-skylight"
            className="m-wh-light"
            sizes="(max-width: 1100px) 100vw, 64vw"
          />
          <div className="m-wh-tk-stage">
            <Sheet side="a" {...sheetProps} sheetRef={sheetA} />
            <Sheet side="b" {...sheetProps} />
            <div className="m-wh-tk-ghost" data-side="a" aria-hidden="true">
              <Band side="a" />
            </div>
            <div className="m-wh-tk-ghost" data-side="b" aria-hidden="true">
              <Band side="b" />
            </div>
          </div>
        </div>
        <figcaption>
          <FigCap no={4} note={tracks.note}>
            {tracks.caption}
          </FigCap>
        </figcaption>
      </figure>
    </section>
  );
}
