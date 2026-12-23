'use client';

import { memo, useEffect, useRef } from 'react';
import { accounts, topics } from '../../../content/site/work-desktop';
import { end, pivot, recorded, start, trend, y } from './forecast-geometry';

// 每一条弧是同一张曲面上的一根线。只在挂载时绘制，滚动时只移动整幅画。
function drawField(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  ctx.setTransform(width / 1500, 0, 0, height / 860, 0, 0);
  type Stop = [number, string];
  function finish(x: number, y: number, dx: number, dy: number, stops: Stop[]) {
    const g = ctx.createLinearGradient(x, y, dx, dy);
    for (const [p, color] of stops) g.addColorStop(p, color);
    return g;
  }
  ctx.fillStyle = finish(0, 0, 1280, 630, [
    [0, '#101922'],
    [0.24, '#33485b'],
    [0.55, '#8f9fa9'],
    [0.84, '#e9dcd1'],
    [1, '#fef1d9'],
  ]);
  ctx.fillRect(0, 0, 1500, 860);
  function plane(n: number, stops: Stop[], curve: (t: number) => number[]) {
    const gradient = finish(0, 0, n, 0, stops);
    const strip = document.createElement('canvas');
    strip.width = n;
    strip.height = 1;
    const colors = strip.getContext('2d');
    if (!colors) return;
    colors.fillStyle = gradient;
    colors.fillRect(0, 0, n, 1);
    const data = colors.getImageData(0, 0, n, 1).data;
    for (let i = 0; i < n; i++) {
      const [x, y, a, b, c, d, e, f] = curve(i / n);
      const luma = i % 12 === 0 ? 11 : i % 12 === 1 ? -8 : 0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(a, b, c, d, e, f);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle =
        'rgb(' +
        [
          data[i * 4] + luma,
          data[i * 4 + 1] + luma,
          data[i * 4 + 2] + luma,
        ].join(',') +
        ')';
      ctx.stroke();
    }
  }
  plane(
    950,
    [
      [0, '#223141'],
      [0.24, '#465d70'],
      [0.55, '#93a7b8'],
      [0.76, '#d5d7d6'],
      [0.93, '#f9ebdc'],
      [0.992, '#fbb376'],
      [1, '#fff9ed'],
    ],
    (t) => [
      -50,
      -300 + 840 * t,
      200 + 210 * t,
      520 - 490 * t,
      600,
      150 - 640 * t,
      1300,
      -70 - 310 * t,
    ],
  );
  plane(
    1120,
    [
      [0, '#e9c2a7'],
      [0.21, '#f9e6d5'],
      [0.49, '#b2b2b5'],
      [0.75, '#637687'],
      [0.93, '#2d4156'],
      [1, '#192939'],
    ],
    (t) => [
      850 + t * 410,
      -50,
      1460,
      20 + 580 * t,
      1100 + 320 * t,
      860 - 530 * t,
      1660,
      1020 - 880 * t,
    ],
  );
  plane(
    1250,
    [
      [0, '#192532'],
      [0.22, '#374859'],
      [0.5, '#8fa1ad'],
      [0.74, '#d1d9da'],
      [0.91, '#faf2e3'],
      [0.965, '#ffbf8b'],
      [1, '#da8658'],
    ],
    (t) => [
      -70,
      300 + 590 * t,
      140 + 240 * t,
      790 + 170 * t,
      910 + 310 * t,
      460 + 490 * t,
      1640,
      -100 + 950 * t,
    ],
  );
  plane(
    790,
    [
      [0, '#fff3d9'],
      [0.024, '#f4b079'],
      [0.18, '#bf7861'],
      [0.53, '#614c55'],
      [0.86, '#2b3340'],
      [1, '#131d2c'],
    ],
    (t) => [
      260 + 890 * t,
      950,
      800 + 450 * t,
      730 + 180 * t,
      1300 + 180 * t,
      860 - 190 * t,
      1620,
      -90 + t * 930,
    ],
  );
}

export const Backdrop = memo(function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d', { alpha: false });
    if (ctx) drawField(ctx);
  }, []);
  return (
    <canvas
      className="m-d-backdrop"
      ref={ref}
      aria-hidden="true"
      width="2400"
      height="1376"
    />
  );
});

export function Spiral({
  cx,
  cy,
  count,
  color,
  scale = 1,
}: {
  cx: number;
  cy: number;
  count: number;
  color: string;
  scale?: number;
}) {
  return (
    <g fill={color}>
      {Array.from({ length: count }, (_, i) => {
        const r = Math.sqrt(i) * scale;
        return (
          <circle
            key={i}
            cx={(cx + Math.cos(i * 2.4) * r).toFixed(2)}
            cy={(cy + Math.sin(i * 2.4) * r).toFixed(2)}
            r={scale * 0.66}
            opacity={(0.7 + 0.3 * Math.cos(i * 3)).toFixed(2)}
          />
        );
      })}
    </g>
  );
}

// 工作简报里的资料缩略图，取自后面那件工具的数据。
export function Papers({ map }: { map: boolean }) {
  return (
    <div className="m-d-papers" aria-hidden="true">
      <div className="m-d-paper-back">
        <svg viewBox="0 0 240 258" fill="none">
          <rect x="25" y="24" width="78" height="7" rx="3.5" fill="#787d82" />
          {[50, 70, 90, 110, 130, 150, 170, 190, 210].map((y) => (
            <path
              key={y}
              d={'M25 ' + y + 'H214'}
              stroke="#dadee0"
              strokeWidth="4"
            />
          ))}
        </svg>
      </div>
      <div className="m-d-paper-front">
        <svg viewBox="0 0 240 258" fill="none">
          <rect x="24" y="24" width="54" height="7" rx="3.5" fill="#303642" />
          <rect x="24" y="41" width="120" height="4" rx="2" fill="#d4d8de" />
          {map ? (
            <>
              {[
                [78, 112],
                [161, 144],
                [94, 180],
                [151, 85],
                [51, 165],
              ].map(([x, y], i) => (
                <Spiral
                  key={x}
                  cx={x}
                  cy={y}
                  count={topics[i].count}
                  color={topics[i].color}
                  scale={4.4}
                />
              ))}
            </>
          ) : (
            <>
              <defs>
                <linearGradient id="brief-ink" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#4174e4" stopOpacity=".36" />
                  <stop offset="1" stopColor="#4174e4" stopOpacity=".03" />
                </linearGradient>
              </defs>
              {[83, 121, 159, 197].map((y) => (
                <path key={y} d={'M24 ' + y + 'H216'} stroke="#e2e4e9" />
              ))}
              <g transform="translate(11 59) scale(.33 .53)">
                <path d={recorded + 'V284H44Z'} fill="url(#brief-ink)" />
                <path
                  d={recorded}
                  stroke="#396ddd"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d={'M44 ' + y(accounts.target) + 'H624'}
                  stroke="#d47f48"
                  strokeDasharray="10 10"
                  strokeWidth="3"
                />
                <path
                  d={trend(accounts.received + accounts.confirmed)}
                  stroke="#396ddd"
                  strokeDasharray="12 10"
                  strokeWidth="5"
                />
                <ellipse
                  cx={pivot}
                  cy={start}
                  rx="12"
                  ry="7.5"
                  fill="#396ddd"
                />
                <ellipse
                  cx={end}
                  cy={y(accounts.received + accounts.confirmed)}
                  rx="12"
                  ry="7.5"
                  fill="#396ddd"
                />
              </g>
            </>
          )}
          <path
            d="M24 231H124 M153 231H216"
            stroke="#e4e7ea"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
