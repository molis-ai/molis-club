'use client';

import { useEffect, useRef } from 'react';
import { still } from '../../_site/matrix/spring';
import {
  alongBridge,
  clamp,
  DECK,
  FAR_START,
  mix,
  NEAR_END,
  onBridge,
  POLE,
  reach,
  TRAIN,
  type Route,
} from './coast';
import { createCoach } from './coach';
import { at, Control, Film, Phone, says, Win, type Link } from './kit';
import { live, roomy } from './motion';

const START = 0.53;
const CHASE = 0.6;
const MIDDLE = onBridge(START, DECK).x;
/** 接触网：两根立柱之间微微垂下来 */
function wire(from: number, to: number, z: number) {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const s = mix(from, to, i / 120);
    const f = (s / POLE) % 1;
    const p = onBridge(s, z - f * (1 - f) * 1.4);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return d;
}
const NEAR_Z = 25.5;
const FAR_Z = 26.5;
const near = { to: onBridge(NEAR_END, NEAR_Z).x };
const far = { from: onBridge(FAR_START, FAR_Z).x };

/** 拖着火车过桥。两种连接是车顶的两根电线，换线的那一段两根都够得着。 */
export function Crossing() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return ride(root.current);
  }, []);
  const rest = onBridge(START, DECK);
  return (
    <div className="co-cross" ref={root}>
      <div className="co-stage">
        <div className="co-scene">
          <img
            className="co-fill"
            src={at('bridge-day')}
            alt="海湾上的高架铁路，远处是雪山"
            width={2600}
            height={1360}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          <img
            className="co-parked"
            src={at('train-day')}
            alt=""
            loading="lazy"
            draggable={false}
            style={{ left: rest.x, top: rest.y }}
          />
          <canvas className="co-fill" data-train aria-hidden="true" />
          <svg className="co-fill" viewBox="0 0 1300 680" aria-hidden="true">
            <defs>
              <linearGradient id="co-near" gradientUnits="userSpaceOnUse" x1={near.to - 190} x2={near.to}>
                <stop stopColor="#fffdf6" />
                <stop offset="1" stopColor="#fffdf6" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="co-far" gradientUnits="userSpaceOnUse" x1={far.from} x2={far.from + 120}>
                <stop stopColor="#c8733f" stopOpacity="0" />
                <stop offset="1" stopColor="#c8733f" />
              </linearGradient>
            </defs>
            <path data-wire="near" d={wire(0, NEAR_END, NEAR_Z)} stroke="url(#co-near)" />
            <path data-wire="far" d={wire(FAR_START, 1.02, FAR_Z)} stroke="url(#co-far)" />
            <g data-arm>
              <path />
              <circle r="3" />
            </g>
          </svg>
          <p className="co-tag" data-route="near" style={{ left: 392, top: 420 }}>
            近控，工作室的 Wi-Fi
          </p>
          <p className="co-tag" data-route="far" style={{ right: 34, top: 420 }}>
            远控，5G
          </p>
          <Win title="剪辑 · 夏日放映" dark className="co-cut" note={<em>工作室 Mac</em>}>
            <Film />
          </Win>
          <Phone>
            <Control
              link="near"
              quality="4K"
              clock="14:05"
              signal="Wi-Fi"
              app="剪辑"
              scope="屏幕 1 · 只看窗口"
              menu={
                <div className="co-menu" data-menu hidden>
                  <span>
                    连接方式<small data-path>内网直连</small>
                  </span>
                  <button type="button" data-to="near" aria-pressed="true">
                    近控
                  </button>
                  <button type="button" data-to="far" aria-pressed="false">
                    远控
                  </button>
                  <i data-tap />
                </div>
              }
            >
              <Film />
            </Control>
          </Phone>
          <button
            type="button"
            className="co-grab"
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 拖的是桥上的火车，range 的滑块贴不上去
            role="slider"
            aria-label="火车开到哪儿"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={50}
          />
        </div>
        <span className="mx-sample co-mark">示意</span>
      </div>
    </div>
  );
}

function ride(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const canvas = act.need<HTMLCanvasElement>('[data-train]');
  const grab = act.need<HTMLButtonElement>('.co-grab');
  const ui = act.need('.co-ui');
  const menu = act.need('[data-menu]');
  const tap = act.need('[data-tap]');
  const [mode, quality, rate, signal, path] = ['[data-mode]', '[data-quality]', '[data-rate]', '[data-signal]', '[data-path]'].map((q) => act.need(q));
  const choices = act.all<HTMLButtonElement>('[data-to]');
  const tags = act.all('[data-route]');
  const wires = act.all<SVGPathElement>('[data-wire]');
  const arm = act.need<SVGGElement>('[data-arm]');
  const coach = createCoach(canvas, 'day');
  let k = 1;
  let wide = true;
  /** 窄屏上镜头跟着火车挪一大半，火车自己只挪剩下的 */
  const camera = () => stage.clientWidth / 2 - k * mix(MIDDLE, onBridge(s, DECK).x, CHASE);
  let s = START;
  let route: Route = 'near';
  let link: Link = 'near';
  let turn = 0;
  let ready = false;

  function show(next: Link) {
    link = next;
    ui.dataset.link = next;
    mode.textContent = says[next];
    quality.textContent = route === 'near' ? '4K' : '1080p';
    rate.textContent = next === 'resume' ? '↓ —' : route === 'near' ? '↓ 1.2 MB/s' : '↓ 640 KB/s';
    path.textContent = route === 'near' ? '内网直连' : '跨网直连';
    choices.forEach((b) => {
      const to = b.dataset.to as Route;
      b.setAttribute('aria-pressed', String(to === route));
      b.setAttribute('aria-disabled', String(!reach(s)[to]));
    });
    tags.forEach((el) => (el.dataset.on = String(next === 'switch' || (next !== 'resume' && el.dataset.route === route))));
    wires.forEach((el) => (el.dataset.on = String(next === 'switch' || (next !== 'resume' && el.dataset.wire === route))));
    stage.dataset.state = next;
  }
  const other = (r: Route): Route => (r === 'near' ? 'far' : 'near');
  /** 手动换：新的一边先出画面，旧的才放手。两边都够得着时才换得成。 */
  function change(to: Route) {
    if (route === to || link === 'resume' || !reach(s)[to]) return;
    const id = ++turn;
    menu.hidden = false;
    tap.dataset.to = to;
    act.later(() => {
      if (id !== turn) return;
      show('switch');
      act.later(
        () => {
          if (id !== turn) return;
          // 换到一半开出去了，新的那边没了，旧的还拉着就接着用。
          if (!reach(s)[to]) {
            menu.hidden = true;
            return show(route);
          }
          route = to;
          show(to);
          act.later(() => id === turn && (menu.hidden = true), 520);
        },
        still() ? 0 : 760,
      );
    }, still() ? 0 : 420);
  }
  /** 没来得及换就开出去了：上一幅画面留着，另一边接上再走。 */
  function lose() {
    const id = ++turn;
    menu.hidden = true;
    const to = other(route);
    show('resume');
    act.later(
      () => {
        if (id !== turn) return;
        route = reach(s)[to] ? to : other(to);
        show(route);
      },
      still() ? 0 : 1500,
    );
  }
  choices.forEach((b) => act.click(b, () => change(b.dataset.to as Route)));
  act.click(act.need('.co-bar output'), () => (menu.hidden = !menu.hidden));

  function draw() {
    if (!wide) stage.style.setProperty('--x', `${camera()}px`);
    if (ready) coach.draw(s);
    const [a, b] = [onBridge(s - TRAIN / 2, DECK + 5), onBridge(s + TRAIN / 2, DECK)];
    grab.style.transform = `translate(${a.x}px, ${Math.min(a.y, b.y) - 14}px)`;
    grab.style.width = `${b.x - a.x}px`;
    grab.setAttribute('aria-valuenow', String(Math.round(s * 100)));
    grab.setAttribute('aria-valuetext', says[link]);
    signal.textContent = reach(s).near ? 'Wi-Fi' : '5G';
    // 受电弓搭在正用着的那根线上，换的时候两根都搭着。
    const f = (s / POLE) % 1;
    const sag = f * (1 - f) * 1.4;
    const foot = onBridge(s, DECK + 4.1);
    const top = onBridge(s, (route === 'near' && link !== 'switch' ? NEAR_Z : FAR_Z) - sag);
    arm.style.opacity = link === 'resume' ? '0.35' : '1';
    arm.firstElementChild?.setAttribute('d', `M${foot.x - 4} ${foot.y}L${foot.x + 3} ${(foot.y + top.y) / 2}L${top.x} ${top.y}`);
    arm.lastElementChild?.setAttribute('transform', `translate(${top.x} ${top.y})`);
  }
  function drive(next: number) {
    s = clamp(next, 0.36, 0.9);
    if (link !== 'resume' && link !== 'switch') {
      if (!reach(s)[route]) lose();
      // 进了两根线都在的那一段，手机上点一下，换过去。
      else if (route === 'near' && s > 0.575) change('far');
      else if (route === 'far' && s < 0.535) change('near');
    }
    draw();
  }
  const roll = act.follow(() => s, drive, { stiffness: 20, damping: 8.4, rest: 0.0004 });
  act.drag(grab, {
    start: () => {
      roll.stop();
      return onBridge(s, DECK).x;
    },
    move(dx, _dy, from) {
      drive(alongBridge(from + dx / k / (wide ? 1 : 1 - CHASE)));
    },
    end(moved, vx) {
      if (!moved) return;
      const v = alongBridge(onBridge(s, DECK).x + (vx * 1000) / k) - s;
      roll.to(clamp(s + v * 0.34, 0.36, 0.9), v);
    },
  });
  act.keys(grab, (d) => {
    roll.stop();
    drive(s + d * 0.03);
  });

  /* ---------- 片子：Mac 上一份，手机里一份，同一帧 ---------- */
  const codes = act.all('[data-code]');
  const beams = act.all('[data-beam]');
  const plays = act.all('[data-play]');
  const frames = act.all('.co-film > img');
  const shown = [0, 0];
  let now = 42 * 60 + 17;
  act.frame((_t, dt) => {
    now += dt;
    codes.forEach((code, i) => {
      // 0 是桌上的，1 是手机里的。接不上的时候，手机停在上一帧。
      if (i === 1 && link === 'resume') return;
      const t = now;
      const text = [t / 3600, (t / 60) % 60, t % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':') + '.' + Math.floor((t % 1) * 10);
      if (shown[i] !== t) {
        shown[i] = t;
        code.textContent = text;
        plays[i].style.transform = `scaleX(${t / 5465})`;
        if (still()) return;
        beams[i].style.transform = `rotate(${(t * 46) % 360}deg)`;
        frames[i].style.transform = `scale(1.06) translateX(${(Math.sin(t / 7) * 1.6).toFixed(3)}%)`;
      }
    });
  });

  act.size(stage, () => {
    wide = roomy();
    k = wide ? stage.clientWidth / 1300 : 0.912;
    stage.style.setProperty('--k', String(k));
    if (wide) stage.style.setProperty('--x', '0px');
    draw();
  });
  act.near(() =>
    coach.load().then(
      () => {
        ready = true;
        stage.dataset.live = '';
        draw();
      },
      () => {},
    ),
  );
  show('near');
  draw();
  act.once(() => roll.to(0.6), 700, 0.6);
  root.dataset.on = '';
  return () => act.dispose();
}
