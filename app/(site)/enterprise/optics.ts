// 把平的窗口贴到画里的屏幕上：四个角定一个透视变换。全部是纯函数，tests/enterprise-studio.test.mjs 覆盖。

export type Point = { x: number; y: number };
/** 左上、右上、右下、左下 */
export type Quad = readonly [Point, Point, Point, Point];

const short = (n: number) => Number(n.toPrecision(7));

/** 宽 w 高 h 的元素变成这个四边形要用的 matrix3d（原点在左上角；Heckbert 的解法） */
export function matrix(w: number, h: number, [p0, p1, p2, p3]: Quad) {
  const dx1 = p1.x - p2.x;
  const dy1 = p1.y - p2.y;
  const dx2 = p3.x - p2.x;
  const dy2 = p3.y - p2.y;
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const k = (dx1 * sy - sx * dy1) / det;
  return `matrix3d(${[
    (p1.x - p0.x + g * p1.x) / w,
    (p1.y - p0.y + g * p1.y) / w,
    0,
    g / w,
    (p3.x - p0.x + k * p3.x) / h,
    (p3.y - p0.y + k * p3.y) / h,
    0,
    k / h,
    0,
    0,
    1,
    0,
    p0.x,
    p0.y,
    0,
    1,
  ]
    .map(short)
    .join(',')})`;
}

export const box = (x: number, y: number, w: number, h: number): Quad => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];
export const mix = (from: Quad, to: Quad, t: number) =>
  from.map((point, i) => ({
    x: point.x + (to[i].x - point.x) * t,
    y: point.y + (to[i].y - point.y) * t,
  })) as unknown as Quad;
