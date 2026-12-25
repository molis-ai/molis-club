'use client';

import { useState } from 'react';
import { clock, tide } from './session';

const FROM = 12;
const TO = 24;
const SHOW = 19;
const W = 600;
const H = 186;
const x = (hour: number) => ((hour - FROM) / (TO - FROM)) * W;
const y = (hour: number) => H - 22 - tide(hour) * 52;
const line = Array.from({ length: 97 }, (_, i) => {
  const hour = FROM + i / 8;
  return `${x(hour).toFixed(1)},${y(hour).toFixed(1)}`;
}).join(' L');

/** 装好的插件长这样：模板改过之后，画周六傍晚的潮位。横向拖动看任一时刻。 */
export function Tide({ name }: { name: string }) {
  const [hour, setHour] = useState(SHOW);
  return (
    <div className="cl-tide">
      <h2>{name}</h2>
      <p>
        周六 {clock(hour)}
        <strong>
          {tide(hour).toFixed(1)}
          <small> 米</small>
        </strong>
      </p>
      <div className="cl-tide-chart">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <linearGradient id="cl-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5d8fa5" stopOpacity=".5" />
              <stop offset="1" stopColor="#5d8fa5" stopOpacity=".04" />
            </linearGradient>
          </defs>
          <path d={`M0,${H} L${line} L${W},${H} Z`} fill="url(#cl-sea)" />
          <path
            d={`M${line}`}
            fill="none"
            stroke="#3d6478"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={`M${x(SHOW)},${y(SHOW)} V${H}`}
            stroke="#a4552f"
            strokeDasharray="2 5"
          />
          <path
            d={`M${x(hour).toFixed(1)},${y(hour).toFixed(1)} V${H}`}
            stroke="#3d6478"
          />
          <circle
            cx={x(hour).toFixed(1)}
            cy={y(hour).toFixed(1)}
            r="6"
            fill="#fff"
            stroke="#3d6478"
            strokeWidth="2.5"
          />
        </svg>
        <input
          type="range"
          aria-label="查看潮位的时间"
          aria-valuetext={`${clock(hour)}，${tide(hour).toFixed(1)} 米`}
          min={FROM}
          max={TO}
          step={0.25}
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
        />
        <div className="cl-tide-hours" aria-hidden="true">
          <span>12:00</span>
          <span>16:00</span>
          <span>20:00</span>
          <span>24:00</span>
        </div>
      </div>
      <p>19:00 露天放映开场，海面正高。</p>
    </div>
  );
}
