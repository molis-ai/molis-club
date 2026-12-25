'use client';

import { ArrowLeft, ArrowRight, Clipboard, Ellipsis, Folder, Lock, Maximize, Power, RotateCw } from 'lucide-react';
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
const FIRST = '风大，带一条毯子。';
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

/** 抓着屏幕的角往外拉：手机变成 iPad，再拉变成另一台电脑。写到一半的那行一直在。 */
export function Any() {
  const root = useScene(stretch);
  const [w, h, r, b] = WIDE[0];
  return (
    <div className="co-any" ref={root}>
      <Stage mark="示意">
        <Plate name="any-day" alt="上午的海湾，对岸有座孤山" />
        <Win title="放映单" className="co-any-mac" note={<em>工作室 Mac</em>}>
          <Doc>
            <p>
              <span data-mirror>{FIRST}</span>
              <i data-caret />
            </p>
          </Doc>
        </Win>
        <div
          className="co-frame"
          style={
            { '--fw': `${w}px`, '--fh': `${h}px`, '--fr': `${r}px`, '--fb': `${b}px`, '--fp': 0 } as CSSProperties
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
                <textarea
                  aria-label="接着写"
                  rows={1}
                  defaultValue={FIRST}
                  spellCheck={false}
                />
              </Doc>
            </div>
          </div>
          {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 拉的是屏幕的角，range 的滑块贴不上去 */}
          <button type="button" className="co-corner" role="slider" aria-label="屏幕大小" aria-valuemin={0} aria-valuemax={2} aria-valuenow={0} aria-valuetext={names[0]}>
            <i aria-hidden="true" />
          </button>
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

function stretch(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const frame = act.need('.co-frame');
  const corner = act.need('.co-corner');
  const say = act.need('[data-say]');
  const text = act.need<HTMLTextAreaElement>('textarea');
  const mirror = act.need('[data-mirror]');
  const rail = act.rail(act.need('.co-stops'));
  let k = 1;
  let sizes = WIDE;
  let p = 0;
  let at = -1;

  const size = (t: number) => {
    const i = clamp(Math.floor(t), 0, 1);
    return sizes[i].map((v, n) => mix(v, sizes[i + 1][n], t - i));
  };
  function draw() {
    const [w, h, r, b] = size(p);
    const set = (name: string, value: string) => frame.style.setProperty(name, value);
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
    corner.setAttribute('aria-valuenow', String(i));
    corner.setAttribute('aria-valuetext', names[i]);
  }
  const go = act.follow(() => p, (x) => {
    p = x;
    draw();
  }, { stiffness: 150, damping: 19, rest: 0.0006 });

  /** 角往外拉了多少像素，换算成在三种屏幕之间走了多少 */
  function toward(from: number, dx: number, dy: number) {
    const start = size(from);
    const flat = sizes[2][1] > sizes[1][1] - 60;
    const grown = start[0] + dx + (flat ? 0 : -dy * 0.2);
    const [a, b, c] = sizes.map((s) => s[0]);
    if (c - b > 40)
      return grown < b ? (grown - a) / (b - a) : 1 + (grown - b) / (c - b);
    // 窄屏上三种宽度差不多，按拉过的距离走。
    return from + (dx - dy) / 130;
  }
  act.drag(corner, {
    start: () => {
      go.stop();
      return p;
    },
    move(dx, dy, from) {
      const want = toward(from, dx / k, dy / k);
      const kept = clamp(want, 0, 2);
      p = kept + (want - kept) * 0.18;
      draw();
    },
    end(moved, vx, vy) {
      if (!moved) return go.to(at === 2 ? 0 : at + 1);
      const v = (toward(clamp(p, 0, 2), (vx * 120) / k, (vy * 120) / k) - p) / 0.12;
      go.to(clamp(Math.round(p + v * 0.14), 0, 2), clamp(v, -9, 9));
    },
  });
  act.keys(corner, (d) => go.to(clamp(at + d, 0, 2)));
  rail.all.forEach((b, i) => act.click(b, () => go.to(i)));

  text.addEventListener('input', () => {
    mirror.textContent = text.value;
    if (!CSS.supports('field-sizing', 'content')) {
      text.style.height = 'auto';
      text.style.height = `${text.scrollHeight}px`;
    }
  }, { signal: act.signal });

  act.stage(stage, (scale, wide) => {
    k = scale;
    const room = stage.clientWidth - 28;
    sizes = wide ? WIDE : NARROW.map(([w, h, r, b], i) => (i ? [Math.min(w, room), h, r, b] : [w, h, r, b]));
    draw();
  });
  act.once(() => {
    go.to(0.16);
    act.later(() => act.touched() || go.to(0), 420);
  }, 900);
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
