'use client';

import { Check, FileText, Folder, X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { still } from '../../_site/matrix/spring';
import { createCoach } from './coach';
import { clamp, mix, onScroll, smooth } from './coast';
import { createDevice, poseCss, type Pose } from './device';
import { loadImage } from './gl';
import { at, Control, says, type Link } from './kit';
import { live, roomy, warm } from './motion';
import {
  chores,
  FIT,
  HAND,
  LAST,
  places,
  ROW,
  SCROLL,
  timeAt,
  WIN,
} from './walk';

const W = HAND.h * 0.488;
/** 屏幕玻璃比机身收进去一点 */
const EDGE = W * 0.03;
const files = [
  ['场地平面图.pdf', '2.1 MB'],
  ['放映单.pdf', '471 KB'],
  ['扶手高一点.pdf', '1.2 MB'],
];
/** 长卷上铁路桥那一条，火车画在这里 */
const RAIL = { x: 1380, y: 430, w: 1500, h: 90 };
type Timer = ReturnType<typeof setTimeout> | undefined;
const px = (n: number) => `${n.toFixed(2)}px`;

/** 端起手机往海边走。桌上那扇窗留在工作室，手机里的事跟着人走。 */
export function Hero() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return walk(root.current);
  }, []);
  return (
    <div className="co-walk" ref={root} data-place="0">
      <div className="co-stage">
        <div className="co-scene">
          <div className="co-land" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <img
                key={i}
                src={at(`scroll-${i}-1x`)}
                srcSet={`${at(`scroll-${i}-1x`)} 1050w, ${at(`scroll-${i}`)} 2100w`}
                sizes="1050px"
                alt=""
                width={1050}
                height={700}
                loading={i < 2 ? 'eager' : 'lazy'}
                fetchPriority={i < 2 ? 'high' : 'low'}
                decoding="async"
                draggable={false}
              />
            ))}
            <canvas style={{ left: RAIL.x, top: RAIL.y, width: RAIL.w, height: RAIL.h }} />
          </div>
          <div
            className="co-win co-memo"
            style={{ left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h }}
            aria-hidden="true"
          >
            <header>
              <span>备忘录</span>
            </header>
            <strong>放映前的清单</strong>
            <small style={{ left: ROW.name }}>周六，西岸灯塔</small>
            <small style={{ left: ROW.who }}>谁来</small>
            <small style={{ left: ROW.by }}>几点前</small>
            {chores.map((c, i) => (
              <div
                key={c.name}
                className="co-row"
                data-row={i}
                data-done={c.done}
                style={{ top: ROW.top + ROW.h * i, height: ROW.h }}
              >
                <span style={{ left: ROW.name }}>{c.name}</span>
                <span style={{ left: ROW.who }}>{c.who}</span>
                <span style={{ left: ROW.by }}>{c.by}</span>
                <i style={{ left: ROW.tick }}>
                  <Check />
                </i>
              </div>
            ))}
          </div>
          <div
            className="co-hand"
            style={
              {
                '--w': px(W),
                '--h': px(HAND.h),
                width: W,
                height: HAND.h,
                left: HAND.from - W / 2,
                top: HAND.y - HAND.h / 2,
              } as CSSProperties
            }
          >
            <div className="co-shade" aria-hidden="true" />
            <div className="co-glass" data-glass>
              <Control
                link="near"
                quality="4K"
                clock="9:41"
                signal="Wi-Fi"
                app="备忘录"
                scope="屏幕 1 · 只看窗口"
              >
                <Lens />
                <Files />
                <Term />
                <Scan />
              </Control>
            </div>
            <img
              className="co-body"
              src="/site/link/phone-front.webp"
              alt=""
              width={960}
              height={1630}
              fetchPriority="high"
              draggable={false}
            />
            <canvas className="co-body" aria-hidden="true" />
          </div>
        </div>
        <span className="mx-sample co-mark">示意</span>
      </div>
      <div className="co-under">
        <fieldset className="co-stops" aria-label="手机在哪里">
          {places.map(({ name }, i) => (
            <button key={name} type="button" aria-pressed={i === 0}>
              {name}
            </button>
          ))}
          <i aria-hidden="true" />
        </fieldset>
        <p aria-live="polite" data-say>
          {places[0].say}
        </p>
      </div>
    </div>
  );
}

/** 盖在窗上时，是窗的那一块；拿开以后，合成手机能看的一列。 */
function Lens() {
  const left = HAND.from - W / 2 + EDGE - WIN.x;
  const top = HAND.y - HAND.h / 2 + EDGE - WIN.y;
  return (
    <div className="co-lens" data-page="list">
      <strong style={{ transform: `translate(${px(-left + ROW.name)}, ${px(64 - top)})` }}>
        放映前的清单
      </strong>
      <small data-head style={{ transform: `translate(${px(ROW.who - left)}, ${px(100 - top)})` }}>
        谁来
      </small>
      <small data-head style={{ transform: `translate(${px(ROW.by - left)}, ${px(100 - top)})` }}>
        几点前
      </small>
      {chores.map((c, i) => (
        <button
          key={c.name}
          type="button"
          className="co-row"
          data-row={i}
          data-done={c.done}
          aria-pressed={c.done}
          aria-label={c.name}
          style={{ transform: `translateY(${px(ROW.top + ROW.h * i - top)})`, height: ROW.h }}
        >
          <span style={{ transform: `translateX(${px(ROW.name - left)})` }}>
            {c.name}
          </span>
          <span style={{ transform: `translateX(${px(ROW.who - left)})` }}>
            {c.who}
          </span>
          <span style={{ transform: `translateX(${px(ROW.by - left)})` }}>
            {c.by}
          </span>
          <i style={{ transform: `translateX(${px(ROW.tick - left)})` }}>
            <Check aria-hidden="true" />
          </i>
        </button>
      ))}
    </div>
  );
}

function Files() {
  return (
    <div className="co-files" data-page="files" hidden>
      <header>
        <span>
          <small>这台 Mac</small>
          <strong>文件</strong>
        </span>
        <X aria-hidden="true" />
      </header>
      <div className="co-tabs" aria-hidden="true">
        <span data-on>Mac 文件</span>
        <span>上传到 Mac</span>
        <span>传输记录</span>
      </div>
      <p className="co-path" aria-hidden="true">
        桌面 / 夏日放映
      </p>
      {files.map(([name, size], i) => (
        <p key={name}>
          <FileText aria-hidden="true" />
          <span>
            {name}
            <small data-size={i}>{size}</small>
          </span>
          {i === 0 && (
            <button type="button" data-fetch>
              下载到本机
            </button>
          )}
          {i === 0 && <i data-bar />}
        </p>
      ))}
      <p>
        <Folder aria-hidden="true" />
        <span>
          分镜<small>文件夹</small>
        </span>
      </p>
    </div>
  );
}

function Term() {
  return (
    <div className="co-term" data-page="term" hidden>
      <p>
        <b>›</b> 把 48 张海报压到 2 MB 以内
      </p>
      <p data-soft>
        海报 30.png <span>1.9 MB</span>
      </p>
      <p data-soft>
        海报 31.png <span>1.8 MB</span>
      </p>
      <p>
        <span data-count>31</span> / 48
      </p>
      <div aria-hidden="true">
        <i data-done-bar />
      </div>
      <p data-ask>最后几张会糊，怎么办？</p>
      <button type="button" data-answer="保住清楚">
        1. 宁可大一点，保住清楚
      </button>
      <button type="button" data-answer="照 2 MB 压">
        2. 照 2 MB 压
      </button>
      <p data-reply hidden aria-live="polite" />
    </div>
  );
}

function Scan() {
  return (
    <div className="co-scan" data-page="scan" hidden>
      <strong>扫描成 PDF</strong>
      <div>
        <span>
          <img src={at('chair')} alt="" width={400} height={500} loading="lazy" draggable={false} />
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
      <p>
        <Check aria-hidden="true" />
        可搜索 PDF
      </p>
      <button type="button" data-send>
        添加到 Mac 当前窗口
      </button>
    </div>
  );
}

function walk(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const land = act.need('.co-land');
  const memo = act.need('.co-memo');
  const hand = act.need('.co-hand');
  const glass = act.need('[data-glass]');
  const ui = act.need('.co-ui');
  const lens = act.need('.co-lens');
  const pages = ['list', 'files', 'term', 'scan', 'list'].map((name) =>
    act.need(`[data-page=${name}]`),
  );
  const text = (q: string) => act.need(q);
  const [clock, signal, mode, quality, rate, app, scope, say] = [
    '[data-clock]',
    '[data-signal]',
    '[data-mode]',
    '[data-quality]',
    '[data-rate]',
    '[data-app]',
    '[data-scope]',
    '[data-say]',
  ].map(text);
  const put = (el: HTMLElement, value: string) => {
    if (el.textContent !== value) el.textContent = value;
  };
  const stops = act.all<HTMLButtonElement>('.co-stops button');
  const mark = act.need('.co-stops > i');

  /* ---------- 清单：桌上一份，手机里一份，勾的是同一项 ---------- */
  const desk = act.all('.co-memo .co-row');
  const rows = act.all<HTMLButtonElement>('.co-lens .co-row').map((row) => ({
    row,
    cells: Array.from(row.children) as HTMLElement[],
  }));
  const title = act.need('.co-lens > strong');
  const heads = act.all('.co-lens > [data-head]');
  rows.forEach(({ row }, i) =>
    act.click(row, () => {
      const on = row.dataset.done !== 'true';
      for (const el of [row, desk[i]]) el.dataset.done = String(on);
      row.setAttribute('aria-pressed', String(on));
      desk[i].dataset.fresh = '';
      row.dataset.fresh = '';
      act.later(() => {
        delete desk[i].dataset.fresh;
        delete row.dataset.fresh;
      }, 900);
    }),
  );

  /* ---------- 走路 ---------- */
  let w = 0;
  let speed = 0;
  let pull = 0;
  let place = -1;
  let link: Link = 'near';
  let relink: Timer;
  let k = 1;
  // 手机在舞台里从哪儿走到哪儿。窄屏上几乎不动，路从脚下过去。
  let [from, to, travel, slip] = [HAND.from, HAND.to, 1, 0];
  const pose: Pose = { yaw: 0, pitch: 0, roll: 0 };
  let tilt = 0;

  function connect(next: Link) {
    if (link === next) return;
    link = next;
    ui.dataset.link = next;
    put(mode, says[next]);
    put(quality, next === 'near' ? '4K' : '1080p');
    put(rate, next === 'resume' ? '↓ —' : next === 'near' ? '↓ 1.2 MB/s' : '↓ 640 KB/s');
  }
  /** 出了工作室的 Wi-Fi，会重新接一下。上一幅画面留在屏上。 */
  function leave(near: boolean) {
    if (near === (link === 'near') && link !== 'resume') return;
    if (link === 'resume') return;
    connect('resume');
    clearTimeout(relink);
    relink = act.later(() => connect(w < 0.09 ? 'near' : 'far'), still() ? 0 : 900);
  }
  function draw() {
    const x = mix(from, to, w) + pull;
    const cam = (SCROLL.w - 1300) * w - slip * (1 - w);
    land.style.transform = `translate3d(${px(-cam)}, 0, 0)`;
    ride();
    const deskX = WIN.x - (SCROLL.w - 1300) * w;
    memo.style.transform = `translate3d(${px(deskX - WIN.x)}, 0, 0)`;
    memo.style.visibility = deskX + WIN.w < -400 ? 'hidden' : '';
    hand.style.transform = `translate3d(${px(x - HAND.from)}, 0, 0)`;

    // 透过手机看见的那一块，慢慢合成手机上的一列。
    const left = x - W / 2 + EDGE - deskX;
    const top = HAND.y - HAND.h / 2 + EDGE - WIN.y;
    const fit = smooth(0.035, 0.13, w);
    const go = (a: number, b: number) => mix(a, b, fit);
    if (w < 0.3 || w > 0.7) {
      title.style.transform = `translate(${px(go(ROW.name - left, FIT.name))}, ${px(go(64 - top, FIT.title))})`;
      heads.forEach((el, i) => {
        el.style.transform = `translate(${px((i ? ROW.by : ROW.who) - left)}, ${px(100 - top)})`;
        el.style.opacity = String(1 - fit);
      });
      rows.forEach(({ row, cells }, i) => {
        row.style.height = px(go(ROW.h, FIT.h));
        row.style.transform = `translateY(${px(go(ROW.top + ROW.h * i - top, FIT.top + FIT.h * i))})`;
        const s = go(1, 0.86).toFixed(3);
        cells[0].style.transform = `translate(${px(go(ROW.name - left, FIT.name))}, ${px(go(0, -8))})`;
        cells[1].style.transform = `translate(${px(go(ROW.who - left, FIT.name))}, ${px(go(0, 11))}) scale(${s})`;
        cells[2].style.transform = `translate(${px(go(ROW.by - left, FIT.name + 30))}, ${px(go(0, 11))}) scale(${s})`;
        cells[3].style.transform = `translateX(${px(go(ROW.tick - left, FIT.tick))})`;
      });
    }

    const near = w < 0.09;
    put(clock, timeAt(w));
    put(signal, near ? 'Wi-Fi' : '5G');
    leave(near);
    const next = Math.round(w * LAST);
    if (next !== place) arrive(next);
    mark.style.transform = `translateX(${px(line(w * LAST))}) scaleX(${width(w * LAST).toFixed(3)})`;
  }
  // 人在路上时坐的就是桥上那趟车，走多快它开多快。
  const coach = createCoach(act.need<HTMLCanvasElement>('.co-land canvas'), 'day', (s, z) => {
    const p = onScroll(s, z);
    return { x: p.x - RAIL.x, y: p.y - RAIL.y };
  });
  let rail = -1;
  function ride() {
    const s = clamp(0.5 + (w - 0.5) * 1.24, 0.2, 0.8);
    if (Math.abs(s - rail) < 0.0003) return;
    if (coach.draw(s)) rail = s;
  }
  coach.load().then(ride, () => {});
  function arrive(next: number) {
    const before = place;
    place = next;
    root.dataset.place = String(next);
    const page = pages[next];
    for (const el of new Set(pages)) el.hidden = el !== page;
    if (before >= 0 && !still())
      page.animate(
        [
          { transform: `translateX(${next > before ? 14 : -14}%)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 340, easing: 'cubic-bezier(.2,.7,.1,1)' },
      );
    put(app, places[next].app);
    put(scope, next === 0 || next === LAST ? '屏幕 1 · 只看窗口' : '屏幕 1 · 整屏');
    stops.forEach((b, i) => b.setAttribute('aria-pressed', String(i === next)));
    say.textContent = places[next].say;
  }
  // 地名下面那道线，跟着步子连续地走。
  let marks: { x: number; w: number }[] = [];
  const line = (t: number) => between(t, 'x');
  const width = (t: number) => between(t, 'w') / 100;
  function between(t: number, key: 'x' | 'w') {
    if (!marks.length) return 0;
    const i = clamp(Math.floor(t), 0, LAST - 1);
    return mix(marks[i][key], marks[i + 1][key], clamp(t - i, 0, 1));
  }

  const go = act.follow(
    () => w,
    (x, v) => {
      w = x;
      speed = v;
      draw();
    },
    { stiffness: 46, damping: 13.6, rest: 0.0002 },
  );
  const settle = act.follow(
    () => pull,
    (x) => {
      pull = x;
      draw();
    },
    { stiffness: 170, damping: 19, rest: 0.1 },
  );
  const near = (x: number) => clamp(Math.round(x * LAST), 0, LAST) / LAST;
  const walkTo = (i: number, kick = 0) => go.to(clamp(i, 0, LAST) / LAST, kick);

  let dragging = false;
  act.drag(stage, {
    through: true,
    start: () => {
      go.stop();
      settle.stop();
      dragging = true;
      stage.dataset.drag = '';
      return { w, pull };
    },
    move(dx, _dy, start, vx) {
      const want = start.w - dx / k / travel;
      w = clamp(want, 0, 1);
      speed = (-vx * 1000) / k / travel;
      // 到头了，手里还能再带出去一截。
      const over = (want - w) * travel;
      pull = start.pull - Math.sign(over) * 60 * (1 - Math.exp(-Math.abs(over) / 130));
      draw();
    },
    end(moved, vx) {
      dragging = false;
      delete stage.dataset.drag;
      settle.to(0);
      if (!moved) return;
      const v = (-vx * 1000) / k / travel;
      go.to(near(w + v * 0.22), v);
    },
  });
  // 触控板横着推，也是往前走。
  let rest: Timer;
  stage.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      go.stop();
      w = clamp(w + e.deltaX / k / 1500, 0, 1);
      speed = 0;
      draw();
      clearTimeout(rest);
      rest = act.later(() => go.to(near(w), 0), 140);
    },
    { signal: act.signal, passive: false },
  );
  stops.forEach((b, i) => act.click(b, () => walkTo(i)));
  act.need('.co-stops').addEventListener(
    'keydown',
    (event) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[(event as KeyboardEvent).key];
      if (!d) return;
      event.preventDefault();
      const i = clamp(place + d, 0, LAST);
      stops[i].focus();
      walkTo(i);
    },
    { signal: act.signal },
  );

  /* ---------- 每处手上的事 ---------- */
  // 正在重新接的时候，画面还在，但按不动。
  glass.addEventListener(
    'click',
    (e) => {
      if (link === 'resume') e.stopPropagation();
    },
    { capture: true, signal: act.signal },
  );
  const fetchButton = act.need<HTMLButtonElement>('[data-fetch]');
  act.click(fetchButton, () => {
    if (fetchButton.dataset.state) return;
    fetchButton.dataset.state = 'busy';
    const size = act.need('[data-size="0"]');
    const bar = act.need('[data-bar]');
    const begin = performance.now();
    const run = (now: number) => {
      const t = still() ? 1 : clamp((now - begin) / 1500, 0, 1);
      bar.style.transform = `scaleX(${t})`;
      put(size, t < 1 ? `${Math.round(t * 100)}% · ${(t * 2.1).toFixed(1)} / 2.1 MB` : '已保存到手机');
      if (t < 1) return void requestAnimationFrame(run);
      fetchButton.dataset.state = 'done';
      fetchButton.textContent = '已下载';
    };
    requestAnimationFrame(run);
  });
  const answers = act.all<HTMLButtonElement>('[data-answer]');
  answers.forEach((b) =>
    act.click(b, () => {
      const reply = act.need('[data-reply]');
      const begin = performance.now();
      for (const el of [...answers, act.need('[data-ask]')]) el.hidden = true;
      reply.hidden = false;
      reply.innerHTML = `<b>›</b> ${b.dataset.answer}`;
      const run = (now: number) => {
        const t = still() ? 1 : clamp((now - begin) / 2200, 0, 1);
        put(act.need('[data-count]'), String(Math.round(31 + 17 * t)));
        act.need('[data-done-bar]').style.width = `${((31 + 17 * t) / 48) * 100}%`;
        if (t < 1) return void requestAnimationFrame(run);
        const ok = document.createElement('span');
        ok.textContent = b.dataset.answer === '保住清楚' ? '✓ 都好了，最大 3.1 MB' : '✓ 都好了，最大 2.0 MB';
        reply.appendChild(ok);
      };
      requestAnimationFrame(run);
    }),
  );
  const send = act.need<HTMLButtonElement>('[data-send]');
  act.click(send, () => {
    if (send.dataset.state) return;
    send.dataset.state = 'done';
    send.textContent = '已添加到 Mac';
    act.need('.co-scan').dataset.sent = '';
  });

  /* ---------- 尺寸 ---------- */
  act.size(stage, () => {
    const style = getComputedStyle(stage);
    k = Number.parseFloat(style.getPropertyValue('--k-js')) || stage.clientWidth / 1300;
    const wide = roomy();
    if (!wide) k = 0.9;
    stage.style.setProperty('--k', String(k));
    const middle = stage.clientWidth / 2 / k;
    // 窄屏：把手机放到中间，窗和手机的相对位置不变。
    const shift = wide ? 0 : middle - HAND.from;
    stage.style.setProperty('--x', px(shift * k));
    from = HAND.from;
    to = wide ? HAND.to : HAND.from - 36;
    travel = wide ? HAND.from - HAND.to : 560;
    slip = wide ? 0 : -shift - 40;
    const row = act.need('.co-stops').getBoundingClientRect();
    marks = stops.map((b) => {
      const box = b.getBoundingClientRect();
      return { x: box.left - row.left, w: box.width };
    });
    draw();
  });

  /* ---------- 机身：反光取自走到的地方 ---------- */
  const canvas = act.need<HTMLCanvasElement>('canvas.co-body');
  const device = createDevice(canvas, places.length);
  let lit = false;
  let key = '';
  let slow = 0;
  let sharp = 1;
  if (device) {
    canvas.addEventListener('webglcontextlost', () => flat(), { signal: act.signal });
    const flat = () => {
      lit = false;
      hand.removeAttribute('data-live');
      glass.style.transform = '';
      slow = -1;
    };
    loadImage(at('scroll-small'))
      .then((image) => {
        const small = document.createElement('canvas');
        small.width = 512;
        small.height = 320;
        const c = small.getContext('2d');
        places.forEach((_, i) => {
          c?.drawImage(image, ((image.width - image.height * 1.6) * i) / LAST, 0, image.height * 1.6, image.height, 0, 0, 512, 320);
          device.place(i, small);
        });
        lit = slow >= 0;
      })
      .catch(() => {});
    act.frame((_now, dt) => {
      if (!lit) return;
      if (dt > 0.045) slow++;
      else if (slow > 0) slow -= 0.5;
      if (slow > 40) {
        slow = 0;
        if (sharp < 1) return flat();
        sharp = 0.6;
      }
      // 走得越快侧得越多，停下来就摆正，好和桌上那扇窗对齐。
      const want = still() ? 0 : clamp(speed * 26, -15, 15);
      tilt += (want - tilt) * Math.min(1, dt * 9);
      if (!dragging && Math.abs(speed) < 0.001 && Math.abs(tilt) < 0.02) tilt = 0;
      pose.yaw = tilt;
      pose.roll = -tilt * 0.12;
      pose.pitch = Math.abs(tilt) * 0.18;
      const t = w * LAST;
      const now = `${tilt.toFixed(2)}|${t.toFixed(2)}|${canvas.clientWidth}|${sharp}`;
      if (now === key) return;
      key = now;
      const i = Math.min(LAST - 1, Math.floor(t));
      if (device.draw(pose, [W, HAND.h], i, i + 1, t - i, sharp)) {
        hand.dataset.live = '';
        glass.style.transform = tilt ? poseCss(pose) : '';
      }
    });
    act.end(() => device.dispose());
  }

  // 第一次看见时，手机自己往前带一小步再回来。
  act.once(() => {
    go.to(0.05);
    act.later(() => act.touched() || go.to(0), 620);
  }, 1100);
  // 长卷后半段等首屏安顿好再取。
  act.later(() => warm(act.all<HTMLImageElement>('.co-land img')), 1800);
  root.dataset.on = '';
  lens.removeAttribute('data-first');
  return () => act.dispose();
}
