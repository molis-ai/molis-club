// 图 5「考场中立，欢迎复算」与末屏「之后会放在这里」的文字。
// 评测体系还在建设：题包、口径和复现说明都没有公开，这里只写做法，不写结果，也不写日期。

export const pack = {
  title: '考场中立，欢迎复算。',
  lead: '题目、环境和判分口径在开考前冻结。判定只认记录，换一个人来算，结果应当一样。',
  photo: {
    alt: '一只手正在白信封的封口上盖红色火漆',
    label: '留题 · 开考前封存',
  },
  // 两组题隔开放：内部反复用的，和对外只用一次的。
  sets: {
    tune: { name: '调优题', text: '内部迭代时反复用。不进排名。' },
    held: { name: '留题', text: '封存，只用于对外结果。' },
  },
  apart: '隔开放',
  specs: [
    ['冻结环境 · 脱敏题包', '考查范围事先写明'],
    ['确定性判分口径', '同一份证据，同一个判定'],
  ],
  later: '口径与题包的具体内容，随公开题包一起发布',
  // 同一份记录，两边各判一遍
  record: '同一份冻结记录',
  judges: ['出题方', '你，在干净环境'],
  basis: '判分口径 · 示意',
  total: '判定',
  same: '一致',
  caption: '同一份冻结记录，出题方和复算的人各判一遍。',
  note: '示意：两张小票按同一份记录各判一遍',
  // 读屏听到的一句，随记录变化
  spoken: (verdict: string) =>
    `同一份记录，出题方和你各判一遍，结果一致：${verdict}。`,
  slot: {
    name: '公开题包与复现说明',
    where: 'GitHub',
    status: '尚未开放，时间未定',
  },
} as const;

// 末屏的三只空画框。获准公开以后，给对应的一项补上 href，展签下面就多出一个去处，页面结构不用动。
type Slot = {
  id: string;
  /** 画芯里的虚线轮廓：一叠题纸、并排的两张表、2×2 四格 */
  shape: 'sheets' | 'pair' | 'grid';
  name: string;
  where: string;
  status: string;
  see: string;
  href: string | null;
};

const slots: readonly Slot[] = [
  {
    id: 'pack',
    shape: 'sheets',
    name: '公开题包与复现说明',
    where: 'GitHub',
    status: '尚未开放，时间未定',
    see: '做法见图 5',
    href: null,
  },
  {
    id: 'tracks',
    shape: 'pair',
    name: 'Track A / Track B 横评',
    where: '两张表，分开发布',
    status: '待获准披露',
    see: '做法见图 4',
    href: null,
  },
  {
    id: 'matrix',
    shape: 'grid',
    name: '2×2 实验报告',
    where: '支持、否定或证据不足，照实保留',
    status: '待获准披露',
    see: '做法见图 6',
    href: null,
  },
];

export const next = {
  title: '之后会放在这里',
  lead: '评测体系还在建设。下面三样获准公开以后，会挂到这面墙上；在那之前，画框是空的。',
  slots,
  wall: '空画框 · 尚无内容',
  definition:
    'Work Harness 是让模型能查阅资料、记住变化、按权限办事的一整套机制。',
  talk: '聊聊评测',
  work: '了解 Molis Work',
} as const;
