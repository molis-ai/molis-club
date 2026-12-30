'use client';

import { useEffect, useRef } from 'react';
import { still } from '../../_site/matrix/spring';
import {
  clamp,
  DECK,
  FAR_START,
  mix,
  NEAR_END,
  onBridge,
  POLE,
  type Route,
} from './coast';
import { createCoach } from './coach';
import { at, Control, Film, Phone, says, Win, type Link } from './kit';
import { live, roomy } from './motion';

const REST_POS = 0.53;
const FROM = 0.36;
const TO = 0.88;
const SWITCH_AT = 0.535;
const SPEED = 0.056;
const CHASE = 0.6;
const MIDDLE = onBridge(REST_POS, DECK).x;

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

/** 进视口火车匀速过桥：进双线重叠区自动从近控 4K 热切到远控 5G，时间码一帧不断。 */
export function Crossing() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return ride(root.current);
  }, []);
  const rest = onBridge(REST_POS, DECK);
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
              <linearGradient
                id="co-near"
                gradientUnits="userSpaceOnUse"
                x1={near.to - 190}
                x2={near.to}
              >
                <stop stopColor="#fffdf6" />
                <stop offset="1" stopColor="#fffdf6" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id="co-far"
                gradientUnits="userSpaceOnUse"
                x1={far.from}
                x2={far.from + 120}
              >
                <stop stopColor="#c8733f" stopOpacity="0" />
                <stop offset="1" stopColor="#c8733f" />
              </linearGradient>
            </defs>
            <path
              data-wire="near"
              d={wire(0, NEAR_END, NEAR_Z)}
              stroke="url(#co-near)"
            />
            <path
              data-wire="far"
              d={wire(FAR_START, 1.02, FAR_Z)}
              stroke="url(#co-far)"
            />
            <g data-arm>
              <path />
              <circle r="3" />
            </g>
          </svg>
          <p
            className="co-tag"
            data-route="near"
            data-on="true"
            style={{ left: 392, top: 420 }}
          >
            近控，工作室的 Wi-Fi
          </p>
          <p
            className="co-tag"
            data-route="far"
            data-on="true"
            style={{ right: 34, top: 420 }}
          >
            远控，5G
          </p>
          <Win
            title="剪辑 · 夏日放映"
            dark
            className="co-cut"
            note={<em>工作室 Mac</em>}
          >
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
                <div className="co-menu" data-menu hidden aria-hidden="true">
                  <span>
                    连接方式<small data-path>内网直连</small>
                  </span>
                  <span data-to="near" data-on="true">
                    近控
                  </span>
                  <span data-to="far" data-on="false">
                    远控
                  </span>
                  <i data-tap />
                </div>
              }
            >
              <Film />
            </Control>
          </Phone>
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
  const ui = act.need('.co-ui');
  const menu = act.need('[data-menu]');
  const tap = act.need('[data-tap]');
  const [mode, quality, rate, signal, path] = [
    '[data-mode]',
    '[data-quality]',
    '[data-rate]',
    '[data-signal]',
    '[data-path]',
  ].map((q) => act.need(q));
  const choices = act.all('[data-to]');
  const tags = act.all('[data-route]');
  const wires = act.all<SVGPathElement>('[data-wire]');
  const arm = act.need<SVGGElement>('[data-arm]');
  const coach = createCoach(canvas);
  let k = 1;
  let wide = true;
  /** 窄屏上镜头跟着火车挪一大半，火车自己只挪剩下的 */
  const camera = () =>
    stage.clientWidth / 2 - k * mix(MIDDLE, onBridge(s, DECK).x, CHASE);

  let s = still() ? REST_POS : FROM;
  let route: Route = 'near';
  let link: Link = 'near';
  let ready = false;
  // 过桥与换线状态完全由 dt 驱动，离开视口或切后台时暂停不漂移。
  let swPhase: 'idle' | 'menu' | 'switching' | 'closing' | 'done' = 'idle';
  let swClock = 0;
  let hold = 0;
  let fade = 0; // 0 = 正常, 1 = 淡出复位中

  function show(next: Link) {
    link = next;
    ui.dataset.link = next;
    mode.textContent = says[next];
    quality.textContent = route === 'near' ? '4K' : '1080p';
    rate.textContent = route === 'near' ? '↓ 1.2 MB/s' : '↓ 640 KB/s';
    path.textContent = route === 'near' ? '内网直连' : '跨网直连';
    choices.forEach((el) => {
      const to = el.dataset.to as Route;
      el.dataset.on = String(to === route);
    });
    const both = next === 'switch' || still();
    tags.forEach(
      (el) => (el.dataset.on = String(both || el.dataset.route === route)),
    );
    wires.forEach(
      (el) => (el.dataset.on = String(both || el.dataset.wire === route)),
    );
    stage.dataset.state = next;
  }

  function draw() {
    if (!wide) stage.style.setProperty('--x', `${camera()}px`);
    if (ready) coach.draw(s);
    signal.textContent = route === 'near' && s < NEAR_END ? 'Wi-Fi' : '5G';
    // 受电弓搭在正用着的那根线上，换线时两根线都亮着。
    const f = (s / POLE) % 1;
    const sag = f * (1 - f) * 1.4;
    const foot = onBridge(s, DECK + 4.1);
    const wireZ = route === 'near' && link !== 'switch' ? NEAR_Z : FAR_Z;
    const top = onBridge(s, wireZ - sag);
    arm.firstElementChild?.setAttribute(
      'd',
      `M${foot.x - 4} ${foot.y}L${foot.x + 3} ${(foot.y + top.y) / 2}L${top.x} ${top.y}`,
    );
    arm.lastElementChild?.setAttribute(
      'transform',
      `translate(${top.x} ${top.y})`,
    );
  }

  function resetPass() {
    s = FROM;
    route = 'near';
    swPhase = 'idle';
    swClock = 0;
    hold = 0;
    menu.hidden = true;
    show('near');
    draw();
  }

  /* ---------- 片子与火车：Mac 上一份，手机里一份，全程同一帧不断 ---------- */
  const codes = act.all('[data-code]');
  const beams = act.all('[data-beam]');
  const plays = act.all('[data-play]');
  const frames = act.all('.co-film > img');
  const shown = [0, 0];
  let now = 42 * 60 + 17;

  act.frame((_t, dt) => {
    if (still()) return;
    now += dt;
    codes.forEach((code, i) => {
      const t = now;
      const text =
        [t / 3600, (t / 60) % 60, t % 60]
          .map((x) => String(Math.floor(x)).padStart(2, '0'))
          .join(':') +
        '.' +
        Math.floor((t % 1) * 10);
      if (shown[i] !== t) {
        shown[i] = t;
        code.textContent = text;
        plays[i].style.transform = `scaleX(${t / 5465})`;
        beams[i].style.transform = `rotate(${(t * 46) % 360}deg)`;
        frames[i].style.transform = `scale(1.06) translateX(${(Math.sin(t / 7) * 1.6).toFixed(3)}%)`;
      }
    });

    if (hold > 0) {
      hold -= dt;
      if (hold <= 0) fade = 0.001;
      return;
    }
    if (fade > 0) {
      fade += dt / 0.35;
      if (fade < 1) {
        canvas.style.opacity = String(1 - fade);
        arm.style.opacity = String(1 - fade);
      } else if (fade < 2) {
        if (s !== FROM) resetPass();
        const inA = clamp(fade - 1, 0, 1);
        canvas.style.opacity = String(inA);
        arm.style.opacity = String(inA);
      } else {
        fade = 0;
        canvas.style.opacity = '1';
        arm.style.opacity = '1';
      }
      return;
    }

    s = clamp(s + SPEED * dt, FROM, TO);
    if (swPhase === 'idle' && s >= SWITCH_AT) {
      swPhase = 'menu';
      swClock = 0;
      menu.hidden = false;
      tap.dataset.to = 'far';
    } else if (swPhase === 'menu') {
      swClock += dt;
      if (swClock >= 0.45) {
        swPhase = 'switching';
        swClock = 0;
        show('switch');
      }
    } else if (swPhase === 'switching') {
      swClock += dt;
      if (swClock >= 0.85) {
        swPhase = 'closing';
        swClock = 0;
        route = 'far';
        show('far');
      }
    } else if (swPhase === 'closing') {
      swClock += dt;
      if (swClock >= 0.65) {
        swPhase = 'done';
        menu.hidden = true;
      }
    }

    draw();
    if (s >= TO) hold = 2.2;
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
  root.dataset.on = '';
  return () => act.dispose();
}
