import type { Pose } from './device';

// 首屏的一天。五处地方，每处手上做一件 0.5.7 真能做的事。回到工作室，Mac 上都在。
export const day = [
  {
    name: '工作室',
    clock: '9:41',
    say: '在手机上勾一项，Mac 跟着变。',
    focus: 0.72,
    kind: 0,
  },
  {
    name: '客户家',
    clock: '11:20',
    say: '客户问起平面图，从 Mac 里取出来。',
    focus: 0.62,
    kind: 1,
  },
  {
    name: '路上',
    clock: '14:05',
    say: '活儿停在一个问题上。答一句，它接着干。',
    focus: 0.6,
    kind: 2,
  },
  {
    name: '作坊',
    clock: '16:30',
    say: '改过的图纸拍一张，回到桌上就是 PDF。',
    focus: 0.62,
    kind: 3,
  },
  {
    name: '海边',
    clock: '18:36',
    say: '都好了。收起来，看海。',
    focus: 0.5,
    kind: 4,
  },
] as const;

export const chores = [
  '投影对好焦',
  '音箱充满电',
  '坐垫搬上车',
  '放映单印二十份',
];
export type Desk = {
  done: boolean[];
  /** 最近点过的那一项，Mac 上的指针停在那儿 */
  aim: number;
  /** 图片处理到第几张。31 是停下来问你的地方 */
  shots: number;
  answer: 0 | 1 | 2;
  plan: boolean;
  drawing: boolean;
  resting: boolean;
};
export const morning: Desk = {
  done: [true, true, false, false],
  aim: 1,
  shots: 31,
  answer: 0,
  plan: false,
  drawing: false,
  resting: false,
};
export const SHOTS = 48;

/** 作坊里那把椅子，手机和 Mac 上是同一张图。 */
export const chair =
  'M62 34C60 90 60 130 58 222M122 26C122 84 124 126 126 208M62 40C82 34 102 30 122 32M61 58C81 52 102 48 122 50M60 92C82 86 102 82 123 84' +
  'M59 134L125 126L150 146L80 156ZM80 156L82 232M150 146L148 220M59 184L81 200M82 204L149 192M126 176L149 192' +
  'M60 104C70 108 78 112 88 114L88 156M123 98C134 100 144 104 154 106L150 146';
export const chairPen = 'M174 106V146M168 106H180M168 146H180';

/** 手机在每处的拿法。左右换着偏，走动时能看见侧边。 */
export const holds: Pose[] = [
  { yaw: -13, pitch: 5, roll: 1.2 },
  { yaw: 12, pitch: 4, roll: -1 },
  { yaw: -10, pitch: 7, roll: 2 },
  { yaw: 14, pitch: 6, roll: -1.6 },
  { yaw: -9, pitch: 9, roll: 3 },
];
