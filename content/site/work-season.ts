// /work 整页的故事：「夏日放映季」。和 CLI、Molis Link、Drop Agent 三页是同一片海岸、同一场放映；
// 那三页讲放映那天，这一页讲更早的那个周末：周五下午四点，客户说预算砍三成，周一上会。
// 数字、人名、时间都是示例；算式是纯函数，tests/work-desktop.test.mjs 逐项覆盖。

import { shellBase, type ShellWorld } from './work-story/shell.ts';

export const season = {
  project: '夏日放映季',
  client: '西岸',
  contact: '沈岚',
  studio: '山坡上的工作室',
  /** 批复下来的预算，万元 */
  budget: 56,
  was: 80,
  meeting: '周一 10:00',
  message: '预算批下来了，只有 56 万。周一上午十点上会，麻烦更新一版。',
} as const;

/* ------------------------------ 六个放映点 ------------------------------ */

export type SiteId = 'light' | 'pier' | 'bridge' | 'square' | 'field' | 'ranch';
export interface Site {
  readonly id: SiteId;
  readonly name: string;
  /** 海岸图上的位置，画布 520×250 */
  readonly at: readonly [number, number];
}
export const sites: readonly Site[] = [
  { id: 'light', name: '灯塔草坡', at: [452, 92] },
  { id: 'pier', name: '老船坞', at: [372, 150] },
  { id: 'bridge', name: '十七孔桥下', at: [272, 124] },
  { id: 'square', name: '镇上广场', at: [198, 110] },
  { id: 'field', name: '河谷麦田', at: [96, 176] },
  { id: 'ranch', name: '山顶牧场', at: [146, 36] },
];
export const allSites = sites.map((site) => site.id);
export const kept: readonly SiteId[] = ['light', 'pier', 'bridge', 'square'];

/** 从 7 月 18 日起，一个周六放一场 */
const FIRST = Date.UTC(2026, 6, 18);
export function saturday(index: number) {
  const day = new Date(FIRST + index * 7 * 864e5);
  return `${day.getUTCMonth() + 1}/${day.getUTCDate()}`;
}

/** 一场 12 万，另有 8 万固定的筹备 */
export const price = (count: number) => (count === 0 ? 0 : 8 + 12 * count);
const cn = ['零', '一', '二', '三', '四', '五', '六'];
export const count = (n: number) => cn[n] ?? String(n);

export interface Row {
  readonly id: string;
  readonly name: string;
  readonly value: string;
}
/** 定下几场，另外八处就跟着是什么数 */
export function plan(n: number): Row[] {
  const last = n > 1 ? '–' + saturday(n - 1) : '';
  return [
    { id: 'price', name: '报价表', value: `${price(n)} 万` },
    { id: 'dates', name: '档期', value: n ? saturday(0) + last : '未定' },
    { id: 'gear', name: '放映机租期', value: `${n} 周` },
    { id: 'crew', name: '人手', value: `${n >= 5 ? 6 : 4} 人` },
    { id: 'prints', name: '海报和票根', value: `${n} 套` },
    { id: 'pay', name: '合同付款', value: n >= 5 ? '四期' : '三期' },
    { id: 'deck', name: '方案第 3、7、12 页', value: `${count(n)}场` },
    { id: 'speech', name: '上会讲稿', value: `${n * 3} 分钟` },
  ];
}

/** 你亲手定下的那几处不跟着动 */
export function follow(n: number, pinned: Readonly<Record<string, string>>): (Row & { pinned: boolean })[] {
  return plan(n).map((row) =>
    row.id in pinned ? { ...row, value: pinned[row.id], pinned: true } : { ...row, pinned: false },
  );
}
export const over = (n: number) => price(n) - season.budget;

/* ------------------------------ 开屏：从周五到周一 ------------------------------ */

export interface Stop {
  readonly id: 'hit' | 'decide' | 'night' | 'relay' | 'send';
  readonly at: string;
  readonly hour: 'day' | 'dusk' | 'night' | 'morning';
  readonly line: string;
}
export const stops: readonly Stop[] = [
  { id: 'hit', at: '周五 16:02', hour: 'day', line: '一条消息进来，来龙去脉都在它旁边。' },
  { id: 'decide', at: '周五 18:20', hour: 'dusk', line: '你只定一件事：砍哪儿。' },
  { id: 'night', at: '周五 23:40', hour: 'night', line: '你下班了，八处还在跟着改。' },
  { id: 'relay', at: '周日 11:10', hour: 'day', line: '搭档打开就能接着改，不用问你进度。' },
  { id: 'send', at: '周一 08:50', hour: 'morning', line: '三处报价对得上。发出去那一下，等你点。' },
];

/** 窗口外壳里各面板的内容 */
export const seasonWorld: ShellWorld = {
  ...shellBase,
  name: season.project,
  others: ['南岸书店 · 年中市集', '灯节 · 预研'],
  docs: [
    { name: '夏日放映季方案', note: '12 页 · 刚改过' },
    { name: '上会讲稿', note: '12 分钟' },
  ],
  sheet: [
    ['固定筹备', '8 万', '一次'],
    ['放映', '12 万', '每场'],
    ['合计', '56 万', '四场'],
  ],
  calendar: [
    ['周一', '10:00 上会'],
    ['6/1', '签合同'],
    ['7/18 周六', '灯塔草坡，第一场'],
  ],
  materials: [
    { group: '客户给的', items: ['预算批复.pdf', '海岸平面图.pdf'] },
    { group: '我们做的', items: ['放映季方案', '报价表', '合同草稿'] },
  ],
  shelf: ['预算批复.pdf', '沈岚的那条消息'],
  memory: ['答应过的先兑现，宁可少做也别失约', '对外的邮件一律等你看过再发'],
  talk: [
    { who: '沈岚', text: season.message },
    { who: '小林', text: '第 7 页的图我周日改。' },
  ],
  members: ['我', '小林', '老周', '沈岚'],
  matters: { turn: [], now: [], done: [] },
  mentions: ['@小林', '@数据 Agent', '@预算批复.pdf'],
};

/* ------------------------------ 留得住：往下问一句 ------------------------------ */

export const layers = [
  { date: '4/7', title: '第一次见面', body: ['西岸想要一个夏天的由头', '六个点，由我们来踩'] },
  { date: '4/18', title: '踩点', body: ['灯塔看守人带我们上坡', '第一场放在灯塔，说定了'] },
  { date: '5/6', title: '换放映商', body: ['原来那家涨价', '改用北港放映'] },
  { date: '5/15', title: '预算批复', body: ['只批了 56 万', '六场改四场'] },
  { date: '5/17', title: '定稿', body: ['第 7 页换了新图', '三处报价对上'] },
  { date: '今天', title: '老周加入', body: ['在办 3 件', '等他接 1 件'] },
] as const;
export const asks = [
  {
    q: '为什么只剩四场？',
    layer: 3,
    at: [150, 118],
    who: '沈岚 · 5 月 15 日 16:02',
    said: '预算批下来了，只有 56 万。',
  },
  {
    q: '灯塔那场为什么不能挪？',
    layer: 1,
    at: [318, 86],
    who: '灯塔看守人 · 4 月 18 日',
    said: '七月十八，我把灯晚开半小时，等你们放完。',
  },
  {
    q: '放映机现在找谁？',
    layer: 2,
    at: [232, 176],
    who: '小林 · 5 月 6 日',
    said: '换成北港放映了，合同在资料里。',
  },
] as const;

/* ------------------------------ 收尾：一年以后 ------------------------------ */

export const months = [
  { done: 1, tool: null },
  { done: 2, tool: '报价台' },
  { done: 2, tool: null },
  { done: 3, tool: '合同核对' },
  { done: 3, tool: null },
  { done: 4, tool: '排期表' },
  { done: 4, tool: null },
  { done: 5, tool: '交付清单' },
  { done: 6, tool: null },
  { done: 6, tool: '对账器' },
  { done: 7, tool: null },
  { done: 8, tool: '年报' },
] as const;
export const doneBy = (month: number) => months.slice(0, month).reduce((sum, item) => sum + item.done, 0);
export const toolsBy = (month: number) => months.slice(0, month).filter((item) => item.tool !== null).length;

/* ------------------------------ 各屏的标题 ------------------------------ */

/** 每屏两行：前一行说好处或担心，后一行说它怎么做到。写法和另外三个产品页一致 */
export const acts = {
  desk: ['有了这么多 AI，为什么还是这么忙？', '十二件事，要你换十二个地方。'],
  change: ['改一个数，八处跟着改。', '你亲手定下的那一处，它不动。'],
  origin: ['中途进来的人，往下问一句就懂。', '每个决定都连着当时的原话。'],
  grown: ['缺一个工具，说一句就有。', '你能点，AI 能调，下一单接着用。'],
  handoff: ['交出去，就不用老回头看。', '改不动、漏不掉、发不出，都不靠它自觉。'],
  aide: ['你只顾得上一件事。', '其余的，它替你看着。'],
  close: ['判断归人，', '执行可以托付。'],
} as const;

/** 「说一句就有」：四句话长出四张形态不同的工作台 */
export const wishes = [
  { id: 'quarterly', name: '季刊', say: '把这一期季刊排出来，数字都能点回出处。' },
  { id: 'popup', name: '快闪展', say: '三个人一起摆展位，谁动了都看得见。' },
  { id: 'shop', name: '小店', say: '店里的订单、库存、对账放在一起。' },
  { id: 'cashflow', name: '现金流', say: '开业前的钱够不够，给我三套方案比一比。' },
] as const;

/** 铭牌：阶段和限制，一项一行 */
export const plate = [
  ['现在', '开发中，还没有公开安装包。可以报名内测，或从源码构建。'],
  ['标注', '团队协作在开发中，插件创作是预览。页面里的窗口都是示意，内容是示例数据。'],
  ['数据', '工作数据保存在本机。使用 AI 时会调用你配置的模型服务。'],
] as const;
