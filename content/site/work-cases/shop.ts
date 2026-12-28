// /work 案例之三幕「生长」：社区面包店「麦子与盐」三个月里长出来的经营系统。
// 订单、库存、对账、客户连在一起；预订看板是在插件创作台里做的；月底出一份经营报告。
// 全部是示例数据。会算数的地方都是这里的纯函数，测试在 tests/work-cases-shop.test.mjs。
// 本文件会被 node --test 直接加载：只写可擦除的类型语法。
import type { ShellWorld } from '../work-story/shell.ts';
import type { CaseMeta } from './types.ts';

// ---------------------------------------------------------------------------
// 一、面包、配方和原料
// ---------------------------------------------------------------------------

export const breadIds = ['sourdough', 'croissant', 'baguette', 'toast', 'cinnamon', 'bagel'] as const;
export type BreadId = (typeof breadIds)[number];
export const stockIds = ['flour', 'butter', 'milk', 'sugar', 'yeast'] as const;
export type StockId = (typeof stockIds)[number];
/** 原料的量：克或毫升 */
export type Stock = Record<StockId, number>;

export const breads: Record<
  BreadId,
  { name: string; price: number; batch: number; base: number; uses: Partial<Stock> }
> = {
  sourdough: { name: '酸种乡村', price: 38, batch: 6, base: 22, uses: { flour: 500, yeast: 2 } },
  croissant: { name: '可颂', price: 16, batch: 12, base: 60, uses: { flour: 60, butter: 35, milk: 20, sugar: 6, yeast: 1 } },
  baguette: { name: '法棍', price: 14, batch: 8, base: 30, uses: { flour: 250, yeast: 2 } },
  toast: { name: '牛奶吐司', price: 26, batch: 4, base: 18, uses: { flour: 300, butter: 30, milk: 120, sugar: 30, yeast: 4 } },
  cinnamon: { name: '肉桂卷', price: 18, batch: 9, base: 26, uses: { flour: 80, butter: 20, milk: 30, sugar: 20, yeast: 2 } },
  bagel: { name: '贝果', price: 12, batch: 12, base: 34, uses: { flour: 100, sugar: 5, yeast: 1 } },
};

export const stockItems: Record<
  StockId,
  {
    name: string;
    unit: 'kg' | 'L' | 'g';
    full: number;
    /** 低于这条线就提醒 */
    low: number;
    pack: number;
    packName: string;
    packPrice: number;
    /** 同意补货后当天能不能到 */
    today: boolean;
    arrives: string;
  }
> = {
  flour: { name: '高筋面粉', unit: 'kg', full: 25000, low: 10000, pack: 25000, packName: '一袋 25 kg', packPrice: 300, today: false, arrives: '周二到' },
  butter: { name: '发酵黄油', unit: 'kg', full: 6000, low: 2000, pack: 5000, packName: '一箱 5 kg', packPrice: 430, today: false, arrives: '周二到' },
  milk: { name: '牛奶', unit: 'L', full: 12000, low: 3000, pack: 12000, packName: '一箱 12 L', packPrice: 168, today: false, arrives: '明早到' },
  sugar: { name: '砂糖', unit: 'kg', full: 5000, low: 1500, pack: 5000, packName: '一袋 5 kg', packPrice: 40, today: false, arrives: '周二到' },
  yeast: { name: '鲜酵母', unit: 'g', full: 500, low: 60, pack: 500, packName: '一块 500 g', packPrice: 50, today: true, arrives: '粮油店午前送到' },
};

export const yuan = (value: number) => '¥' + value.toLocaleString('en-US');

/** 1.9 kg、5.4 L、20 g */
export function amountText(id: StockId, value: number) {
  const unit = stockItems[id].unit;
  // 往下取一位小数：1,980 g 写成 1.9 kg，不会把跌破线的写成没跌破
  return unit === 'g' ? Math.round(value) + ' g' : (Math.floor(value / 100) / 10).toFixed(1) + ' ' + unit;
}

export interface OrderItem {
  id: BreadId;
  n: number;
}

/** 一张单按配方要用掉多少原料 */
export function uses(items: readonly OrderItem[]): Stock {
  const need: Stock = { flour: 0, butter: 0, milk: 0, sugar: 0, yeast: 0 };
  for (const item of items)
    for (const id of stockIds) need[id] += (breads[item.id].uses[id] ?? 0) * item.n;
  return need;
}

/** 原料不够时差多少；够就是空的 */
export function missing(stock: Stock, need: Stock) {
  return stockIds
    .filter((id) => need[id] > stock[id])
    .map((id) => ({ id, short: need[id] - stock[id] }));
}

/** 现在的原料还能做几炉 */
export function batchesLeft(stock: Stock, bread: BreadId) {
  const { batch, uses: recipe } = breads[bread];
  let left = Infinity;
  for (const id of stockIds) {
    const per = (recipe[id] ?? 0) * batch;
    if (per > 0) left = Math.min(left, Math.floor(stock[id] / per));
  }
  return left;
}

export const lowItems = (stock: Stock) => stockIds.filter((id) => stock[id] < stockItems[id].low);

/** 补货建议：按整包补 */
export function restockPlan(id: StockId, packs = 1) {
  const item = stockItems[id];
  return { id, packs, qty: item.pack * packs, cost: item.packPrice * packs };
}
export const RESTOCK_MAX = 3;

// ---------------------------------------------------------------------------
// 二、日子：第 1 天是 9 月 2 日（周三），第 90 天是 11 月 30 日（周一）
// ---------------------------------------------------------------------------

export const DAYS = 90;
/** 「周三店休」这条规矩立下的那天：11 月 18 日，正好是个周三 */
export const RULE_DAY = 78;
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function dayInfo(day: number) {
  let date = day + 1;
  let month = 9;
  for (const length of [30, 31, 30, 31]) {
    if (date <= length) break;
    date -= length;
    month += 1;
  }
  const weekday = (day + 2) % 7;
  return { day, month, date, weekday, label: month + ' 月 ' + date + ' 日', week: WEEK[weekday] };
}

/** 那天店休吗：规矩立下之后的周三 */
export const closedOn = (day: number) => day >= RULE_DAY && dayInfo(day).weekday === 3;

/** 固定种子的伪随机（0–1），只用整数运算，服务端和浏览器算出同一个数 */
function rand(seed: number) {
  let x = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// 三、客户和订单
// ---------------------------------------------------------------------------

export type CustomerId = 'chen' | 'zhou' | 'studio' | 'man' | 'books';
export type Channel = 'wechat' | 'alipay' | 'cash';
export const channelName: Record<Channel, string> = { wechat: '微信', alipay: '支付宝', cash: '现金' };

export const customers: Record<
  CustomerId,
  {
    name: string;
    /** 从第几天起成了常客 */
    since: number;
    /** 每周哪几天来（0 是周日） */
    days: readonly number[];
    items: readonly OrderItem[];
    at: string;
    pay: Channel | 'later';
    habit: string;
  }
> = {
  chen: { name: '陈阿姨', since: 8, days: [1, 4], items: [{ id: 'sourdough', n: 1 }], at: '08:30', pay: 'wechat', habit: '酸种要切片，不要袋子' },
  zhou: { name: '周先生', since: 15, days: [1, 6], items: [{ id: 'toast', n: 2 }], at: '09:00', pay: 'alipay', habit: '吐司两条，一条当天吃，一条冷冻' },
  studio: {
    name: '楼上设计工作室',
    since: 30,
    days: [1],
    items: [
      { id: 'croissant', n: 12 },
      { id: 'bagel', n: 6 },
    ],
    at: '11:30',
    pay: 'wechat',
    habit: '每周一团购，月底开票',
  },
  man: { name: '小满妈妈', since: 44, days: [1, 2, 4, 5], items: [{ id: 'cinnamon', n: 4 }], at: '16:30', pay: 'later', habit: '肉桂卷少糖霜，孩子放学来取' },
  books: { name: '街角书店', since: 52, days: [1], items: [{ id: 'baguette', n: 8 }], at: '17:00', pay: 'alipay', habit: '周一读书会，法棍对半切' },
};
export const customerIds = Object.keys(customers) as CustomerId[];

/** 这位常客从当月 1 日到这一天来了几次 */
export function visitsInMonth(id: CustomerId, day: number) {
  const c = customers[id];
  let count = 0;
  for (let d = day - dayInfo(day).date + 1; d <= day; d++)
    if (d >= c.since && !closedOn(d) && c.days.includes(dayInfo(d).weekday)) count += 1;
  return count;
}

export type OrderStatus = 'todo' | 'ready' | 'picked';
export interface Order {
  key: string;
  /** 订单号，从开店第一单往后排 */
  no: number;
  who: string;
  customer?: CustomerId;
  items: readonly OrderItem[];
  /** 取货时间 */
  at: string;
  amount: number;
  status: OrderStatus;
  pay: Channel | 'later';
  note?: string;
}

export const orderNo = (no: number) => '#' + String(no).padStart(4, '0');
export const itemsText = (items: readonly OrderItem[]) =>
  items.map((item) => breads[item.id].name + ' ×' + item.n).join(' · ');
const priceOf = (items: readonly OrderItem[]) =>
  items.reduce((total, item) => total + breads[item.id].price * item.n, 0);

/** 今天（第 90 天）现在的时间 */
export const NOW = '11:10';

const walkNames = ['林小姐', '现场', '何先生', '外送 · 乔', '现场', '王老师'];
const walkTimes = ['10:00', '10:40', '12:20', '13:30', '15:00', '18:10'];
type Draft = Omit<Order, 'no' | 'status' | 'key'>;

/** 那天的散单：一到三张，数量和内容由日子决定 */
function walkIns(day: number): Draft[] {
  if (day === DAYS)
    return [
      { who: '林小姐', items: [{ id: 'bagel', n: 6 }], at: '10:00', amount: 72, pay: 'wechat', note: '外送' },
      { who: '现场', items: [{ id: 'sourdough', n: 2 }], at: '10:40', amount: 76, pay: 'cash' },
      {
        who: '王老师',
        items: [
          { id: 'toast', n: 1 },
          { id: 'croissant', n: 4 },
        ],
        at: '15:00',
        amount: 90,
        pay: 'later',
      },
    ];
  const count = 1 + Math.floor(rand(day * 13) * 3);
  return Array.from({ length: count }, (_, i) => {
    const pick = Math.floor(rand(day * 101 + i * 7) * walkNames.length);
    const bread = breadIds[Math.floor(rand(day * 53 + i * 11) * breadIds.length)];
    const items = [{ id: bread, n: 1 + Math.floor(rand(day * 29 + i * 5) * 4) }];
    return {
      who: walkNames[pick],
      items,
      at: walkTimes[(pick + i) % walkTimes.length],
      amount: priceOf(items),
      pay: (['wechat', 'alipay', 'cash'] as const)[Math.floor(rand(day * 17 + i * 3) * 3)],
    };
  });
}

function draftsOn(day: number): Draft[] {
  if (closedOn(day)) return [];
  const weekday = dayInfo(day).weekday;
  const regular = customerIds
    .filter((id) => customers[id].since <= day && customers[id].days.includes(weekday))
    .map((id) => {
      const c = customers[id];
      return { who: c.name, customer: id, items: c.items, at: c.at, amount: priceOf(c.items), pay: c.pay };
    });
  return [...regular, ...walkIns(day)].sort((a, b) => a.at.localeCompare(b.at));
}

const before: number[] = [0];
/** 这一天之前一共记了多少单 */
function countBefore(day: number) {
  for (let d = before.length; d < day; d++) before[d] = before[d - 1] + draftsOn(d).length;
  return before[day - 1];
}

/** 那一天的预订与团购。过去的日子都已取走；今天按现在的时间分成已取、做好了和待做 */
export function ordersOn(day: number): Order[] {
  const start = countBefore(day);
  return draftsOn(day).map((draft, i) => {
    let status: OrderStatus = 'picked';
    if (day === DAYS) status = draft.at <= NOW ? 'picked' : draft.customer === 'studio' ? 'ready' : 'todo';
    return { ...draft, key: 'd' + day + '-' + i, no: start + i + 1, status };
  });
}

// ---------------------------------------------------------------------------
// 四、收款和对账
// ---------------------------------------------------------------------------

export interface Receipt {
  id: string;
  channel: Channel;
  at: string;
  /** 付款人；现金和扫码的散客没有名字 */
  payer?: string;
  amount: number;
}

/** 今天到现在的三路收款（示例）：工作室按团购价付了 ¥246，还有一笔 ¥16 没有对应的订单 */
export const receiptsToday: Receipt[] = [
  { id: 'r1', channel: 'wechat', at: '08:31', payer: '陈阿姨', amount: 38 },
  { id: 'r2', channel: 'alipay', at: '09:02', payer: '周先生', amount: 52 },
  { id: 'r3', channel: 'alipay', at: '09:30', payer: '街角书店', amount: 112 },
  { id: 'r4', channel: 'wechat', at: '09:58', payer: '林小姐', amount: 72 },
  { id: 'r5', channel: 'alipay', at: '10:15', amount: 16 },
  { id: 'r6', channel: 'cash', at: '10:41', amount: 76 },
  { id: 'r7', channel: 'wechat', at: '10:52', payer: '楼上设计工作室', amount: 246 },
];

/** 过去的日子：付过的单各有一笔收款 */
export function receiptsOn(day: number): Receipt[] {
  if (day === DAYS) return receiptsToday;
  return ordersOn(day).map((order, i) => ({
    id: 'p' + day + '-' + i,
    channel: order.pay === 'later' ? 'wechat' : order.pay,
    at: order.at,
    payer: order.customer ? order.who : undefined,
    amount: order.amount,
  }));
}

export type Solved = Record<string, 'owe'>;
export interface ReconRow {
  receipt: Receipt;
  order?: Order;
  /** 实收减应收 */
  diff: number;
  state: 'ok' | 'diff' | 'owed' | 'orphan';
}

/**
 * 订单对收款：先按付款人对，没有名字的按金额对散单。
 * 对上但金额不一样的是差额；找不到单的收款是无单；还没有收款的单是未收。
 */
export function reconcileShop(orders: readonly Order[], receipts: readonly Receipt[], solved: Solved = {}) {
  const free = new Set(orders.map((order) => order.key));
  const take = (test: (order: Order) => boolean) => {
    const order = orders.find((item) => free.has(item.key) && test(item));
    if (order) free.delete(order.key);
    return order;
  };
  const rows: ReconRow[] = receipts.map((receipt) => {
    const order = receipt.payer
      ? take((item) => item.who === receipt.payer)
      : take((item) => !item.customer && item.amount === receipt.amount && item.pay === receipt.channel);
    if (!order) return { receipt, diff: receipt.amount, state: 'orphan' };
    const diff = receipt.amount - order.amount;
    return { receipt, order, diff, state: diff === 0 ? 'ok' : solved[receipt.id] ? 'owed' : 'diff' };
  });
  const count = (state: ReconRow['state']) => rows.filter((row) => row.state === state).length;
  return {
    rows,
    unpaid: orders.filter((order) => free.has(order.key)),
    ok: count('ok'),
    diff: count('diff'),
    owed: count('owed'),
    orphan: count('orphan'),
  };
}

// ---------------------------------------------------------------------------
// 五、今天这张桌子：订单往前走、库存跟着扣、待确认由人定
// ---------------------------------------------------------------------------

export type Actor = 'me' | 'assistant' | 'su' | 'recon';
export const actorName: Record<Actor, string> = { me: '你', assistant: '个人助理', su: '苏禾', recon: '对账 Agent' };

export interface LogEntry {
  actor: Actor;
  text: string;
  /** 调用的插件动作 */
  call?: string;
}

export interface ShopState {
  orders: Order[];
  stock: Stock;
  receipts: Receipt[];
  /** 补货的决定；没有决定过的原料不在里面 */
  restock: Partial<Record<StockId, { agreed: boolean; qty: number }>>;
  solved: Solved;
  /** 改单时记下的团购价，写进客户的习惯 */
  learned: string[];
  /** 最近的在前 */
  log: LogEntry[];
}

/** 今天 11:10 的库存：上午的单已经扣过料 */
export const stockToday: Stock = { flour: 14200, butter: 2150, milk: 5400, sugar: 2900, yeast: 20 };

const studioToday = ordersOn(DAYS).find((order) => order.customer === 'studio')!;

export const shopStart: ShopState = {
  orders: ordersOn(DAYS),
  stock: stockToday,
  receipts: receiptsToday,
  restock: {},
  solved: {},
  learned: [],
  log: [
    { actor: 'su', text: '工作室的可颂和贝果做好了，等他们来取。', call: '预订看板.标记做好(' + orderNo(studioToday.no) + ')' },
    { actor: 'recon', text: '上午 7 笔收款对过了：5 笔对上，1 笔差 ¥18，1 笔没有对应的订单。' },
  ],
};

/** 待做的单按取货时间依次分料，分不到的就是缺料 */
export function shortages(orders: readonly Order[], stock: Stock) {
  const left = { ...stock };
  const short: Record<string, { id: StockId; short: number }[]> = {};
  for (const order of [...orders].sort((a, b) => a.at.localeCompare(b.at))) {
    if (order.status !== 'todo') continue;
    const need = uses(order.items);
    const lack = missing(left, need);
    if (lack.length) short[order.key] = lack;
    else for (const id of stockIds) left[id] -= need[id];
  }
  return short;
}

/** 这张单现在能往前走一步吗 */
export function canAdvance(state: ShopState, key: string) {
  const order = state.orders.find((item) => item.key === key);
  if (!order || order.status === 'picked') return false;
  return order.status === 'ready' || !shortages(state.orders, state.stock)[key];
}

/** 一张单往前走一步：待做 → 做好了（按配方扣料）→ 已取（到店付的，取货时记一笔收款） */
export function advance(state: ShopState, key: string, actor: Actor): ShopState {
  const order = state.orders.find((item) => item.key === key);
  if (!order || !canAdvance(state, key)) return state;
  const no = orderNo(order.no);
  if (order.status === 'todo') {
    const need = uses(order.items);
    const stock = { ...state.stock };
    for (const id of stockIds) stock[id] -= need[id];
    return {
      ...state,
      stock,
      orders: state.orders.map((item) => (item.key === key ? { ...item, status: 'ready' } : item)),
      log: [{ actor, text: order.who + '那单做好了：' + itemsText(order.items) + '。', call: '预订看板.标记做好(' + no + ')' }, ...state.log],
    };
  }
  const paid = order.pay !== 'later';
  return {
    ...state,
    orders: state.orders.map((item) => (item.key === key ? { ...item, status: 'picked', pay: paid ? item.pay : 'wechat' } : item)),
    receipts: paid
      ? state.receipts
      : [...state.receipts, { id: 'pay-' + key, channel: 'wechat', at: '取货时', payer: order.who, amount: order.amount }],
    log: [
      { actor, text: order.who + '取走了' + (paid ? '。' : '，收款 ' + yuan(order.amount) + ' 记进对账。'), call: '预订看板.确认取货(' + no + ')' },
      ...state.log,
    ],
  };
}

/** 个人助理从最早到点的那张办起，苏禾接下午班、从最晚的那张办起 */
export function nextFor(state: ShopState, actor: 'assistant' | 'su') {
  const open = state.orders
    .filter((order) => order.status !== 'picked' && canAdvance(state, order.key))
    .sort((a, b) => a.at.localeCompare(b.at));
  return actor === 'assistant' ? open[0] : open.at(-1);
}

/** 补货的待确认：同意（可以先改数量）或拒绝。当天能到的，同意后直接进库存 */
export function decideRestock(state: ShopState, id: StockId, agreed: boolean, packs = 1): ShopState {
  if (state.restock[id]) return state;
  const plan = restockPlan(id, packs);
  const item = stockItems[id];
  return {
    ...state,
    restock: { ...state.restock, [id]: { agreed, qty: plan.qty } },
    stock: agreed && item.today ? { ...state.stock, [id]: state.stock[id] + plan.qty } : state.stock,
    log: [
      {
        actor: 'me',
        text: agreed
          ? '同意补 ' + item.name + ' ' + amountText(id, plan.qty) + '（' + yuan(plan.cost) + '），' + item.arrives + '。'
          : item.name + '这次先不补。',
      },
      ...state.log,
    ],
  };
}

/** 等人定的补货：低于线、还没有决定过。卡着今天哪张单的排在前面 */
export function restockAsks(state: ShopState) {
  const blocking = new Set(Object.values(shortages(state.orders, state.stock)).flatMap((lack) => lack.map((item) => item.id)));
  return lowItems(state.stock)
    .filter((id) => !state.restock[id])
    .sort((a, b) => Number(blocking.has(b)) - Number(blocking.has(a)));
}

/**
 * 对账里对不上的一笔，由人定：
 * group 按实收改单（记成团购价）；owe 记为待补；record 给没有订单的收款补记一张现场单。
 */
export function resolve(state: ShopState, receiptId: string, how: 'group' | 'owe' | 'record'): ShopState {
  const row = reconcileShop(state.orders, state.receipts, state.solved).rows.find((item) => item.receipt.id === receiptId);
  if (!row) return state;
  if (how === 'record') {
    if (row.state !== 'orphan') return state;
    const items = [{ id: 'croissant' as const, n: Math.max(1, Math.round(row.receipt.amount / breads.croissant.price)) }];
    const no = Math.max(...state.orders.map((order) => order.no)) + 1;
    const order: Order = {
      key: 'x-' + receiptId,
      no,
      who: '现场',
      items,
      at: row.receipt.at,
      amount: row.receipt.amount,
      status: 'picked',
      pay: row.receipt.channel,
      note: '补记',
    };
    return {
      ...state,
      orders: [...state.orders, order],
      log: [{ actor: 'me', text: '给 ' + row.receipt.at + ' 那笔 ' + yuan(row.receipt.amount) + ' 补记了一张现场单。', call: '订单.补记(' + orderNo(no) + ')' }, ...state.log],
    };
  }
  if (row.state !== 'diff' || !row.order) return state;
  const order = row.order;
  if (how === 'owe')
    return {
      ...state,
      solved: { ...state.solved, [receiptId]: 'owe' },
      log: [{ actor: 'me', text: order.who + '那笔记为待补 ' + yuan(-row.diff) + '。' }, ...state.log],
    };
  return {
    ...state,
    orders: state.orders.map((item) => (item.key === order.key ? { ...item, amount: row.receipt.amount, note: '团购价' } : item)),
    learned: [...state.learned, order.who + '的可颂按 ¥14.5 结'],
    log: [
      { actor: 'me', text: order.who + '这单按团购价改成 ' + yuan(row.receipt.amount) + '，以后照这个价记。', call: '订单.改金额(' + orderNo(order.no) + ', ' + row.receipt.amount + ')' },
      ...state.log,
    ],
  };
}

// ---------------------------------------------------------------------------
// 六、这张桌子是怎么长出来的：从一句话到今天
// ---------------------------------------------------------------------------

export type ModuleId = 'orders' | 'stock' | 'recon' | 'crm' | 'board';
export const moduleSince: Record<ModuleId, number> = { orders: 1, stock: 6, recon: 20, crm: 41, board: 63 };
export const moduleName: Record<ModuleId, string> = { orders: '订单', stock: '库存', recon: '对账', crm: '客户', board: '预订看板' };

export const firstSentence = '帮我把每天的订单记清楚。';
export const shopRules = ['周三店休，不接预订', '预订满 20 个，前一天备料'] as const;

export const moments = [
  { id: 'say', day: 1, name: '一句话', line: '「' + firstSentence + '」个人助理建了一张订单表。' },
  { id: 'files', day: 6, name: '资料进来', line: '价目表、供货商报价单和收款流水放进项目资料，库存照配方算出来。' },
  { id: 'agent', day: 20, name: '对账 Agent', line: '对账 Agent 每晚把订单和三路收款对一遍，对不上的留给你定。' },
  { id: 'mate', day: 41, name: '苏禾加入', line: '苏禾来接下午班，老客的习惯一条条记进客户。' },
  { id: 'plugin', day: 63, name: '预订看板', line: '在插件创作台做了一块预订看板，装进项目。' },
  { id: 'rules', day: RULE_DAY, name: '规矩', line: '周三卖得最少，损耗却最高：店休和备料留成两条规矩。' },
  { id: 'today', day: DAYS, name: '今天', line: '订单、库存、对账、客户连在一起，月底的报告自己长出来。' },
] as const;
export type MomentId = (typeof moments)[number]['id'];

export const shopFiles = ['价目表.xlsx', '供货商报价单.pdf', '收款流水.csv'] as const;

/** 预订看板还没有的那两个月，它的位置上放「这一阵来了什么」 */
export const arrivals: Record<'say' | 'files' | 'agent' | 'mate', { title: string; line: string }> = {
  say: { title: firstSentence, line: '建了一张订单表，往后每一单都记在这儿。' },
  files: { title: '三份资料放进了项目资料', line: '库存照配方和报价单算出来，做好一单扣一次。' },
  agent: { title: '对账 Agent 来了', line: '每晚把订单和微信、支付宝、现金三路收款对一遍，对不上的留给你定。' },
  mate: { title: '苏禾加入项目', line: '接下午班。老客的习惯记进客户，谁当班都看得到。' },
};

/** 那一天桌上已经有什么。只增不减 */
export function sceneAt(day: number) {
  const reached = moments.filter((moment) => moment.day <= day);
  const has = (id: MomentId) => reached.some((moment) => moment.id === id);
  return {
    day,
    moment: reached.at(-1) ?? moments[0],
    modules: (Object.keys(moduleSince) as ModuleId[]).filter((id) => moduleSince[id] <= day),
    files: has('files') ? [...shopFiles] : [],
    people: has('mate') ? (['me', 'su'] as const) : (['me'] as const),
    agents: has('agent') ? ['个人助理', '对账 Agent'] : ['个人助理'],
    rules: has('rules') ? [...shopRules] : [],
    customers: day >= moduleSince.crm ? customerIds.filter((id) => customers[id].since <= day) : [],
  };
}

/** 时间条：七个时刻等距排开，时刻之间按天数均分。stop 是 0 到 (时刻数 - 1) × 100 */
export const STOP_MAX = (moments.length - 1) * 100;
export function dayAtStop(stop: number) {
  const at = Math.min(STOP_MAX, Math.max(0, stop));
  const i = Math.min(moments.length - 2, Math.floor(at / 100));
  const from = moments[i].day;
  return Math.round(from + ((at - i * 100) / 100) * (moments[i + 1].day - from));
}
export function stopOfDay(day: number) {
  let i = 0;
  moments.forEach((moment, index) => {
    if (moment.day <= day) i = index;
  });
  if (i >= moments.length - 1) return STOP_MAX;
  const from = moments[i].day;
  return Math.round(i * 100 + ((day - from) / (moments[i + 1].day - from)) * 100);
}

/** 过去某一天的库存（示例）：在补货线和满仓之间 */
export function stockOn(day: number): Stock {
  if (day === DAYS) return stockToday;
  const stock = {} as Stock;
  stockIds.forEach((id, i) => {
    const { low, full } = stockItems[id];
    stock[id] = Math.round((low + (full - low) * (0.2 + 0.7 * rand(day * 31 + i))) / 10) * 10;
  });
  return stock;
}

// ---------------------------------------------------------------------------
// 七、每天的账和十一月的报告
// ---------------------------------------------------------------------------

/** 一周七天的客流（周日到周六）：周末最旺，周三最淡 */
const FLOW = [1.35, 0.95, 0.9, 0.62, 0.95, 1.1, 1.45];

/** 一份面包的原料成本（元），按供货商报价单的整包价折算 */
export function unitCost(bread: BreadId) {
  let cost = 0;
  for (const id of stockIds) cost += ((breads[bread].uses[id] ?? 0) / stockItems[id].pack) * stockItems[id].packPrice;
  return cost;
}

/** 一天的账：各样面包卖出多少、营业额、没卖完的、预订多少单 */
export function ledger(day: number) {
  const info = dayInfo(day);
  const closed = closedOn(day);
  const units = {} as Record<BreadId, number>;
  let sold = 0;
  let revenue = 0;
  let cost = 0;
  breadIds.forEach((id, i) => {
    const flow = FLOW[info.weekday] * (0.82 + 0.004 * day) * (1 + (rand(day * 7 + i) - 0.5) * 0.16);
    units[id] = closed ? 0 : Math.round(breads[id].base * flow);
    sold += units[id];
    revenue += units[id] * breads[id].price;
    cost += units[id] * unitCost(id);
  });
  const orders = ordersOn(day);
  const midweek = info.weekday === 3 ? 0.07 : 0;
  return {
    ...info,
    closed,
    units,
    sold,
    revenue,
    cost,
    /** 当天没卖完的 */
    waste: closed ? 0 : Math.round(sold * (0.03 + midweek + rand(day * 3 + 1) * 0.02)),
    orders: orders.length,
    regulars: orders.filter((order) => order.customer).length,
    preorder: orders.reduce((total, order) => total + order.amount, 0),
    /** 预订没按时做好的单 */
    late: !closed && rand(day * 19 + 5) < 0.12 ? 1 : 0,
  };
}

const NOV = { from: 61, to: 90 } as const;
const OCT = { from: 30, to: 60 } as const;
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => ledger(from + i));
const total = <T>(rows: readonly T[], pick: (row: T) => number) => rows.reduce((value, row) => value + pick(row), 0);

/** 十一月经营报告：每个数都从每天的账里加出来 */
export function monthReport() {
  const days = range(NOV.from, NOV.to);
  const last = range(OCT.from, OCT.to);
  const revenue = total(days, (d) => d.revenue);
  const sold = total(days, (d) => d.sold);
  const prev = total(last, (d) => d.revenue);
  const mix = breadIds
    .map((id) => {
      const units = total(days, (d) => d.units[id]);
      return { id, units, revenue: units * breads[id].price, share: (units * breads[id].price) / revenue };
    })
    .sort((a, b) => b.revenue - a.revenue);
  const wasteRate = (rows: ReturnType<typeof range>) => {
    const made = total(rows, (d) => d.sold + d.waste);
    return made ? total(rows, (d) => d.waste) / made : 0;
  };
  const orders = total(days, (d) => d.orders);
  const visits = (id: CustomerId) =>
    days.filter((d) => !d.closed && customers[id].since <= d.day && customers[id].days.includes(d.weekday)).length;
  return {
    days,
    revenue,
    sold,
    prev,
    growth: revenue / prev - 1,
    open: days.filter((d) => !d.closed).length,
    closed: days.filter((d) => d.closed).length,
    best: days.reduce((a, b) => (b.revenue > a.revenue ? b : a)),
    mix,
    /** 只扣原料的毛利率 */
    margin: 1 - total(days, (d) => d.cost) / revenue,
    waste: wasteRate(days),
    wasteBefore: wasteRate(days.filter((d) => d.day < RULE_DAY)),
    wasteAfter: wasteRate(days.filter((d) => d.day >= RULE_DAY)),
    /** 店休之前还开门的那几个周三，和其余的日子 */
    wasteMidweek: wasteRate(days.filter((d) => d.weekday === 3 && !d.closed)),
    wasteOther: wasteRate(days.filter((d) => d.weekday !== 3)),
    orders,
    preorder: total(days, (d) => d.preorder),
    returning: total(days, (d) => d.regulars) / orders,
    onTime: 1 - total(days, (d) => d.late) / orders,
    chenVisits: visits('chen'),
    /** 工作室每周一按团购价结，订单按零售价记，一个月差出来的钱 */
    studioGap: visits('studio') * 12 * (breads.croissant.price - 14.5),
  };
}

/** 报告里助理的三句话，各带出处：点一下回到经营台上的那几行 */
export type ReportSource = { kind: 'stock'; id: StockId } | { kind: 'receipt'; id: string } | { kind: 'customer'; id: CustomerId };
export function reportNotes(): { text: string; from: string; source: ReportSource }[] {
  const report = monthReport();
  return [
    {
      text: '黄油是这个月最紧的原料，可颂卖得越好越先见底。建议把补货线从 2 kg 提到 3 kg。',
      from: '库存 · 发酵黄油',
      source: { kind: 'stock', id: 'butter' },
    },
    {
      text: '工作室每周一按团购价结账，订单却按零售价记，这个月差出 ' + yuan(report.studioGap) + '。',
      from: '对账 · 楼上设计工作室',
      source: { kind: 'receipt', id: 'r7' },
    },
    {
      text: '陈阿姨这个月来了 ' + report.chenVisits + ' 次，是来得最勤的客人。',
      from: '客户 · 陈阿姨',
      source: { kind: 'customer', id: 'chen' },
    },
  ];
}

// ---------------------------------------------------------------------------
// 八、规矩留下来：下个月沿用
// ---------------------------------------------------------------------------

export const PREP_LINE = 20;

/**
 * 十二月的预订日历（示例）。沿用规矩时：周三店休不接预订；预订满 20 个的日子，
 * 前一个营业日晚上提醒备料。
 */
export function decemberPlan(apply: boolean) {
  const days = Array.from({ length: 31 }, (_, i) => {
    const date = i + 1;
    const weekday = (date + 1) % 7; // 12 月 1 日是周二
    const closed = apply && weekday === 3;
    const busy = date === 19 || date === 24 ? 26 : 0;
    const booked = closed ? 0 : busy || Math.round(6 + FLOW[weekday] * 6 + rand(date * 23) * 4);
    return { date, weekday, week: WEEK[weekday], closed, booked, prep: false, blocked: closed ? Math.round(3 + rand(date * 5) * 3) : 0 };
  });
  if (apply)
    for (const day of days) {
      if (day.booked < PREP_LINE) continue;
      let i = day.date - 2;
      while (i >= 0 && days[i].closed) i -= 1;
      if (i >= 0) days[i].prep = true;
    }
  return days;
}

// ---------------------------------------------------------------------------
// 九、插件创作台（预览）：一句话长成一块预订看板
// ---------------------------------------------------------------------------

export const studioAsk = '我想要一块预订看板：按取货时间排，缺料的标出来。';

export const studioSteps = [
  { id: 'hear', name: '听懂', line: '先说清楚它听懂了什么。' },
  { id: 'frame', name: '搭界面', line: '上午、中午、下午三栏，一张卡是一单。' },
  { id: 'data', name: '接数据', line: '从订单读预订，从库存和配方算缺不缺料。' },
  { id: 'try', name: '试跑', line: '拿今天的三单试一遍，缺料的那张标出来了。' },
  { id: 'ship', name: '可以装了', line: '装进项目，和别的插件一样用。' },
] as const;

/** 创作台听懂的三样东西 */
export const studioSpec = [
  { name: '数据来源', items: ['订单（数据表）', '库存', '配方卡.pdf'] },
  { name: '动作', items: ['标记做好', '确认取货', '改取货时间'] },
  { name: '界面', items: ['按取货时间分三栏', '缺料的卡标出来'] },
] as const;

export const boardSlots = [
  { id: 'am', name: '上午', until: '11:00' },
  { id: 'noon', name: '中午', until: '14:00' },
  { id: 'pm', name: '下午', until: '24:00' },
] as const;
export type SlotId = (typeof boardSlots)[number]['id'];
export const slotOf = (at: string): SlotId => boardSlots.find((slot) => at < slot.until)?.id ?? 'pm';

// ---------------------------------------------------------------------------
// 十、这一幕的文字和外壳里的示例内容
// ---------------------------------------------------------------------------

export const shopName = '麦子与盐';

export const shopMeta: CaseMeta = {
  id: 'shop',
  label: '生长',
  title: '做过的事，都留在这张桌子上。',
  scene: '一家小店的经营系统 · 多模块业务系统',
  tone: 'wheat',
  cues: [
    { id: 'gather', label: '聚拢', line: '从一句话开始，人、AI、资料和工具一天天聚过来。' },
    { id: 'studio', label: '创作台', line: '缺一块看板，说出来，它就在这儿长出来。', stage: '预览' },
    { id: 'use', label: '接着用', line: '装进项目：你能点，AI 能调，同事接着用。规矩下个月沿用。' },
    { id: 'report', label: '成品', line: '月底，一份拿得出手的经营报告。' },
  ],
  mechanisms: ['数据表', '项目资料', '插件创作台（预览）', '插件动作：人能点，AI 能调', '待确认：同意、拒绝、改一下', '规矩与记忆'],
  tab: { label: '小店经营台', icon: 'store' },
  windowLabel: 'Molis Work 工作台示意：一家面包店的经营系统',
};

export const shopTabs = [
  { id: 'desk', label: '经营台', icon: 'store' },
  { id: 'builder', label: '插件创作台', icon: 'wand' },
  { id: 'board', label: '预订看板', icon: 'grid' },
  { id: 'report', label: '十一月经营报告', icon: 'scroll' },
] as const;
export type ShopTab = (typeof shopTabs)[number]['id'];

export const shopPrompts: Record<ShopTab, string> = {
  desk: '',
  builder: studioAsk,
  board: '工作室的人到了，帮我确认取货。',
  report: '把十一月的经营报告整理出来。',
};

export const shopWorld: ShellWorld = {
  name: shopName,
  others: ['新店选址'],
  plugins: [
    { id: 'desk', name: '经营台', icon: 'store', hint: '订单、库存、对账、客户连在一起', added: true },
    { id: 'board', name: '预订看板', icon: 'grid', hint: '自己做的：按取货时间排，缺料的标出来', added: true },
    { id: 'sheet', name: '数据表', icon: 'table', hint: '价目、订单和库存都记在这里', added: true },
    { id: 'docs', name: '文稿', icon: 'doc', hint: '月报和给供货商的信', added: true },
    { id: 'cal', name: '日历', icon: 'cal', hint: '店休、备料和预订高峰', added: true },
    { id: 'form', name: '表单', icon: 'clipboard', hint: '让客人自己填预订', added: false },
    { id: 'flow', name: '工作流', icon: 'route', hint: '一步一句话，点一次自己往下走', added: false },
  ],
  docs: [
    { name: '十一月经营报告', note: '个人助理 · 今天' },
    { name: '给粮油店的补货单', note: '等你点头再发' },
    { name: '圣诞预订说明', note: '苏禾 · 周六' },
  ],
  sheet: breadIds.map((id) => [breads[id].name, yuan(breads[id].price), '一炉 ' + breads[id].batch + ' 个'] as const),
  calendar: [
    ['11/30 周一', '今天'],
    ['12/2 周三', '店休'],
    ['12/18 周五', '晚上备料：19 日预订 26 个'],
  ],
  materials: [
    { group: '价目与配方', items: ['价目表.xlsx', '配方卡.pdf'] },
    { group: '供货', items: ['供货商报价单.pdf', '补货单.xlsx'] },
    { group: '收款', items: ['收款流水.csv'] },
  ],
  shelf: ['咸黄油卷试做.jpg', '圣诞预订海报草稿.png'],
  memory: [...shopRules, '陈阿姨的酸种要切片，不要袋子', '对外的补货单一律等你点头再发'],
  settings: [
    ['外观', 'Pure Studio · 浅色'],
    ['模型', '用你自己配置的模型服务'],
    ['工作权限', '改动前确认'],
    ['数据', '保存在本机'],
  ],
  talk: [
    { who: '苏禾', text: '书店那单的法棍，酵母可能不够。' },
    { who: '我', text: '我让粮油店午前送一块过来。' },
  ],
  members: ['我', '苏禾'],
  matters: {
    turn: ['补货：鲜酵母只剩 20 g，等你点头', '对账：工作室那笔差 ¥18，等你定'],
    now: ['十一月经营报告 · 个人助理'],
    done: ['昨晚对账：订单和收款都对上了'],
  },
  mentions: ['@苏禾', '@对账 Agent', '@价目表.xlsx'],
  reply: '收到。这里是界面示意：在真实的工作台里，我会接着这件事往下办，办到要你定的地方再停下来问你。',
};
