'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { CalendarDays, Check, PanelsTopLeft, Waves } from 'lucide-react';
import { spring, still } from '../../_site/matrix/spring';
import { ActHead } from '../../_site/matrix/title';
import { Handset } from './handset';
import { Bar, Clock, Tools } from './phone-ui';

// 位置按桌面宽度的百分比算。home 是存下来的工作现场，mess 是忙乱之后。
type Spot = { x: number; y: number };
const windows = [
  { id: 'poster', name: '放映单.pdf', w: 25, home: [6, 8], mess: [58, 27] },
  { id: 'list', name: '放映前的清单', w: 25, home: [34.5, 6], mess: [11, 24] },
  { id: 'day', name: '周六日程', w: 30, home: [64, 8], mess: [31, 14] },
  { id: 'tide', name: '潮汐笔记', w: 36, home: [34.5, 31], mess: [48, 3] },
] as const;
const spots = (key: 'home' | 'mess'): Spot[] =>
  windows.map((w) => ({ x: w[key][0], y: w[key][1] }));
// 手机上的视野：放大倍数，和画面左上角落在桌面的哪里。乱的时候看整屏，上下留黑边。
const views = {
  home: { z: 3.75, x: 33.4, y: 1 },
  mess: { z: 1, x: 0, y: -51 },
};
type View = (typeof views)['home'];

function Desktop({
  wallpaper,
  poster,
  order,
  onGrab,
  onNudge,
}: {
  wallpaper: ReactNode;
  poster: ReactNode;
  order: number[];
  onGrab?: (i: number, e: ReactPointerEvent<HTMLElement>) => void;
  onNudge?: (i: number, x: number, y: number) => void;
}) {
  return (
    <>
      {wallpaper}
      {windows.map((win, i) => (
        <div
          key={win.id}
          className="lk-win"
          data-id={win.id}
          style={{
            width: `${win.w}cqw`,
            left: `calc(var(--x${i}) * 1cqw)`,
            top: `calc(var(--y${i}) * 1cqw)`,
            zIndex: order.indexOf(i) + 1,
          }}
        >
          {onGrab ? (
            <button
              type="button"
              aria-label={`移动「${win.name}」窗口`}
              onPointerDown={(e) => onGrab(i, e)}
              onKeyDown={(e) => {
                const step = {
                  ArrowLeft: [-2, 0],
                  ArrowRight: [2, 0],
                  ArrowUp: [0, -2],
                  ArrowDown: [0, 2],
                }[e.key];
                if (!step) return;
                e.preventDefault();
                onNudge?.(i, step[0], step[1]);
              }}
            >
              <i />
              <i />
              <i />
              <span>{win.name}</span>
            </button>
          ) : (
            <div>
              <i />
              <i />
              <i />
              <span>{win.name}</span>
            </div>
          )}
          {win.id === 'poster' && (
            <div className="lk-win-poster">
              {poster}
              <strong>海边放映会</strong>
            </div>
          )}
          {win.id === 'list' && (
            <ul>
              {['投影对好焦', '音箱充满电', '坐垫搬上车'].map((t) => (
                <li key={t}>
                  <Check aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          )}
          {win.id === 'day' && (
            <dl>
              <CalendarDays aria-hidden="true" />
              <dt>18:00</dt>
              <dd>架幕布</dd>
              <dt>18:30</dt>
              <dd>开门入场</dd>
              <dt>19:00</dt>
              <dd>露天放映</dd>
              <dt>21:10</dt>
              <dd>末班车，北门</dd>
            </dl>
          )}
          {win.id === 'tide' && (
            <div className="lk-win-tide">
              <Waves aria-hidden="true" />
              <strong>18:52</strong>
              <svg viewBox="0 0 300 70" aria-hidden="true">
                <path d="M0 58C50 62 90 52 130 30S200 6 230 10s50 18 70 30V70H0Z" />
              </svg>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

/** 家里那台，夜里的样子。 */
function Evening({ poster }: { poster: ReactNode }) {
  return (
    <>
      <img
        src="/site/wall-dusk-1800.webp"
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div
        className="lk-win"
        style={{ width: '34cqw', left: '8cqw', top: '8cqw' }}
      >
        <div>
          <i />
          <i />
          <i />
          <span>相册</span>
        </div>
        <div className="lk-win-poster">{poster}</div>
      </div>
      <div
        className="lk-win"
        style={{ width: '27cqw', left: '56cqw', top: '14cqw' }}
      >
        <div>
          <i />
          <i />
          <i />
          <span>周末</span>
        </div>
        <ul>
          {['给绿萝换盆', '修好收音机', '早点睡'].map((t) => (
            <li key={t}>
              <Check aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

const sides = [
  ['work', '公司的 Mac'],
  ['home', '家里的 Mac'],
] as const;

/** 同一张桌子，推窗换成另一台 Mac。公司那台的窗口能拖乱，点一下存好的现场全部归位，手机的视野也一起回来。 */
export function Homes({
  wallpaper,
  small,
  poster,
}: {
  wallpaper: ReactNode;
  small: ReactNode;
  poster: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const mac = useRef<HTMLDivElement>(null);
  const now = useRef({ spots: spots('home'), view: views.home });
  const touched = useRef(false);
  const stops = useRef<(() => void)[]>([]);
  const [order, setOrder] = useState([0, 1, 2, 3]);
  const [tidy, setTidy] = useState(true);
  const [side, setSide] = useState<'work' | 'home'>('work');
  const pane = useRef({ p: 0.92, stop: () => {} });

  /** p 是窗框的位置，左边是公司，右边是家。 */
  function slide(p: number) {
    pane.current.p = p;
    root.current?.style.setProperty('--p', p.toFixed(4));
  }
  function choose(next: 'work' | 'home', velocity = 0) {
    setSide(next);
    pane.current.stop();
    pane.current.stop = spring(
      pane.current.p,
      next === 'work' ? 0.92 : 0.022,
      slide,
      { stiffness: 58, damping: 12.5, velocity, rest: 0.0008 },
    );
  }
  function push(e: ReactPointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0 || !root.current) return;
    // 不拦住的话，浏览器会当成在拖图片，手一动就断。
    e.preventDefault();
    touched.current = true;
    pane.current.stop();
    const width = root.current.clientWidth;
    const from = pane.current.p;
    const x = e.clientX;
    const off = new AbortController();
    const { signal } = off;
    let [last, at, v] = [x, e.timeStamp, 0];
    addEventListener(
      'pointermove',
      (m) => {
        v =
          0.6 * v + (0.4 * (m.clientX - last)) / Math.max(1, m.timeStamp - at);
        [last, at] = [m.clientX, m.timeStamp];
        slide(Math.max(0.04, Math.min(0.96, from + (m.clientX - x) / width)));
      },
      { signal },
    );
    const up = (u: PointerEvent) => {
      off.abort();
      const speed = u.timeStamp - at > 80 ? 0 : (v * 1000) / width;
      choose(pane.current.p + speed * 0.22 > 0.5 ? 'work' : 'home', speed);
    };
    addEventListener('pointerup', up, { signal });
    addEventListener('pointercancel', up, { signal });
    stops.current.push(() => off.abort());
  }

  const initial = Object.fromEntries([
    ...spots('home').flatMap((s, i) => [
      [`--x${i}`, s.x],
      [`--y${i}`, s.y],
    ]),
    ['--vz', views.home.z],
    ['--vx', views.home.x],
    ['--vy', views.home.y],
    ['--p', 0.92],
  ]) as React.CSSProperties;

  function put(i: number, s: Spot) {
    now.current.spots[i] = s;
    root.current?.style.setProperty(`--x${i}`, s.x.toFixed(3));
    root.current?.style.setProperty(`--y${i}`, s.y.toFixed(3));
  }
  function look(v: View) {
    now.current.view = v;
    const style = root.current?.style;
    style?.setProperty('--vz', v.z.toFixed(4));
    style?.setProperty('--vx', v.x.toFixed(3));
    style?.setProperty('--vy', v.y.toFixed(3));
  }
  function halt() {
    stops.current.forEach((stop) => stop());
    stops.current = [];
  }
  function restore() {
    halt();
    const home = spots('home');
    // 离得远的先动，几扇窗错开一点落定。
    windows.forEach((_, i) => {
      const from = { ...now.current.spots[i] };
      const timer = window.setTimeout(
        () => {
          stops.current.push(
            spring(
              0,
              1,
              (t) =>
                put(i, {
                  x: from.x + (home[i].x - from.x) * t,
                  y: from.y + (home[i].y - from.y) * t,
                }),
              { stiffness: 120, damping: 15.5, rest: 0.001 },
            ),
          );
        },
        still() ? 0 : i * 70,
      );
      stops.current.push(() => clearTimeout(timer));
    });
    const v = now.current.view;
    stops.current.push(
      spring(
        0,
        1,
        (t) =>
          look({
            z: v.z + (views.home.z - v.z) * t,
            x: v.x + (views.home.x - v.x) * t,
            y: v.y + (views.home.y - v.y) * t,
          }),
        { stiffness: 80, damping: 17, rest: 0.001 },
      ),
    );
    setOrder([0, 1, 2, 3]);
    setTidy(true);
  }
  function grab(i: number, e: ReactPointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0 || !mac.current) return;
    e.preventDefault();
    touched.current = true;
    halt();
    const width = mac.current.clientWidth / 100;
    const ratio = mac.current.clientHeight / width;
    const from = { ...now.current.spots[i] };
    const [x, y] = [e.clientX, e.clientY];
    const off = new AbortController();
    const { signal } = off;
    setOrder([...order.filter((k) => k !== i), i]);
    setTidy(false);
    const move = (m: PointerEvent) =>
      put(i, {
        x: Math.max(
          -windows[i].w / 2,
          Math.min(100 - windows[i].w / 2, from.x + (m.clientX - x) / width),
        ),
        y: Math.max(0, Math.min(ratio - 5, from.y + (m.clientY - y) / width)),
      });
    addEventListener('pointermove', move, { signal });
    addEventListener('pointerup', () => off.abort(), { signal });
    addEventListener('pointercancel', () => off.abort(), { signal });
    stops.current.push(() => off.abort());
  }
  function nudge(i: number, x: number, y: number) {
    touched.current = true;
    const s = now.current.spots[i];
    put(i, { x: s.x + x, y: Math.max(0, s.y + y) });
    setTidy(false);
  }

  const mess = useEffectEvent(() => {
    if (touched.current || still()) return;
    spots('mess').forEach((s, i) => put(i, s));
    look(views.mess);
    setOrder([2, 0, 3, 1]);
    setTidy(false);
  });
  const demo = useEffectEvent(() => {
    if (!touched.current && !still()) restore();
  });
  useEffect(() => {
    const start = window.setTimeout(() => mess());
    let timer = 0;
    const pending = stops;
    const glass = pane;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        timer = window.setTimeout(() => demo(), 1500);
      },
      { threshold: 0.6 },
    );
    if (mac.current) seen.observe(mac.current);
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
      seen.disconnect();
      pending.current.forEach((stop) => stop());
      glass.current.stop();
    };
  }, []);

  return (
    <section
      className="lk-homes"
      ref={root}
      style={initial}
      data-tidy={tidy}
      data-side={side}
    >
      <div className="lk-homes-world">
        <div className="lk-home" data-h="work">
          <img
            src="/site/link/studio-2400.webp"
            alt=""
            width={2400}
            height={1500}
            loading="lazy"
            decoding="async"
          />
          <div className="lk-desktop" ref={mac} inert={side === 'home'}>
            <Desktop
              wallpaper={wallpaper}
              poster={poster}
              order={order}
              onGrab={grab}
              onNudge={nudge}
            />
            <div className="lk-reach" aria-hidden="true" />
          </div>
        </div>
        <div className="lk-home" data-h="home" aria-hidden={side === 'work'}>
          <img
            src="/site/link/home-2400.webp"
            alt=""
            width={2400}
            height={1500}
            loading="lazy"
            decoding="async"
          />
          <div className="lk-desktop">
            <Evening poster={poster} />
          </div>
        </div>
      </div>
      <div className="lk-pane" onPointerDown={push}>
        <i aria-hidden="true" />
      </div>
      <Handset className="lk-peek">
        <Clock at={side === 'work' ? '9:41' : '21:20'} near={false} />
        <Bar
          path="far"
          mac={side === 'work' ? '公司的 Mac' : '家里的 Mac'}
          window={side === 'work' ? '备忘录' : '相册'}
          speed="1.2 MB/s"
          action="只看窗口"
        />
        <div className="lk-peek-view" aria-hidden="true">
          <div className="lk-desktop">
            {side === 'work' ? (
              <Desktop wallpaper={small} poster={poster} order={order} />
            ) : (
              <Evening poster={poster} />
            )}
          </div>
        </div>
        <Tools />
      </Handset>
      <div className="m-wrap">
        <ActHead
          title="公司一台，家里一台。"
          rest="推哪扇窗，就回到哪张桌子。"
        />
      </div>
      <div className="lk-homes-foot">
        <fieldset aria-label="连接哪一台">
          {sides.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={side === id}
              onClick={() => {
                touched.current = true;
                choose(id);
              }}
            >
              {name}
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className="lk-restore"
          disabled={side === 'home'}
          onClick={() => {
            touched.current = true;
            restore();
          }}
        >
          <PanelsTopLeft aria-hidden="true" />
          恢复「夏日放映」
        </button>
      </div>
      <output className="sr-only">
        {side === 'home'
          ? '正在看家里的 Mac'
          : tidy
            ? '工作现场「夏日放映」已恢复'
            : '窗口位置已改变'}
      </output>
      <span className="mx-sample">示意</span>
    </section>
  );
}
