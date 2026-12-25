import { petals, type Petal } from './samples';

// 对应 DropAgent 的轮盘：每瓣是半径 96、笔宽 64 的圆头弧线，中心留空，越过外沿 18 点就让开。
export const RING = 256;
const degree = Math.PI / 180;
const HALF = 26 * degree - Math.atan(32 / 96);

/** 花瓣中心相对圆心的位置，按 256 的盘面算。 */
export function petalAt(index: number, radius = 96) {
  const angle = (index * 60 - 90) * degree;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

/** 画一瓣用的弧线，描边 64、圆头。 */
export function petalPath(index: number) {
  const middle = (index * 60 - 90) * degree;
  const [a, b] = [middle - HALF, middle + HALF].map(
    (angle) =>
      `${(Math.cos(angle) * 96).toFixed(2)},${(Math.sin(angle) * 96).toFixed(2)}`,
  );
  return `M${a} A96,96 0 0 1 ${b}`;
}

/** 指针落在哪一瓣。瓣与瓣之间、圆心都不承接文件。 */
export function hit(x: number, y: number): Petal | 'outside' | null {
  const radius = Math.hypot(x, y);
  if (radius > 146) return 'outside';
  if (radius < 64 || radius > 128) return null;
  const angle = (Math.atan2(y, x) / degree + 480) % 360;
  const end = Math.max(0, Math.abs((angle % 60) - 30) * degree - HALF);
  const distance = Math.hypot(
    radius * Math.cos(end) - 96,
    radius * Math.sin(end),
  );
  return distance <= 32 ? petals[Math.floor(angle / 60)] : null;
}
