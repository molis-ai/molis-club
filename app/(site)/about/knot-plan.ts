// 第二屏「线结」的几何：全是纯函数，浏览器里每帧用，服务端也用它画没有 JS 时那一张（tests/about-page.test.mjs 也直接测）。
// t = 0：五个 AI 的线全缠在一个人身上；t = 1：线松开，各自接到清单上，人手里只剩一根橙色的线。

export type Point = { x: number; y: number };
type Pose = Point & { r: number };

export const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
export const span = (value: number, from: number, to: number) =>
  clamp((value - from) / (to - from));
export const mix = (from: number, to: number, t: number) =>
  from + (to - from) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** 固定种子的随机数：服务端和浏览器画出同一团线 */
function random(seed: number) {
  let h = 2166136261 ^ seed;
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

export type Plan = {
  tall: boolean;
  /** 设计稿一格在屏上多大 */
  k: number;
  floor: number;
  /** 人：站的位置（缠着 / 松开）和身高 */
  man: { from: number; to: number; h: number };
  card: { w: number; h: number };
  cards: { from: Pose; to: Pose }[];
  sheet: { x: number; y: number; w: number; h: number };
  paper: { x: number; y: number; w: number; h: number };
  /** 橙色线头缠着时搁在哪 */
  ring: Point;
};

/** 宽屏照 1440 × 900 的稿子摆，竖屏另有一套摆法；都按屏幕缩放、居中 */
export function plan(width: number, height: number): Plan {
  const tall = width / height < 1;
  if (tall) {
    // 手机：字在上面，线从上面垂下来，人站在下面
    const k = Math.min(width / 390, height / 844);
    const ox = (width - 390 * k) / 2;
    const at = (x: number, y: number, r = 0) => ({
      x: ox + x * k,
      y: height - (844 - y) * k,
      r,
    });
    const floor = at(0, 742).y;
    return {
      tall,
      k,
      floor,
      man: { from: at(188, 0).x, to: at(92, 0).x, h: 176 * k },
      card: { w: 84 * k, h: 50 * k },
      cards: [
        { from: at(56, 398, -5), to: at(58, 376) },
        { from: at(122, 318, 4), to: at(58, 430) },
        { from: at(222, 300, -3), to: at(58, 484) },
        { from: at(324, 330, 5), to: at(332, 398) },
        { from: at(336, 438, -4), to: at(332, 462) },
      ],
      sheet: { ...at(134, 350), w: 122 * k, h: 164 * k },
      paper: { ...at(232, 612), w: 97 * k, h: 130 * k },
      ring: at(318, 676),
    };
  }
  const k = Math.min(width / 1440, height / 900);
  const ox = (width - 1440 * k) / 2;
  const oy = (height - 900 * k) / 2;
  const at = (x: number, y: number, r = 0) => ({
    x: ox + x * k,
    y: oy + y * k,
    r,
  });
  return {
    tall,
    k,
    floor: at(0, 752).y,
    man: { from: at(1010, 0).x, to: at(742, 0).x, h: 262 * k },
    card: { w: 138 * k, h: 86 * k },
    cards: [
      { from: at(668, 372, -4), to: at(936, 190) },
      { from: at(812, 176, 3), to: at(936, 330) },
      { from: at(1046, 128, -2), to: at(936, 470) },
      { from: at(1268, 214, 5), to: at(1322, 250) },
      { from: at(1330, 446, -3), to: at(1322, 410) },
    ],
    sheet: { ...at(1034, 128), w: 192 * k, h: 404 * k },
    paper: { ...at(898, 572), w: 134 * k, h: 180 * k },
    ring: at(1218, 664),
  };
}

/** 每张小卡垂下来几根线 */
const PER = 4;
/** 一根线几个点 */
const STEPS = 46;

type Strand = {
  ai: number;
  index: number;
  /** 从卡片到人的一路上左右晃多宽、几个来回 */
  sway: number;
  waves: number;
  phase: number;
  /** 到了人身上绕几圈、多大、多歪 */
  turns: number;
  radius: number;
  tilt: number;
  /** 从身上哪一截绕到哪一截（0 头顶、1 脚底） */
  high: number;
  low: number;
  /** 松开时谁先谁后 */
  delay: number;
};

const strands: Strand[] = (() => {
  const next = random(77);
  const out: Strand[] = [];
  for (let ai = 0; ai < 5; ai += 1)
    for (let index = 0; index < PER; index += 1) {
      const from = next() * 0.3;
      out.push({
        ai,
        index,
        sway: 16 + next() * 38,
        waves: 1.6 + next() * 2.2,
        phase: next() * Math.PI * 2,
        turns: (1.7 + next() * 2.1) * (next() < 0.5 ? -1 : 1),
        radius: 42 + next() * 74,
        tilt: (next() - 0.5) * 1.1,
        high: from,
        low: from + 0.14 + next() * 0.32,
        delay: next() * 0.26,
      });
    }
  return out;
})();
export const strandCount = strands.length;

/** z > 0 在人前面，< 0 在人后面 */
export type Bead = Point & { z: number };

/** 松开那一下多冲一点再回来 */
const settle = (t: number) =>
  t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * Math.PI * 1.5);

/**
 * 一根线此刻的样子。
 * tug：被扯住的程度（0–1），越扯绕得越紧；time：秒，缠着时轻轻颤
 */
export function strandAt(
  scene: Plan,
  which: number,
  t: number,
  { tug = 0, time = 0, stir = 0 } = {},
): Bead[] {
  const s = strands[which];
  const { k, man, card } = scene;
  const pose = cardAt(scene, s.ai, t);
  const loose = settle(span(t, s.delay, s.delay + 0.74));
  const wound = 1 - smooth(span(t, s.delay, s.delay + 0.66));
  const x = manAt(scene, t);
  const top = scene.floor - man.h;
  // 清单在左边三张卡的右侧、右边两张卡的左侧
  const left = s.ai < 3;
  const lane = (s.index - (PER - 1) / 2) * 7 * k;
  const start: Point = {
    x: mix(
      pose.x + (s.index - 1.5) * 13 * k,
      pose.x + ((left ? 1 : -1) * card.w) / 2,
      clamp(loose),
    ),
    y: mix(pose.y + card.h / 2, pose.y + lane, clamp(loose)),
  };
  const finish: Point = {
    x: left ? scene.sheet.x : scene.sheet.x + scene.sheet.w,
    y: pose.y + lane,
  };
  const tight = 1 - 0.34 * tug;
  const beads: Bead[] = [];
  for (let step = 0; step < STEPS; step += 1) {
    const u = step / (STEPS - 1);
    // 前一半往人那边落，后一半绕在身上
    const v = span(u, 0.42, 1);
    const near = smooth(span(u, 0.36, 0.62));
    const bodyY = top + mix(s.high, s.low, v) * man.h;
    const w = span(u, 0, 0.56);
    const drift =
      Math.sin(w * Math.PI) *
      s.sway *
      k *
      Math.sin(s.phase + w * s.waves * Math.PI * 2) *
      tight;
    const quiver =
      stir *
      Math.sin(time * 9 + s.phase + u * 14) *
      2.2 *
      k *
      Math.sin(u * Math.PI);
    const fallX = mix(start.x, x, Math.pow(w, 1.25)) + drift + quiver;
    const fallY =
      mix(start.y, bodyY, Math.pow(w, 0.86)) +
      Math.sin(w * Math.PI) * 18 * k +
      drift * 0.35;
    const angle =
      s.phase + v * s.turns * wound * Math.PI * 2 + (1 - wound) * Math.PI * 0.5;
    const r =
      s.radius *
      k *
      tight *
      (0.72 + 0.28 * Math.sin(s.phase * 3 + v * 9)) *
      (0.35 + 0.65 * Math.sin(Math.PI * clamp(v * 0.86 + 0.14)));
    const loopX = x + Math.cos(angle) * r * wound + quiver;
    const loopY =
      bodyY +
      (Math.sin(angle) * r * 0.42 + Math.cos(angle) * r * s.tilt * 0.55) *
        wound;
    const tangledX = mix(fallX, loopX, near);
    const tangledY = mix(fallY, loopY, near);
    const cleanX = mix(start.x, finish.x, u);
    const cleanY =
      mix(start.y, finish.y, u) + Math.sin(u * Math.PI) * lane * 0.4;
    beads.push({
      x: mix(tangledX, cleanX, loose),
      y: mix(tangledY, cleanY, loose),
      z: near > 0.5 && wound > 0.02 ? Math.sin(angle) : 1,
    });
  }
  return beads;
}

export function manAt(scene: Plan, t: number) {
  return mix(scene.man.from, scene.man.to, smooth(span(t, 0.12, 0.9)));
}

export function cardAt(scene: Plan, index: number, t: number): Pose {
  const { from, to } = scene.cards[index];
  const e = smooth(span(t, 0.1 + index * 0.03, 0.8 + index * 0.03));
  return {
    x: mix(from.x, to.x, e),
    y: mix(from.y, to.y, e),
    r: mix(from.r, to.r, e),
  };
}

/** 点连成圆滑的线（SVG / Path2D 通用） */
export function curve(points: Point[]) {
  if (points.length < 2) return '';
  const f = (value: number) => value.toFixed(1);
  let d = `M${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    d += `Q${f(points[i].x)} ${f(points[i].y)} ${f(mx)} ${f(my)}`;
  }
  const last = points[points.length - 1];
  return `${d}L${f(last.x)} ${f(last.y)}`;
}

/** 线上挂着的八件隐形的工作：挂在哪根线、线的哪一截、歪多少 */
export const hooks = [
  { strand: 1, u: 0.2, r: -8 },
  { strand: 2, u: 0.36, r: 6 },
  { strand: 5, u: 0.24, r: -5 },
  { strand: 9, u: 0.2, r: 7 },
  { strand: 10, u: 0.37, r: -8 },
  { strand: 13, u: 0.17, r: 6 },
  { strand: 18, u: 0.27, r: -6 },
  { strand: 14, u: 0.38, r: 9 },
];
