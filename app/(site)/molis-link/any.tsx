'use client';

import {
  ArrowLeft,
  ArrowRight,
  Clipboard,
  Ellipsis,
  Folder,
  Lock,
  Maximize,
  Power,
  RotateCw,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { clamp, mix, smooth } from './coast';
import { Control, Plate, Stage, Under, useScene, Win } from './kit';
import { live, warm } from './motion';

const names = ['手机', 'iPad', '另一台电脑'];
const says = [
  '一扇窗铺满手机，字按屏幕重新排好。',
  '宽一点，一行能放下更多字。',
  '另一台电脑上，它是浏览器里的一页。',
];
const BASE = '风大，';
const TAIL = '带一条毯子。';
const FULL = BASE + TAIL;
/** 三种屏幕的宽、高、圆角、边框 */
type Size = readonly [number, number, number, number];
const WIDE: Size[] = [
  [272, 556, 40, 9],
  [752, 564, 26, 18],
  [900, 552, 13, 12],
];
const NARROW: Size[] = [
  [222, 454, 33, 8],
  [318, 424, 18, 12],
  [322, 300, 9, 7],
];

/** 进视口自动演示：写完这一行，手机平滑展开成 iPad，再展开成另一台电脑上的浏览器。 */
export function Any() {
  const root = useScene(play);
  const [w, h, r, b] = WIDE[0];
  return (
    <div className="co-any" ref={root}>
      <Stage mark="示意">
        <Plate name="any-day" alt="上午的海湾，对岸有座孤山" />
        <Win title="放映单" className="co-any-mac" note={<em>工作室 Mac</em>}>
          <Doc>
            <p className="co-line">
              <span data-mirror>{FULL}</span>
              <i data-caret />
            </p>
          </Doc>
        </Win>
        <div
          className="co-frame"
          data-size="0"
          style={
            {
              '--fw': `${w}px`,
              '--fh': `${h}px`,
              '--fr': `${r}px`,
              '--fb': `${b}px`,
              '--fp': 0,
            } as CSSProperties
          }
        >
          <div className="co-base" aria-hidden="true" />
          <div className="co-case" aria-hidden="true" />
          <div className="co-pane">
            <div className="co-unit">
              <Control
                link="near"
                quality="4K"
                clock="10:26"
                signal="Wi-Fi"
                app="放映单"
                scope="屏幕 1 · 只看窗口"
                focus="返回整屏"
              >
                <span />
              </Control>
            </div>
            <Browser />
            <div className="co-sheet">
              <header aria-hidden="true">
                <span>放映单</span>
              </header>
              <Doc>
                <p className="co-line">
                  <span data-typed>{FULL}</span>
                  <i data-caret />
                </p>
              </Doc>
            </div>
          </div>
        </div>
      </Stage>
      <Under label="用哪块屏幕" names={names} say={says[0]} />
    </div>
  );
}

function Doc({ children }: { children: ReactNode }) {
  return (
    <div className="co-doc">
      <strong>夏日放映</strong>
      <small>周六，西岸灯塔</small>
      <p>
        <b>18:30</b>开门，找个位置坐下
      </p>
      <p>
        <b>19:30</b>灯塔亮起来，正片开始
      </p>
      <p>
        <b>21:05</b>和导演聊一会儿，再收椅子
      </p>
      {children}
    </div>
  );
}

/** 电脑上的样子：浏览器一页，里面是 0.5.7 的电脑端工具栏和整张桌面。 */
function Browser() {
  return (
    <div className="co-browser" aria-hidden="true">
      <div className="co-address">
        <i />
        <i />
        <i />
        <ArrowLeft />
        <ArrowRight />
        <RotateCw />
        <span>
          <Lock />
          工作室 Mac
        </span>
      </div>
      <div className="co-toolbar">
        <span>
          <b>近控 · 4K</b>
          <small>↓ 1.2 MB/s</small>
        </span>
        <span>
          <b>工作室 Mac</b>
          <small>屏幕 1</small>
        </span>
        <span>
          <Folder />
          文件
          <Clipboard />
          剪贴板
          <Maximize />
          <Ellipsis />
          <em>
            <Power />
            断开
          </em>
        </span>
      </div>
      <div className="co-remote">
        <Plate name="any-day" />
      </div>
    </div>
  );
}

function play(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const frame = act.need('.co-frame');
  const say = act.need('[data-say]');
  const typed = act.need('[data-typed]');
  const mirror = act.need('[data-mirror]');
  const rail = act.rail(act.need('.co-stops'));
  let sizes = WIDE;
  let p = 0;
  let at = -1;
  let running = false;
  let gen = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const setText = (value: string) => {
    if (typed.textContent !== value) typed.textContent = value;
    if (mirror.textContent !== value) mirror.textContent = value;
  };
  const clear = () => {
    gen++;
    clearTimeout(timer);
    timer = undefined;
  };
  const wait = (id: number, ms: number, fn: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (id === gen && running) fn();
    }, ms);
  };

  const size = (t: number) => {
    const i = clamp(Math.floor(t), 0, 1);
    return sizes[i].map((v, n) => mix(v, sizes[i + 1][n], t - i));
  };
  function draw() {
    const [w, h, r, b] = size(p);
    const set = (name: string, value: string) =>
      frame.style.setProperty(name, value);
    set('--fw', `${w.toFixed(1)}px`);
    set('--fh', `${h.toFixed(1)}px`);
    set('--fr', `${Math.max(4, r).toFixed(1)}px`);
    set('--fb', `${Math.max(4, b).toFixed(1)}px`);
    // 过了 iPad，触屏那套控制条收走，换成电脑端的。
    set('--fp', smooth(1.25, 1.75, p).toFixed(3));
    set('--touch', (1 - smooth(1.12, 1.42, p)).toFixed(3));
    rail.at(clamp(p, 0, 2));
    const i = clamp(Math.round(p), 0, 2);
    if (i === at) return;
    at = i;
    frame.dataset.size = String(i);
    say.textContent = says[i];
  }
  const go = act.follow(
    () => p,
    (x) => {
      p = x;
      draw();
    },
    { stiffness: 108, damping: 18, rest: 0.0006 },
  );

  function cycle(startAt = 0) {
    clear();
    const id = gen;
    if (startAt === 0) {
      go.to(0);
      setText(BASE);
      const chars = Array.from(TAIL);
      let n = 0;
      const typeNext = () => {
        if (id !== gen || !running) return;
        n++;
        setText(BASE + chars.slice(0, n).join(''));
        if (n < chars.length) wait(id, 210, typeNext);
        else wait(id, 1300, () => toIpad(id));
      };
      wait(id, 750, typeNext);
    } else if (startAt === 1) {
      setText(FULL);
      go.to(1);
      wait(id, 2600, () => toLaptop(id));
    } else {
      setText(FULL);
      go.to(2);
      wait(id, 3000, () => backToPhone(id));
    }
  }
  function toIpad(id: number) {
    go.to(1);
    wait(id, 2600, () => toLaptop(id));
  }
  function toLaptop(id: number) {
    go.to(2);
    wait(id, 3000, () => backToPhone(id));
  }
  function backToPhone(id: number) {
    go.to(0);
    wait(id, 1350, () => cycle(0));
  }

  // 底部设备名既做当前进度高亮，也允许轻点跳看，之后继续温和轮播。
  rail.all.forEach((b, i) =>
    act.click(b, () => {
      clear();
      setText(FULL);
      go.to(i);
      if (running) {
        const id = gen;
        wait(id, 4000, () => cycle((i + 1) % 3));
      }
    }),
  );

  act.watch((active) => {
    running = active;
    if (active) cycle(at > 0 ? at : 0);
    else {
      clear();
      go.stop();
    }
  }, 0.3);
  act.end(clear);

  act.stage(stage, (_scale, wide) => {
    const room = stage.clientWidth - 28;
    sizes = wide
      ? WIDE
      : NARROW.map(([w, h, r, b], i) =>
          i ? [Math.min(w, room), h, r, b] : [w, h, r, b],
        );
    draw();
  });
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
