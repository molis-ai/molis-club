'use client';

import { Plus, RotateCcw } from 'lucide-react';
import type { PointerEvent } from 'react';
import { accounts, projection } from '../../../content/site/work-desktop';
import type { Vars } from '../../_site/ui';
import { ToolRequest } from './work-scenes';
import {
  confirmedPoint,
  end,
  pivot,
  recorded,
  start,
  trend,
  x,
  y,
} from './forecast-geometry';

export type Assumptions = { rate: number; early: number };
export const baseline: Assumptions = {
  rate: (100 * accounts.confirmed) / accounts.remaining,
  early: 0,
};

function Curve({
  value,
  draft,
  change,
}: {
  draft: boolean;
  value: Assumptions;
  change: (v: Assumptions) => void;
}) {
  const { total } = projection(value.rate, value.early);
  const target = y(accounts.target);
  const update = (event: PointerEvent<SVGCircleElement>) => {
    const ctm = event.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!ctm) return;
    const { y: py } = new DOMPoint(
      event.clientX,
      event.clientY,
    ).matrixTransform(ctm.inverse());
    const guess =
      ((284 - py) / 2.17 - accounts.received - value.early) /
      accounts.remaining;
    const rate = Math.max(0, Math.min(100, Math.round(guess * 20) * 5));
    if (rate !== value.rate) change({ ...value, rate });
  };
  return (
    <svg
      viewBox="0 0 680 325"
      className="m-d-curve"
      aria-label={
        draft
          ? '已到账 68 万，待收 40 万，客户已确认其中 24 万'
          : '4 月 20 日已到账 68 万，预计月底回款 ' + total + ' 万，目标 100 万'
      }
    >
      <defs>
        <linearGradient id="work-actual" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#356ffc" stopOpacity=".24" />
          <stop offset="1" stopColor="#527af1" stopOpacity=".015" />
        </linearGradient>
        <linearGradient id="work-predict" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#587aff" stopOpacity=".33" />
          <stop offset="1" stopColor="#587aff" stopOpacity=".015" />
        </linearGradient>
        <pattern
          id="work-hatching"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M0 0V6" stroke="#506ff9" strokeWidth="1.2" opacity=".24" />
        </pattern>
      </defs>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <text
            x="27"
            y={y(v) + 5}
            className={v % 50 ? 'm-d-tick' : undefined}
            textAnchor="end"
          >
            {v}
          </text>
          <path
            d={'M44 ' + y(v) + 'H649'}
            stroke={v === 100 ? '#d6915f' : '#e3e7ee'}
            strokeDasharray={v === 100 ? '5 5' : ''}
          />
        </g>
      ))}
      {[1, 5, 10, 15, 20, 25, 30].map((day) => (
        <text
          key={day}
          className={
            day === 5 || day === 15 || day === 25 ? 'm-d-tick' : undefined
          }
          x={x(day)}
          y="311"
          style={{ fill: day === 20 ? '#323941' : undefined }}
          textAnchor="middle"
        >
          {day === 1 ? '4 月 1 日' : day === 20 ? '今天' : day + ' 日'}
        </text>
      ))}
      <text x="44" y={target - 12} style={{ fill: '#a0512a' }}>
        月目标 100 万
      </text>
      <path
        className="m-d-earned"
        d={recorded + 'V284H44Z'}
        fill="url(#work-actual)"
      />
      <path
        d={recorded}
        className="m-d-earned"
        stroke="#3467db"
        strokeWidth="3.6"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={'M' + pivot + ' 37V284'}
        stroke="#9caec9"
        strokeDasharray="3 4"
      />
      <g className="m-d-pending" aria-hidden={!draft}>
        <text x={546} y={107} textAnchor="middle">
          待收 40 万
        </text>
        {Array.from({ length: accounts.remaining }, (_, i) => {
          // 每格一万元。按邮件确认的 24 格汇入虚线，其余 16 格只淡出。
          const col = 487 + (i % 8) * 15;
          const row = 134 + Math.floor(i / 8) * 15;
          const agreed = i < accounts.confirmed;
          const target = agreed ? confirmedPoint(i) : null;
          return (
            <rect
              key={i}
              x={col}
              y={row}
              width={11}
              height={11}
              rx={2.5}
              fill={agreed ? '#577dd3' : '#d8deea'}
              className={agreed ? 'm-d-confirmed' : undefined}
              style={
                target
                  ? ({
                      '--to-x': target[0] - col - 5.5 + 'px',
                      '--to-y': target[1] - row - 5.5 + 'px',
                      '--order': i * 13 + 'ms',
                    } as Vars)
                  : undefined
              }
            />
          );
        })}
        <text x={546} y={252} className="m-d-curve-value" textAnchor="middle">
          已确认 24 万 · 60%
        </text>
      </g>
      <g className="m-d-cone" aria-hidden={draft}>
        {['url(#work-predict)', 'url(#work-hatching)'].map((fill) => (
          <path
            key={fill}
            fill={fill}
            d={trend(total) + 'V284H' + pivot + 'Z'}
          />
        ))}
        {/* 扇面每条线都是一组可重算的假设，间隔与到账率滑块相同。 */}
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={trend(projection(i * 5, value.early).total)}
            stroke="#406afa"
            strokeWidth="1.2"
            opacity={0.24 - Math.abs(i * 5 - value.rate) * 0.0019}
            fill="none"
          />
        ))}
        <path
          d={trend(total)}
          stroke="#315aec"
          strokeWidth="3.4"
          strokeDasharray="8 5"
          fill="none"
        />
        <g
          className="m-d-handle"
          transform={'translate(' + end + ' ' + y(total) + ')'}
        >
          <circle r="16" fill="#3467db" opacity=".12" />
          <circle r="7" fill="#3467db" stroke="white" strokeWidth="3" />
          <circle
            r="23"
            fill="transparent"
            className="m-d-pointer"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e);
            }}
          />
          <text
            y={total >= 90 ? 34 : -18}
            textAnchor="middle"
            className="m-d-curve-value"
          >
            <tspan className="m-d-narrow">预计 </tspan>
            {total} 万
          </text>
        </g>
      </g>
      <circle
        cx={pivot}
        cy={start}
        r="6"
        stroke="white"
        strokeWidth="2.5"
        fill="#3467db"
      />
      <text
        x={pivot}
        y={start - 17}
        textAnchor="middle"
        className="m-d-curve-value"
      >
        <tspan className="m-d-narrow">已收 </tspan>68 万
      </text>
    </svg>
  );
}

function Slider({
  label,
  unit,
  max,
  step,
  number,
  onChange,
}: {
  label: string;
  unit: string;
  max: number;
  step: number;
  number: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="m-d-slider">
      <span>
        {label}
        <b>
          {number}
          {unit}
        </b>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={number + unit}
        min={0}
        max={max}
        step={step}
        value={number}
        style={{ '--fill': (100 * number) / max + '%' } as Vars}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      />
    </label>
  );
}

export function Forecast({
  value,
  draft = false,
  change,
  refine,
}: {
  draft?: boolean;
  refine?: () => void;
  value: Assumptions;
  change: (v: Assumptions) => void;
}) {
  const { total, verdict, due } = projection(value.rate, value.early);
  return (
    <div className="m-d-tool-body m-d-forecast">
      <div className="m-d-plot">
        {draft ? (
          <div className="m-d-building-title">
            工作简报<span>4 月收款明细</span>
          </div>
        ) : (
          <div className="m-d-forecast-legend">
            <span>已到账</span>
            <span>推演</span>
            <fieldset className="m-d-filters" aria-label="回款预设">
              <button
                type="button"
                aria-pressed={value.rate === 60 && value.early === 0}
                onClick={() => change(baseline)}
              >
                按邮件确认
              </button>
              <button
                type="button"
                aria-pressed={value.rate === 80 && value.early === 0}
                onClick={() => change({ rate: 80, early: 0 })}
              >
                刚好达标
              </button>
            </fieldset>
          </div>
        )}
        <Curve draft={draft} value={value} change={change} />
      </div>
      {draft ? (
        <ToolRequest example="forecast" />
      ) : (
        <div className="m-d-parameters">
          <div className="m-d-result" aria-live="polite" aria-atomic="true">
            <span>预计月底回款</span>
            <button
              title="还原为台账数据"
              aria-label="还原为台账数据"
              type="button"
              disabled={value.early === 0 && value.rate === 60}
              onClick={() => change(baseline)}
            >
              <RotateCcw />
            </button>
            <div>
              <b data-finding="">
                <strong>{total}</strong> 万
              </b>{' '}
              <span data-met={total >= accounts.target}>{verdict}</span>
            </div>
            <small>
              实收 68 万 + 预计 {due} 万
              {!refine && ' + 提前 ' + value.early + ' 万'}
            </small>
          </div>
          <Slider
            label="本月余款到账率"
            unit="%"
            max={100}
            step={5}
            number={value.rate}
            onChange={(rate) => change({ ...value, rate })}
          />
          {refine ? (
            <button type="button" className="m-d-upgrade" onClick={refine}>
              <Plus />
              增加提前到账滑块
            </button>
          ) : (
            <Slider
              label="下月提前到账"
              unit=" 万"
              max={12}
              step={1}
              number={value.early}
              onChange={(early) => change({ ...value, early })}
            />
          )}
        </div>
      )}
    </div>
  );
}
