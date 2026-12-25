'use client';

import { useEffect, useRef, useState } from 'react';

// 把一组数逐帧推向目标。目标换了，就从此刻的值接着走，不回到起点。
// 模型和叶片共用：几何由纯函数算，这里只管时间。

export type Values = Record<string, number>;
type Track = {
  from: number;
  to: number;
  start: number;
  span: number;
  linear: boolean;
};
type Pace = { span: number; wait?: number; linear?: boolean };
/** 目标换掉时调用一次：可以先改写当前值（新棋子直接认领座位），再返回每个键怎么走。传模块级的函数，保持同一个引用 */
export type Plan = (
  current: Values,
  target: Values,
) => (key: string, from: number, to: number) => Pace;

const settle = (t: number) => 1 - Math.pow(1 - t, 3);

export function useTween(target: Values, still: boolean, plan: Plan) {
  const [values, setValues] = useState(target);
  const current = useRef<Values>({ ...target });
  const tracks = useRef<Record<string, Track>>({});
  const frame = useRef(0);

  useEffect(() => {
    const now = performance.now();
    const live = current.current;
    const pace = plan(live, target);
    let changed = false;
    for (const key in target) {
      const to = target[key];
      const track = tracks.current[key];
      const from = live[key] ?? to;
      if ((track ? track.to : from) === to) continue;
      changed = true;
      if (still) {
        live[key] = to;
        delete tracks.current[key];
        continue;
      }
      const { span, wait = 0, linear = false } = pace(key, from, to);
      tracks.current[key] = { from, to, start: now + wait, span, linear };
    }
    if (!changed) return;
    if (still) {
      setValues({ ...live });
      return;
    }
    const step = (time: number) => {
      frame.current = 0;
      let moving = false;
      for (const key in tracks.current) {
        const { from, to, start, span, linear } = tracks.current[key];
        const t = Math.max(0, Math.min(1, (time - start) / span));
        live[key] = from + (to - from) * (linear ? t : settle(t));
        if (t >= 1) delete tracks.current[key];
        else moving = true;
      }
      setValues({ ...live });
      if (moving) frame.current = requestAnimationFrame(step);
    };
    if (!frame.current) frame.current = requestAnimationFrame(step);
  }, [target, still, plan]);

  useEffect(
    () => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
    },
    [],
  );
  return values;
}
