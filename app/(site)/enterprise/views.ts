// 院子的七个观察者机位。数字和画画程序（specs/enterprise-rebuild/painter/garden.glsl.tpl 的 CAM 6–12）是同一套，
// 所以人名、屏幕、便签、飞过去的纸条都能准确落在画上：把屋里的一点投到画面里，得到百分比坐标。
import type { PersonId } from '../../../content/site/enterprise-studio.ts';
import type { Quad } from './optics.ts';

export type ViewId =
  | 'morning'
  | 'command'
  | 'noon'
  | 'board'
  | 'desk'
  | 'dusk'
  | 'night';
export type V3 = readonly [number, number, number];
export type Shape = 'wide' | 'tall';
/** 一张底图：宽、高、广角系数，和移轴移了多少（手机竖版横向不移） */
type Shot = { w: number; h: number; zoom: number };
type View = {
  eye: V3;
  to: V3;
  lens: number;
  /** 移轴：把人挪到画面上半边，下面的地板留给窗口 */
  shift: readonly [number, number];
  wide: Shot;
  tall: Shot;
  alt: string;
};

const wide = (h = 960, w = 1992): Shot => ({ w, h, zoom: 1 });
const tall = (zoom: number, h = 680): Shot => ({ w: 1000, h, zoom });

export const views: Record<ViewId, View> = {
  morning: {
    eye: [0.02, 3.05, -4.6],
    to: [0.24, 0.92, 3.7],
    lens: 1.17,
    shift: [0, 0.05],
    wide: wide(),
    tall: tall(0.8),
    alt: '清晨，从高处看整间工作室：一整面玻璃对着院子，五个人散开坐，每人两三块屏，一面大白板，地毯上睡着一只猫',
  },
  command: {
    eye: [0.1, 3.15, -4.5],
    to: [0.24, 0.92, 3.7],
    lens: 1,
    shift: [0, 0.27],
    wide: wide(1200),
    tall: tall(0.94),
    alt: '上午，五个人都在自己的屏幕前',
  },
  noon: {
    eye: [1.7, 2.95, -3.7],
    to: [0.75, 0.9, 3.9],
    lens: 1.12,
    shift: [-0.12, 0.17],
    wide: wide(),
    tall: tall(0.84),
    alt: '中午，林夏和周远隔着一条过道坐，一只黑猫走过去',
  },
  board: {
    eye: [-3.7, 2.85, -2.9],
    to: [1.75, 1, 3.9],
    lens: 1.06,
    shift: [-0.08, 0.05],
    wide: wide(),
    tall: tall(0.86),
    alt: '下午，陈默站在贴满便签的大白板前，第一天来的唐可坐在靠窗的位子上',
  },
  desk: {
    eye: [-2.3, 2.9, -3.5],
    to: [-0.6, 0.9, 3.6],
    lens: 1.1,
    shift: [-0.3, 0.1],
    wide: wide(),
    tall: tall(0.86),
    alt: '下午，阳光落在地上，主理人坐在三块屏前',
  },
  dusk: {
    eye: [1.4, 2.85, -3.6],
    to: [0.35, 0.9, 3.6],
    lens: 1.1,
    shift: [0.22, 0.1],
    wide: wide(),
    tall: tall(0.86),
    alt: '傍晚，灯笼亮了，窗外的树被晚霞照着',
  },
  night: {
    eye: [-0.1, 3, -4.2],
    to: [0.1, 0.95, 3.7],
    lens: 1.02,
    shift: [-0.22, 0.02],
    wide: wide(1254, 2160),
    tall: tall(0.62, 1500),
    alt: '夜里，人都走了，屏幕还亮着，窗外有月亮，猫睡在桌上和地毯上',
  },
};

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const n = Math.sqrt(dot(a, a));
  return [a[0] / n, a[1] / n, a[2] / n];
};

/** 屋里的一点在画面上的位置：左上角是 0，右下角是 100 */
export function project(id: ViewId, point: V3, shape: Shape = 'wide') {
  const view = views[id];
  const shot = view[shape];
  const forward = unit(sub(view.to, view.eye));
  const right = unit(cross([0, 1, 0], forward));
  const up = cross(forward, right);
  const d = sub(point, view.eye);
  const scale = (view.lens * shot.zoom) / dot(d, forward);
  const sx = shape === 'wide' ? view.shift[0] : 0;
  const sy = shape === 'wide' ? view.shift[1] : view.shift[1] * 0.6;
  return {
    x: 50 + ((dot(d, right) * scale + sx) / (shot.w / shot.h)) * 100,
    y: 50 - (dot(d, up) * scale + sy) * 100,
    /** 离镜头多远 */
    depth: dot(d, forward),
  };
}

/** 一块屏：离桌子中心的位置、转角、半宽半高（比真的大一号，退后看也认得出） */
type Monitor = { at: V3; turn: number; half: readonly [number, number] };
const S = 1.24;
const trio: Monitor[] = [
  {
    at: [-0.565 * S, 0.885 + 0.17 * S, 0.47],
    turn: -0.42,
    half: [0.265 * S, 0.17 * S],
  },
  { at: [0, 0.885 + 0.17 * S, 0.56], turn: 0, half: [0.285 * S, 0.17 * S] },
  {
    at: [0.565 * S, 0.885 + 0.17 * S, 0.47],
    turn: 0.42,
    half: [0.265 * S, 0.17 * S],
  },
];
/** 一横一竖 */
const pair: Monitor[] = [
  {
    at: [-0.13 * S, 0.883 + 0.192 * S, 0.55],
    turn: -0.06,
    half: [0.335 * S, 0.192 * S],
  },
  {
    at: [0.55 * S, 0.79 + 0.245 * S, 0.46],
    turn: 0.4,
    half: [0.165 * S, 0.245 * S],
  },
];
/** 五张桌子的位置和朝向。陈默站在白板前，靠窗那张桌子第一天给唐可坐 */
const desks: Record<PersonId, { at: V3; turn: number; monitors: Monitor[] }> = {
  me: { at: [-3.2, 0, 2.2], turn: 0.35, monitors: trio },
  lin: { at: [-1.25, 0, 3.55], turn: 0.12, monitors: pair },
  zhou: { at: [1.1, 0, 3.7], turn: -0.1, monitors: trio },
  su: { at: [2.55, 0, 2.15], turn: -0.75, monitors: pair },
  chen: { at: [-3.55, 0, 4.95], turn: -0.8, monitors: pair },
};
export const desksIn = Object.keys(desks) as PersonId[];

const swing = ([x, y, z]: V3, turn: number, at: V3): V3 => {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z];
};
const onDesk = (person: PersonId, point: V3): V3 =>
  swing(point, desks[person].turn, desks[person].at);

/** 桌面正中，台灯照亮的地方 */
export const deskOf = (person: PersonId): V3 => onDesk(person, [0, 0.76, 0.3]);

export const screensOf = (person: PersonId) => desks[person].monitors.length;
export const screenAt = (person: PersonId, index: number): V3 =>
  onDesk(person, desks[person].monitors[index].at);
/** 屏幕的高宽比：里面的小界面按宽 100 画 */
export const screenRatio = (person: PersonId, index: number) => {
  const [w, h] = desks[person].monitors[index].half;
  return h / w;
};
/** 这块屏在画面上的四个角：左上、右上、右下、左下 */
export function screenQuad(
  id: ViewId,
  person: PersonId,
  index: number,
  shape: Shape = 'wide',
): Quad {
  const { at, turn, half } = desks[person].monitors[index];
  const corner = (x: number, y: number) =>
    project(
      id,
      onDesk(person, swing([x * half[0], y * half[1], 0], turn, at)),
      shape,
    );
  return [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)];
}
/** 把宽 100 的平面贴到这块屏上要用的变换（底图像素）。屏很小，透视差可以忽略 */
export function screenMatrix(
  id: ViewId,
  person: PersonId,
  index: number,
  shape: Shape,
) {
  const { w, h } = views[id][shape];
  const [a, b, , d] = screenQuad(id, person, index, shape).map(({ x, y }) => ({
    x: (x / 100) * w,
    y: (y / 100) * h,
  }));
  const tallness = 100 * screenRatio(person, index);
  return [
    (b.x - a.x) / 100,
    (b.y - a.y) / 100,
    (d.x - a.x) / tallness,
    (d.y - a.y) / tallness,
    a.x,
    a.y,
  ]
    .map((n) => n.toFixed(4))
    .join(' ');
}
/** 一个人所有的屏合起来占的一块，点它就走近这张桌子 */
export function deskBox(id: ViewId, person: PersonId, shape: Shape) {
  const all = desks[person].monitors.flatMap((_, index) =>
    screenQuad(id, person, index, shape),
  );
  const x = Math.min(...all.map((point) => point.x));
  const y = Math.min(...all.map((point) => point.y));
  return {
    x,
    y,
    w: Math.max(...all.map((point) => point.x)) - x,
    h: Math.max(...all.map((point) => point.y)) - y,
  };
}

/** 名牌挂在头顶上方一点 */
export const headOf = (person: PersonId): V3 =>
  person === 'chen' ? [3.95, 1.95, 4.35] : onDesk(person, [0, 1.62, -0.32]);
/** 唐可坐在靠窗的位子上 */
export const newcomerAt: V3 = onDesk('chen', [0, 1.62, -0.32]);

/** 白板上的便签：五列三行，从左到右、从下到上 */
export const stickyAt = ([column, row]: readonly [number, number]): V3 => [
  4.84,
  1.66 + (0.12 + 0.25 * (row + 0.5)) * 1.08,
  4 - (0.36 + 0.125 * (column + 0.5)) * 2.15,
];

/** 正对院子的玻璃：里面的事，没人点头就出不去 */
export const glassAt: V3 = [1.9, 2.3, 6.45];
export const gardenAt: V3 = [2.6, 2.9, 11];

/** 两盏纸灯笼 */
export const lanterns: V3[] = [
  [-1.9, 2.72, 3.3],
  [1.75, 2.72, 3.4],
];

/** 猫一天里换地方 */
export const cats: Record<ViewId, V3[]> = {
  morning: [
    [-0.35, 0.14, 1.45],
    [1.35, 0.25, 1.7],
    [-0.12, 0.3, 5.4],
  ],
  command: [
    [-0.35, 0.14, 1.45],
    [1.35, 0.25, 1.7],
  ],
  noon: [
    [-0.35, 0.14, 1.45],
    [-2.05, 0.25, 1],
  ],
  board: [
    [0.55, 0.14, 1.55],
    [-0.6, 0.3, 1.15],
  ],
  desk: [
    [0.55, 0.14, 1.55],
    [-0.6, 0.3, 1.15],
  ],
  dusk: [
    [0.55, 0.14, 1.55],
    [-1.5, 0.25, 1.2],
  ],
  night: [
    [0.55, 0.14, 1.55],
    [-2.62, 0.86, 2.35],
  ],
};
