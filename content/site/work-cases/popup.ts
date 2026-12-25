// /work 案例之二幕「协作」：三个人筹备一场三日快闪展，各带自己的个人助理，在同一张平面上编排。
// 这里是文案、示例数据和会算数的部分：通道检查、动线、重排、两票、讨论变事项、物料清单。
// 画面在 app/_site/work/cases/popup.tsx。全部是示例数据；团队协作仍在开发中。
import { people } from '../work-story/home-work.ts';
import type { ShellWorld } from '../work-story/shell.ts';
import type { CaseMeta } from './types.ts';

export const popupMeta: CaseMeta = {
  id: 'popup',
  label: '协作',
  title: '每个人带着自己的 AI，落在同一张图上。',
  scene: '一场快闪展 · 空间编排画布',
  stage: '开发中',
  tone: 'moon',
  cues: [
    { id: 'view', label: '视角', line: '换成搭档的眼睛，看同一张图。' },
    { id: 'pin', label: '定下', line: '你定下的位置，别人和 AI 重排时不动。' },
    { id: 'vote', label: '两票', line: '要两个人点头的事，票数摆在明面上。' },
    { id: 'sheet', label: '成品', line: '布展图和物料清单，跟着这张图走。' },
  ],
  mechanisms: ['共享项目（开发中）', '每人自己的个人助理', '讨论与事项', '多人审批', '自己做的插件'],
  tab: { label: '快闪展平面', icon: 'layers' },
  windowLabel: 'Molis Work 工作台示意：三个人一起编排一场快闪展的平面',
};

// ---------------------------------------------------------------------------
// 人
// ---------------------------------------------------------------------------

export type Who = 'me' | 'lin' | 'zhou';
export const whos: readonly Who[] = ['me', 'lin', 'zhou'];

/** 每个人在这件事里管什么、打开时先看哪一层 */
export const popupPeople: Record<Who, { name: string; role: string; layer: string }> = {
  me: { name: people.me.name, role: '策展', layer: '内容与动线' },
  lin: { name: people.lin.name, role: '空间设计', layer: '材质与灯光' },
  zhou: { name: people.zhou.name, role: '搭建与物料', layer: '搭建与电源' },
};

/** 「我的助理」「林夏的助理」 */
export const assistantOf = (who: Who) => popupPeople[who].name + '的助理';

export const popupProject = {
  name: '慢物集 · 三日快闪展',
  venue: '旧仓库 B2',
  size: '18 m × 10 m',
  scale: '1 : 100',
  today: '4/9 周四',
  open: '4/18 周六',
  budget: 30000,
} as const;

// ---------------------------------------------------------------------------
// 场地：单位是米，原点在室内西北角，x 向东，y 向南
// ---------------------------------------------------------------------------

export interface Point {
  x: number;
  y: number;
}
export interface Rect extends Point {
  w: number;
  h: number;
}

export const ROOM = { w: 18, h: 10 } as const;
/** 展位吸附的格距 */
export const SNAP = 0.5;
/** 通道的最小净宽 */
export const AISLE = 1.2;
/** 入口开在南墙 */
export const ENTRANCE = { x: 1.5, w: 2.5 } as const;
/** 动线的起点和终点：入口门内 */
export const DOOR: Point = { x: 2.75, y: 9.75 };
/** 入口正对面的隔板：访客进门要绕过它。两票通过后拆掉 */
export const PARTITION: Rect = { x: 0, y: 7.5, w: 7, h: 0.2 };
export const COLUMNS: readonly Rect[] = [
  { x: 5, y: 4.5, w: 0.5, h: 0.5 },
  { x: 13, y: 4.5, w: 0.5, h: 0.5 },
];
/** 北墙的三扇窗 */
export const WINDOWS: readonly { x: number; w: number }[] = [
  { x: 2, w: 2.5 },
  { x: 7.75, w: 2.5 },
  { x: 13.5, w: 2.5 },
];
/** 电源只有东墙两个点 */
export const POWER: readonly Point[] = [
  { x: 18, y: 2.5 },
  { x: 18, y: 7.5 },
];
/** 入口门内留空，不摆东西 */
const KEEP_OUT: Rect = { x: ENTRANCE.x, y: 8.5, w: ENTRANCE.w, h: 1.5 };

// ---------------------------------------------------------------------------
// 材质与展位
// ---------------------------------------------------------------------------

export type MaterialId = 'oak' | 'linen' | 'terrazzo' | 'steel' | 'felt' | 'board';

export const materials: Record<MaterialId, { name: string; item: string; price: number; tone: string }> = {
  oak: { name: '橡木', item: '橡木饰面板', price: 320, tone: '#c9a678' },
  linen: { name: '亚麻', item: '亚麻布', price: 85, tone: '#ded5c3' },
  terrazzo: { name: '水磨石', item: '水磨石板', price: 460, tone: '#e6e1d8' },
  steel: { name: '黑钢', item: '黑钢板', price: 380, tone: '#3a3d42' },
  felt: { name: '毛毡', item: '羊毛毡', price: 120, tone: '#9aa3a6' },
  board: { name: '瓦楞纸板', item: '蜂窝瓦楞板', price: 45, tone: '#c9aa7c' },
};
export const materialIds = Object.keys(materials) as MaterialId[];

export type IslandId =
  | 'sign'
  | 'long'
  | 'workshop'
  | 'wallA'
  | 'main'
  | 'wallB'
  | 'video'
  | 'lounge'
  | 'cashier'
  | 'plant';

export interface IslandInfo {
  /** 图上的编号 */
  no: number;
  name: string;
  w: number;
  h: number;
  /**
   * 饰面怎么算：box 是台面加四周围板（rise 是高度），wall 是两面墙面（rise 是墙高），
   * top 只算台面或地毯
   */
  finish: 'box' | 'wall' | 'top';
  rise: number;
  /** 要不要接电 */
  power: boolean;
  /** 头顶配几盏轨道射灯 */
  lights: number;
  /** 访客会不会在这里停下（进不进动线） */
  stop: boolean;
}

export const islandInfo: Record<IslandId, IslandInfo> = {
  sign: { no: 1, name: '入口导视', w: 0.5, h: 1, finish: 'box', rise: 1.8, power: false, lights: 1, stop: true },
  long: { no: 2, name: '长桌', w: 4, h: 1, finish: 'top', rise: 0, power: false, lights: 3, stop: true },
  workshop: { no: 3, name: '工作坊桌', w: 3, h: 1.5, finish: 'top', rise: 0, power: false, lights: 2, stop: true },
  wallA: { no: 4, name: '展墙 A', w: 4, h: 0.5, finish: 'wall', rise: 2.4, power: false, lights: 4, stop: true },
  main: { no: 5, name: '主展台', w: 4, h: 2, finish: 'box', rise: 0.9, power: true, lights: 6, stop: true },
  wallB: { no: 6, name: '展墙 B', w: 0.5, h: 3, finish: 'wall', rise: 2.4, power: false, lights: 3, stop: true },
  video: { no: 8, name: '影像角', w: 3, h: 2.5, finish: 'top', rise: 0, power: true, lights: 0, stop: true },
  lounge: { no: 7, name: '休息区', w: 3, h: 2, finish: 'top', rise: 0, power: false, lights: 2, stop: true },
  cashier: { no: 9, name: '收银台', w: 2, h: 1, finish: 'box', rise: 1.0, power: true, lights: 1, stop: true },
  plant: { no: 10, name: '绿植', w: 1, h: 1, finish: 'box', rise: 0.5, power: false, lights: 0, stop: false },
};
export const islandIds = (Object.keys(islandInfo) as IslandId[]).sort(
  (a, b) => islandInfo[a].no - islandInfo[b].no,
);

export interface Placed extends Point {
  id: IslandId;
  material: MaterialId;
  /** 谁定下的；没人定就是 null */
  pinnedBy: Who | null;
}

export type Choice = 'yes' | 'no';
export type Votes = Partial<Record<Who, Choice>>;

export interface Matter {
  id: string;
  /** 来自讨论里的哪一句 */
  from: string;
  title: string;
  /** 交给谁的助理 */
  owner: Who;
  state: 'run' | 'done' | 'blocked';
  result: string;
}

export interface PlanState {
  islands: readonly Placed[];
  /** 入口隔板还在不在 */
  partition: boolean;
  votes: Votes;
  matters: readonly Matter[];
  /** 版次：每定下一次改动加一 */
  rev: number;
}

export const popupStart: PlanState = {
  islands: [
    { id: 'sign', x: 5, y: 9, material: 'steel', pinnedBy: null },
    { id: 'long', x: 0.5, y: 3, material: 'oak', pinnedBy: null },
    { id: 'workshop', x: 0.5, y: 5, material: 'oak', pinnedBy: null },
    { id: 'wallA', x: 6.5, y: 1, material: 'board', pinnedBy: 'lin' },
    { id: 'main', x: 7, y: 4, material: 'oak', pinnedBy: 'me' },
    { id: 'wallB', x: 12, y: 1, material: 'board', pinnedBy: null },
    { id: 'video', x: 10.5, y: 7.5, material: 'felt', pinnedBy: null },
    { id: 'lounge', x: 15, y: 0.5, material: 'linen', pinnedBy: null },
    { id: 'cashier', x: 7.5, y: 8.5, material: 'steel', pinnedBy: 'zhou' },
    { id: 'plant', x: 0.5, y: 9, material: 'terrazzo', pinnedBy: null },
  ],
  partition: true,
  votes: { me: 'yes' },
  matters: [],
  rev: 3,
};

const EPS = 1e-6;
const round1 = (value: number) => Math.round(value * 10) / 10;
export const snap = (value: number) => Math.round(value / SNAP) * SNAP;

export const rectOf = (p: Placed): Rect => ({ x: p.x, y: p.y, w: islandInfo[p.id].w, h: islandInfo[p.id].h });
export const centerOf = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const placedOf = (state: PlanState, id: IslandId) => state.islands.find((p) => p.id === id)!;

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

/** 展位之外的障碍：两根柱子，和还没拆的隔板 */
export function fixtures(state: Pick<PlanState, 'partition'>): readonly Rect[] {
  return state.partition ? [...COLUMNS, PARTITION] : COLUMNS;
}

/** 这个展位放在 (x, y) 行不行：在屋里、不压别的展位、不压柱子和隔板、不堵入口 */
export function fits(state: PlanState, id: IslandId, x: number, y: number): boolean {
  const info = islandInfo[id];
  const rect: Rect = { x, y, w: info.w, h: info.h };
  if (x < -EPS || y < -EPS || x + info.w > ROOM.w + EPS || y + info.h > ROOM.h + EPS) return false;
  if (overlaps(rect, KEEP_OUT)) return false;
  if (fixtures(state).some((item) => overlaps(rect, item))) return false;
  return !state.islands.some((other) => other.id !== id && overlaps(rect, rectOf(other)));
}

/** 放在 (x, y) 会不会和别的展位、柱子或隔板贴在一起（中间一点缝都没有） */
function touches(state: PlanState, id: IslandId, x: number, y: number): boolean {
  const info = islandInfo[id];
  const grown: Rect = { x: x - 0.01, y: y - 0.01, w: info.w + 0.02, h: info.h + 0.02 };
  return (
    fixtures(state).some((item) => overlaps(grown, item)) ||
    state.islands.some((other) => other.id !== id && overlaps(grown, rectOf(other)))
  );
}

const place = (state: PlanState, id: IslandId, patch: Partial<Placed>): PlanState => ({
  ...state,
  islands: state.islands.map((p) => (p.id === id ? { ...p, ...patch } : p)),
});

/**
 * 把展位挪到 (x, y)：吸附到半米、不出屋子。定下的不动；放不下就先只挪一个方向，都不行就不动。
 * 拖动的每一帧都走这里，所以不加版次；松手时用 commit。
 */
export function moveIsland(state: PlanState, id: IslandId, x: number, y: number): PlanState {
  const now = placedOf(state, id);
  if (now.pinnedBy) return state;
  const info = islandInfo[id];
  const nx = Math.min(ROOM.w - info.w, Math.max(0, snap(x)));
  const ny = Math.min(ROOM.h - info.h, Math.max(0, snap(y)));
  for (const [tx, ty] of [
    [nx, ny],
    [nx, now.y],
    [now.x, ny],
  ]) {
    if (tx === now.x && ty === now.y) continue;
    if (fits(state, id, tx, ty)) return place(state, id, { x: tx, y: ty });
  }
  return state;
}

/** 把一个展位直接放到某处：重排的结果一处一处落到图上时用，不查碰撞、不加版次 */
export const settle = (state: PlanState, id: IslandId, at: Point): PlanState => place(state, id, { x: at.x, y: at.y });

/** 一次改动落定：版次加一 */
export const commit = (state: PlanState): PlanState => ({ ...state, rev: state.rev + 1 });

/** 定下或松开。只有定下它的人能松开 */
export function togglePin(state: PlanState, id: IslandId, who: Who): PlanState {
  const now = placedOf(state, id);
  if (now.pinnedBy && now.pinnedBy !== who) return state;
  return place(state, id, { pinnedBy: now.pinnedBy ? null : who });
}

export function setMaterial(state: PlanState, id: IslandId, material: MaterialId): PlanState {
  if (placedOf(state, id).material === material) return state;
  return commit(place(state, id, { material }));
}

// ---------------------------------------------------------------------------
// 通道：两件东西面对面、中间的缝不到 1.2 米，就算过窄
// ---------------------------------------------------------------------------

export interface Narrow {
  a: IslandId;
  /** 另一边是展位、柱子还是隔板 */
  b: IslandId | 'column' | 'partition';
  /** 净宽（米） */
  gap: number;
  /** 那条缝的范围，画警示用 */
  strip: Rect;
  /** 两样东西是左右排（x）还是上下排（y） */
  axis: 'x' | 'y';
  /** a 是不是靠西或靠北的那一个 */
  aFirst: boolean;
}

function between(a: Rect, b: Rect): Pick<Narrow, 'gap' | 'strip' | 'axis' | 'aFirst'> | null {
  const yFrom = Math.max(a.y, b.y);
  const yTo = Math.min(a.y + a.h, b.y + b.h);
  const xFrom = Math.max(a.x, b.x);
  const xTo = Math.min(a.x + a.w, b.x + b.w);
  if (yTo - yFrom > EPS) {
    const aFirst = a.x < b.x;
    const left = aFirst ? a : b;
    const right = aFirst ? b : a;
    const gap = right.x - (left.x + left.w);
    if (gap > EPS) return { gap, axis: 'x', aFirst, strip: { x: left.x + left.w, y: yFrom, w: gap, h: yTo - yFrom } };
  }
  if (xTo - xFrom > EPS) {
    const aFirst = a.y < b.y;
    const top = aFirst ? a : b;
    const bottom = aFirst ? b : a;
    const gap = bottom.y - (top.y + top.h);
    if (gap > EPS) return { gap, axis: 'y', aFirst, strip: { x: xFrom, y: top.y + top.h, w: xTo - xFrom, h: gap } };
  }
  return null;
}

export function narrowAisles(state: PlanState): Narrow[] {
  const out: Narrow[] = [];
  const list = state.islands;
  const check = (a: Placed, b: Rect, name: Narrow['b']) => {
    const found = between(rectOf(a), b);
    if (found && found.gap < AISLE - EPS) out.push({ ...found, a: a.id, b: name, gap: round1(found.gap) });
  };
  list.forEach((a, i) => {
    for (const b of list.slice(i + 1)) check(a, rectOf(b), b.id);
    for (const column of COLUMNS) check(a, column, 'column');
    if (state.partition) check(a, PARTITION, 'partition');
  });
  return out;
}

// ---------------------------------------------------------------------------
// 动线：展位的编号就是展线的顺序。从入口出发，按编号一处一处走，最后经过收银台回到门口。
// 在半米一格的网格上找路，绕开展位、柱子和隔板，再把折线拉直。
// ---------------------------------------------------------------------------

const CELL = 0.5;
const GX = ROOM.w / CELL;
const GY = ROOM.h / CELL;
/** 人离东西至少这么远 */
const CLEAR = 0.2;

const cellAt = (p: Point) =>
  Math.min(GX - 1, Math.max(0, Math.floor(p.x / CELL))) + Math.min(GY - 1, Math.max(0, Math.floor(p.y / CELL))) * GX;
const pointAt = (cell: number): Point => ({
  x: (cell % GX) * CELL + CELL / 2,
  y: Math.floor(cell / GX) * CELL + CELL / 2,
});

/** 把一个矩形（四周放大 grow 米）盖住的格子挨个交给 visit；格子按中心点算 */
function eachCell(r: Rect, grow: number, visit: (cell: number) => void) {
  const i0 = Math.max(0, Math.floor((r.x - grow) / CELL));
  const i1 = Math.min(GX - 1, Math.ceil((r.x + r.w + grow) / CELL));
  const j0 = Math.max(0, Math.floor((r.y - grow) / CELL));
  const j1 = Math.min(GY - 1, Math.ceil((r.y + r.h + grow) / CELL));
  for (let j = j0; j <= j1; j++) {
    const cy = j * CELL + CELL / 2;
    if (cy <= r.y - grow || cy >= r.y + r.h + grow) continue;
    for (let i = i0; i <= i1; i++) {
      const cx = i * CELL + CELL / 2;
      if (cx > r.x - grow && cx < r.x + r.w + grow) visit(i + j * GX);
    }
  }
}

function blockedCells(state: PlanState): Uint8Array {
  const grid = new Uint8Array(GX * GY);
  const mark = (cell: number) => {
    grid[cell] = 1;
  };
  for (const p of state.islands) eachCell(rectOf(p), CLEAR, mark);
  for (const item of fixtures(state)) eachCell(item, CLEAR, mark);
  return grid;
}

// 八个方向：右、左、下、上，再加四个斜向
const STEP_X = [1, -1, 0, 0, 1, 1, -1, -1];
const STEP_Y = [0, 0, 1, -1, 1, -1, 1, -1];

/** 从一格出发到每一格的最短步行距离（格数），到不了的是 Infinity */
function spread(grid: Uint8Array, from: number) {
  const dist = new Float64Array(grid.length).fill(Infinity);
  const prev = new Int32Array(grid.length).fill(-1);
  const heap: number[] = [from];
  dist[from] = 0;
  while (heap.length) {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      // 堆顶换成最后一个，再往下沉
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && dist[heap[l]] < dist[heap[m]]) m = l;
        if (r < heap.length && dist[heap[r]] < dist[heap[m]]) m = r;
        if (m === i) break;
        const swap = heap[i];
        heap[i] = heap[m];
        heap[m] = swap;
        i = m;
      }
    }
    const cx = top % GX;
    const cy = (top - cx) / GX;
    for (let k = 0; k < 8; k++) {
      const nx = cx + STEP_X[k];
      const ny = cy + STEP_Y[k];
      if (nx < 0 || ny < 0 || nx >= GX || ny >= GY) continue;
      const next = nx + ny * GX;
      if (grid[next]) continue;
      // 斜着走不能擦着角过去
      if (k > 3 && (grid[nx + cy * GX] || grid[cx + ny * GX])) continue;
      const d = dist[top] + (k > 3 ? Math.SQRT2 : 1);
      if (d >= dist[next] - EPS) continue;
      dist[next] = d;
      prev[next] = top;
      let i = heap.push(next) - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (dist[heap[i]] >= dist[heap[parent]]) break;
        const swap = heap[i];
        heap[i] = heap[parent];
        heap[parent] = swap;
        i = parent;
      }
    }
  }
  return { dist, prev };
}

/** 贴着一个展位站的那一圈格子 */
function ringOf(grid: Uint8Array, rect: Rect): number[] {
  const out: number[] = [];
  eachCell(rect, CELL, (cell) => {
    if (!grid[cell]) out.push(cell);
  });
  return out;
}

function clearLine(grid: Uint8Array, a: Point, b: Point) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.125));
  const sx = (b.x - a.x) / steps;
  const sy = (b.y - a.y) / steps;
  for (let i = 0; i <= steps; i++) {
    const cx = Math.min(GX - 1, Math.max(0, Math.floor((a.x + sx * i) / CELL)));
    const cy = Math.min(GY - 1, Math.max(0, Math.floor((a.y + sy * i) / CELL)));
    if (grid[cx + cy * GX]) return false;
  }
  return true;
}

/** 把一格一格的折线拉直：能直接看见的两点之间不拐弯 */
function straighten(grid: Uint8Array, points: Point[]): Point[] {
  if (points.length < 3) return points;
  const out = [points[0]];
  let from = 0;
  while (from < points.length - 1) {
    let to = from + 1;
    while (to + 1 < points.length && clearLine(grid, points[from], points[to + 1])) to++;
    out.push(points[to]);
    from = to;
  }
  return out;
}

export interface Route {
  /** 访客依次停下的展位 */
  order: IslandId[];
  /** 每一站站在哪，从上一站走过来多少米 */
  stops: { id: IslandId; at: Point; leg: number }[];
  /** 最后一站回到门口多少米 */
  back: number;
  /** 整条折线，起点和终点都是入口 */
  points: Point[];
  /** 全程多少米 */
  length: number;
  /** 被围住、走不到的展位 */
  unreachable: IslandId[];
}

export function routeOf(state: PlanState): Route {
  const grid = blockedCells(state);
  const door = cellAt(DOOR);
  grid[door] = 0;
  const route: Route = { order: [], stops: [], points: [DOOR], length: 0, back: 0, unreachable: [] };
  let here = door;

  /** 走到某一格，返回这一段的米数 */
  const walk = (prev: Int32Array, to: number) => {
    const leg: Point[] = [];
    for (let cell = to; cell !== -1 && cell !== here; cell = prev[cell]) leg.push(pointAt(cell));
    leg.push(route.points[route.points.length - 1]);
    const straight = straighten(grid, leg.reverse());
    route.points.push(...straight.slice(1));
    here = to;
    let length = 0;
    for (let i = 1; i < straight.length; i++) {
      length += Math.hypot(straight[i].x - straight[i - 1].x, straight[i].y - straight[i - 1].y);
    }
    route.length += length;
    return round1(length);
  };
  for (const id of islandIds) {
    if (!islandInfo[id].stop) continue;
    const { dist, prev } = spread(grid, here);
    let best = -1;
    for (const cell of ringOf(grid, rectOf(placedOf(state, id)))) {
      if (dist[cell] < (best < 0 ? Infinity : dist[best]) - EPS) best = cell;
    }
    if (best < 0) {
      route.unreachable.push(id);
      continue;
    }
    const leg = walk(prev, best);
    route.order.push(id);
    route.stops.push({ id, at: pointAt(best), leg });
  }
  const back = spread(grid, here);
  if (Number.isFinite(back.dist[door])) route.back = walk(back.prev, door);
  route.length = round1(route.length);
  return route;
}

// ---------------------------------------------------------------------------
// 重排：只动没定下的展位，先把过窄的通道让开，再让动线短一点，能少挪就少挪
// ---------------------------------------------------------------------------

const REACH = 2;
const moveOf = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** 一个展位在周围 reach 米内放得下的位置，按半米一格 */
function* spotsAround(state: PlanState, id: IslandId, reach: number): Generator<Point> {
  const now = placedOf(state, id);
  for (let dy = -reach; dy <= reach + EPS; dy += SNAP) {
    for (let dx = -reach; dx <= reach + EPS; dx += SNAP) {
      const x = now.x + dx;
      const y = now.y + dy;
      // 助理不把两样东西贴在一起摆
      if ((dx || dy) && fits(state, id, x, y) && !touches(state, id, x, y)) yield { x, y };
    }
  }
}

export interface Rearranged {
  state: PlanState;
  /** 挪了位置的展位 */
  moved: IslandId[];
  /** 定下了、没有动的展位 */
  kept: IslandId[];
  narrowBefore: number;
  narrowAfter: number;
  lengthBefore: number;
  lengthAfter: number;
  /** 一句话的结果 */
  line: string;
}

/**
 * 把一个展位沿一个方向推开 delta 米。挡在前面、又没定下的展位跟着让出一条通道；
 * 前面是墙、柱子、隔板或别人定下的展位，就推不动。
 */
function push(state: PlanState, id: IslandId, axis: 'x' | 'y', delta: number, depth = 0): PlanState | null {
  const now = placedOf(state, id);
  if (now.pinnedBy || depth > 4) return null;
  const info = islandInfo[id];
  const rect: Rect = { x: now.x + (axis === 'x' ? delta : 0), y: now.y + (axis === 'y' ? delta : 0), w: info.w, h: info.h };
  let next = place(state, id, { x: rect.x, y: rect.y });
  for (const other of state.islands) {
    if (other.id === id) continue;
    const o = rectOf(other);
    const abreast =
      axis === 'x'
        ? rect.y < o.y + o.h - EPS && o.y < rect.y + rect.h - EPS
        : rect.x < o.x + o.w - EPS && o.x < rect.x + rect.w - EPS;
    if (!abreast) continue;
    const gap =
      axis === 'x'
        ? delta > 0
          ? o.x - (rect.x + rect.w)
          : rect.x - (o.x + o.w)
        : delta > 0
          ? o.y - (rect.y + rect.h)
          : rect.y - (o.y + o.h);
    // 推之前就在身后的，不用管
    if (gap + Math.abs(delta) < -EPS || gap >= AISLE - EPS) continue;
    const need = Math.ceil((AISLE - gap) / SNAP - EPS) * SNAP;
    const pushed = push(next, other.id, axis, Math.sign(delta) * need, depth + 1);
    if (!pushed) return null;
    next = pushed;
  }
  return fits(next, id, rect.x, rect.y) ? next : null;
}

export function rearrange(state: PlanState): Rearranged {
  const origin = new Map(state.islands.map((p) => [p.id, { x: p.x, y: p.y }] as const));
  const free = islandIds.filter((id) => !placedOf(state, id).pinnedBy);
  const totalMove = (candidate: PlanState) =>
    candidate.islands.reduce((sum, p) => sum + moveOf(p, origin.get(p.id)!), 0);
  let best = state;

  // 一、让开过窄的通道。每一轮在两种办法里挑过窄处最少、总共挪得最少的一步：
  //    把夹着通道的一边推开（前面没定下的跟着让），或者把其中一个展位换到附近的空处。
  const deficit = (candidate: PlanState) => narrowAisles(candidate).reduce((sum, item) => sum + AISLE - item.gap, 0);
  for (let round = 0; round < 12; round++) {
    const list = narrowAisles(best);
    if (!list.length) break;
    let pick: PlanState | null = null;
    let pickKey = [list.length, Infinity, Infinity];
    const offer = (candidate: PlanState | null) => {
      if (!candidate) return;
      // 先比过窄处的个数，再比还差多少米，最后比挪了多远
      const key = [narrowAisles(candidate).length, deficit(candidate), totalMove(candidate)];
      const at = key.findIndex((value, i) => Math.abs(value - pickKey[i]) > EPS);
      if (at >= 0 && key[at] < pickKey[at] && key[0] < list.length) {
        pick = candidate;
        pickKey = key;
      }
    };
    for (const item of list) {
      const need = Math.ceil((AISLE - item.gap) / SNAP - EPS) * SNAP;
      const sides: IslandId[] = item.b === 'column' || item.b === 'partition' ? [item.a] : [item.a, item.b];
      for (const id of sides) {
        const away = (id === item.a) === item.aFirst ? -need : need;
        offer(push(best, id, item.axis, away));
        if (placedOf(best, id).pinnedBy) continue;
        for (const spot of spotsAround(best, id, REACH)) offer(place(best, id, spot));
      }
    }
    if (!pick) {
      // 附近实在腾不开：把夹着通道的展位放远一点再试一次
      for (const item of list) {
        for (const id of item.b === 'column' || item.b === 'partition' ? [item.a] : [item.a, item.b]) {
          if (placedOf(best, id).pinnedBy) continue;
          for (const spot of spotsAround(best, id, 2 * REACH)) offer(place(best, id, spot));
        }
      }
    }
    if (!pick) break;
    best = pick;
  }

  // 二、让动线短一点：每个展位只在一米内微调，不许把通道再挤窄；多挪一米至少要省下三成米数才值得
  const cost = (candidate: PlanState, id: IslandId) =>
    routeOf(candidate).length + 0.35 * moveOf(placedOf(candidate, id), origin.get(id)!);
  for (const id of free) {
    const narrow = deficit(best);
    let least = cost(best, id);
    let pick: PlanState | null = null;
    for (const spot of spotsAround(best, id, 1)) {
      const candidate = place(best, id, spot);
      if (deficit(candidate) > narrow + EPS) continue;
      const c = cost(candidate, id);
      if (c < least - 1e-3) {
        least = c;
        pick = candidate;
      }
    }
    if (pick) best = pick;
  }

  const moved = islandIds.filter((id) => {
    const a = placedOf(state, id);
    const b = placedOf(best, id);
    return a.x !== b.x || a.y !== b.y;
  });
  const kept = islandIds.filter((id) => placedOf(state, id).pinnedBy);
  const narrowBefore = narrowAisles(state).length;
  const narrowAfter = narrowAisles(best).length;
  const lengthBefore = routeOf(state).length;
  const lengthAfter = routeOf(best).length;
  const line = moved.length
    ? `动了 ${moved.length} 处，定下的 ${kept.length} 处没动`
    : `已经是合适的摆法，定下的 ${kept.length} 处没动`;
  return {
    state: moved.length ? commit(best) : state,
    moved,
    kept,
    narrowBefore,
    narrowAfter,
    lengthBefore,
    lengthAfter,
    line,
  };
}

// ---------------------------------------------------------------------------
// 两票：改结构的事要两个人同意
// ---------------------------------------------------------------------------

export const popupVote = {
  title: '拆掉入口隔板，改成开放入口',
  by: 'me' as Who,
  minimum: 2,
  /** 拆除和修补墙面的搭建费 */
  cost: 1800,
} as const;

export function tally(votes: Votes) {
  const yes = whos.filter((who) => votes[who] === 'yes').length;
  const no = whos.filter((who) => votes[who] === 'no').length;
  const passed = yes >= popupVote.minimum;
  const rejected = !passed && whos.length - no < popupVote.minimum;
  return {
    yes,
    no,
    minimum: popupVote.minimum,
    passed,
    rejected,
    open: !passed && !rejected,
    line: passed
      ? `已收到 ${yes} 票，通过。`
      : rejected
        ? `已有 ${no} 票拒绝，没有通过。`
        : `已收到 ${yes} 票，需要 ${popupVote.minimum} 票。`,
  };
}

/** 投一票。一个人只有一票；已经有结果就不再收。通过的那一刻隔板拆掉 */
export function castVote(state: PlanState, who: Who, choice: Choice): PlanState {
  if (state.votes[who] || !tally(state.votes).open) return state;
  const votes = { ...state.votes, [who]: choice };
  return tally(votes).passed ? commit({ ...state, votes, partition: false }) : { ...state, votes };
}

// ---------------------------------------------------------------------------
// 讨论里的一句话，变成一件事
// ---------------------------------------------------------------------------

export interface TalkLine {
  id: string;
  who: Who;
  text: string;
  /** 这句话能变成的事；没有就只是一句话 */
  matter?: { title: string; effect: 'power' | 'linen' };
  /** 这句话已经发起了表决 */
  vote?: boolean;
}

export const popupTalk: readonly TalkLine[] = [
  { id: 't1', who: 'me', text: '入口这块隔板挡路，我想拆掉。', vote: true },
  {
    id: 't2',
    who: 'zhou',
    text: '电源只有东墙两个点，影像角得靠东。',
    matter: { title: '把影像角挪到东墙电源旁', effect: 'power' },
  },
  {
    id: 't3',
    who: 'lin',
    text: '长桌铺亚麻会软一点，橡木留给主展台。',
    matter: { title: '长桌改用亚麻', effect: 'linen' },
  },
];

/** 一句话变成一件事：交给说这句话的人的助理 */
export function toMatter(line: TalkLine): Matter | null {
  if (!line.matter) return null;
  return {
    id: 'm-' + line.id,
    from: line.id,
    title: line.matter.title,
    owner: line.who,
    state: 'run',
    result: assistantOf(line.who) + '在办',
  };
}

export function addMatter(state: PlanState, line: TalkLine): PlanState {
  const matter = toMatter(line);
  if (!matter || state.matters.some((item) => item.from === line.id)) return state;
  return { ...state, matters: [...state.matters, matter] };
}

/** 一处要接电的展位到最近电源点要拉多长的线（走直角，留 1.5 米余量，按半米进位） */
export function cableOf(rect: Rect): { from: Point; to: Point; length: number } {
  let best: { from: Point; to: Point; run: number } | null = null;
  for (const from of POWER) {
    const to = {
      x: Math.min(rect.x + rect.w, Math.max(rect.x, from.x)),
      y: Math.min(rect.y + rect.h, Math.max(rect.y, from.y)),
    };
    const run = Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
    if (!best || run < best.run - EPS) best = { from, to, run };
  }
  return { from: best!.from, to: best!.to, length: Math.ceil((best!.run + 1.5) / SNAP) * SNAP };
}

/**
 * 一处展位的电源线怎么走：沿墙走到正对的位置再横过来，或者先横过来再拐。
 * 挑少从别的展位底下穿的那一种；一样多就沿墙走。
 */
export function cableRun(state: PlanState, id: IslandId): { points: Point[]; length: number } {
  const { from, to, length } = cableOf(rectOf(placedOf(state, id)));
  const others = state.islands.filter((p) => p.id !== id).map(rectOf);
  const crossings = (corner: Point) =>
    [
      [from, corner],
      [corner, to],
    ].reduce((sum, [a, b]) => {
      const run: Rect = {
        x: Math.min(a.x, b.x) - 0.05,
        y: Math.min(a.y, b.y) - 0.05,
        w: Math.abs(a.x - b.x) + 0.1,
        h: Math.abs(a.y - b.y) + 0.1,
      };
      return sum + others.filter((r) => overlaps(run, { x: r.x + 0.1, y: r.y + 0.1, w: r.w - 0.2, h: r.h - 0.2 })).length;
    }, 0);
  const alongWall = { x: from.x, y: to.y };
  const across = { x: to.x, y: from.y };
  const corner = crossings(across) < crossings(alongWall) ? across : alongWall;
  return { points: [from, corner, to], length };
}

/** 影像角离电源最近、又放得下的位置：不贴着别的东西，不挤出过窄的通道；并列时挑挪得少的 */
export function powerSpot(state: PlanState): Point | null {
  const info = islandInfo.video;
  const now = placedOf(state, 'video');
  let best: (Point & { key: number[] }) | null = null;
  for (let y = 0; y <= ROOM.h - info.h + EPS; y += SNAP) {
    for (let x = 0; x <= ROOM.w - info.w + EPS; x += SNAP) {
      if (!fits(state, 'video', x, y) || touches(state, 'video', x, y)) continue;
      const key = [
        narrowAisles(place(state, 'video', { x, y })).length,
        cableOf({ x, y, w: info.w, h: info.h }).length,
        Math.abs(x - now.x) + Math.abs(y - now.y),
      ];
      const better = !best || key.findIndex((v, i) => Math.abs(v - best!.key[i]) > EPS) >= 0;
      if (!best) best = { x, y, key };
      else if (better) {
        const i = key.findIndex((v, n) => Math.abs(v - best!.key[n]) > EPS);
        if (key[i] < best.key[i]) best = { x, y, key };
      }
    }
  }
  return best && { x: best.x, y: best.y };
}

/** 一件事办完：把结果落到图上。碰到别人定下的位置就停下，不硬改 */
export function finishMatter(state: PlanState, id: string): PlanState {
  const matter = state.matters.find((item) => item.id === id);
  const line = popupTalk.find((item) => item.id === matter?.from);
  if (!matter || matter.state !== 'run' || !line?.matter) return state;
  const close = (next: PlanState, patch: Pick<Matter, 'state' | 'result'>): PlanState => ({
    ...next,
    matters: next.matters.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  });
  if (line.matter.effect === 'linen') {
    return close(setMaterial(state, 'long', 'linen'), { state: 'done', result: '长桌已改成亚麻，物料清单跟着变了' });
  }
  const video = placedOf(state, 'video');
  if (video.pinnedBy && video.pinnedBy !== matter.owner) {
    return close(state, {
      state: 'blocked',
      result: `影像角是${popupPeople[video.pinnedBy].name}定下的，没有动`,
    });
  }
  const spot = powerSpot(state);
  if (!spot) return close(state, { state: 'blocked', result: '东墙边没有放得下的位置，没有动' });
  const before = cableOf(rectOf(video)).length;
  const next = commit(place(state, 'video', { ...spot, pinnedBy: matter.owner }));
  const after = cableOf(rectOf(placedOf(next, 'video'))).length;
  return close(next, { state: 'done', result: `影像角已靠东，电源线从 ${before} 米减到 ${after} 米` });
}

// ---------------------------------------------------------------------------
// 物料清单：跟着图上的材质、位置和表决结果走
// ---------------------------------------------------------------------------

/** 一处展位要多少平方米饰面 */
export function finishArea(id: IslandId): number {
  const { w, h, finish, rise } = islandInfo[id];
  if (finish === 'wall') return round1(2 * Math.max(w, h) * rise);
  if (finish === 'box') return round1(w * h + 2 * (w + h) * rise);
  return round1(w * h);
}

export const fixturePrices = { light: 160, cable: 12, crew: 650, crewDays: 6 } as const;

export interface BomRow {
  key: string;
  name: string;
  /** 用在哪 */
  note: string;
  qty: number;
  unit: string;
  price: number;
  cost: number;
  /** 这一行牵涉到的展位 */
  islands: IslandId[];
}

export function bom(state: PlanState) {
  const rows: BomRow[] = [];
  for (const id of materialIds) {
    const used = state.islands.filter((p) => p.material === id);
    if (!used.length) continue;
    const qty = round1(used.reduce((sum, p) => sum + finishArea(p.id), 0));
    rows.push({
      key: id,
      name: materials[id].item,
      note: used.map((p) => islandInfo[p.id].name).join('、'),
      qty,
      unit: 'm²',
      price: materials[id].price,
      cost: Math.round(qty * materials[id].price),
      islands: used.map((p) => p.id),
    });
  }
  const lit = state.islands.filter((p) => islandInfo[p.id].lights > 0);
  const lights = lit.reduce((sum, p) => sum + islandInfo[p.id].lights, 0);
  rows.push({
    key: 'light',
    name: '轨道射灯（租）',
    note: `${lit.length} 处展位`,
    qty: lights,
    unit: '盏',
    price: fixturePrices.light,
    cost: lights * fixturePrices.light,
    islands: lit.map((p) => p.id),
  });
  const wired = state.islands.filter((p) => islandInfo[p.id].power);
  const cable = wired.reduce((sum, p) => sum + cableOf(rectOf(p)).length, 0);
  rows.push({
    key: 'cable',
    name: '电源线与线槽',
    note: wired.map((p) => islandInfo[p.id].name).join('、'),
    qty: cable,
    unit: 'm',
    price: fixturePrices.cable,
    cost: Math.round(cable * fixturePrices.cable),
    islands: wired.map((p) => p.id),
  });
  rows.push({
    key: 'crew',
    name: '搭建人工',
    note: '3 人 × 2 天',
    qty: fixturePrices.crewDays,
    unit: '人天',
    price: fixturePrices.crew,
    cost: fixturePrices.crewDays * fixturePrices.crew,
    islands: [],
  });
  if (!state.partition) {
    rows.push({
      key: 'partition',
      name: '入口隔板拆除与修补',
      note: '两票通过',
      qty: 1,
      unit: '项',
      price: popupVote.cost,
      cost: popupVote.cost,
      islands: [],
    });
  }
  const total = rows.reduce((sum, row) => sum + row.cost, 0);
  return { rows, total, budget: popupProject.budget, left: popupProject.budget - total };
}

export const yuan = (value: number) => '¥' + Math.round(value).toLocaleString('en-US');
/** 米数：46.5 m */
export const metres = (value: number) => value.toFixed(1) + ' m';

/** 现在轮到这个人拿主意的事 */
export function turnOf(state: PlanState, who: Who): string[] {
  const out: string[] = [];
  const votes = tally(state.votes);
  if (votes.open) out.push(state.votes[who] ? '入口隔板：等另一票' : '入口隔板：等你投票');
  const narrow = narrowAisles(state).length;
  if (who === 'me' && narrow) out.push(`${narrow} 处通道不到 ${AISLE} 米`);
  for (const line of popupTalk) {
    if (line.who !== who || !line.matter) continue;
    if (!state.matters.some((item) => item.from === line.id)) out.push('你说的一句话还没变成事');
  }
  if (who === 'zhou' && bom(state).left < 0) out.push('物料超出预算');
  return out;
}

// ---------------------------------------------------------------------------
// 外壳里的示例内容：这个项目自己的插件、资料、讨论和事项
// ---------------------------------------------------------------------------

export const popupWorld: ShellWorld = {
  name: popupProject.name,
  others: ['秋季器物目录'],
  plugins: [
    { id: 'plan', name: '布展平面', icon: 'layers', hint: '自己做的插件：场地、展位和动线', added: true },
    { id: 'docs', name: '文稿', icon: 'doc', hint: '策展说明和展签', added: true },
    { id: 'sheet', name: '数据表', icon: 'table', hint: '物料和报价', added: true },
    { id: 'cal', name: '日历', icon: 'cal', hint: '进场、开展和撤展', added: true },
    { id: 'todo', name: '待办', icon: 'check', hint: '要办的事，可以关联到目标', added: false },
    { id: 'pic', name: '图片', icon: 'images', hint: '主视觉和现场照片', added: false },
  ],
  docs: [
    { name: '策展说明', note: '我 · 写到第二节' },
    { name: '展签 · 四十二件器物', note: '我的助理 · 昨天' },
    { name: '搭建须知', note: '周远 · 周二' },
  ],
  sheet: [
    ['橡木饰面板', '¥320 / m²', '主展台、长桌、工作坊桌'],
    ['蜂窝瓦楞板', '¥45 / m²', '展墙 A、展墙 B'],
    ['轨道射灯（租）', '¥160 / 盏', '22 盏'],
    ['搭建人工', '¥650 / 人天', '3 人 × 2 天'],
  ],
  calendar: [
    [popupProject.today, '今天'],
    ['4/16 周四', '进场搭建'],
    [popupProject.open, '开展'],
    ['4/20 周一', '撤展'],
  ],
  materials: [
    { group: '场地', items: ['仓库 B2 平面图.dwg', '场地租赁合同.pdf', '消防与用电须知.pdf'] },
    { group: '报价', items: ['搭建报价_周远.xlsx', '灯具租赁报价.pdf'] },
    { group: '展品', items: ['器物清单.xlsx'] },
  ],
  shelf: ['主视觉_慢物集.png', '展签模板.docx'],
  memory: ['通道至少留 1.2 米', '改结构的事要两个人同意', '开展日 ' + popupProject.open + ' 不动'],
  settings: [
    ['外观', 'Pure Studio · 浅色'],
    ['模型', '用你自己配置的模型服务'],
    ['工作权限', '改动前确认'],
    ['数据', '保存在本机'],
  ],
  talk: popupTalk.map((line) => ({ who: popupPeople[line.who].name, text: line.text })),
  members: whos.map((who) => popupPeople[who].name),
  matters: {
    turn: ['表决：' + popupVote.title + '，' + tally(popupStart.votes).line],
    now: ['灯具租赁比价 · ' + assistantOf('zhou')],
    done: ['场地平面图已描成底图'],
  },
  mentions: ['@' + popupPeople.lin.name, '@' + popupPeople.zhou.name, '@仓库 B2 平面图.dwg'],
  reply: '收到。这里是界面示意：在真实的工作台里，我会接着这件事往下办，办到要你定的地方再停下来问你。',
};
