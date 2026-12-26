import type { Box } from './easel';

// 取景框：四个铜角各自贴着一块东西的四个角。换目标时像被吸过去，中途改主意就从此刻的位置接着走。

const CORNER = 13;

/** 把四个角摆到这一块上 */
export function setCorners(frame: HTMLElement, [l, t, r, b]: Box) {
  const at = [
    [l, t],
    [r - CORNER, t],
    [l, b - CORNER],
    [r - CORNER, b - CORNER],
  ];
  at.forEach(([x, y], i) => {
    const corner = frame.children[i] as HTMLElement | undefined;
    if (corner) corner.style.transform = `translate(${x}px, ${y}px)`;
  });
}

/** 台面露出多少算「到眼前」：屏幕矮、台面高的时候放低一点，不然永远够不着 */
export const enough = (stage: HTMLElement, want: number) =>
  Math.min(want, (0.8 * (window.innerHeight - 64)) / stage.offsetHeight);

/** 回到页面上的一块，放在眼前正中 */
export const scrollBack = (to: Element | null) =>
  to?.scrollIntoView({
    block: 'center',
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  });

export type Spring = {
  now: number[];
  to: number[];
  speed: number[];
};

export const spring = (from: readonly number[]): Spring => ({
  now: [...from],
  to: [...from],
  speed: from.map(() => 0),
});

/** 走一帧。返回还动不动 */
export function advance(s: Spring, dt: number, pull = 0.16, drag = 0.7) {
  const times = Math.max(1, Math.min(4, Math.round(dt / 16.7)));
  let moving = false;
  for (let n = 0; n < times; n++)
    s.now.forEach((value, i) => {
      s.speed[i] = (s.speed[i]! + (s.to[i]! - value) * pull) * drag;
      s.now[i] = value + s.speed[i]!;
    });
  s.now.forEach((value, i) => {
    if (Math.abs(s.speed[i]!) + Math.abs(s.to[i]! - value) > 0.25)
      moving = true;
  });
  if (!moving) s.now = [...s.to];
  return moving;
}

export const jump = (s: Spring, to: readonly number[]) => {
  s.now = [...to];
  s.to = [...to];
  s.speed = to.map(() => 0);
};
