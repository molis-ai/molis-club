'use client';
import { memo, useId, useMemo, useState } from 'react';
import {
  clock,
  inkFor,
  luminance,
  mix,
  palette,
  skyAt,
  startVerdict,
  suggestedStart,
  sunsetLabels,
  sunsetLayouts,
  sunsetPoster,
  trackStops,
  type SunsetLayout,
} from '../../../../../content/site/work-story/home-gallery-sunset';
import { AgentMark } from '../kit';
import './sunset.css';

// 画廊 · 日落海报。海报是一张 360×540 的 SVG，全部颜色由开场时间算出来。

const HORIZON = 330;
const SUN_X = 122;
const STARS: readonly (readonly [number, number, number, number])[] = [
  [60, 48, 1.1, 0.9],
  [150, 96, 0.9, 0.7],
  [310, 150, 1.2, 0.8],
  [210, 40, 1, 1],
  [96, 150, 0.8, 0.6],
  [250, 182, 0.9, 0.55],
  [330, 58, 1.1, 0.85],
  [30, 110, 0.9, 0.7],
  [182, 158, 0.8, 0.5],
  [120, 30, 1, 0.9],
  [292, 232, 0.8, 0.45],
  [44, 208, 0.8, 0.4],
];
const HEADS: readonly (readonly [number, number, number])[] = [
  [196, 494, 6],
  [220, 500, 6.5],
  [246, 493, 6],
  [272, 501, 6.5],
  [298, 494, 6],
  [322, 500, 6],
  [344, 495, 5.5],
];
const pick = (hex: string) => (luminance(hex) > 0.36 ? '#2a2420' : '#fff6e6');

const Poster = memo(function Poster({
  minutes,
  layout,
  mini = false,
}: {
  minutes: number;
  layout: SunsetLayout;
  mini?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const sky = skyAt(minutes);
  const ink = inkFor(minutes, layout);
  const dark = Math.min(1, Math.max(0, -sky.altitude / 12));
  const sunY = HORIZON - sky.sunLift * 250;
  const low = Math.min(1, Math.max(0, 1 - sky.altitude / 9));
  const sand = mix(mix(sky.low, '#ead9bc', 0.6), '#34304a', dark * 0.72);
  const land = mix(sky.sea, '#1b1e34', 0.38 + dark * 0.3);
  const shade = mix(sand, '#1b1e34', 0.55);
  const footInk = pick(sand);
  const reflect = sky.altitude > -2 ? Math.min(1, Math.max(0, 1 - Math.abs(sky.altitude - 1) / 9)) : 0;
  const drop = layout === 'horizon' ? Math.min(1, Math.max(0, -sky.altitude / 6)) * 12 : 0;
  const { title, titleLines, series, date, place } = sunsetPoster;

  return (
    <svg
      className="m-wsg-sunset-art"
      viewBox="0 0 360 540"
      aria-hidden={mini || undefined}
    >
      {!mini && <title>{`海报：${title}，${clock(minutes)} 开场，${sky.phaseName}`}</title>}
      <defs>
        <linearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="0.6" stopColor={sky.mid} />
          <stop offset="1" stopColor={sky.low} />
        </linearGradient>
        <linearGradient id={`${uid}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(sky.low, sky.sea, 0.6)} />
          <stop offset="1" stopColor={mix(sky.sea, '#1c2143', 0.3)} />
        </linearGradient>
        <radialGradient id={`${uid}g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={mix(sky.low, '#fff3d0', 0.55)} stopOpacity={0.85 * sky.glow} />
          <stop offset="1" stopColor={sky.low} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}o`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="1" stopColor={mix('#ffe2a0', '#ff8d57', low)} />
        </radialGradient>
        <clipPath id={`${uid}c`}>
          <rect width="360" height={HORIZON} />
        </clipPath>
        <filter id={`${uid}b`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      <rect width="360" height={HORIZON} fill={`url(#${uid}s)`} />
      <g clipPath={`url(#${uid}c)`}>
        <ellipse cx={SUN_X} cy={HORIZON - 6} rx="230" ry="150" fill={`url(#${uid}g)`} />
        <circle cx={SUN_X} cy={sunY} r="23" fill={`url(#${uid}o)`} />
        <circle cx="268" cy="70" r="1.9" fill="#fffdf2" opacity={sky.firstStar} />
        {STARS.map(([x, y, r, k]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fffdf2" opacity={sky.stars * k} />
        ))}
      </g>

      <rect y={HORIZON} width="360" height="126" fill={`url(#${uid}w)`} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => (
        <ellipse
          key={k}
          cx={SUN_X + (k % 2 ? 3 : -2)}
          cy={HORIZON + 7 + k * 13}
          rx={34 - k * 3.4}
          ry="2.4"
          fill={mix('#fff1c9', sky.low, 0.25)}
          opacity={reflect * (1 - k / 8) * 0.9}
        />
      ))}
      <path
        d={`M360 286C340 292 322 297 304 307C286 317 262 323 232 ${HORIZON + 3}L360 ${HORIZON + 3}Z`}
        fill={land}
      />
      <path d="M0 452C90 438 200 446 360 434L360 540L0 540Z" fill={sand} />

      {/* 沙滩上的银幕：天黑下来才亮 */}
      <ellipse cx="272" cy="462" rx="74" ry="9" fill="#fff4d6" opacity={sky.screen * 0.32} />
      <rect
        x="222"
        y="388"
        width="100"
        height="62"
        fill="#fff4d6"
        opacity={sky.screen * 0.7}
        filter={`url(#${uid}b)`}
      />
      <path d="M232 446L226 468M312 446L318 468" stroke={shade} strokeWidth="2" strokeLinecap="round" />
      <rect x="226" y="392" width="92" height="54" rx="2.5" fill={mix('#d9d1c2', '#fffaf0', sky.screen)} stroke={shade} strokeWidth="1.4" />
      <g opacity={sky.screen}>
        <rect x="231" y="397" width="82" height="44" rx="1.5" fill="#f6d9a8" />
        <path d="M231 426C252 418 270 430 313 420L313 441L231 441Z" fill="#c98a6b" />
        <circle cx="290" cy="412" r="6" fill="#fff6e0" />
      </g>
      {HEADS.map(([x, y, r]) => (
        <g key={x} fill={shade}>
          <circle cx={x} cy={y} r={r} />
          <ellipse cx={x} cy={y + r + 7} rx={r + 4} ry="7" />
        </g>
      ))}

      {!mini && (
        <g fontWeight="300">
          {layout === 'top' && (
            <g fill={ink}>
              <text x="28" y="46" fontSize="11" letterSpacing="2.4">
                {series}
              </text>
              {titleLines.map((line, i) => (
                <text key={line} x="26" y={96 + i * 46} fontSize="40" letterSpacing="1.5">
                  {line}
                </text>
              ))}
            </g>
          )}
          {layout === 'horizon' && (
            <g fill={ink} textAnchor="middle">
              <text x="180" y={HORIZON - 64 + drop} fontSize="11" letterSpacing="2.4">
                {series}
              </text>
              <text x="180" y={HORIZON - 14 + drop} fontSize="37" letterSpacing="5">
                {title}
              </text>
            </g>
          )}
          {layout === 'vertical' && (
            <g fill={ink}>
              {Array.from(title).map((ch, i) => (
                <text key={`${ch}${i}`} x="316" y={76 + i * 45} fontSize="37" textAnchor="middle">
                  {ch}
                </text>
              ))}
              <text x="28" y="46" fontSize="11" letterSpacing="2.4">
                {series}
              </text>
            </g>
          )}
          <g fill={footInk}>
            <text x="28" y="500" fontSize="21" className="num">
              {clock(minutes)}
              <tspan fontSize="11.5" dx="6">
                {sunsetLabels.start}
              </tspan>
            </text>
            <text x="28" y="521" fontSize="10.5" letterSpacing="0.6" opacity="0.82">
              {date} · {place}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
});

const LAYOUT_ICON: Record<SunsetLayout, string> = {
  top: 'M5 6h10M5 9.5h7',
  horizon: 'M4 14.5h12M6 13h8',
  vertical: 'M15 5v10M12 5v6',
};

export function Thumb() {
  const stops = trackStops(7);
  return (
    <div className="m-wsg-sunset-thumb">
      <div className="m-wsg-sunset-thumb-b">
        <Poster minutes={19 * 60 + 25} layout="top" mini />
      </div>
      <div className="m-wsg-sunset-thumb-a">
        <Poster minutes={18 * 60 + 15} layout="top" mini />
        <span>{sunsetPoster.title}</span>
      </div>
      <i style={{ background: `linear-gradient(90deg, ${stops.join(',')})` }} />
    </div>
  );
}

export function Panel() {
  const [minutes, setMinutes] = useState<number>(sunsetPoster.initial);
  const [layout, setLayout] = useState<SunsetLayout>('top');
  const { from, to, step, sunset, lastBus, samples } = sunsetPoster;
  const sky = skyAt(minutes);
  const verdict = startVerdict(minutes);
  const best = suggestedStart();
  const stops = useMemo(() => trackStops(), []);
  const at = (m: number) => `${((m - from) / (to - from)) * 100}%`;
  const swatches = palette(minutes);

  return (
    <div className="m-wsg-sunset">
      <div className="m-wsg-sunset-strip">
        {samples.map((m) => (
          <button
            key={m}
            type="button"
            data-on={m === minutes || undefined}
            aria-label={`${clock(m)} 的天色`}
            aria-pressed={m === minutes}
            onClick={() => setMinutes(m)}
          >
            <Poster minutes={m} layout={layout} mini />
            <span className="num">{clock(m)}</span>
          </button>
        ))}
      </div>

      <div className="m-wsg-sunset-stage">
        <div className="m-wsg-sunset-poster">
          <Poster minutes={minutes} layout={layout} />
        </div>
        <div className="m-wsg-sunset-time">
          <div className="m-wsg-sunset-track" style={{ background: `linear-gradient(90deg, ${stops.join(',')})` }}>
            <i style={{ left: at(sunset) }} />
            <i data-best style={{ left: at(best) }} />
            <input
              type="range"
              min={from}
              max={to}
              step={step}
              value={minutes}
              aria-label="开场时间"
              aria-valuetext={`${clock(minutes)}，${sky.phaseName}`}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          </div>
          <div className="m-wsg-sunset-ticks num" aria-hidden="true">
            <span style={{ left: '0%' }}>{clock(from)}</span>
            <span style={{ left: at(sunset) }} data-mark>
              {sunsetLabels.sunset} {clock(sunset)}
            </span>
            <span style={{ left: at(best) }} data-mark="best">
              {sunsetLabels.suggested} {clock(best)}
            </span>
            <span style={{ left: '100%' }}>{clock(to)}</span>
          </div>
        </div>
      </div>

      <aside className="m-wsg-sunset-side">
        <p className="m-wsg-sunset-now">
          <b className="num">{clock(minutes)}</b>
          <span>
            {sunsetLabels.start} · {sky.phaseName}
          </span>
        </p>

        <dl className="m-wsg-sunset-facts num">
          <div>
            <dt>{sunsetLabels.sunset}</dt>
            <dd>{clock(sunset)}</dd>
          </div>
          <div>
            <dt>{sunsetLabels.suggested}</dt>
            <dd>{clock(best)}</dd>
          </div>
          <div data-warn={verdict.tone === 'late' || undefined}>
            <dt>{sunsetLabels.ends}</dt>
            <dd>{clock(verdict.ends)}</dd>
          </div>
          <div>
            <dt>{sunsetLabels.lastBus}</dt>
            <dd>{clock(lastBus)}</dd>
          </div>
        </dl>

        <div className="m-wsg-sunset-screen">
          <p>
            <span>{sunsetLabels.screen}</span>
            <b className="num">{Math.round(sky.screen * 100)}%</b>
          </p>
          <div>
            <i style={{ width: `${sky.screen * 100}%` }} />
          </div>
        </div>

        <div className="m-wsg-sunset-say" data-tone={verdict.tone}>
          <AgentMark size={22} />
          <div>
            <p aria-live="polite">{verdict.text}</p>
            {verdict.jump !== null && (
              <button type="button" className="m-ws-btn" onClick={() => setMinutes(verdict.jump ?? best)}>
                {sunsetLabels.jump(clock(verdict.jump))}
              </button>
            )}
          </div>
        </div>

        <ul className="m-wsg-sunset-palette" aria-label="这一刻的色板">
          {swatches.map((hex, i) => (
            <li key={i}>
              <i style={{ background: hex }} />
              <span className="num">{hex.toUpperCase()}</span>
            </li>
          ))}
        </ul>

        <div className="m-wsg-sunset-layouts">
          {sunsetLayouts.map((l) => (
            <button
              key={l.id}
              type="button"
              data-on={l.id === layout || undefined}
              aria-pressed={l.id === layout}
              onClick={() => setLayout(l.id)}
            >
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <rect x="2.5" y="1.5" width="15" height="17" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
                <path d={LAYOUT_ICON[l.id]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
              </svg>
              {l.name}
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
