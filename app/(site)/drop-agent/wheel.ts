// 轮盘的几何，和 DropAgent 的 EdgePlacement.swift 同一组数。
export const INNER = 64;
export const OUTER = 128;
const MIDDLE = 96;
const CAP = 32;
/** 离开外沿这么远就收起。 */
export const SLOP = 18;
/** 屏幕顶边让给浏览器的标签栏，不在这里展开。 */
export const TAB_SAFE = 80;
/** 拖了这么久才展开，毫秒。 */
export const REVEAL = 180;
/** 指到哪一瓣，那一瓣就放大到这么多。 */
export const HOT = 1.06;

const degree = Math.PI / 180;
/** 半瓣的角度：60 度一瓣，减去圆头和 8 度的缝。 */
const HALF = 30 - Math.atan(CAP / MIDDLE) / degree - 4;
const bearing = (index: number) => index * 60 - 90;
const polar = (radius: number, angle: number) => ({
  x: Math.cos(angle * degree) * radius,
  y: Math.sin(angle * degree) * radius,
});

/** 第几瓣的中心，相对圆心。从正上方起顺时针。 */
export const petalAt = (index: number) => polar(MIDDLE, bearing(index));

/** 一瓣的轮廓，以这一瓣的中心为原点。 */
export function petalPath(index: number) {
  const { x, y } = petalAt(index);
  const from = bearing(index) - HALF;
  const to = bearing(index) + HALF;
  const at = (radius: number, angle: number) => {
    const p = polar(radius, angle);
    return `${(p.x - x).toFixed(2)} ${(p.y - y).toFixed(2)}`;
  };
  return (
    `M${at(OUTER, from)}A${OUTER} ${OUTER} 0 0 1 ${at(OUTER, to)}` +
    `A${CAP} ${CAP} 0 0 1 ${at(INNER, to)}` +
    `A${INNER} ${INNER} 0 0 0 ${at(INNER, from)}` +
    `A${CAP} ${CAP} 0 0 1 ${at(OUTER, from)}Z`
  );
}

/** 指针落在哪：第几瓣、中间的空、瓣与瓣的缝，还是已经离开。 */
export function band(
  x: number,
  y: number,
): number | 'hole' | 'gap' | 'outside' {
  const radius = Math.hypot(x, y);
  if (radius > OUTER + SLOP) return 'outside';
  const angle = (Math.atan2(y, x) / degree + 480) % 360;
  const past = Math.max(0, Math.abs((angle % 60) - 30) - HALF) * degree;
  const off = Math.hypot(
    radius * Math.cos(past) - MIDDLE,
    radius * Math.sin(past),
  );
  if (off <= CAP) return Math.floor(angle / 60);
  return radius < INNER ? 'hole' : 'gap';
}

/** 从手去的方向先开。返回这一瓣离那个方向隔了几瓣，0 到 3。 */
export function turn(index: number, heading: number) {
  return Math.abs(((bearing(index) - heading + 540) % 360) - 180) / 60;
}
