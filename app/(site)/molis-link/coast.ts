// 海岸长卷里用得着的几何。画由 specs/matrix-products/link-unify/painter 画出来，坐标和它是同一套。

const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const smooth = step;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x));

/** 长卷里取出来的画 */
export const at = (name: string) => `/site/link/coast/${name}.webp`;

/* ---------- 高架桥：站在山坡上（眼高 32 米）往南看 ---------- */
const EYE = 32;
const polar = (deg: number, r: number) =>
  [
    r * Math.sin((deg * Math.PI) / 180),
    r * Math.cos((deg * Math.PI) / 180),
  ] as const;
const A = polar(-23.5, 352);
const B = polar(26.5, 268);
const SPAN = Math.hypot(B[0] - A[0], B[1] - A[1]);
export const DECK = 20;
/** 十七孔，每两孔一根接触网立柱 */
export const POLE = 2 / 17;
/** 桥那幅画取的景 */
const VIEW = { left: -0.42, right: 0.34, bottom: -0.15, top: 0.2475 };

/** 桥上 s（0 是镇那头，1 是对岸）、离水面 z 米的一点，落在宽 w 的画上哪里 */
export function onBridge(s: number, z: number, w = 1300) {
  return project(s, z, VIEW, w / (VIEW.right - VIEW.left));
}
function project(
  s: number,
  z: number,
  view: { left: number; top: number },
  scale: number,
) {
  const x = A[0] + (B[0] - A[0]) * s;
  const y = A[1] + (B[1] - A[1]) * s;
  return {
    x: (Math.atan2(x, y) - view.left) * scale,
    y: (view.top - (z - EYE) / Math.hypot(x, y)) * scale,
  };
}
/** 同一座桥，在 4200 宽的长卷上 */
export const onScroll = (s: number, z: number) =>
  project(s, z, { left: -1.26, top: 0.255 }, 4200 / 2.52);

/** 车长 79.2 米，按桥长折算 */
export const TRAIN = 79.2 / SPAN;
/** 单张火车图的上下边，离水面多少米 */
export const COACH = { top: 24.61, bottom: 19.6 };
/** 只画到护墙上沿，下面被墙挡着 */
export const WALL = 20.72;

/* ---------- 换路：两根线，中间一段都够得着 ---------- */
export const NEAR_END = 0.7;
export const FAR_START = 0.44;
export type Route = 'near' | 'far';
export const reach = (s: number): Record<Route, boolean> => ({
  near: s <= NEAR_END,
  far: s >= FAR_START,
});
