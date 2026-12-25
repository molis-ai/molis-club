// 首页「个人助理」一章：你不在的时候。滚动就是时间，从周一 18:40 到周二 08:30。
// 上行是「我」的一晚，下行三条项目线，一盏小灯沿线走；四项能力是夜里发生的事，结尾一张字条只问一件事。
// 故事事实取自 home-work.ts 的 story。全部是示例数据。

import { clamp, homeChapters, lerp, story } from './home-work.ts';

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
/** 十以内的数写成汉字，文案里用 */
export function cn(n: number): string {
  return DIGITS[n] ?? String(n);
}

const chapter = homeChapters.find((c) => c.id === 'assistant');

export type AbilityId = 'loop' | 'memory' | 'draft' | 'boundary';

export const abilities: readonly { id: AbilityId; name: string }[] = [
  { id: 'loop', name: '持续闭环' },
  { id: 'memory', name: '跨项目记忆' },
  { id: 'draft', name: '主动起草' },
  { id: 'boundary', name: '边界清晰' },
] as const;

// ---------- 时间 ----------

/** 周一 18:40，按当天的分钟数算 */
export const NIGHT_START = 18 * 60 + 40;
/** 整夜一共多少分钟：到周二 08:30 */
export const NIGHT_MINUTES = 830;
/** 滚动进度里，故事占前面这一段；剩下的是结尾的停留，让人读字条、点按钮 */
export const STORY_END = 0.86;

/** 滚动进度 → 故事进度（0–1） */
export function storyTime(progress: number): number {
  return clamp(progress / STORY_END);
}

type Table = readonly (readonly [number, number])[];

export function piecewise(table: Table, v: number): number {
  if (v <= table[0][0]) return table[0][1];
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (v <= b[0]) return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0] || 1));
  }
  return table[table.length - 1][1];
}

/** 故事进度 → 从 18:40 起算的分钟数。有戏的时段走得慢，只看天色的两段走得快 */
export const STORY_MINUTES: Table = [
  [0, 0],
  [0.05, 25],
  [0.24, 120],
  [0.3, 272],
  [0.61, 440],
  [0.7, 730],
  [0.8, 790],
  [0.88, 830],
  [1, 830],
];
/** 分钟 → 轨道横向位置（0–1）。同样不是线性的：有戏的时段给得宽 */
export const MINUTE_TRACK: Table = [
  [0, 0],
  [25, 0.05],
  [120, 0.27],
  [140, 0.295],
  [260, 0.375],
  [272, 0.4],
  [440, 0.6],
  [730, 0.8],
  [740, 0.812],
  [790, 0.872],
  [830, 0.93],
];
/** 只看天色的两段（故事进度）。这两段里时钟按整点跳，分钟淡下去，不晃眼 */
export const BREATHS: readonly (readonly [number, number])[] = [
  [0.24, 0.3],
  [0.61, 0.7],
];

export function minuteAt(s: number): number {
  return piecewise(STORY_MINUTES, s);
}
export function trackAt(minute: number): number {
  return piecewise(MINUTE_TRACK, minute);
}

export interface ClockReading {
  /** 从周一 00:00 起算的分钟数（过了午夜继续往上加） */
  readonly total: number;
  readonly hour: number;
  readonly minute: number;
  readonly day: string;
  /** 在呼吸段里：分钟不可信，界面上把它淡掉 */
  readonly coarse: boolean;
}

export const nightDays = ['周一', '周二'] as const;

export function clockAt(s: number): ClockReading {
  const exact = Math.round(NIGHT_START + minuteAt(s));
  let total = exact;
  let coarse = false;
  for (const [a, b] of BREATHS) {
    if (s > a && s < b) {
      const from = Math.round(NIGHT_START + minuteAt(a));
      total = Math.max(from, Math.floor(exact / 60) * 60);
      coarse = true;
    }
  }
  return {
    total,
    hour: Math.floor(total / 60) % 24,
    minute: total % 60,
    day: total >= 1440 ? nightDays[1] : nightDays[0],
    coarse,
  };
}

/** 从 18:40 起算的分钟数 → 「20:40」 */
export function timeLabel(minute: number): string {
  const t = NIGHT_START + minute;
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

// ---------- 我的一晚 ----------

export type SketchId = 'laptop' | 'bowl' | 'book' | 'moon' | 'run' | 'cup' | 'chair';

/** minute 从 18:40 起算 */
export const myEvening: readonly { minute: number; label: string; sketch: SketchId }[] = [
  { minute: 0, label: '合上电脑', sketch: 'laptop' },
  { minute: 50, label: '晚饭', sketch: 'bowl' },
  { minute: 140, label: '陪孩子读绘本', sketch: 'book' },
  { minute: 260, label: '睡了', sketch: 'moon' },
  { minute: 740, label: '晨跑', sketch: 'run' },
  { minute: 790, label: '一杯咖啡', sketch: 'cup' },
  { minute: 830, label: '坐下', sketch: 'chair' },
] as const;

// ---------- 五幕 ----------

export type ActId = 'loop' | 'quiet' | 'memory' | 'draft' | 'boundary';

export interface NightAct {
  readonly id: ActId;
  /** 这一幕对应哪项能力；「克制」那一幕不单列能力 */
  readonly ability: AbilityId | null;
  /** 故事进度里的区间，幕与幕之间留着只看天色的呼吸段 */
  readonly range: readonly [number, number];
  /** 这一幕落定的时刻，从 18:40 起算的分钟数 */
  readonly minute: number;
  readonly line: string;
  readonly sub: string;
}

const days = story.craftDelayDays;
const promise = story.corp.promise;
const places = story.rippleCount;

export const nightActs: readonly NightAct[] = [
  {
    id: 'loop',
    ability: 'loop',
    range: [0.05, 0.24],
    minute: 120,
    line: '交代过的事，跟到真的改完。',
    sub: `下午说的${cn(places)}处，${cn(places - 1)}处已改。预售页线上还是旧的，它又刷了一次，20:40 确认换好。`,
  },
  {
    id: 'quiet',
    ability: null,
    range: [0.3, 0.365],
    minute: 272,
    line: '不急的事，不吵你。',
    sub: '23:12 客户来消息。不急，没有叫你。',
  },
  {
    id: 'memory',
    ability: 'memory',
    range: [0.365, 0.61],
    minute: 440,
    line: '它记得别处发生过的事，所以这一次答得不一样。',
    sub: `它记得烫金要多等 ${days} 天，也记得你说过交期宁可说晚一天、别失约。所以没有照惯例答 7 天，按压凹工艺算了 ${promise}。`,
  },
  {
    id: 'draft',
    ability: 'draft',
    range: [0.7, 0.855],
    minute: 730,
    line: '信写好了，放在你桌上。',
    sub: '按你的口吻写的回信，没发。',
  },
  {
    id: 'boundary',
    ability: 'boundary',
    range: [0.855, 1],
    minute: 830,
    line: '到了该你定的地方，它停下来等。',
    sub: '以你的名义对外 · 你定过，先给你看',
  },
] as const;

export function actOf(id: ActId): NightAct {
  const act = nightActs.find((a) => a.id === id);
  if (!act) throw new Error(`unknown act ${id}`);
  return act;
}

// ---------- 文案 ----------

export const nightCopy = {
  name: chapter?.name ?? '个人助理',
  open: chapter?.line ?? '你合上电脑，它接着走。',
  /** 第一幕的小字分两句，随灯走到哪儿出到哪儿 */
  loopSubs: [
    `下午说的${cn(places)}处，${cn(places - 1)}处已改。`,
    '预售页线上还是旧的，它又刷了一次，20:40 确认换好。',
  ],
  tick8: '预售页',
  tick8Note: '线上还是旧文案',
  bell: '23:12 客户来消息。不急，没有叫你。',
  me: '我',
  projects: [story.project, `企业年礼 · ${story.corp.boxes} 盒`, '春季新品预研'],
  /** 两粒记忆：一粒在礼盒项目里，一粒是我说过的话 */
  memories: [`烫金要多等 ${days} 天`, '你说过：交期宁可说晚一天，别失约'],
  question: '能月底前到货吗？',
  forkUsual: '照惯例答 7 天',
  forkChosen: `按压凹工艺，答 ${promise}`,
  boundary: '以你的名义对外 · 你定过，先给你看',
  letterLabel: '写好的回信',
  letter: `王经理，${promise}可以到货。烫金要多等${cn(days)}天，这批改用压凹，样子我发你看。`,
  letterEditLabel: '回信正文',
  tagUnsent: '没发',
  tagSent: '已发 · 08:31',
  noteLabel: '它留在桌上的字条',
  note: [
    '早。',
    `昨天的${cn(places)}处都改完了，线上我看过。`,
    `夜里企业年礼的客户问交期，我按压凹算了 ${promise}，回信写好了，没发。`,
    '只有这一件等你：这个日子，我可以替你答应吗？',
  ],
  send: '就这样回',
  edit: '我改一句',
  sendEdited: '改好了，发出',
  done: ['回信已发出 · 08:31', '向陶坊下了补货单 · 在你给的额度内', '交期写进两个项目的日历'],
  final: '夜里六件事，没有一件吵醒你。',
} as const;
