import { mix } from './knot-plan';

// 站在线里的那个人：背影，照着首屏门口那个人画的——齐肩的头发、宽松的上衣、长裤、光脚。
// 单位：身高 100，(0, 0) 是头顶正中。右臂按 hold（0 垂着 → 1 抬起来拉着线）算出来，其余是固定的线。

export const HAIR =
  'M-5 8.4C-5.8 2.9-3.1 .1 .1 0C3.5 0 5.5 2.7 5.3 7.4C5.3 10.8 6 13.6 6.7 16.4C6.9 18 5.8 18.6 4.9 18.2C4.4 19.6 2.9 19.9 1.8 19.2C.6 20.4-1.1 20.2-1.9 19.1C-3.2 19.6-4.6 19-4.8 17.4C-5.6 14.4-4.8 11.6-5 8.4Z';
export const COAT =
  'M-4.9 16.6C-7.6 17.6-10.3 18-11.2 20.6C-10.6 25-9.3 28-9 32C-8.9 39-9.8 45.4-10 51.4C-4.6 53.2 4.8 53.2 10 51.4C9.7 45.4 8.8 39 9 32C9.3 28 10.6 25 11.2 20.6C10.3 18 7.6 17.6 5.2 16.6Z';
export const LEFT_ARM =
  'M-11.2 20.6C-13.2 26.6-14.4 36-14.9 44.6L-11 45.4C-10.6 38.6-9.6 33-9 28.4';
export const LEFT_HAND =
  'M-14.7 44.8C-15.3 47.4-15 50.2-13.8 50.8C-12.4 51-11.6 48.2-11.3 45.4';
export const TROUSERS =
  'M-9.4 52C-10.4 65-10.6 80-9.6 92.4C-6.8 93.4-3.6 93.4-1.4 92.8C-.8 82-.2 72 .2 62C.8 72 1.2 82 1.8 92.8C4.2 93.4 7.2 93.4 9.6 92.4C10.4 80 10.2 65 9.4 52C4.8 53.2-4.6 53.2-9.4 52Z';
export const FEET =
  'M-7.4 93C-7.7 95.6-8.6 97.4-7.8 98.8C-6.6 100-4 99.8-3.4 98.4C-3 96.8-3.4 95-3.6 93.2M7.6 93C7.9 95.6 8.8 97.4 8 98.8C6.8 100 4.2 99.8 3.6 98.4C3.2 96.8 3.6 95 3.8 93.2';
/** 衣褶、背缝、裤缝：细一档 */
export const FOLDS =
  'M.3 23C.7 31 .5 40 .2 47M-7.6 40C-6 42.6-5.6 45.4-6.2 48.6M7.4 38C6 41 5.8 44 6.5 47.4M-5.6 60C-6 70-5.8 80-5.4 88M5.8 60C6.3 70 6.1 80 5.7 88M-12.8 33.4C-11.9 34.4-11 34.4-10.2 33.8';
/** 头发里的几缕光 */
export const SHINE =
  'M-2.6 3.4C-3.6 7.6-3.4 12.4-2.6 16.6M.8 2.6C1 7.6 1 12.8 1.6 17.4M3.4 4.4C4 8.6 4.2 12.6 5 16';

/** 右臂：肩、肘、手三个点，袖子有宽度；返回袖子、手的线和手心的位置 */
export function rightArm(hold: number) {
  const elbow = { x: mix(13.1, 15.8, hold), y: mix(33, 32.4, hold) };
  const wrist = { x: mix(13, 25.4, hold), y: mix(45, 38.6, hold) };
  const dx = wrist.x - elbow.x;
  const dy = wrist.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  // 袖口垂直于小臂
  const nx = (-dy / len) * 2;
  const ny = (dx / len) * 2;
  const f = (value: number) => value.toFixed(2);
  const outer = { x: elbow.x - nx * 0.72 + 0.5, y: elbow.y - ny * 0.72 };
  const inner = { x: elbow.x + nx * 0.9, y: elbow.y + ny * 0.9 + hold * 1.2 };
  const sleeve =
    `M11.2 20.6Q${f(outer.x)} ${f(outer.y - 3)} ${f(outer.x)} ${f(outer.y)}` +
    `Q${f(mix(outer.x + 0.4, outer.x + 2, hold))} ${f(outer.y + 2)} ${f(wrist.x - nx)} ${f(wrist.y - ny)}` +
    `L${f(wrist.x + nx)} ${f(wrist.y + ny)}` +
    `Q${f(inner.x + dx * 0.3)} ${f(inner.y + dy * 0.36)} ${f(inner.x)} ${f(inner.y)}` +
    `Q${f(mix(10.4, 11, hold))} ${f(31)} 9 28.4`;
  const palm = {
    x: wrist.x + (dx / len) * 3.6,
    y: wrist.y + (dy / len) * 3.6,
  };
  const hand =
    `M${f(wrist.x - nx * 0.8)} ${f(wrist.y - ny * 0.8)}` +
    `Q${f(palm.x - nx * 0.9)} ${f(palm.y - ny * 0.9)} ${f(palm.x + (dx / len) * 1.6)} ${f(palm.y + (dy / len) * 1.6)}` +
    `Q${f(palm.x + nx * 0.8)} ${f(palm.y + ny * 0.8)} ${f(wrist.x + nx * 0.7)} ${f(wrist.y + ny * 0.7)}`;
  return { sleeve, hand, palm };
}
