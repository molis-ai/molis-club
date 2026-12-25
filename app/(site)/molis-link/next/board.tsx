'use client';

import type { ReactNode } from 'react';
import { ActHead } from '../../../_site/matrix/title';
import { Act } from '../act';
import { clamp, type Live } from '../motion';
import { quote } from './rules';

function setup(act: Live, root: HTMLElement) {
  const white = act.need('.nx-white');
  const pen = act.need('.nx-pen');
  const slide = act.need<HTMLInputElement>('.nx-pen input');
  const ui = act.need('.nx-ui');
  const range = act.need<HTMLInputElement>('.nx-sets input', ui);
  let sets = 600;
  let stops = 1;
  let whole = false;
  let m = 23;
  const show = act.follow(
    () => m,
    (x) => {
      m = x;
      ui.style.setProperty('--m', x.toFixed(2));
      act.need('.nx-num', ui).textContent = Math.round(x) + '%';
      ui.toggleAttribute('data-low', x < 20);
      act.need('.nx-go', ui).textContent =
        x < 20 ? '先给负责人看' : '可以直接报价';
    },
    { stiffness: 130, damping: 15, rest: 0.01 },
  );
  function count() {
    const { buy, ship, margin } = quote(sets, stops, whole);
    act.need('[data-v=sets]', ui).textContent = sets + ' 套';
    act.need('[data-v=stops]', ui).textContent = stops + ' 处';
    act.need('[data-v=buy]', ui).textContent = buy + ' 元';
    act.need('[data-v=ship]', ui).textContent = ship + ' 元';
    act.need('[data-v=why]', ui).textContent = !whole
      ? '每个地址单独算'
      : sets >= 500
        ? '整张采购单，满 500 套'
        : '整张采购单，不满 500 套';
    for (const b of act.all<HTMLButtonElement>('[data-stops]', ui))
      b.setAttribute('aria-pressed', String(Number(b.dataset.stops) === stops));
    const asked = !whole && stops === 3;
    ui.toggleAttribute('data-asked', asked);
    act.need<HTMLButtonElement>('.nx-note button', ui).disabled = !asked;
    show.to(margin);
  }
  range.addEventListener(
    'input',
    () => {
      sets = Number(range.value);
      count();
    },
    { signal: act.signal },
  );
  for (const b of act.all<HTMLButtonElement>('[data-stops]', ui))
    act.click(b, () => {
      stops = Number(b.dataset.stops);
      count();
    });
  act.click(act.need('.nx-note button', ui), () => {
    whole = true;
    count();
  });

  let p = 0.36;
  const put = (x: number, v = 0) => {
    p = clamp(x, 0, 1);
    root.style.setProperty('--p', p.toFixed(4));
    root.style.setProperty(
      '--by',
      (Math.sin(p * 34) * 26 + Math.sin(p * 11) * 34).toFixed(1) + 'px',
    );
    root.style.setProperty('--tilt', clamp(v * 14, -22, 22).toFixed(1) + 'deg');
    root.toggleAttribute('data-done', p > 0.99);
    ui.inert = p < 0.6;
    slide.value = String(Math.round(p * 100));
  };
  const go = act.follow(() => p, put, { stiffness: 42, damping: 12 });
  act.drag(pen, {
    start: () => {
      go.stop();
      return p;
    },
    move: (dx, _, from, vx) => put(from + dx / white.clientWidth, vx),
    end: (_, vx) => {
      const land = p + (vx * 160) / white.clientWidth;
      go.to(
        land > 0.86 ? 1 : clamp(land, 0, 1),
        (vx * 1000) / white.clientWidth,
      );
    },
  });
  slide.addEventListener('input', () => go.to(Number(slide.value) / 100), {
    signal: act.signal,
  });
  put(p);
  count();
  act.once(() => go.to(1), 1000);
}

const Cell = ({
  name,
  value,
  v,
  className = '',
  children,
}: {
  name: string;
  value: string;
  v?: string;
  className?: string;
  children?: ReactNode;
}) => (
  <div className={`nx-cell ${className}`}>
    <small>{name}</small>
    <strong data-v={v}>{value}</strong>
    {children}
  </div>
);

/** 场景 01。草图擦成能用的工具；采购那句话，是看着算错的结果才说出口的。 */
export function Board() {
  return (
    <Act className="nx nx-board" setup={setup}>
      <div className="nx-white">
        <div className="nx-layer nx-ui">
          <Cell name="客户询价" value="600 套" v="sets" className="nx-sets">
            <input
              type="range"
              min={300}
              max={800}
              step={50}
              defaultValue={600}
              aria-label="套数"
            />
          </Cell>
          <Cell name="送到几处" value="1 处" v="stops">
            <div className="nx-seg">
              <button type="button" data-stops="1" aria-pressed="true">
                1 处
              </button>
              <button type="button" data-stops="3" aria-pressed="false">
                3 处
              </button>
            </div>
          </Cell>
          <Cell name="纸盒单价" value="66 元" v="buy">
            <small data-v="why">每个地址单独算</small>
            <div className="nx-note">
              <b>采购</b>
              等等，供应商按整张采购单给阶梯价。
              <button type="button" disabled>
                照这条改
              </button>
            </div>
          </Cell>
          <Cell name="每盒运费" value="11 元" v="ship" />
          <div className="nx-cell nx-gate">
            <div className="nx-dial">
              <div className="nx-bar">
                <i />
              </div>
              <output className="nx-num">23%</output>
              <div className="nx-floor">
                <span>低于 20%，先让我看一下</span>
              </div>
            </div>
            <div className="nx-go">可以直接报价</div>
          </div>
        </div>
        <div className="nx-layer nx-draw" aria-hidden="true">
          <Cell name="客户询价" value="多少套？" />
          <Cell name="送到几处" value="几个地址" />
          <Cell name="纸盒单价" value="满 500 便宜" />
          <Cell name="每盒运费" value="分几趟" />
          <div className="nx-cell nx-gate">
            <div className="nx-dial">
              <div className="nx-bar" />
              <div className="nx-floor">
                <span>低于 20%，先让我看一下</span>
              </div>
            </div>
            <div className="nx-go">报价 / 找我</div>
          </div>
        </div>
        <div className="nx-pen">
          <input
            type="range"
            min={0}
            max={100}
            defaultValue={100}
            aria-label="笔走到哪儿"
          />
          <svg viewBox="0 0 60 220" aria-hidden="true">
            <path d="M22 0h16v132l-8 26-8-26z" fill="#2f5f7a" />
            <path d="M22 0h7v132l1 26-8-26z" fill="#4c86a4" />
            <path d="M25 150l5 22 5-22z" fill="#1e1d1b" />
            <path d="M20 104h20v22H20z" fill="#f4f1ea" />
          </svg>
        </div>
      </div>
      <svg width="0" height="0" className="nx-defs" aria-hidden="true">
        <filter id="nx-rough">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".018"
            numOctaves="3"
            seed="4"
          />
          <feDisplacementMap in="SourceGraphic" scale="7" />
        </filter>
      </svg>
      <ActHead
        title="白板画到哪儿，工具就长到哪儿。"
        rest="平时怎么接单，画出来就能用。"
      />
      <span className="mx-sample">概念</span>
    </Act>
  );
}
