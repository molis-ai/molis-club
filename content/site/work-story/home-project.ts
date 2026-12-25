// 首页「项目主页」和三个插件（定价、包装打样、首批备货）的文案、示例数据与算式。
// 故事事实（成本、扣点、毛利线、建议价、开售日）都取自 home-work.ts 的 story，这里不另写一份。
// 画面上的每个数字都由本文件的纯函数算出，tests/home-project.test.mjs 逐项核对。

import { story, yuan, type AgentId, type PersonId } from './home-work.ts';

export type PluginId = 'pricing' | 'proof' | 'stock';
export type Owner = { agent: AgentId } | { person: PersonId };

/* =====================================================================
   定价
   ===================================================================== */

export const PRICE_MIN = 98;
export const PRICE_MAX = 168;

/** 同类礼盒的价位。名字是描述，不是品牌 */
export const rivals = [
  { price: 99, name: '电商白牌' },
  { price: 105, name: '商超礼盒' },
  { price: 108, name: '平台自营' },
  { price: 118, name: '新锐线上品牌' },
  { price: 126, name: '社区烘焙店' },
  { price: 138, name: '精品连锁 · 轻享款' },
  { price: 148, name: '精品连锁' },
  { price: 158, name: '进口挂耳' },
  { price: 168, name: '酒店联名款' },
] as const;

/** 建议价时的首月销量，以及价格每涨一元销量按多大比例回落 */
const UNITS_AT_SUGGESTED = 520;
const PRICE_SENSITIVITY = 0.018;

/** 每盒净赚：售价扣掉平台扣点、成本和快递 */
export function netPerBox(price: number): number {
  return price * (1 - story.platformFee) - story.unitCost - story.shipping;
}

export function marginOf(price: number): number {
  return netPerBox(price) / price;
}

/** 首月预计销量，不取整（画曲线用） */
export function unitsCurve(price: number): number {
  return UNITS_AT_SUGGESTED * Math.exp(-PRICE_SENSITIVITY * (price - story.suggestedPrice));
}

export function monthlyUnits(price: number): number {
  return Math.round(unitsCurve(price));
}

export function profitCurve(price: number): number {
  return unitsCurve(price) * netPerBox(price);
}

export function monthlyProfit(price: number): number {
  return monthlyUnits(price) * netPerBox(price);
}

export function breakEvenBoxes(price: number): number {
  return Math.ceil(story.upfront / netPerBox(price));
}

export function belowMarginLine(price: number): boolean {
  return marginOf(price) < story.marginLine;
}

function wholePrices(): number[] {
  const list: number[] = [];
  for (let p = PRICE_MIN; p <= PRICE_MAX; p++) list.push(p);
  return list;
}

/** 整数价位里首月利润的最高点 */
export const peakProfit: number = Math.max(...wholePrices().map(monthlyProfit));

/** 过了毛利线的最低整数价 */
export const marginFloorPrice: number =
  wholePrices().find((p) => !belowMarginLine(p)) ?? PRICE_MAX;

export interface PriceView {
  price: number;
  net: number;
  margin: number;
  units: number;
  unitsLow: number;
  unitsHigh: number;
  profit: number;
  breakEven: number;
  cheaper: number;
  pricier: number;
  same: number;
  low: boolean;
  /** 紧挨着的两款竞品：不高于当前价的最近一款，和更贵的最近一款 */
  below: (typeof rivals)[number] | null;
  above: (typeof rivals)[number] | null;
}

export function priceView(price: number): PriceView {
  const net = netPerBox(price);
  const units = monthlyUnits(price);
  const cheaper = rivals.filter((r) => r.price < price);
  const pricier = rivals.filter((r) => r.price > price);
  const notAbove = rivals.filter((r) => r.price <= price);
  return {
    price,
    net,
    margin: net / price,
    units,
    unitsLow: Math.round(units * 0.85),
    unitsHigh: Math.round(units * 1.17),
    profit: units * net,
    breakEven: Math.ceil(story.upfront / net),
    cheaper: cheaper.length,
    pricier: pricier.length,
    same: rivals.length - cheaper.length - pricier.length,
    low: net / price < story.marginLine,
    below: notAbove.at(-1) ?? null,
    above: pricier[0] ?? null,
  };
}

export const percent = (ratio: number, digits = 1) => (ratio * 100).toFixed(digits) + '%';

/** 数据 Agent 对当前价位说的一句话 */
export function priceRemark(price: number): string {
  const v = priceView(price);
  const line = percent(story.marginLine, 0);
  if (v.low) return `走量，但每盒只赚 ${yuan(v.net, 1)}，低于你定的 ${line} 毛利线。`;
  if (price > 138) return `进了精品连锁的价位，销量预计掉到 ${v.units} 盒。`;
  const gap = (peakProfit - v.profit) / peakProfit;
  if (gap < 0.03) return '这一段利润相差不到 3%，可以凭感觉定。';
  return `刚过 ${line} 毛利线，首月利润比最高点少 ${Math.round(gap * 100)}%。`;
}

/** 读屏用：价格和紧挨着的竞品 */
export function priceSpoken(price: number): string {
  const v = priceView(price);
  const parts = [`${yuan(price)}`];
  if (v.below)
    parts.push(
      v.below.price === price
        ? `和${v.below.name}同价`
        : `比${v.below.name}贵 ${yuan(price - v.below.price)}`,
    );
  if (v.above) parts.push(`比${v.above.name}便宜 ${yuan(v.above.price - price)}`);
  return parts.join('，');
}

export const pricingCopy = {
  name: '定价',
  source: `成本 ${yuan(story.unitCost, 1)}（${story.quoteFiles} 份报价单）· 竞品 ${rivals.length} 款 · 平台扣点 ${percent(story.platformFee, 0)} · 快递 ${yuan(story.shipping)}`,
  lowZone: `低于你定的 ${percent(story.marginLine, 0)} 毛利线`,
  curve: '首月利润',
  suggested: '建议',
  slider: '礼盒定价',
  blocked: `低于 ${percent(story.marginLine, 0)} 毛利线，先不能定`,
  decide: '定为',
  metrics: {
    net: ['每盒净赚', '扣点和快递后'],
    margin: ['毛利率', `你定的线 ${percent(story.marginLine, 0)}`],
    units: ['首月预计销量', '盒'],
    profit: ['首月利润', '最高点'],
    breakEven: ['保本', '盒', `摊掉前期 ${yuan(story.upfront)}`],
    rivals: [`竞品 ${rivals.length} 款`, '款更便宜', '款更贵', '款同价'],
  },
  after: ['预售页 · 写入价格', '成本表 · 更新毛利', '渠道报价单 · 生成'],
} as const;

/* =====================================================================
   包装打样
   ===================================================================== */

export type ProofId = 'A' | 'B' | 'C';
export type CheckState = 'ok' | 'warn' | 'bad';

export interface ProofVersion {
  readonly id: ProofId;
  readonly name: string;
  /** 和设计稿的色差 */
  readonly deltaE: number;
  /** 设计稿上的标准色 / 实拍出来的颜色 */
  readonly flat: string;
  readonly shot: string;
  /** 烫金在实拍里偏出去的像素（盒面按 600×330 画） */
  readonly shift: number;
  readonly suggested?: boolean;
  readonly note: string;
  readonly say: string;
  /** 设计 Agent 逐版核过的三项 */
  readonly checks: readonly { readonly label: string; readonly state: CheckState; readonly text: string }[];
  /** 圈注：圆心与半径按 600×330 的盒面坐标 */
  readonly marks: readonly { readonly x: number; readonly y: number; readonly r: number; readonly text: string }[];
}

/** 印厂的色差验收线 */
export const DELTA_E_LINE = 3.0;
/** 色差条画到多大 */
export const DELTA_E_SCALE = 6;

export const proofVersions: readonly ProofVersion[] = [
  {
    id: 'A',
    name: '米白',
    deltaE: 1.8,
    flat: '#efe6d6',
    shot: '#eadfc7',
    shift: 4,
    note: '烫金偏右 0.8 mm',
    say: '颜色合格。烫金要请印厂往左挪 0.8 mm。',
    checks: [
      { label: '底色', state: 'ok', text: 'ΔE 1.8，在线内' },
      { label: '烫金对位', state: 'warn', text: '偏右 0.8 mm' },
      { label: '裁切与压线', state: 'ok', text: '四边齐' },
    ],
    marks: [
      { x: 304, y: 148, r: 48, text: '烫金偏右 0.8 mm' },
      { x: 440, y: 240, r: 16, text: '底色 ΔE 1.8' },
    ],
  },
  {
    id: 'B',
    name: '燕麦',
    deltaE: 1.1,
    flat: '#dccdb3',
    shot: '#d9c9ad',
    shift: 0,
    suggested: true,
    note: '最接近设计稿',
    say: '三版里最接近设计稿，烫金对位也准。',
    checks: [
      { label: '底色', state: 'ok', text: 'ΔE 1.1，三版里最近' },
      { label: '烫金对位', state: 'ok', text: '对得上' },
      { label: '裁切与压线', state: 'ok', text: '四边齐' },
    ],
    marks: [{ x: 440, y: 240, r: 16, text: '底色 ΔE 1.1' }],
  },
  {
    id: 'C',
    name: '雾蓝',
    deltaE: 4.6,
    flat: '#bfcad0',
    shot: '#a6b8c7',
    shift: 0,
    note: '底色偏冷，超出色差线 3.0',
    say: '底色偏冷，超出色差线。要用的话，得请印厂重新调墨。',
    checks: [
      { label: '底色', state: 'bad', text: 'ΔE 4.6，超出 3.0' },
      { label: '烫金对位', state: 'ok', text: '对得上' },
      { label: '裁切与压线', state: 'ok', text: '四边齐' },
    ],
    marks: [{ x: 440, y: 240, r: 16, text: '底色偏冷 ΔE 4.6' }],
  },
] as const;

export function proofOf(id: ProofId): ProofVersion {
  return proofVersions.find((v) => v.id === id) ?? proofVersions[1];
}

export const proofCopy = {
  name: '包装打样',
  source: '林夏上传了印厂的三版实拍 · 设计 Agent 已逐版对色',
  suggested: '建议',
  flat: '设计稿',
  shot: '实拍',
  divider: '设计稿与实拍的分界',
  deltaLabel: '和设计稿的色差',
  deltaLine: `色差线 ${DELTA_E_LINE.toFixed(1)}`,
  /** 盒面上的字：不出现品牌名 */
  lidTitle: '秋 · 挂耳礼盒',
  lidSub: '挂耳咖啡 12 包 · 三种风味',
  decide: (id: ProofId) => `就用 ${id} 版`,
  settled: (v: ProofVersion) => `就用 ${v.id} 版 · ${v.name}`,
  after: (id: ProofId) => ['给印厂的确认函 · 已起草', `详情页配图 · 换成 ${id} 版底色`],
} as const;

/* =====================================================================
   首批备货
   ===================================================================== */

export type StockSize = 300 | 500 | 800;

export const stockOptions: readonly { readonly size: StockSize; readonly tag: string; readonly suggested?: boolean }[] = [
  { size: 300, tag: '稳' },
  { size: 500, tag: '建议', suggested: true },
  { size: 800, tag: '冲' },
] as const;

export const RESTOCK_DAYS = 9;
/** 卖完时间条覆盖开售后五周 */
export const STOCK_SPAN_DAYS = 35;

/** 开售日 10/24。只用来往后数日子，不读当前时间 */
const LAUNCH_MONTH = 10;
const LAUNCH_DAY = 24;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** 开售后第 n 天是几月几号 */
export function dayLabel(daysAfterLaunch: number): string {
  let month = LAUNCH_MONTH;
  let day = LAUNCH_DAY + Math.round(daysAfterLaunch);
  while (day > DAYS_IN_MONTH[(month - 1) % 12]) {
    day -= DAYS_IN_MONTH[(month - 1) % 12];
    month = (month % 12) + 1;
  }
  return `${month}/${day}`;
}

/** 开售后销量前高后低：四周各占首月的 40 / 25 / 20 / 15%，之后每周约 10%。返回卖完 n 盒要几天 */
export function sellDay(boxes: number, monthUnits: number): number {
  const weights = [0.4, 0.25, 0.2, 0.15];
  let sold = 0;
  for (let week = 0; week < 10; week++) {
    const thisWeek = (weights[week] ?? 0.1) * monthUnits;
    if (sold + thisWeek >= boxes) return week * 7 + ((boxes - sold) / thisWeek) * 7;
    sold += thisWeek;
  }
  return 70;
}

const WEEK_CN = ['一', '二', '三', '四', '五'];

export interface StockView {
  size: StockSize;
  /** 现金占用 */
  cash: number;
  /** 卖完要几天 */
  days: number;
  /** 三周内就卖断 */
  early: boolean;
  /** 首月卖不完剩下的盒数 */
  left: number;
  /** 首月净赚：卖得掉的那部分 */
  monthNet: number;
  /** 因为断货少卖的盒数 */
  missed: number;
  when: string;
  risk: string;
  remark: string;
}

export function stockView(size: StockSize, price: number): StockView {
  const units = monthlyUnits(price);
  const days = sellDay(size, units);
  const cash = Math.round(size * story.unitCost);
  const sold = Math.min(size, units);
  const base = {
    size,
    cash,
    days,
    monthNet: Math.round(sold * netPerBox(price)),
    missed: Math.max(0, units - size),
  };
  if (size <= units && days <= 21) {
    const week = Math.max(0, Math.ceil(days / 7) - 1);
    return {
      ...base,
      early: true,
      left: 0,
      when: `${dayLabel(days)} 前后断货`,
      risk: `第${WEEK_CN[week]}周可能断货，补货要 ${RESTOCK_DAYS} 天。`,
      remark: `按 ${yuan(price)} 的预计销量，${size} 盒撑不到第${WEEK_CN[Math.min(4, week + 1)]}周。`,
    };
  }
  if (size <= units) {
    return {
      ...base,
      early: false,
      left: 0,
      when: `${dayLabel(days)} 前后卖完`,
      risk: '开售一个月内卖完，接得上第二批。',
      remark: `${size} 盒差不多就是首月的量，现金占用也在中间。`,
    };
  }
  const left = size - units;
  return {
    ...base,
    early: false,
    left,
    when: days >= 70 ? '年底前卖不完' : `约 ${dayLabel(days)} 才卖完`,
    risk: `首月后约剩 ${left} 盒，压着 ${yuan(Math.round(left * story.unitCost))}。`,
    remark: `比首月预计销量多出 ${left} 盒，卖得慢就要多压一个月。`,
  };
}

export const stockCopy = {
  name: '首批备货',
  source: (price: number, decided: boolean) =>
    `按${decided ? '已定的' : '建议价'} ${yuan(price)} 估，首月约卖 ${monthlyUnits(price)} 盒 · 每盒成本 ${yuan(story.unitCost, 1)} · 补货 ${RESTOCK_DAYS} 天`,
  suggested: '建议',
  cash: '现金占用',
  sellOut: '卖完',
  monthNet: '首月净赚',
  missed: (boxes: number) => `少卖约 ${boxes} 盒`,
  gap: `断货约 ${RESTOCK_DAYS} 天`,
  axis: [`${story.launch.split(' ')[0]} 开售`, dayLabel(STOCK_SPAN_DAYS)],
  decide: (size: StockSize) => ['首批做', `${size}`, '盒'],
  settled: (size: StockSize) => `首批做 ${size} 盒`,
  after: (size: StockSize) => [
    '烘焙排产 · 排进本周',
    `包材下单 · ${size} 套`,
    `现金表 · 记入 ${yuan(Math.round(size * story.unitCost))}`,
  ],
} as const;

/* =====================================================================
   项目主页
   ===================================================================== */

export const homeCopy = {
  label: `${story.project} · 项目主页`,
  tabs: { home: '项目主页', chat: '团队群' },
  date: `${story.launch}开售 · 还有 ${story.daysLeft} 天`,
  /** 等我拿主意的事还剩几件 */
  status: (pending: number) =>
    pending > 0
      ? (['今天有 ', `${pending}`, ' 件事等你拿主意，其余都在往前走。'] as const)
      : (['今天等你的事都定了。'] as const),
  items: {
    pricing: {
      title: '定价',
      desc: `成本、竞品价和平台扣点都拉好了，建议 ${yuan(story.suggestedPrice)}`,
      owner: { agent: 'data' } as Owner,
    },
    proof: {
      title: '包装打样',
      desc: '印厂寄来三版实拍，已逐版对色',
      owner: { person: 'lin' } as Owner,
    },
    stock: {
      title: '首批备货',
      desc: '三档数量的现金和缺货风险已算好',
      owner: { agent: 'data' } as Owner,
    },
  } satisfies Record<PluginId, { title: string; desc: string; owner: Owner }>,
  settled: {
    pricing: (price: number) => [`定价 ${yuan(price)}`, '已写进预售页和成本表'] as const,
    proof: (id: ProofId) => [`包装定 ${id} 版`, `${proofOf(id).name} · 确认函已起草`] as const,
    stock: (size: StockSize) =>
      [`首批 ${size} 盒`, `占用 ${yuan(Math.round(size * story.unitCost))} · 已排进本周烘焙`] as const,
  },
  settledMark: '已定',
  /** 留在首页上的确认卡：Skill 办好的事，点一下就行，不必进插件 */
  ask: {
    title: '给陶坊的补货询价',
    hint: '按上次的模板写好了',
    text: '陶杯想再补 200 只，同款同釉色。10/20 前能到的话，麻烦报个价。',
    send: '发出',
    edit: '改一句',
    editDone: '改好了',
    field: '询价正文',
    sent: '已发给陶坊 · 10:12',
  },
  resume: {
    label: '接着上次',
    title: '详情页 · 第三屏写到一半',
    when: '昨天 18:40',
    go: '接着写详情页',
    opened: '已在文稿里打开',
  },
  flowLabel: '在往前走',
  flow: {
    presale: {
      name: '预售页',
      owner: { agent: 'copy' } as Owner,
      wait: () => '等定价',
      run: (price: number) => `写入 ${yuan(price)}，生成中`,
      done: (price: number) => `已更新 · ${yuan(price)}`,
    },
    art: {
      name: '详情页配图',
      owner: { agent: 'design' } as Owner,
      wait: () => '等包装定版',
      run: (id: ProofId) => `换成 ${id} 版底色，渲染中`,
      done: (id: ProofId) => `已更新 · ${id} 版底色`,
    },
    cost: {
      name: '成本表',
      owner: { agent: 'data' } as Owner,
      done: `${story.quoteFiles} 份报价单已汇总`,
    },
    samples: {
      name: '寄样名单',
      owner: { person: 'chen' } as Owner,
      done: '已确认 20 位',
    },
  },
  overLabel: '办完的',
  over: ['回了 11 条常规咨询', '把周五的会议纪要转成 6 条待办'],
  favLabel: '常用',
  favs: [
    { id: 'doc', name: '文稿', icon: 'doc' },
    { id: 'sheet', name: '表格', icon: 'table' },
    { id: 'cal', name: '日历', icon: 'cal' },
    { id: 'pricing', name: '定价', icon: 'tag' },
    { id: 'proof', name: '打样', icon: 'layers' },
    { id: 'chat', name: '团队群', icon: 'chat' },
  ],
  /** 右栏的两周：今天到开售 */
  weeks: {
    label: '到开售的两周',
    days: ['一', '二', '三', '四', '五', '六', '日'],
    /** 10/12 周一起，连续十四天 */
    first: 12,
    today: 12,
    launch: 24,
    todayMark: '今天',
    launchMark: '开售',
  },
  back: story.project,
  backHome: '回项目主页',
  redo: '重新定',
} as const;

/** 定下一件事后，首页上跟着往前走的那一行 */
export const flowOf: Partial<Record<PluginId, 'presale' | 'art'>> = {
  pricing: 'presale',
  proof: 'art',
};
