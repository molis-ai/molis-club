'use client';

import { useId, useMemo } from 'react';
import { useReducedMotion } from '../../_site/motion';
import type { Vars } from '../../_site/ui';
import {
  describeRoom,
  roomScene,
  roomTarget,
  SEATS,
  VIEW,
  type Pose,
  type RoomState,
  type Shape,
} from './room-geometry';
import { useTween, type Plan } from './use-tween';

// 一间会自己重搭的白模型工作室。图形在 SVG 里，标注是叠在上面的文字：模型缩小时字号不跟着缩。

// 棋子一个接一个走进来，减人时倒着走出去；桌子、开口、审批台各走各的时长。
const pace: Plan = (live, target) => {
  const entering: number[] = [];
  const leaving: number[] = [];
  for (let j = 0; j < SEATS; j++) {
    const now = live[`t${j}`] ?? 0;
    const to = target[`t${j}`];
    if (to === 1 && now < 1) {
      entering.push(j);
      // 刚进门的直接认领新座位，不从旧座位滑过去
      if (now < 0.02) {
        live[`x${j}`] = target[`x${j}`];
        live[`y${j}`] = target[`y${j}`];
      }
    }
    if (to === 0 && now > 0) leaving.unshift(j);
  }
  return (key, from, to) => {
    if (key[0] === 't') {
      const j = Number(key.slice(1));
      return to > from
        ? {
            span: 80 + 620 * (1 - from),
            wait: entering.indexOf(j) * 95,
            linear: true,
          }
        : {
            span: 60 + 440 * from,
            wait: leaving.indexOf(j) * 60,
            linear: true,
          };
    }
    if (key === 'more' || key === 'out') return { span: 320 };
    if (key === 'mid' || key === 'glass' || key === 'leaf' || key === 'sys')
      return { span: 620 };
    return { span: 520 };
  };
};

function Mark({ shape, id }: { shape: Shape; id: string }) {
  const { k, pts, d, fill, stroke, sw, dash, op, fo, w, h, ...at } = shape;
  const paint = {
    fill:
      fill === 'beam' || fill === 'glass'
        ? `url(#${id}${fill})`
        : (fill ?? 'none'),
    stroke,
    strokeWidth: sw,
    strokeDasharray: dash,
    opacity: op,
    fillOpacity: fo,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
    vectorEffect: 'non-scaling-stroke' as const,
  };
  if (k === 'poly') return <polygon points={pts} {...paint} />;
  if (k === 'path') return <path d={d} {...paint} />;
  if (k === 'ellipse') return <ellipse {...at} {...paint} />;
  if (k === 'circle') return <circle {...at} {...paint} />;
  return <rect {...at} width={w} height={h} rx={2} {...paint} />;
}

function View({
  pose,
  state,
  labels,
  dim,
  alt,
}: {
  pose: Pose;
  state: RoomState;
  labels?: boolean;
  dim?: boolean;
  alt: string;
}) {
  const id = useId();
  const scene = roomScene(pose, state, { labels, dim });
  return (
    <div className="m-room">
      <span className="sr-only">{alt}</span>
      <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}beam`} x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0" stopColor="#2f5966" stopOpacity="0.34" />
            <stop offset="1" stopColor="#2f5966" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}glass`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#c3d8dd" stopOpacity="0.9" />
            <stop offset="1" stopColor="#e9f1f2" stopOpacity="0.6" />
          </linearGradient>
        </defs>
        {scene.shapes.map((shape, index) => (
          <Mark key={index} shape={shape} id={id} />
        ))}
      </svg>
      {scene.labels.map((label) => (
        <span
          key={`${label.text}${Math.round(label.x / 40)}`}
          className="m-room-lab"
          aria-hidden="true"
          data-tone={label.tone}
          data-align={label.align}
          data-minor={label.minor || undefined}
          data-turn={label.turn ? '' : undefined}
          style={
            {
              left: `${(label.x / VIEW.w) * 100}%`,
              top: `${(label.y / VIEW.h) * 100}%`,
              '--dx': `${label.dx ?? 0}px`,
              '--dy': `${label.dy ?? 0}px`,
              opacity: label.op,
            } as Vars
          }
        >
          {label.text}
          {label.sub ? <small>{label.sub}</small> : null}
        </span>
      ))}
    </div>
  );
}

/** 决策器里的那一间：状态一变，逐帧补间到新的样子。减少动态时直接换。 */
export function Room({ state }: { state: RoomState }) {
  const still = useReducedMotion();
  const { people, source, approval } = state;
  const target = useMemo(
    () => roomTarget({ people, source, approval }),
    [people, source, approval],
  );
  const pose = useTween(target, still, pace);
  return <View pose={pose} state={state} alt={describeRoom(state)} />;
}

/** 并排看时每栏顶上的小模型：同一画法，不带标注，不动。 */
export function RoomStill({ state, alt }: { state: RoomState; alt: string }) {
  return (
    <View
      pose={roomTarget(state)}
      state={state}
      labels={false}
      dim={false}
      alt={alt}
    />
  );
}
