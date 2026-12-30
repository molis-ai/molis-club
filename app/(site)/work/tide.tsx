import { useId } from 'react';
import { MapPin } from 'lucide-react';

/** 满潮时刻与周期（小时） */
export const HIGH = 18 + 52 / 60;
const PERIOD = 12.42;
export const level = (hour: number) =>
  1.7 + 1.1 * Math.cos((2 * Math.PI * (hour - HIGH)) / PERIOD);

const FROM = 12;
const TO = 24.6;
const NOW = 17 + 40 / 60;
const SUNSET = 19 + 41 / 60;
const SHOW = 20;
const W = 500;
const H = 126;
const round = (value: number) => Math.round(value * 10) / 10;

const week = [
  ['周三', 15, 2.3],
  ['周四', 16, 2.5],
  ['周五', 17, 2.7],
  ['周六', 18, 2.8],
  ['周日', 19, 2.8],
  ['周一', 20, 2.7],
  ['周二', 21, 2.5],
] as const;

/** 潮汐笔记：夏日放映季里长出来的插件界面，矢量自适应容器宽度 */
export function TideNotes({ animate = false }: { animate?: boolean }) {
  const id = useId();
  const x = (hour: number) => round(((hour - FROM) / (TO - FROM)) * W);
  const y = (metres: number) => round(H - 14 - (metres / 3.1) * (H - 26));
  const line = (a: number, b: number) => {
    const steps = Math.max(2, Math.round((b - a) * 8));
    return (
      'M' +
      Array.from({ length: steps + 1 }, (_, i) => {
        const hour = a + ((b - a) * i) / steps;
        return x(hour) + ' ' + y(level(hour));
      }).join('L')
    );
  };
  const base = H - 14;

  return (
    <div className="wo-tide" data-anim={animate || undefined}>
      <header>
        <div>
          <h3>西岸灯塔</h3>
          <p>周六，7 月 18 日 · 离满潮还有 1 小时 12 分</p>
        </div>
        <span>
          <MapPin size={13} aria-hidden="true" />
          换个地方
        </span>
      </header>
      <div className="wo-tide-week" aria-hidden="true">
        {week.map(([day, date, metres]) => (
          <span key={date} data-on={date === 18 || undefined}>
            <small>{day}</small>
            <b>{date}</b>
            <i style={{ height: round((metres - 2.2) * 12 + 2) }} />
          </span>
        ))}
      </div>
      <div className="wo-tide-card">
        <div className="wo-tide-high">
          <strong>18:52</strong>
          <div>
            <b>满潮 2.8 米</b>
            <p>01:05 退到 0.6 米</p>
          </div>
          <span>现在 2.6 米，还在涨</span>
        </div>
        <svg
          className="wo-tide-chart"
          viewBox={`0 0 ${W} ${H + 16}`}
          aria-hidden="true"
        >
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d6f88" stopOpacity=".3" />
            <stop offset="1" stopColor="#3d6f88" stopOpacity=".03" />
          </linearGradient>
          {[1, 2, 3].map((metres) => (
            <g key={metres}>
              <path className="grid" d={`M0 ${y(metres)}H${W}`} />
              <text y={y(metres) - 4}>{metres} 米</text>
            </g>
          ))}
          <rect
            className="dusk"
            x={x(SUNSET)}
            y="4"
            width={round(W - x(SUNSET))}
            height={base - 4}
          />
          <path
            className="water"
            fill={`url(#${id})`}
            d={`${line(FROM, TO)}V${base}H0Z`}
          />
          <path className="ahead" d={line(NOW, TO)} />
          <path className="past" d={line(FROM, NOW)} pathLength={1} />
          <path className="now" d={`M${x(NOW)} ${y(level(NOW))}V${base}`} />
          <circle className="dot" cx={x(NOW)} cy={y(level(NOW))} r="3.8" />
          <circle className="top" cx={x(HIGH)} cy={y(level(HIGH))} r="3" />
          <text className="peak" x={x(HIGH)} y={y(level(HIGH)) - 9}>
            满潮 18:52
          </text>
          <path
            className="show"
            d={`M${x(SHOW)} ${y(level(SHOW)) + 4}V${base}`}
          />
          <g transform={`translate(${x(SHOW) + 6} ${H - 38})`}>
            <rect width="66" height="18" rx="5" fill="#fff" />
            <text className="when" x="8" y="12.5">
              20:00 开场
            </text>
          </g>
          {[12, 14, 16, 18, 20, 22, 24].map((hour) => (
            <text
              key={hour}
              x={x(hour)}
              y={H + 8}
              textAnchor={hour === FROM ? 'start' : 'middle'}
            >
              {hour}:00
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}
