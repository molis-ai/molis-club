'use client';

import { Eye, Lock, MousePointer2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { still } from '../../_site/matrix/spring';
import { clamp } from './coast';
import { Plate, Stage, useScene, Win } from './kit';
import { live, warm } from './motion';

const CODE = '6382';
const LONG = 30 * 60;
const SPOTS = [
  { x: 0.5, y: 0.5 },
  { x: 0.37, y: 0.49 },
  { x: 0.63, y: 0.52 },
] as const;

/** 四位数两边一样，这边点头，那边才看得见。能看，动不了；一键结束立刻失效。 */
export function Visit() {
  const root = useScene(host);
  return (
    <div className="co-visit" ref={root} data-visit="ask">
      <Stage mark="示意">
        <Plate name="shop-dusk" alt="傍晚的木工作坊，门口堆着木料" />
        <Win title="柜门改图" className="co-host" note={<em>你的 Mac</em>}>
          <Drawing>
            <span className="co-circle" aria-hidden="true">
              <i />
              <span>这两扇换玻璃</span>
            </span>
          </Drawing>
          <p className="co-watching" data-when="on">
            <Eye aria-hidden="true" />
            访客正在看
            <time data-left aria-hidden="true">
              30:00
            </time>
            <button type="button" data-do="end">
              结束访问
            </button>
          </p>
        </Win>
        <Win title="一次性访客链接" className="co-visitor">
          <Mirror />
        </Win>
        <section className="co-asking" aria-label="访客请求">
          <div data-when="ask">
            <strong>访客请求连接</strong>
            <p>
              <Eye aria-hidden="true" />
              <span>
                仅观看你的屏幕
                <small>30 分钟</small>
              </span>
            </p>
            <p className="co-code">
              核对码 <b data-code>{CODE}</b>
            </p>
            <div>
              <button type="button" data-do="no">
                拒绝
              </button>
              <button type="button" data-do="yes">
                允许观看
              </button>
            </div>
          </div>
          <div data-when="over">
            <strong data-over>本次访问已结束</strong>
            <p>
              <span>这条链接已经失效，再来要发新的。</span>
            </p>
            <div>
              <button type="button" data-do="new">
                创建链接
              </button>
            </div>
          </div>
        </section>
      </Stage>
    </div>
  );
}

/** 访客那边看见的，和你这边是同一张图。 */
function Mirror() {
  return (
    <div className="co-mirror" data-guest>
      <div className="co-fogged" aria-hidden="true">
        <Drawing />
      </div>
      <div className="co-clear">
        <Drawing>
          <span className="co-circle" data-echo aria-hidden="true">
            <i />
            <span>这两扇换玻璃</span>
          </span>
        </Drawing>
        <span className="co-only">
          <Eye aria-hidden="true" />
          仅观看
        </span>
        <output className="co-tapped" />
        <MousePointer2 className="co-guest-hand" aria-hidden="true" />
      </div>
      <p className="co-wait">
        <Lock aria-hidden="true" />
        <b data-code>{CODE}</b>
        <span data-wait>等对方点头</span>
      </p>
    </div>
  );
}

function Drawing({ children }: { children?: ReactNode }) {
  return (
    <div className="co-drawing">
      <svg viewBox="0 0 560 430" aria-hidden="true">
        <g
          fill="none"
          stroke="#4c5257"
          strokeWidth="1.7"
          strokeLinejoin="round"
        >
          <path d="M112 46h336v318H112zM112 62h336M280 62v302M112 364v20h22v-20M426 364v20h22v-20" />
          <path d="M128 80h136v268H128zM296 80h136v268H296z" />
          <path d="M150 102h92v224h-92zM318 102h92v224h-92z" />
          <path d="M252 206v26M308 206v26" strokeWidth="3" />
        </g>
        <g fill="none" stroke="#b3532c" strokeWidth="1.1">
          <path d="M112 24v14M448 24v14M112 31h336M86 46h14M86 364h14M93 46v318" />
        </g>
        <g fill="#8a4a2b" fontSize="13">
          <text x="262" y="24">
            840
          </text>
          <text x="58" y="210">
            800
          </text>
        </g>
      </svg>
      {children}
    </div>
  );
}

function host(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const circle = act.need('.co-host .co-circle');
  const echo = act.need('[data-echo]');
  const guest = act.need('[data-guest]');
  const left = act.need('[data-left]');
  const over = act.need('[data-over]');
  const waitLabel = act.need('[data-wait]', guest);
  const go = Object.fromEntries(
    ['yes', 'no', 'end', 'new'].map((name) => [
      name,
      act.need<HTMLButtonElement>(`[data-do=${name}]`),
    ]),
  );
  let state: 'ask' | 'on' | 'over' = 'ask';
  let code = CODE;
  let time = LONG;
  let clear = 0;
  let markX: number = SPOTS[0].x;
  let markY: number = SPOTS[0].y;
  let spotIdx = 0;
  let visible = false;
  let demoTimer: ReturnType<typeof setTimeout> | undefined;

  function place() {
    const css = `left:${(markX * 100).toFixed(2)}%;top:${(markY * 100).toFixed(2)}%;transform:translate(-50%, -50%)`;
    circle.style.cssText = css;
    echo.style.cssText = css;
  }
  const moveX = act.follow(
    () => markX,
    (v) => {
      markX = v;
      place();
    },
    { stiffness: 52, damping: 14, rest: 0.0008 },
  );
  const moveY = act.follow(
    () => markY,
    (v) => {
      markY = v;
      place();
    },
    { stiffness: 52, damping: 14, rest: 0.0008 },
  );

  function stopDemo() {
    clearTimeout(demoTimer);
    demoTimer = undefined;
    moveX.stop();
    moveY.stop();
  }
  // 放行后，主屏批注圈温和自动轻移，让右侧访客同步跟着动。
  function scheduleDemo(delay: number) {
    clearTimeout(demoTimer);
    if (still() || !visible || state !== 'on') return;
    demoTimer = setTimeout(() => {
      if (!visible || state !== 'on') return;
      spotIdx = (spotIdx + 1) % SPOTS.length;
      moveX.to(SPOTS[spotIdx].x);
      moveY.to(SPOTS[spotIdx].y);
      scheduleDemo(2600);
    }, delay);
  }

  function show() {
    root.dataset.visit = state;
    guest.dataset.visit = state;
    guest.style.setProperty('--clear', clear.toFixed(3));
    waitLabel.textContent =
      state === 'over' ? (over.textContent ?? '本次访问已结束') : '等对方点头';
    act.all('[data-code]').forEach((el) => (el.textContent = code));
    place();
  }
  const wipe = act.follow(
    () => clear,
    (v) => {
      clear = v;
      guest.style.setProperty('--clear', v.toFixed(3));
    },
    { stiffness: 34, damping: 11, rest: 0.002 },
  );
  function tell() {
    left.textContent = `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`;
  }
  function turn(next: typeof state, why = '本次访问已结束') {
    state = next;
    over.textContent = why;
    wipe.to(next === 'on' ? 1 : 0);
    if (next === 'on') {
      time = LONG;
      tell();
      spotIdx = 0;
      markX = SPOTS[0].x;
      markY = SPOTS[0].y;
      scheduleDemo(1100);
    } else {
      stopDemo();
    }
    show();
  }
  act.click(go.yes, () => turn('on'));
  act.click(go.no, () => turn('over', '对方没有同意'));
  act.click(go.end, () => turn('over'));
  act.click(go.new, () => {
    code = String(1000 + Math.floor(Math.random() * 9000));
    turn('ask');
  });
  const ticking = setInterval(() => {
    if (state !== 'on' || document.hidden) return;
    time--;
    tell();
    if (time <= 0) turn('over');
  }, 1000);
  act.end(() => {
    clearInterval(ticking);
    stopDemo();
  });

  act.watch((active) => {
    visible = active;
    if (active && state === 'on') scheduleDemo(1000);
    else stopDemo();
  }, 0.25);

  /** 访客怎么点都没用，当场提示「只能看，点了没有反应」。 */
  const pane = act.need('.co-clear', guest);
  const hand = act.need('.co-guest-hand', guest);
  const told = act.need('.co-tapped', guest);
  let tipTimer: ReturnType<typeof setTimeout> | undefined;
  const pointOf = (e: PointerEvent) => {
    const box = pane.getBoundingClientRect();
    return [
      ((e.clientX - box.left) / box.width) * 100,
      ((e.clientY - box.top) / box.height) * 100,
    ];
  };
  pane.addEventListener(
    'pointermove',
    (e) => {
      const [x, y] = pointOf(e);
      hand.style.left = `${x}%`;
      hand.style.top = `${y}%`;
      hand.dataset.on = '';
    },
    { signal: act.signal },
  );
  pane.addEventListener('pointerleave', () => delete hand.dataset.on, {
    signal: act.signal,
  });
  pane.addEventListener(
    'pointerdown',
    (e) => {
      if (state !== 'on') return;
      const [x, y] = pointOf(e);
      told.textContent = '只能看，点了没有反应';
      told.style.left = `${clamp(x, 22, 78)}%`;
      told.style.top = `${clamp(y, 12, 86)}%`;
      told.dataset.on = '';
      if (!still())
        told.animate(
          [
            { opacity: 0, scale: 0.9 },
            { opacity: 1, scale: 1 },
          ],
          160,
        );
      clearTimeout(tipTimer);
      tipTimer = act.later(() => delete told.dataset.on, 1400);
    },
    { signal: act.signal },
  );

  act.stage(stage, () => {});
  show();
  tell();
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
