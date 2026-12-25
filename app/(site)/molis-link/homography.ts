export type Point = { x: number; y: number };
export type Quad = [Point, Point, Point, Point];
/** 3×3 投影矩阵，按行存。 */
export type Matrix = number[];

/** 把 w×h 的矩形（左上、右上、右下、左下）投到四边形上。 */
export function toQuad(w: number, h: number, [a, b, c, d]: Quad): Matrix {
  const dx = a.x - b.x + c.x - d.x;
  const dy = a.y - b.y + c.y - d.y;
  const ux = b.x - c.x;
  const uy = b.y - c.y;
  const vx = d.x - c.x;
  const vy = d.y - c.y;
  const det = ux * vy - uy * vx;
  const g = (dx * vy - dy * vx) / det;
  const k = (ux * dy - uy * dx) / det;
  return [
    (b.x - a.x + g * b.x) / w,
    (d.x - a.x + k * d.x) / h,
    a.x,
    (b.y - a.y + g * b.y) / w,
    (d.y - a.y + k * d.y) / h,
    a.y,
    g / w,
    k / h,
    1,
  ];
}

export function invert([a, b, c, d, e, f, g, h, i]: Matrix): Matrix {
  const A = e * i - f * h;
  const B = f * g - d * i;
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A,
    c * h - b * i,
    b * f - c * e,
    B,
    a * i - c * g,
    c * d - a * f,
    C,
    b * g - a * h,
    a * e - b * d,
  ].map((n) => n / det);
}

export function multiply(m: Matrix, n: Matrix): Matrix {
  return [0, 1, 2].flatMap((r) =>
    [0, 1, 2].map(
      (c) =>
        m[r * 3] * n[c] + m[r * 3 + 1] * n[c + 3] + m[r * 3 + 2] * n[c + 6],
    ),
  );
}

export function project(m: Matrix, { x, y }: Point): Point {
  const w = m[6] * x + m[7] * y + m[8];
  return {
    x: (m[0] * x + m[1] * y + m[2]) / w,
    y: (m[3] * x + m[4] * y + m[5]) / w,
  };
}

/** 写成 CSS 的 matrix3d。固定小数位，服务端和浏览器算出来的字符串一致。 */
export function css(m: Matrix) {
  const [a, b, c, d, e, f, g, h] = m.map((n) => n / m[8]);
  return `matrix3d(${[a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, 1]
    .map((n) => Number(n.toFixed(7)))
    .join(',')})`;
}
