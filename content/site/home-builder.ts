// 首页「插件 Builder」旗舰案例：定制礼盒台。
// 下午来了一张企业定制单，一句抱怨，三位 UI Agent 各做一件，拼成一个能往盒子里放东西、放完就知道多少钱的工具。
// 物料、价格、库存、快递阶梯都是示例数据；装箱和全部计算是纯函数，tests/home-builder.test.mjs 逐项核对。

import { story } from './home-work.ts';

/* ---------- 这一单与盒子 ---------- */

/** 客户每盒预算 */
export const BUDGET = story.corp.budget;
/** 这家公司要的盒数 */
export const BASE_QTY = story.corp.boxes;
/** 我给定制单定的毛利线 */
export const MARGIN_LINE = 0.2;
/** 盒内托盘的格位 */
export const BOX = { cols: 6, rows: 4, cost: 8.6, grams: 110 } as const;
/** 快递协议价：这个克重以内一档，超过另一档 */
export const SHIP = { limit: 1000, within: 6, over: 10 } as const;
/** 重量条的满刻度 */
export const WEIGHT_FULL = 1400;
/** 毛利条的满刻度 */
export const MARGIN_FULL = 0.6;
/** 不缺货时的发货日：10 月 17 日 */
const SHIP_FROM = { year: 2026, month: 10, day: 17 } as const;
/** 「这周」到 10 月 18 日周日为止 */
const WEEK_END_DAY = 18;

export const QTYS = [200, 300, 500] as const;
export type Qty = (typeof QTYS)[number];
export const DISCOUNT: Record<Qty, number> = { 200: 1, 300: 0.97, 500: 0.93 };
const QTY_WORD: Record<Qty, string> = { 200: '两百盒', 300: '三百盒', 500: '五百盒' };
export const DISCOUNT_NOTE: Record<Qty, string> = {
  200: '300 盒起 97 折',
  300: '已按 97 折 · 500 盒起 93 折',
  500: '已按 93 折',
};

/* ---------- 物料 ---------- */

export type ItemId =
  | 'sun'
  | 'wash'
  | 'bean'
  | 'cup'
  | 'filter'
  | 'honey'
  | 'cookie'
  | 'card'
  | 'band';
export type Tone = 'rose' | 'blue' | 'accent' | 'ink' | 'sage' | 'gold';
export type Art = 'drip' | 'bean' | 'cup' | 'filter' | 'honey' | 'cookie' | 'card' | 'band';

export interface GiftItem {
  readonly id: ItemId;
  readonly name: string;
  /** 写进句子里的叫法 */
  readonly short: string;
  /** 盒里那一块下面的小字 */
  readonly label: string;
  readonly spec?: string;
  readonly price: number;
  readonly grams: number;
  /** 占格：宽 × 高。0 表示不占格（腰封套在盒盖上） */
  readonly w: number;
  readonly h: number;
  /** 库存；null 表示现做或按起订量印 */
  readonly stock: number | null;
  readonly stockText?: string;
  readonly unit: string;
  /** 缺货时要等的天数；always 为真时不管库存都要等 */
  readonly lead: number;
  readonly always?: boolean;
  readonly why?: string;
  /** 这些数是从哪份文件里读出来的 */
  readonly src: string;
  readonly tone: Tone;
  readonly art: Art;
}

export const ITEMS: readonly GiftItem[] = [
  { id: 'sun', name: '挂耳 · 日晒', short: '日晒挂耳', label: '挂耳 · 日晒', spec: '5 包', price: 16, grams: 60, w: 3, h: 1, stock: 2400, unit: '份', lead: 0, src: '烘焙成本表.xlsx', tone: 'rose', art: 'drip' },
  { id: 'wash', name: '挂耳 · 水洗', short: '水洗挂耳', label: '挂耳 · 水洗', spec: '5 包', price: 15, grams: 60, w: 3, h: 1, stock: 2400, unit: '份', lead: 0, src: '烘焙成本表.xlsx', tone: 'blue', art: 'drip' },
  { id: 'bean', name: '咖啡豆 200 g', short: '咖啡豆', label: '咖啡豆', price: 38, grams: 215, w: 2, h: 2, stock: 260, unit: '袋', lead: 3, why: '现烘', src: '烘焙成本表.xlsx', tone: 'accent', art: 'bean' },
  { id: 'cup', name: '陶杯', short: '陶杯', label: '陶杯', price: 22, grams: 380, w: 2, h: 2, stock: 140, unit: '只', lead: 12, why: '陶坊补货', src: '报价单_陶坊.pdf', tone: 'ink', art: 'cup' },
  { id: 'filter', name: '折叠滤杯', short: '折叠滤杯', label: '折叠滤杯', price: 14.5, grams: 86, w: 2, h: 2, stock: 600, unit: '只', lead: 7, why: '滤杯厂补货', src: '报价单_滤杯厂.pdf', tone: 'sage', art: 'filter' },
  { id: 'honey', name: '桂花蜂蜜', short: '桂花蜂蜜', label: '蜂蜜', price: 18, grams: 180, w: 1, h: 2, stock: 300, unit: '瓶', lead: 10, why: '蜂场补货', src: '报价单_蜂场.pdf', tone: 'gold', art: 'honey' },
  { id: 'cookie', name: '手工曲奇', short: '手工曲奇', label: '手工曲奇', price: 12, grams: 120, w: 2, h: 2, stock: null, stockText: '现做', unit: '罐', lead: 2, always: true, why: '现做', src: '库存表.xlsx', tone: 'gold', art: 'cookie' },
  { id: 'card', name: '明信片套组', short: '明信片', label: '明信片', price: 3.2, grams: 18, w: 1, h: 2, stock: 1000, unit: '套', lead: 0, src: '报价单_印厂.pdf', tone: 'blue', art: 'card' },
  { id: 'band', name: '定制腰封', short: '定制腰封', label: '腰封', spec: '客户 Logo', price: 2.6, grams: 12, w: 0, h: 0, stock: null, stockText: '起订 100', unit: '条', lead: 5, always: true, why: '印刷', src: '报价单_印厂.pdf', tone: 'gold', art: 'band' },
] as const;

const BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item])) as Record<ItemId, GiftItem>;
export const itemOf = (id: ItemId): GiftItem => BY_ID[id];

/** 这一单一开始放在盒里的东西 */
export const DEFAULT_BOX: readonly ItemId[] = ['sun', 'wash', 'bean', 'honey', 'card'];

/* ---------- 界面文字 ---------- */

export const builderCopy = {
  tabs: ['项目首页', '团队群', '插件创作台'],
  ask: '又来一家公司要订礼盒，两百盒，每盒预算一百五。每来一单我都得翻报价单重算一遍。帮我做个能直接往盒子里放东西、放完就知道多少钱的工具。',
  reply:
    '读了四家供应商的报价单、烘焙成本表、快递协议价和库存表，一共 7 份。分给三位 UI Agent 同时做：一位画盒子，一位上物料，一位算账。',
  installed: '已装进工作台 · 你、同事和 AI 都能用',
  replay: '重播搭建',
  title: '定制礼盒台',
  meta: `设计公司年礼 · 每盒预算 ¥${BUDGET}`,
  filesLabel: (n: number) => `读过 ${n} 份文件`,
  lidMark: '客户 LOGO',
  boxCount: (used: number) => `盒内 ${used} / ${BOX.cols * BOX.rows} 格`,
  full: (name: string) => `${name}放不下了，先拿出一件`,
  takeOut: (name: string) => `从盒里拿出${name}`,
  ledger: {
    cost: { label: '每盒成本', src: '报价单 · 成本表' },
    margin: { label: '毛利', src: `客户预算 ¥${BUDGET}`, low: `低于你定的 ${MARGIN_LINE * 100}% 毛利线` },
    weight: { label: '重量', src: '快递协议价.xlsx', tick: '1 kg', within: '1 kg 内', over: '超过 1 kg' },
    date: { label: '最早发货', src: '库存表.xlsx' },
    qty: { label: '盒数', total: '总价', profit: '这一单毛利' },
    boxCost: `盒与内托 ¥${BOX.cost}`,
  },
} as const;

export interface BuilderAgent {
  readonly no: string;
  readonly name: string;
  readonly tone: Tone;
  /** 做完后留在左栏的一句 */
  readonly done: string;
}

/** 三位 UI Agent：各交一件看得见的部件 */
export const AGENTS: readonly BuilderAgent[] = [
  { no: '01', name: '盒子', tone: 'accent', done: '盒子能放、能拿，会自己排布' },
  { no: '02', name: '物料架', tone: 'blue', done: '9 件物料上架，每个数都带着出处' },
  { no: '03', name: '账', tone: 'sage', done: '成本、毛利、运费、发货日，跟着盒子变' },
] as const;

/** 搭建时三位 Agent 依次在做的事（左栏那一行） */
export const BUILD_LINES = {
  box: [
    '画出礼盒的俯视轮廓',
    `照内托的尺寸分出 ${BOX.cols} × ${BOX.rows} 共 ${BOX.cols * BOX.rows} 格`,
    '放一份挂耳进去，吸附到格子上',
    '再放两件，看它自己排布',
  ],
  ledger: [
    '搭出成本、毛利、重量、发货四只量表',
    '接上盒子，放一件算一次',
    '拿到库存，算出最早发货日',
    '拿到快递协议价，画出 1 kg 这条线',
  ],
} as const;

export interface SourceFile {
  readonly file: string;
  /** 读完这份文件，物料架上长出哪几件 */
  readonly items: readonly ItemId[];
  /** 读到了什么 */
  readonly say: string;
  readonly stock?: boolean;
  readonly rate?: boolean;
}

/** Agent 02 逐份读的 7 份文件：四家供应商的报价单、烘焙成本表、库存表、快递协议价 */
export const FILES: readonly SourceFile[] = [
  { file: '烘焙成本表.xlsx', items: ['sun', 'wash', 'bean'], say: '两款挂耳和咖啡豆的成本' },
  { file: '报价单_陶坊.pdf', items: ['cup'], say: '陶杯 ¥22 · 380 g' },
  { file: '报价单_滤杯厂.pdf', items: ['filter'], say: '折叠滤杯 ¥14.5 · 86 g' },
  { file: '报价单_蜂场.pdf', items: ['honey'], say: '桂花蜂蜜 ¥18 · 180 g' },
  { file: '库存表.xlsx', items: ['cookie'], say: '每件物料的库存和补货天数', stock: true },
  { file: '报价单_印厂.pdf', items: ['card', 'band'], say: '明信片 ¥3.2，定制腰封 ¥2.6' },
  { file: '快递协议价.xlsx', items: [], say: '1 kg 内 ¥6，超过 ¥10，交给 Agent 03', rate: true },
] as const;

/* ---------- 装箱 ---------- */

export interface Slot {
  readonly col: number;
  readonly row: number;
}
export type Layout = Partial<Record<ItemId, Slot>>;

/** 装箱顺序：先大后小，位置才稳定。第二种顺序把竖着放的排在长条前面，第一种放不下时再试 */
const PACK_ORDERS: readonly (readonly ItemId[])[] = [
  ['bean', 'cup', 'filter', 'cookie', 'sun', 'wash', 'honey', 'card'],
  ['bean', 'cup', 'filter', 'cookie', 'honey', 'card', 'sun', 'wash'],
];

function fits(grid: boolean[][], item: GiftItem, col: number, row: number): boolean {
  if (col + item.w > BOX.cols || row + item.h > BOX.rows) return false;
  for (let y = 0; y < item.h; y++) for (let x = 0; x < item.w; x++) if (grid[row + y][col + x]) return false;
  return true;
}
function mark(grid: boolean[][], item: GiftItem, col: number, row: number, value: boolean) {
  for (let y = 0; y < item.h; y++) for (let x = 0; x < item.w; x++) grid[row + y][col + x] = value;
}
const emptyGrid = () => Array.from({ length: BOX.rows }, () => Array<boolean>(BOX.cols).fill(false));

function firstFit(ids: readonly ItemId[]): Layout | null {
  const grid = emptyGrid();
  const out: Layout = {};
  for (const id of ids) {
    const item = BY_ID[id];
    let placed = false;
    for (let row = 0; row < BOX.rows && !placed; row++) {
      for (let col = 0; col < BOX.cols && !placed; col++) {
        if (!fits(grid, item, col, row)) continue;
        mark(grid, item, col, row, true);
        out[id] = { col, row };
        placed = true;
      }
    }
    if (!placed) return null;
  }
  return out;
}

function search(ids: readonly ItemId[], index: number, grid: boolean[][], out: Layout): boolean {
  if (index === ids.length) return true;
  const item = BY_ID[ids[index]];
  for (let row = 0; row < BOX.rows; row++) {
    for (let col = 0; col < BOX.cols; col++) {
      if (!fits(grid, item, col, row)) continue;
      mark(grid, item, col, row, true);
      out[item.id] = { col, row };
      if (search(ids, index + 1, grid, out)) return true;
      mark(grid, item, col, row, false);
      delete out[item.id];
    }
  }
  return false;
}

/**
 * 把盒里的东西排进 6 × 4 的格位：返回每件的左上角格，确实放不下返回 null。
 * 先按固定顺序首次适应（同一组东西永远排成同一个样子），不行再穷举，只有真的放不下才拒绝。
 */
export function pack(box: readonly ItemId[]): Layout | null {
  const placeable = (order: readonly ItemId[]) => order.filter((id) => box.includes(id));
  if (placeable(PACK_ORDERS[0]).reduce((sum, id) => sum + BY_ID[id].w * BY_ID[id].h, 0) > BOX.cols * BOX.rows)
    return null;
  for (const order of PACK_ORDERS) {
    const layout = firstFit(placeable(order));
    if (layout) return layout;
  }
  const out: Layout = {};
  return search(placeable(PACK_ORDERS[1]), 0, emptyGrid(), out) ? out : null;
}

/* ---------- 账 ---------- */

export interface Sum {
  readonly list: readonly GiftItem[];
  readonly qty: Qty;
  /** 每盒成本（已按阶梯折扣） */
  readonly cost: number;
  readonly weight: number;
  readonly ship: number;
  /** 每盒毛利 = 预算 − 成本 − 运费 */
  readonly unit: number;
  readonly margin: number;
  /** 拖慢发货日的那一件；short 是缺的数量，0 表示不缺货但要现做或现印 */
  readonly late: { readonly item: GiftItem; readonly short: number } | null;
  /** 最早发货日，如 10/29 */
  readonly md: string;
  readonly weekday: string;
  readonly thisWeek: boolean;
  /** 盒内占了多少格 */
  readonly cells: number;
}

export function calc(box: readonly ItemId[], qty: Qty): Sum {
  const list = ITEMS.filter((item) => box.includes(item.id));
  const cost = list.reduce<number>((sum, item) => sum + item.price, BOX.cost) * DISCOUNT[qty];
  const weight = list.reduce<number>((sum, item) => sum + item.grams, BOX.grams);
  const ship = weight <= SHIP.limit ? SHIP.within : SHIP.over;
  const unit = BUDGET - cost - ship;
  let late: Sum['late'] = null;
  for (const item of list) {
    const short = item.stock !== null && item.stock < qty ? qty - item.stock : 0;
    if (!item.lead || (!item.always && !short)) continue;
    if (!late || item.lead > late.item.lead || (item.lead === late.item.lead && short > 0 && !late.short))
      late = { item, short };
  }
  const day = SHIP_FROM.day + (late ? late.item.lead : 0);
  const date = new Date(SHIP_FROM.year, SHIP_FROM.month - 1, day);
  return {
    list,
    qty,
    cost,
    weight,
    ship,
    unit,
    margin: unit / BUDGET,
    late,
    md: `${date.getMonth() + 1}/${date.getDate()}`,
    weekday: '周' + '日一二三四五六'[date.getDay()],
    thisWeek: day <= WEEK_END_DAY,
    cells: list.reduce((sum, item) => sum + item.w * item.h, 0),
  };
}

export const pct = (ratio: number) => (ratio < 0 ? '−' : '') + Math.abs(ratio * 100).toFixed(1) + '%';
export const money1 = (value: number) => '¥' + value.toFixed(1);
export const grams = (value: number) => Math.round(value).toLocaleString('en-US') + ' g';
export const money0 = (value: number) =>
  (value < 0 ? '−' : '') + '¥' + Math.abs(Math.round(value)).toLocaleString('en-US');

/** 发货日下面那行：为什么是这一天 */
export function whyText(sum: Sum): string {
  if (!sum.late) return '盒内物料库存都够';
  const { item, short } = sum.late;
  if (short) return `${item.short}缺 ${short} ${item.unit}，${item.why} ${item.lead} 天`;
  return `${item.short}${item.why}，要 ${item.lead} 天`;
}

/** 物料架上那件的库存一栏 */
export function stockText(item: GiftItem, inBox: boolean, qty: Qty): { text: string; short: boolean } {
  if (item.stock === null) return { text: item.stockText ?? '', short: false };
  if (inBox && item.stock < qty) return { text: `库存 ${item.stock} · 缺 ${qty - item.stock}`, short: true };
  return { text: `库存 ${item.stock.toLocaleString('en-US')}`, short: false };
}

/* ---------- 工具的状态与 AI 的那句话 ---------- */

export interface ToolState {
  readonly box: readonly ItemId[];
  readonly qty: Qty;
  /** 报价单已出 */
  readonly quoted: boolean;
  /** 客户想加一只陶杯，这件事还没试过 */
  readonly asked: boolean;
}

export const START_STATE: ToolState = { box: DEFAULT_BOX, qty: BASE_QTY as Qty, quoted: false, asked: true };

export type SayAction = 'add-cup' | 'swap-cup' | 'drop-cup' | 'quote';
export interface Say {
  readonly text: string;
  readonly action?: { readonly label: string; readonly kind: SayAction };
}

const whenText = (sum: Sum) => (sum.thisWeek ? '这周就能发' : `${sum.md} 能发`);
const without = (box: readonly ItemId[], id: ItemId) => box.filter((x) => x !== id);

/** AI 的那句话：跟着盒子和盒数变，必要时带一个能直接执行的动作 */
export function sayFor(state: ToolState): Say {
  const sum = calc(state.box, state.qty);
  const has = (id: ItemId) => state.box.includes(id);
  const qtyWord = QTY_WORD[sum.qty];
  const low = sum.margin < MARGIN_LINE;
  const cup = BY_ID.cup;
  const swap = { label: '换成折叠滤杯', kind: 'swap-cup' } as const;

  if (state.quoted)
    return { text: `报价单已生成：${sum.list.length} 件物料，${sum.qty} 盒，${sum.md} 发货。放进了项目资料。` };
  if (!sum.list.length) return { text: '盒子还是空的。' };

  if (sum.weight > SHIP.limit && has('cup')) {
    if (!has('filter')) {
      const alt = calc([...without(state.box, 'cup'), 'filter'], sum.qty);
      return {
        text: `陶杯让这盒过了 1 kg，运费从 ¥${SHIP.within} 跳到 ¥${SHIP.over}；库存也只有 ${cup.stock} 只，${qtyWord}要等陶坊补货 ${cup.lead} 天。换成折叠滤杯，能回到 1 kg 内，${whenText(alt)}。`,
        action: swap,
      };
    }
    const alt = calc(without(state.box, 'cup'), sum.qty);
    return {
      text: `陶杯和折叠滤杯都在盒里，这盒 ${grams(sum.weight)}，过了 1 kg。拿掉陶杯，运费回到 ¥${SHIP.within}，${whenText(alt)}。`,
      action: { label: '拿掉陶杯', kind: 'drop-cup' },
    };
  }

  const lowTail = low ? `毛利 ${pct(sum.margin)}，低于你定的 ${MARGIN_LINE * 100}%。` : '';
  if (sum.late && sum.late.short) {
    const { item, short } = sum.late;
    if (item.id === 'cup') {
      const head = `陶杯库存 ${cup.stock} 只，${qtyWord}缺 ${short} 只，等陶坊补货 ${cup.lead} 天，${sum.md} 才能发。`;
      if (has('filter')) return { text: head + lowTail };
      const alt = calc([...without(state.box, 'cup'), 'filter'], sum.qty);
      return { text: `${head}换成折叠滤杯，${whenText(alt)}。`, action: swap };
    }
    return {
      text: `${item.short}库存 ${item.stock} ${item.unit}，${qtyWord}缺 ${short} ${item.unit}，${item.why} ${item.lead} 天，最早 ${sum.md} 发。${lowTail}`,
    };
  }

  if (low) {
    const gap = sum.cost + sum.ship - BUDGET * (1 - MARGIN_LINE);
    const tier = QTYS.find((q) => q > sum.qty && calc(state.box, q).margin >= MARGIN_LINE);
    return {
      text:
        `每盒成本 ${money1(sum.cost)}，毛利 ${pct(sum.margin)}，离你定的 ${MARGIN_LINE * 100}% 每盒还差 ${money1(gap)}。` +
        (tier ? `${QTY_WORD[tier]}的阶梯价能补上；` : '') +
        '少放一件，或者和客户再谈预算，你来定。',
    };
  }

  const head = `每盒成本 ${money1(sum.cost)}，毛利 ${pct(sum.margin)}，${sum.md} 能发。`;
  if (state.asked && !has('cup') && pack([...state.box, 'cup']))
    return { text: `${head}客户刚回消息，想再加一只陶杯。`, action: { label: '放进陶杯', kind: 'add-cup' } };
  return {
    text: head + (sum.late ? `${whyText(sum)}。` : ''),
    action: { label: '出报价单', kind: 'quote' },
  };
}

/** 放进或拿出一件。放不下时状态不变，rejected 是那件的 id */
export function toggleItem(state: ToolState, id: ItemId): { state: ToolState; rejected?: ItemId } {
  if (state.box.includes(id)) return { state: { ...state, box: without(state.box, id), quoted: false } };
  const next = [...state.box, id];
  if (BY_ID[id].w > 0 && !pack(next)) return { state, rejected: id };
  return { state: { ...state, box: next, quoted: false, asked: state.asked && id !== 'cup' } };
}

export function setQty(state: ToolState, qty: Qty): ToolState {
  return state.qty === qty ? state : { ...state, qty, quoted: false };
}

/** 执行 AI 那句话带的动作 */
export function runAction(state: ToolState, kind: SayAction): ToolState {
  switch (kind) {
    case 'add-cup':
      return toggleItem(state, 'cup').state;
    case 'swap-cup': {
      const box = without(state.box, 'cup');
      return { ...state, box: box.includes('filter') ? box : [...box, 'filter'], quoted: false, asked: false };
    }
    case 'drop-cup':
      return { ...state, box: without(state.box, 'cup'), quoted: false, asked: false };
    case 'quote':
      return { ...state, quoted: true };
  }
}
