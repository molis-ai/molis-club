import { useId } from 'react';
import { MapPin } from 'lucide-react';

/** 满潮的时刻，和两次满潮之间隔多久，都按小时算 */
export const HIGH = 18 + 52 / 60;
const PERIOD = 12.42;
/** 某个时刻的水位，单位米 */
export const level = (hour: number) =>
  1.7 + 1.1 * Math.cos((2 * Math.PI * (hour - HIGH)) / PERIOD);

const FROM = 12;
const TO = 24.6;
const NOW = 17 + 40 / 60;
const SUNSET = 19 + 41 / 60;
const SHOW = 20;
const H = 128;
const round = (value: number) => Math.round(value * 10) / 10;

function Chart({
  width,
  className,
  flip = false,
}: {
  width: number;
  className: string;
  /** 「开场」标在线的左边，窗口右侧被画框裁掉时用 */
  flip?: boolean;
}) {
  const id = useId();
  // 取一位小数：余弦的末位在服务端和浏览器可能不一样
  const x = (hour: number) => round(((hour - FROM) / (TO - FROM)) * width);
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
  const slim = width < 400;
  return (
    <svg
      className={'cl-chart ' + className}
      width={width}
      height={H + 14}
      viewBox={`0 0 ${width} ${H + 14}`}
      aria-hidden="true"
    >
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3d6f88" stopOpacity=".3" />
        <stop offset="1" stopColor="#3d6f88" stopOpacity=".03" />
      </linearGradient>
      {[1, 2, 3].map((metres) => (
        <g key={metres}>
          <path className="cl-grid" d={`M0 ${y(metres)}H${width}`} />
          <text y={y(metres) - 4}>{metres} 米</text>
        </g>
      ))}
      <rect
        className="cl-dusk"
        x={x(SUNSET)}
        y="4"
        width={round(width - x(SUNSET))}
        height={base - 4}
      />
      <path
        className="cl-water"
        fill={`url(#${id})`}
        d={`${line(FROM, TO)}V${base}H0Z`}
      />
      <path className="cl-ahead" d={line(NOW, TO)} />
      <path className="cl-past" d={line(FROM, NOW)} pathLength={1} />
      <path className="cl-now" d={`M${x(NOW)} ${y(level(NOW))}V${base}`} />
      <circle className="cl-dot" cx={x(NOW)} cy={y(level(NOW))} r="3.8" />
      <circle className="cl-top" cx={x(HIGH)} cy={y(level(HIGH))} r="3" />
      <text className="cl-peak" x={x(HIGH)} y={y(level(HIGH)) - 9}>
        满潮 18:52
      </text>
      <path
        className="cl-show"
        d={`M${x(SHOW)} ${y(level(SHOW)) + 4}V${base}`}
      />
      <g transform={`translate(${x(SHOW) + (flip || slim ? -66 : 5)} ${H - 38})`}>
        <rect width="61" height="17" rx="5" fill="#fff" />
        <text className="cl-when" x="7" y="12">
          20:00 开场
        </text>
      </g>
      {(slim ? [12, 16, 20, 24] : [12, 14, 16, 18, 20, 22, 24]).map((hour) => (
        <text
          key={hour}
          x={x(hour)}
          y={H + 6}
          textAnchor={hour === FROM ? 'start' : 'middle'}
        >
          {hour}:00
        </text>
      ))}
    </svg>
  );
}

const week = [
  ['周三', 15, 2.3],
  ['周四', 16, 2.5],
  ['周五', 17, 2.7],
  ['周六', 18, 2.8],
  ['周日', 19, 2.8],
  ['周一', 20, 2.7],
  ['周二', 21, 2.5],
] as const;

/** 潮汐笔记：这一页里拿来当例子的插件 */
export function TideNotes({ width, flip }: { width: number; flip?: boolean }) {
  return (
    <div className="cl-tide" style={{ width }}>
      <header>
        <div>
          <h3>西岸灯塔</h3>
          <p>周六，7 月 18 日 · 离满潮还有 1 小时 12 分</p>
        </div>
        <span>
          <MapPin aria-hidden="true" />
          换个地方
        </span>
      </header>
      <div className="cl-week" aria-hidden="true">
        {week.map(([day, date, metres]) => (
          <span key={date} data-on={date === 18}>
            <small>{day}</small>
            <b>{date}</b>
            <i style={{ height: round((metres - 2.2) * 12 + 2) }} />
          </span>
        ))}
      </div>
      <div className="cl-card">
        <div className="cl-high">
          <strong>18:52</strong>
          <div>
            <b>满潮 2.8 米</b>
            <p>01:05 退到 0.6 米</p>
          </div>
          <span>现在 2.6 米，还在涨</span>
        </div>
        <Chart width={width - 72} className="cl-wide" flip={flip} />
        <Chart width={268} className="cl-slim" />
      </div>
    </div>
  );
}
