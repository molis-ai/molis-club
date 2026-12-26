// 三页共用的弹簧。只推数字，画面由调用方写进样式。
export const still = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

type SpringOptions = {
  stiffness?: number;
  damping?: number;
  velocity?: number;
  /** 小于这个距离和速度就算停住 */
  rest?: number;
  onRest?: () => void;
};

/** 从 from 弹到 to，返回取消函数。减少动态时直接到位。 */
export function spring(
  from: number,
  to: number,
  onFrame: (value: number, velocity: number) => void,
  {
    stiffness = 170,
    damping = 24,
    velocity = 0,
    rest = 0.01,
    onRest,
  }: SpringOptions = {},
) {
  if (still()) {
    onFrame(to, 0);
    onRest?.();
    return () => {};
  }
  let x = from;
  let v = velocity;
  let last = 0;
  let frame = requestAnimationFrame(function step(now) {
    // 分小步积分，掉帧时也不会弹飞。
    let left = last ? Math.min(48, now - last) / 1000 : 1 / 60;
    last = now;
    while (left > 0) {
      const dt = Math.min(left, 1 / 240);
      v += (stiffness * (to - x) - damping * v) * dt;
      x += v * dt;
      left -= dt;
    }
    if (Math.abs(to - x) < rest && Math.abs(v) < rest * 10) {
      onFrame(to, 0);
      onRest?.();
      return;
    }
    onFrame(x, v);
    frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}
