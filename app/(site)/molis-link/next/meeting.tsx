'use client';

import type { CSSProperties } from 'react';
import { still } from '../../../_site/matrix/spring';
import { ActHead } from '../../../_site/matrix/title';
import { Act } from '../act';
import { clamp, type Live } from '../motion';
import { ALL, FIRST, verdict } from './rules';

const [OPEN, CLOSE] = [12, 18];
/** 先搬上面一层，再从右往左搬底下的，剩下两箱留在地上。 */
const load = [10, 11, 12, 13, 9, 8, 7, 6, 5, 4, 3, 2];
const asks = ['周五到底有哪几家店做活动？', '剩下的，能不能搭下周的固定班车？'];
const at = (t: number) => ((t - OPEN) / (CLOSE - OPEN)) * 100;
const clock = (t: number) =>
  `${Math.floor(t)}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;

function setup(act: Live) {
  const yard = act.need('.nx-yard');
  const rule = act.need('.nx-rule');
  const cut = act.need('.nx-cut');
  const slide = act.need<HTMLInputElement>('.nx-cut input');
  const lorry = act.need('.nx-lorry');
  const ready = act.need('.nx-ready');
  const [q1, q2] = act.all<HTMLButtonElement>('.nx-asks button');
  let T = 16;
  let step = 0;
  let on: boolean | null = null;
  let size = 40;
  type Spot = { x: number; y: number };
  let lay: { a: Spot; b: Spot; r: number }[] = [];
  const gifts = act.all('.nx-gift').map((el, i) => {
    const g = { k: 0 };
    return {
      el,
      get: () => g.k,
      follow: act.follow(
        () => g.k,
        (x) => {
          g.k = x;
          place(i);
        },
        { stiffness: 95 + (i % 4) * 14, damping: 13.5 },
      ),
    };
  });
  function place(i: number) {
    const l = lay[i];
    if (!l) return;
    const k = gifts[i].get();
    const e = clamp(k, 0, 1);
    const air = Math.sin(Math.PI * e);
    const { style } = gifts[i].el;
    style.zIndex = e > 0.02 ? '3' : '1';
    style.width = size + 'px';
    style.transform = `translate(${(l.a.x + (l.b.x - l.a.x) * k).toFixed(1)}px, ${(l.a.y + (l.b.y - l.a.y) * k - air * size * 2.6).toFixed(1)}px) rotate(${(air * (i % 2 ? 12 : -9)).toFixed(1)}deg) scale(${(1 + (l.r - 1) * e).toFixed(3)})`;
  }
  act.size(yard, () => {
    const floor = yard.clientHeight;
    const width = lorry.offsetWidth;
    const left = lorry.offsetLeft;
    size = Math.min(yard.clientWidth * 0.043, floor * 0.185);
    const tall = 1.1;
    lay = gifts.map((_gift, i) => {
      const n = Math.max(0, load.indexOf(i));
      const s = width * 0.094;
      return {
        a: {
          x: (i % 10) * size * 1.08,
          y: floor - size * tall * (1 + Math.floor(i / 10)),
        },
        // 货厢在渲染图里的位置。
        b: {
          x: left + width * 0.062 + (n % 6) * s * 1.07,
          y: floor - width * 0.146 - s * tall * (1 + Math.floor(n / 6)) * 0.99,
        },
        r: s / size,
      };
    });
    act.need('.nx-stock').style.bottom = size * tall * 4 + 14 + 'px';
    gifts.forEach((_gift, i) => place(i));
  });
  function draw() {
    const done = step ? FIRST : ALL;
    const make = T >= done;
    cut.style.left = at(T) + '%';
    slide.value = String(Math.round(T * 12));
    slide.setAttribute('aria-valuetext', clock(T));
    act.need('b', cut).textContent = clock(T);
    ready.style.width = at(done) + '%';
    ready.toggleAttribute('data-late', !make);
    act.need('span', ready).textContent = step
      ? '先包 240 套，15:30 送到承运点'
      : '800 套整批包完';
    act.need('.nx-say').textContent = verdict(step, T);
    q1.setAttribute('aria-pressed', String(step > 0));
    q2.setAttribute('aria-pressed', String(step > 1));
    q2.disabled = step < 2 && !(step && make);
    const go = step > 0 && make;
    if (go === on) return;
    on = go;
    load.forEach((n, i) =>
      act.later(
        () => gifts[n].follow.to(on ? 1 : 0),
        still() ? 0 : (on ? i : load.length - 1 - i) * 42,
      ),
    );
  }
  const set = (t: number) => {
    T = clamp(Math.round(t * 12) / 12, 13, 17.75);
    draw();
  };
  act.click(q1, () => {
    step = step ? 0 : 1;
    draw();
  });
  act.click(q2, () => {
    step = step > 1 ? 1 : 2;
    draw();
  });
  act.drag(cut, {
    start: () => T,
    move: (dx, _, from) => set(from + (dx / rule.clientWidth) * (CLOSE - OPEN)),
  });
  slide.addEventListener('input', () => set(Number(slide.value) / 12), {
    signal: act.signal,
  });
  draw();
  act.once(() => {
    step = 1;
    draw();
  }, 2400);
}

/** 场景 04。先看见整批赶不上，才问得出那一句；答案一来，货就上了车。 */
export function Meeting() {
  return (
    <Act className="nx nx-dock" setup={setup}>
      <div className="nx-yard">
        <span className="nx-stock">能动用 280 套，缺的 520 套周四补齐</span>
        {Array.from({ length: 40 }, (_, i) => (
          <div
            key={i}
            className="nx-gift"
            data-due={i > 13 || undefined}
            style={
              { '--c': i % 10, '--l': Math.floor(i / 10) } as CSSProperties
            }
          >
            {i < 14 && (
              <img
                src="/site/link/gift.webp"
                alt=""
                width={203}
                height={228}
                loading="lazy"
              />
            )}
          </div>
        ))}
        <img
          className="nx-lorry"
          src="/site/link/truck.webp"
          alt=""
          width={1012}
          height={503}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="nx-rule">
        <div className="nx-ticks" aria-hidden="true">
          {[12, 13, 14, 15, 16, 17, 18].map((h) => (
            <span key={h} style={{ left: at(h) + '%' }}>
              {h}:00
            </span>
          ))}
        </div>
        <div className="nx-ready" data-late style={{ width: at(ALL) + '%' }}>
          <span>800 套整批包完</span>
        </div>
        <div className="nx-cut" style={{ left: at(16) + '%' }}>
          <input
            type="range"
            min={13 * 12}
            max={17.75 * 12}
            defaultValue={16 * 12}
            aria-label="承运点截单时间"
          />
          <b>16:00</b>
          <span>截单</span>
        </div>
      </div>
      <p className="nx-say" aria-live="polite">
        {verdict(0, 16)}
      </p>
      <div className="nx-asks">
        {asks.map((ask) => (
          <button key={ask} type="button" aria-pressed="false">
            {ask}
          </button>
        ))}
      </div>
      <ActHead
        title="会还没散，事情已经做了一半。"
        rest="结果先摆出来，才知道该问哪一句。"
      />
      <span className="mx-sample">概念</span>
    </Act>
  );
}
