'use client';

import { useState } from 'react';
import { asks, layers } from '../../../content/site/work-season';
import { FitStage } from '../../_site/work/story/kit';
import { Act, Foot, Frame, Painting } from './frame';

// 等轴投影：每一层是一张 392×216 的纸。线和点用同一套算式落位，所以钻下去正好对得上。
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
const ORIGIN = [452, 292] as const;
const GAP = 32;
const TOP = layers.length - 1;
const put = (x: number, y: number, z: number) =>
  [ORIGIN[0] + (x - y) * COS, ORIGIN[1] + (x + y) * SIN - z] as const;
const items = asks.map((ask, i) => ({ id: String(i), name: ask.q }));

/** 一句「为什么」，从今天这一层一直钻到当初定下它的那一层 */
export function OriginAct() {
  const [at, setAt] = useState(0);
  const ask = asks[at];
  const lift = (i: number) => i * GAP + (i > ask.layer ? 74 : 0);
  const from = put(ask.at[0], ask.at[1], lift(TOP));
  const to = put(ask.at[0], ask.at[1], lift(ask.layer));
  return (
    <Act id="wo-origin" name="origin">
      <Frame className="wo-origin">
        <Painting name="bay-dusk" at="100% 40%" />
        <FitStage width={1248} height={620}>
          {layers.map((layer, i) => {
            const [x, y] = put(0, 0, lift(i));
            return (
              <div
                key={layer.date}
                className="wo-sheet"
                data-top={i === TOP || undefined}
                data-hit={i === ask.layer || undefined}
                data-over={(i > ask.layer && i < TOP) || undefined}
                style={{ transform: `matrix(${COS}, ${SIN}, ${-COS}, ${SIN}, ${x}, ${y})`, zIndex: i + 1 }}
              >
                <time>{layer.date}</time>
                <b>{layer.title}</b>
                {layer.body.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            );
          })}
          <svg className="wo-drill" viewBox="0 0 1248 620" aria-hidden="true" key={at}>
            <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} pathLength={1} />
            <path d={`M${to[0]} ${to[1]}H880`} pathLength={1} />
            <circle cx={from[0]} cy={from[1]} r="6" />
            <circle cx={to[0]} cy={to[1]} r="9" />
          </svg>
          <blockquote key={'q' + at} style={{ top: Math.min(to[1] - 44, 470) }}>
            <small>{ask.who}</small>
            {ask.said}
          </blockquote>
        </FitStage>
      </Frame>
      <Foot items={items} active={String(at)} onPick={(id) => setAt(Number(id))} line={`${layers[ask.layer].date}，${layers[ask.layer].title}那天定的。`} />
    </Act>
  );
}
