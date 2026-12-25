// 海岸长卷里用得着的几何和天色。画由 specs/matrix-products/link-unify/painter 画出来，坐标和它是同一套。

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

/* ---------- 天色：同一处画了四个时辰，叠在一起按太阳的高低露出来 ---------- */
export const hours = ['day', 'dusk', 'blue', 'night'] as const;
/** 太阳碰到海平线的那一刻 */
export const SEA = 0.72;
/** t：0 是下午五点半，1 是天黑透。返回后三层各露多少。 */
export const weights = (t: number) => [
  step(0.1, 0.46, t),
  step(0.5, 0.74, t),
  step(0.8, 1, t),
];
export type Rgb = readonly [number, number, number];
/** 和图层同样的叠法，混出这一刻的数 */
export const blend = (four: readonly number[], t: number) =>
  weights(t).reduce((now, w, i) => mix(now, four[i + 1], w), four[0]);
export const blendColor = (four: readonly Rgb[], t: number) =>
  [0, 1, 2].map((k) =>
    blend(
      four.map((c) => c[k]),
      t,
    ),
  ) as unknown as Rgb;
export const clock = (t: number) => {
  const m = Math.round(17 * 60 + 30 + (t / SEA) * 100);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
/** 太阳越低越红 */
export const sunColor = (t: number): Rgb => {
  const k = step(0.15, SEA, t);
  return [255, Math.round(mix(248, 214, k)), Math.round(mix(226, 150, k))];
};
const light = (c: Rgb) => {
  const [r, g, b] = c.map((x) =>
    x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [light(a), light(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};

/* ---------- 海报那件事：三个人各有一条线 ---------- */
export const words = {
  ink: [43, 40, 35],
  cream: [251, 243, 226],
} as const satisfies Record<string, Rgb>;
export type Word = keyof typeof words;
/** 标题背后那片天、整张画要用多少墨，四个时辰各量一次（painter/measure.mjs） */
export const behind: readonly Rgb[] = [
  [183, 192, 192],
  [191, 175, 174],
  [110, 108, 131],
  [73, 82, 112],
];
export const inks = [137, 148, 172, 183] as const;
export const INK_LIMIT = 178;
/** 字和天色分得开才算看得清 */
export const LEGIBLE = 3.4;
export function verdict(t: number, word: Word) {
  const sky = blendColor(behind, t);
  const other: Word = word === 'ink' ? 'cream' : 'ink';
  const now = contrast(words[word], sky);
  const ink = Math.round(blend(inks, t));
  return {
    /** 太阳挨到海面才算 */
    night: t >= SEA - 0.02,
    legible: now >= LEGIBLE,
    /** 换个颜色会更清楚 */
    swap: now < LEGIBLE && contrast(words[other], sky) > now * 1.2,
    ink,
    prints: ink <= INK_LIMIT,
  };
}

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
/** 反过来：画上横着的一点，对着桥的哪一段 */
export function alongBridge(x: number, w = 1300) {
  let [a, b] = [-0.2, 1.2];
  for (let i = 0; i < 24; i++) {
    const m = (a + b) / 2;
    if (onBridge(m, DECK, w).x < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
/** 车长 77.2 米，按桥长折算 */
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
