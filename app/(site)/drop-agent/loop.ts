// 这一页所有会动的东西都在同一个循环里，按 1/240 秒小步积分，掉帧也不会弹飞。
export const still = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

type Tune = { m: number; k: number; c: number };
/** 花瓣用的那根弹簧，数值取自 DropAgent 的 EdgeDropView.swift。 */
export const PETAL: Tune = { m: 0.45, k: 420, c: 22 };

export class Spring {
  v = 0;
  to: number;
  /** 还要等多少秒才动，用来错峰。 */
  wait = 0;
  constructor(
    public x = 0,
    public tune: Tune = PETAL,
  ) {
    this.to = x;
  }
  step(dt: number) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    const { m, k, c } = this.tune;
    this.v += ((k * (this.to - this.x) - c * this.v) / m) * dt;
    this.x += this.v * dt;
  }
  set(x: number) {
    this.x = x;
    this.to = x;
    this.v = 0;
    this.wait = 0;
  }
  get rest() {
    const near = 0.002 * Math.max(1, Math.abs(this.to));
    return (
      this.wait <= 0 &&
      Math.abs(this.to - this.x) < near &&
      Math.abs(this.v) < near * 20
    );
  }
}

/** 每帧调用一次。steps 次小步，每步 dt 秒。返回 false 就停。 */
export type Frame = (dt: number, steps: number) => boolean;
const frames = new Set<Frame>();
let raf = 0;
let last = 0;

function tick(now: number) {
  const left = last ? Math.min(48, now - last) / 1000 : 1 / 60;
  last = now;
  const steps = Math.max(1, Math.ceil(left * 240));
  for (const frame of frames)
    if (!frame(left / steps, steps)) frames.delete(frame);
  raf = frames.size ? requestAnimationFrame(tick) : 0;
}
export function run(frame: Frame) {
  frames.add(frame);
  if (raf) return;
  last = 0;
  raf = requestAnimationFrame(tick);
}
export function stop(frame: Frame) {
  frames.delete(frame);
}

export const wait = (ms: number) =>
  new Promise<void>((done) => setTimeout(done, still() ? 0 : ms));
export const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
