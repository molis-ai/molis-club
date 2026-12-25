// /work「个人助理」一章：暗线。
// 你只顾得上「秋季礼盒上市」这一条线；另外两个项目在暗处。夜里个人助理替你看着：能自己收尾的静默办妥，
// 不急的不叫你；它从另外两个项目各牵出一根线——昨晚陶坊说窑要检修、三周前你答应过客户的到货日——
// 在你明早按下「订 500 只」之前接到一起。早上只递来一件事；你选哪条路，后面的安排跟着重画。
// 故事事实取自 work-story/home-work.ts 的 story。全部是示例数据；判定是纯函数，tests/work-desktop.test.mjs 覆盖。

import { story } from './work-story/home-work.ts';

/** 长卷的逻辑画布 */
export const ROLL = { width: 1280, height: 540 } as const;
/** 三条项目线的高度；只有第一条是你今天顾得上的 */
export const lines = [
  { id: 'gift', name: story.project, y: 214, lit: true },
  { id: 'corp', name: `企业年礼 · ${story.corp.boxes} 盒`, y: 342, lit: false },
  { id: 'spring', name: '春季新品预研', y: 452, lit: false },
] as const;
export type LineId = (typeof lines)[number]['id'];
const yOf = (id: LineId) => lines.find((line) => line.id === id)!.y;

/** 夜从周一 18:40 到周二 08:30，共 830 分钟 */
export const NIGHT = { start: 18 * 60 + 40, minutes: 830, x0: 196, x1: 800 } as const;
/** 三周前那句话画在夜的左边，中间断开一截 */
export const PAST_X = 86;
/** 明早 09:00 你要按下去的那个点 */
export const DECIDE = { x: 852, y: lines[0].y } as const;

export const xOf = (minute: number) => NIGHT.x0 + ((NIGHT.x1 - NIGHT.x0) * minute) / NIGHT.minutes;

export function clock(minute: number) {
  const total = NIGHT.start + Math.round(minute);
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return { day: total >= 1440 ? '周二' : '周一', time: `${hh}:${mm}` };
}

/** 进度（0–1）→ 夜里的分钟。有事的时段走得慢，睡着的那一大段走得快 */
const PACE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.12, 120],
  [0.22, 170],
  [0.32, 210],
  [0.46, 272],
  [0.62, 340],
  [0.8, 440],
  [0.88, 520],
  [1, 830],
];
export function minuteAt(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  for (let i = 1; i < PACE.length; i++) {
    const [p0, m0] = PACE[i - 1];
    const [p1, m1] = PACE[i];
    if (p <= p1) return m0 + ((m1 - m0) * (p - p0)) / (p1 - p0);
  }
  return NIGHT.minutes;
}

/** 你自己的一晚：这些时候你都不在电脑前 */
export const evening = [
  { minute: 0, label: '合上电脑' },
  { minute: 88, label: '晚饭' },
  { minute: 172, label: '陪孩子读绘本' },
  { minute: 262, label: '睡了' },
  { minute: 745, label: '晨跑' },
  { minute: 830, label: '坐下' },
] as const;

export type EventKind = 'done' | 'quiet' | 'ready' | 'ask';
export interface NightEvent {
  id: string;
  minute: number;
  line: LineId;
  kind: EventKind;
  label: string;
  /** 这件事它是怎么处理的 */
  note: string;
  /** 画在别处（三周前那句话、明早那个点）时的横坐标 */
  x?: number;
  /** 标签写在线的上面还是下面 */
  side: 'up' | 'down';
}

/** 夜里的七件事。办妥的不出声，不急的不叫你，要对外的备到发出前，只有最后一件递到你手上 */
export const night: readonly NightEvent[] = [
  { id: 'page', minute: 120, line: 'gift', kind: 'done', label: '预售页复查', note: '线上已换成新文案，办妥', side: 'up' },
  { id: 'photo', minute: 170, line: 'corp', kind: 'done', label: '打样照片归档', note: '收进项目资料，办妥', side: 'up' },
  { id: 'print', minute: 210, line: 'gift', kind: 'done', label: '催印厂压凹样', note: '对方已回，周三寄出，办妥', side: 'down' },
  { id: 'kiln', minute: 272, line: 'spring', kind: 'quiet', label: '陶坊：窑要检修', note: '不急，没有叫你', side: 'down' },
  { id: 'promise', minute: 340, line: 'corp', kind: 'quiet', label: '9 月 21 日的一句话', note: '它记得，你早就顾不上了', x: PAST_X, side: 'up' },
  { id: 'paths', minute: 440, line: 'gift', kind: 'ready', label: '三条路都备好了', note: '稿和排期备到发出前，没发', x: DECIDE.x - 150, side: 'up' },
  { id: 'ask', minute: 830, line: 'gift', kind: 'ask', label: '只有这一件等你', note: '以你的名义对外，收不回', x: DECIDE.x, side: 'down' },
];

export function pointOf(event: NightEvent): readonly [number, number] {
  return [event.x ?? xOf(event.minute), yOf(event.line)];
}
export const shownAt = (minute: number) => night.filter((event) => minute >= event.minute);

/** 两根暗线和它们打成的结：原话、日期和出处 */
export const knots = {
  kiln: {
    at: pointOf(night[3]),
    from: '春季新品预研 · 供应商群',
    when: '昨晚 23:12',
    said: '陶坊：窑 18 号起检修三天，28 号前最多交 600 只。',
    why: '那不是你今天在忙的项目，你没看到。',
  },
  promise: {
    at: pointOf(night[4]),
    from: `企业年礼 · 写给王总的邮件`,
    when: '9 月 21 日',
    said: `你写：${story.corp.boxes} 盒，${story.corp.promise}前到货。`,
    why: '三周前的事，你早就顾不上了。',
  },
  decide: {
    at: [DECIDE.x, DECIDE.y] as const,
    from: `${story.project} · 备货`,
    when: '明早 09:00',
    said: '你打算订首批 500 只陶杯。',
    why: '',
  },
} as const;
export type KnotId = keyof typeof knots;

/** 撞在哪：首批 500 加年礼 200，陶坊 28 号前只交得出 600 */
export const clash = { launch: 500, corp: story.corp.boxes, capacity: 600 } as const;
export const shortfall = clash.launch + clash.corp - clash.capacity;

/** 暖光（个人助理）夜里走过的地方：分钟 → 位置。它会往回走到三周前 */
const WALK: readonly (readonly [number, number, number])[] = [
  [0, xOf(0), yOf('gift')],
  [120, xOf(120), yOf('gift')],
  [170, xOf(170), yOf('corp')],
  [210, xOf(210), yOf('gift')],
  [272, xOf(272), yOf('spring')],
  [340, PAST_X, yOf('corp')],
  [440, DECIDE.x - 26, DECIDE.y - 22],
  [830, DECIDE.x, DECIDE.y - 26],
];
export function lightAt(minute: number): readonly [number, number] {
  const m = Math.min(NIGHT.minutes, Math.max(0, minute));
  for (let i = 1; i < WALK.length; i++) {
    const [m0, x0, y0] = WALK[i - 1];
    const [m1, x1, y1] = WALK[i];
    if (m <= m1) {
      const t = (m - m0) / (m1 - m0);
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    }
  }
  return [DECIDE.x, DECIDE.y - 26];
}

/** 两根线各自画到几成（0–1）：23:12 起从窑那边出发，00:20 起从三周前那句话出发，02:00 在你要按的点前打成结 */
export function threads(minute: number) {
  const grow = (from: number, to: number) => Math.min(1, Math.max(0, (minute - from) / (to - from)));
  const kiln = grow(272, 440);
  const promise = grow(340, 440);
  return { kiln, promise, tied: kiln >= 1 && promise >= 1 };
}

/* ------------------------------ 记忆、三条路、起草 ------------------------------ */

export type MemoryId = 'promise' | 'voice';
export const memories: readonly { id: MemoryId; kind: string; text: string; scope: string }[] = [
  { id: 'promise', kind: '原则', text: '答应过的先兑现，交期宁可说晚也别失约', scope: '所有项目' },
  { id: 'voice', kind: '口吻', text: '短句直说，不写套话', scope: '所有项目' },
];
export type Mem = Record<MemoryId, boolean>;
export const memStart: Mem = { promise: true, voice: true };

export type PathId = 'keep' | 'launch' | 'both';
export interface Outcome {
  line: LineId;
  /** 落在「之后」的哪一天（长卷右半边的横坐标） */
  x: number;
  date: string;
  text: string;
  /** 和原计划不一样的地方 */
  changed?: boolean;
}
export interface Path {
  id: PathId;
  name: string;
  /** 代价一句话 */
  cost: string;
  /** 守不守得住两边答应过的事 */
  keepsPromise: boolean;
  /** 首发卖多少盒 */
  launch: number;
  to: string;
  /** 这条路要不要以你的名义对外改口 */
  outward: boolean;
  go: string;
  mine: readonly [string, string];
  /** 你改过的最后一句 */
  tailEdited: string;
  plain: string;
  /** 从你这次改稿里能学到的一条 */
  lesson: string;
  after: readonly Outcome[];
}

const AFTER = { d18: 934, d24: 1012, stock: 1160, d28: 1128, n2: 1214 } as const;

export const paths: Record<PathId, Path> = {
  keep: {
    id: 'keep',
    name: '先保两边的承诺',
    cost: '首批降到 400，现货从 180 减到 80',
    keepsPromise: true,
    launch: 400,
    to: '陶坊 · 老陈',
    outward: false,
    go: '就这样订',
    mine: ['老陈，这批先订 600：礼盒 400，年礼 200。', '28 号前两批都要到。'],
    tailEdited: '28 号前两批都要到，年礼那 200 先出。',
    plain: '您好，经内部评估，我方拟将本次订购数量调整为 600 只，烦请确认交期，谢谢。',
    lesson: '给陶坊下单时写清谁先谁后',
    after: [
      { line: 'gift', x: AFTER.d24, date: story.launch.slice(0, 5), text: '照常开售 · 首批 400', changed: true },
      { line: 'gift', x: AFTER.stock, date: '现货', text: '180 → 80', changed: true },
      { line: 'corp', x: AFTER.d28, date: '10/28', text: '200 盒按时到' },
    ],
  },
  launch: {
    id: 'launch',
    name: '保首发声量',
    cost: '年礼晚 5 天到，要对王总改口',
    keepsPromise: false,
    launch: 500,
    to: '企业客户 · 王总',
    outward: true,
    go: '就这样发',
    mine: ['王总，陶坊检修，28 号到不了，11 月 2 号一定到。', '差的这几天，我补你 10 盒。'],
    tailEdited: '差的这几天，运费我出。',
    plain: '尊敬的客户您好，非常抱歉地通知您，由于供应商设备检修，原定 10 月 28 日的交付将延期至 11 月 2 日，给您带来不便深表歉意。',
    lesson: '道歉时给实在的补偿，不送东西',
    after: [
      { line: 'gift', x: AFTER.d24, date: story.launch.slice(0, 5), text: '照常开售 · 首批 500' },
      { line: 'corp', x: AFTER.n2, date: '11/2', text: '200 盒晚 5 天到', changed: true },
      { line: 'corp', x: AFTER.d18, date: '今天', text: '给王总的信等你发', changed: true },
    ],
  },
  both: {
    id: 'both',
    name: '两边都不动，找第二家补',
    cost: '多花 ¥600，器型可能有色差',
    keepsPromise: true,
    launch: 500,
    to: '第二家陶坊',
    outward: true,
    go: '就这样问',
    mine: ['你好，想补 100 只陶杯，器型见附图。', '18 号前能出样吗？报个价。'],
    tailEdited: '18 号前能出样吗？赶时间，报个实价。',
    plain: '您好，我司现有陶杯采购需求 100 只，烦请提供报价及打样周期，期待您的回复。',
    lesson: '询价时直接说急不急',
    after: [
      { line: 'gift', x: AFTER.d24, date: story.launch.slice(0, 5), text: '照常开售 · 首批 500' },
      { line: 'corp', x: AFTER.d28, date: '10/28', text: '200 盒按时到' },
      { line: 'spring', x: AFTER.d18, date: '10/18', text: '第二家出样 · 成本 +¥600', changed: true },
    ],
  },
};

/**
 * 三条路的先后。记着「答应过的先兑现」：不用改口的排第一，守得住但要多花钱的第二，要改口的最后。
 * 不记这条：只看首发卖多少，要改口的那条反而排到最前。
 */
export function rank(mem: Mem): PathId[] {
  return mem.promise ? ['keep', 'both', 'launch'] : ['launch', 'both', 'keep'];
}
export const rankNote = (mem: Mem) => (mem.promise ? '按你的原则排在第一' : '按首发销量排在第一');

/** 起草：记着你的口吻就像你写的；不记就是通用写法。你改过的那一句只在你的口吻里生效 */
export function draft(id: PathId, mem: Mem, edited = false): string {
  const path = paths[id];
  if (!mem.voice) return path.plain;
  return path.mine[0] + (edited ? path.tailEdited : path.mine[1]);
}

export const scopes = ['仅这个项目', '所有项目', '不用记'] as const;
export type Scope = (typeof scopes)[number];

export const assistantCopy = {
  line: '你只顾得上一件事。其余的，它替你看着。',
  stage: '跨项目记忆 · 开发中',
  you: '你的注意力',
  it: '个人助理',
  past: '三周前',
  after: '之后',
  replay: '再看一遍这一夜',
  /** 结上的那句话 */
  clashLine: `你明早要订的 ${clash.launch} 只，会撞上你 9 月 21 日答应的 ${clash.corp} 盒。`,
  math: `${clash.launch} + ${clash.corp} = ${clash.launch + clash.corp}，陶坊 28 号前只交得出 ${clash.capacity}，缺 ${shortfall}。`,
  one: '只有这一件等你',
  remembers: '它记得的你',
  on: '记着',
  off: '不记',
  unsent: '没发',
  edit: '我改一句',
  learn: '以后都这样写吗？',
  sent: '已模拟发出 · 09:02',
  final: `夜里 ${night.length} 件事，只有这一件到你手上。`,
} as const;
