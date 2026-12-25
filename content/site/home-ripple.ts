// 首页「从 IM 到工作」一章：周一中午，团队群里一句话，牵连到的八处各自开工，只有一处停下等我。
// 人物、日期和数字取自 home-work.ts 的故事底稿。后面的「个人助理」一章会接着说
// 「下午说的八处，七处已改，预售页线上还是旧的」，所以这里的八处里必须有预售页文案。全部是示例数据。

import {
  agents,
  assistantName,
  people,
  story,
  yuan,
  type AgentId,
  type PersonId,
} from './home-work.ts';

export type RippleItemId =
  | 'pack'
  | 'hero'
  | 'cost'
  | 'price'
  | 'presale'
  | 'card'
  | 'letter'
  | 'reserve';

export type RippleOwner =
  | { readonly kind: 'agent'; readonly id: AgentId }
  | { readonly kind: 'person'; readonly id: PersonId };

export interface RippleItem {
  readonly id: RippleItemId;
  /** 牵连到的东西 */
  readonly name: string;
  readonly owner: RippleOwner;
  /** 正在对它做什么 */
  readonly action: string;
  /** 停下等我定的那一处 */
  readonly gate?: true;
}

export interface RippleOption {
  readonly id: 'gift' | 'swap' | 'cancel';
  readonly label: string;
  /** 选了它会怎样 */
  readonly effect: string;
}

const agent = (id: AgentId): RippleOwner => ({ kind: 'agent', id });
const person = (id: PersonId): RippleOwner => ({ kind: 'person', id });

/** 开售日的「几号」，从 story.launch（如 10/24 周六）里取 */
const launchDay = story.launch.split(' ')[0].split('/')[1];
const DAYS_CN = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];
const delayCn = DAYS_CN[story.craftDelayDays];

export const rippleCase = {
  tabs: { home: '项目首页', chat: '团队群' },
  group: '团队群',
  groupMeta: `5 人 · ${assistantName}与 ${Object.keys(agents).length} 位 Agent`,
  messages: [
    { who: 'zhou', time: '12:41', text: `印厂来消息，烫金版要多等${delayCn}天。` },
    { who: 'lin', time: '12:42', text: `那就赶不上 ${launchDay} 号开售了。` },
  ] as readonly { who: PersonId; time: string; text: string }[],
  command: {
    time: '12:43',
    mention: `@${assistantName}`,
    text: `包装改用压凹，${launchDay} 号开售不动，受影响的地方都改掉。`,
  },
  ack: {
    time: '12:43',
    text: `查到 ${story.rippleCount} 处。${story.rippleCount - 1} 处已经分下去开工，老客预约那一处停下，等你定。`,
  },
  /** 源点：这次改动本身 */
  source: '烫金改压凹',
  title: `牵连 ${story.rippleCount} 处`,
  items: [
    { id: 'pack', name: '包装设计稿', owner: agent('design'), action: '烫金层改成压凹' },
    { id: 'hero', name: '详情页主图', owner: agent('design'), action: '重新渲染 3 张' },
    { id: 'cost', name: '成本表', owner: agent('data'), action: `每盒少 ${yuan(1.2, 1)}` },
    { id: 'price', name: '定价测算', owner: agent('data'), action: '毛利重算，定价不动' },
    { id: 'presale', name: '预售页文案', owner: agent('copy'), action: '去掉「烫金」字样' },
    { id: 'card', name: '寄样说明卡', owner: agent('copy'), action: '改一行工艺说明' },
    { id: 'letter', name: '给印厂的确认函', owner: person('lin'), action: '已转给她过目' },
    { id: 'reserve', name: '老客预约', owner: person('me'), action: '停下，等你定', gate: true },
  ] as readonly RippleItem[],
  gate: {
    waiting: '等你定',
    note: `${story.reservations} 位老客预约时看到的是「烫金限定」，怎么补偿由你定。`,
    options: [
      { id: 'gift', label: '随盒加送两包挂耳', effect: `每盒多 ${yuan(3.2, 1)}，不用改发货` },
      { id: 'swap', label: '可以改订烫金版', effect: `晚${delayCn}天发，印厂要加一个小批次` },
      { id: 'cancel', label: '原价取消预约', effect: '名额让给候补' },
    ] as readonly RippleOption[],
    followUps: [
      `${story.reservations} 条说明已按这个口径写好`,
      '排到今天 17:00，和预售页一起更新',
      `话术同步给${people.su.name}`,
    ] as readonly string[],
    redo: '重新定',
  },
  replay: '重播',
} as const;

/** 图上方那行计数：定之前七处在办、一处等我，定之后八处都在办 */
export function rippleCount(decided: boolean): string {
  const total = rippleCase.items.length;
  const waiting = rippleCase.items.filter((item) => item.gate).length;
  return decided ? `${total} 处都在办` : `${total - waiting} 处在办 · ${waiting} 处等你`;
}

/** 定下之后，那张卡收成的一句话 */
export function rippleDecided(option: RippleOption): string {
  return `已按「${option.label}」办`;
}

/** 定下之后，助理在群里回的那一句 */
export function rippleReply(option: RippleOption): string {
  return `好，按「${option.label}」办。`;
}

/** 负责人显示成什么名字 */
export function rippleOwnerName(owner: RippleOwner): string {
  return owner.kind === 'agent' ? agents[owner.id].name : people[owner.id].name;
}
