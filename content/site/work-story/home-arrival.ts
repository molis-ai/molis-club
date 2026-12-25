// 首页「形成」一章（02 出场 · 一方日光）的文字与摆位。
// 一句念头落在纸上，一方斜进来的窗光把它照亮；散在暗处的人、资料、AI 和工具进了光就转正、摆齐，
// 再各自收进项目主页里它该在的位置。坐标都按 1440×860 的逻辑画布写，窗口矩形是 80, 50, 1280×760。
// 故事事实取自 home-work.ts，这里只放这一章自己的东西。全部是示例数据。

import { people, story, type PersonId } from './home-work.ts';

export const arrivalCanvas = {
  w: 1440,
  h: 860,
  /** 落定后的工作台窗口 */
  win: { x: 80, y: 50, w: 1280, h: 760 },
} as const;

/** 光的起始姿态：斜落在桌面上的一块平行四边形（中心、旋转、斜切、相对窗口的缩放） */
export const arrivalLight = { cx: 724, cy: 448, rot: -8, skew: -21, sx: 0.5, sy: 0.49 } as const;

/** 光铺满之后，那句话停在这里，四周摆齐资料和人 */
export const arrivalMid = { x: 720, y: 424 } as const;

/**
 * 出场各段在 0–1 进度上的位置。舞台贴住的整段滚动里，前 sceneEnd 是出场，其余是窗口停住可操作的时间。
 */
export const arrivalTimeline = {
  sceneEnd: 0.78,
  /** 光从平行四边形长成窗口 */
  light: [0.02, 0.5],
  /** 光的边缘从柔到实 */
  focus: [0.02, 0.44],
  /** 暗处的桌面亮成纸色 */
  day: [0.34, 0.78],
  /** 窗棂影和树影退场 */
  shadows: [0.3, 0.52],
  /** 光的暖色退成窗口底色 */
  glow: [0.5, 0.72],
  /** 窗口外壳显现 */
  chrome: [0.5, 0.66],
  /** 首页内容显现 */
  ui: [0.655, 0.86],
  /** 封面标题显现（等那句话让出位置） */
  title: [0.755, 0.83],
  /** 顶上的标题退场 */
  head: [0.05, 0.2],
  /** 那句话滑向封面标题，并在到位前淡出 */
  intentMove: [0.58, 0.725],
  intentFade: [0.695, 0.755],
  /** 摆齐的东西收进首页：每件错开一点 */
  gather: [0.6, 0.725],
  gatherStagger: 0.003,
  /** 收到位的东西让位给真实界面 */
  handoff: [0.7, 0.785],
  /** 窗口下方的一句话 */
  foot: [0.9, 1],
} as const;

export type ArrivalKind =
  | 'sheet'
  | 'ai'
  | 'photo'
  | 'note'
  | 'file'
  | 'chat'
  | 'cal'
  | 'person'
  | 'tool'
  | 'stray';

export interface ArrivalFragment {
  readonly id: string;
  readonly kind: ArrivalKind;
  /** 最后收进项目主页里的哪一处（data-slot）；留在光外的没有 */
  readonly slot?: string;
  /** 收进去时最大缩到多少；不写就按落点宽度算 */
  readonly cap?: number;
  /** 落点再往右偏多少（两件东西收进同一处时错开） */
  readonly dx?: number;
  /** 暗处的位置（中心）、角度、景深（正数更靠近镜头） */
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly z: number;
  /** 摆齐时的位置（中心） */
  readonly mx?: number;
  readonly my?: number;
  readonly title?: string;
  readonly text?: string;
  readonly who?: PersonId;
  readonly icon?: 'tag' | 'layers' | 'table';
}

const cost = story.unitCost;

/** 成本表碎片上的四行 */
export const arrivalSheet = {
  title: '成本表',
  rows: [
    ['豆与挂耳', '31.6', '54%'],
    ['陶杯', '14.8', '25%'],
    ['盒与内托', '8.6', '15%'],
  ],
  totalLabel: '合计',
  total: `¥${cost}`,
} as const;

export const arrivalCal = {
  month: '10 月 · 周六',
  day: '24',
  note: `开售 ${story.launchTime}`,
} as const;

const person = (who: PersonId) => `${people[who].name} · ${people[who].role}`;

export const arrivalFragments: readonly ArrivalFragment[] = [
  // 下排：资料和两扇 AI 对话
  { id: 'sheet', kind: 'sheet', slot: 'th-pricing', x: 296, y: 306, r: -7, z: 0.2, mx: 425, my: 650 },
  {
    id: 'ai-price',
    kind: 'ai',
    slot: 'th-pricing',
    cap: 0.4,
    dx: 172,
    x: 1138,
    y: 258,
    r: 5,
    z: 0.5,
    mx: 999,
    my: 650,
    title: 'AI 对话',
    text: '帮我算一下，定多少钱合适',
  },
  {
    id: 'photo',
    kind: 'photo',
    slot: 'th-proof',
    x: 1196,
    y: 497,
    r: -4,
    z: 0.1,
    mx: 1211,
    my: 650,
    text: '打样实拍 · 3 版',
  },
  { id: 'note', kind: 'note', slot: 'th-stock', x: 334, y: 682, r: 8, z: 0.4, mx: 603, my: 650, text: '首批做多少？' },
  {
    id: 'file',
    kind: 'file',
    slot: 'line-cost',
    cap: 0.5,
    x: 170,
    y: 501,
    r: -11,
    z: 0.7,
    mx: 224,
    my: 650,
    title: '报价单_陶坊.pdf',
    text: `另有 ${story.quoteFiles - 1} 份`,
  },
  {
    id: 'ai-market',
    kind: 'ai',
    slot: 'composer',
    cap: 0.46,
    x: 806,
    y: 728,
    r: -5,
    z: 0.6,
    mx: 786,
    my: 650,
    title: 'AI 对话',
    text: '同类礼盒别人卖多少',
  },
  // 上排：群聊、日子、工具和人
  {
    id: 'chat',
    kind: 'chat',
    slot: 'tab-chat',
    cap: 0.3,
    x: 392,
    y: 185,
    r: 3,
    z: -0.2,
    mx: 420,
    my: 190,
    who: 'zhou',
    title: `${people.zhou.name} · 团队群`,
    text: '陶坊的报价来了，比上次低。',
  },
  { id: 'cal', kind: 'cal', slot: 'date', cap: 0.3, x: 112, y: 354, r: 6, z: 0.3, mx: 250, my: 190 },
  { id: 'tool-pricing', kind: 'tool', slot: 'tool-pricing', x: 548, y: 250, r: -4, z: -0.2, mx: 603, my: 190, text: '定价', icon: 'tag' },
  { id: 'tool-proof', kind: 'tool', slot: 'tool-proof', x: 690, y: 288, r: 4, z: 0.3, mx: 711, my: 190, text: '打样', icon: 'layers' },
  { id: 'tool-sheet', kind: 'tool', slot: 'tool-sheet', x: 856, y: 256, r: -6, z: 0.6, mx: 820, my: 190, text: '表格', icon: 'table' },
  { id: 'p-lin', kind: 'person', slot: 'p-lin', x: 1004, y: 199, r: 0, z: -0.3, mx: 963, my: 190, who: 'lin', text: person('lin') },
  { id: 'p-zhou', kind: 'person', slot: 'p-zhou', x: 1182, y: 373, r: 0, z: 0.2, mx: 1055, my: 190, who: 'zhou', text: person('zhou') },
  { id: 'p-su', kind: 'person', slot: 'p-su', x: 1338, y: 310, r: 0, z: 0.5, mx: 1147, my: 190, who: 'su', text: person('su') },
  { id: 'p-chen', kind: 'person', slot: 'p-chen', x: 1342, y: 642, r: 0, z: -0.1, mx: 1238, my: 190, who: 'chen', text: person('chen') },
  // 留在光外的：到最后也没被照到，慢慢淡掉
  { id: 'stray-ai', kind: 'stray', x: 52, y: 390, r: 9, z: 0.9, title: 'AI 对话 #3', text: '顺便想个店庆活动' },
  { id: 'stray-unread', kind: 'stray', x: 1392, y: 627, r: -8, z: 0.9, title: '未读 99+' },
  { id: 'stray-doc', kind: 'stray', x: 1378, y: 63, r: 7, z: 0.8, title: '未命名文档 (7)' },
] as const;

/**
 * 项目主页里各落点的兜底位置（画布坐标的中心和宽度）。
 * 正常情况下落点从首页里带 data-slot 的元素实测；量不到时才用这张表。
 */
export const arrivalSlots: Record<string, { x: number; y: number; w: number }> = {
  title: { x: 260, y: 168, w: 156 },
  date: { x: 252, y: 142, w: 150 },
  'th-pricing': { x: 214, y: 285, w: 76 },
  'th-proof': { x: 214, y: 350, w: 76 },
  'th-stock': { x: 214, y: 416, w: 76 },
  'line-cost': { x: 182, y: 648, w: 14 },
  'tab-chat': { x: 317, y: 68, w: 76 },
  composer: { x: 779, y: 784, w: 460 },
  'p-lin': { x: 1079, y: 402, w: 30 },
  'p-zhou': { x: 1137, y: 402, w: 30 },
  'p-su': { x: 1195, y: 402, w: 30 },
  'p-chen': { x: 1254, y: 402, w: 30 },
  'tool-pricing': { x: 1016, y: 255, w: 16 },
  'tool-proof': { x: 1016, y: 287, w: 16 },
  'tool-sheet': { x: 1016, y: 185, w: 16 },
};

/** 手机上的短版：只留五件，代表人、群聊、AI、资料和工具 */
export const arrivalPhone: readonly string[] = ['p-lin', 'chat', 'ai-price', 'sheet', 'tool-pricing'];
