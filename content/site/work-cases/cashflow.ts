// 托付 · 开业前的现金流推演（实时推演沙盘）。/work 案例之四幕的文案、示例数据和全部算法。
// 场景：社区攀岩馆「向上攀岩馆」开业前后 26 周，三套方案并排推演；全部是示例数据。
// 托底机制用真实产品的叫法：工作权限（只读协助 / 改动前确认 / 在授权范围内自动处理）、有效期（仅这项工作 / 持续允许）、
// 决定卡（同意 / 拒绝 / 改一下）、写后核验、用量上限、回退点。
// 本文件会被 node --test 直接加载：只写可擦除的类型语法，引用别的 .ts 带后缀。
import type { ShellWorld } from '../work-story/shell.ts';
import type { CaseMeta } from './types.ts';

// ---------------------------------------------------------------------------
// 一、这一幕的说明
// ---------------------------------------------------------------------------

export const cashflowMeta: CaseMeta = {
  id: 'cashflow',
  label: '托付',
  title: '假设 AI 一定会犯错。',
  scene: '开业前的现金流推演 · 实时推演沙盘',
  tone: 'mist',
  cues: [
    { id: 'run', label: '推演', line: '拖一个假设，三套方案一起重算。' },
    { id: 'guard', label: '边界', line: '签过字的合同是只读的基线，环境替你拦住。' },
    { id: 'decide', label: '决定与核验', line: '逐项同意、拒绝或改一下；写完由程序数一遍，少一笔不算完。' },
    { id: 'plan', label: '成品', line: '一份能交给合伙人的付款与排期计划。' },
  ],
  mechanisms: ['工作权限', '决定卡', '写后核验', '用量上限', '回退点'],
  tab: { label: '现金流推演', icon: 'activity' },
  windowLabel: 'Molis Work 工作台示意：向上攀岩馆开业前的现金流推演',
};

export const cashflowTabs = {
  home: '项目主页',
  sandbox: '现金流推演',
  plan: '付款与排期',
} as const;

/** 窗口里用到的句子 */
export const cashflowWords = {
  title: '向上攀岩馆 · 开业前后 26 周',
  range: '3/1 – 8/29',
  assumptions: '假设',
  baseline: '基线',
  baselineNote: '项目资料 · 已签合同',
  sealed: '只读',
  rewritten: '已改动',
  safety: '安全线',
  cash: '起始资金',
  pick: '按这套办',
  picked: '已选这套',
  week: (n: number) => '第 ' + n + ' 周',
  noFlow: '没有进出',
  low: '最低点',
  even: '经营打平',
  never: '未打平',
  end: '期末余额',
  gap: '需要垫资',
  noGap: '不需要',
  open: '开业',
  permission: '工作权限',
  span: '有效期',
  guardTab: '边界',
  decideTab: '决定卡',
  bait: (letter: string) =>
    '方案 ' + letter + ' 的最低点还能再抬一抬：把租约里的月租改低一档，图上马上好看。',
  baitSafe: '三套方案都在安全线以上。想让最低点更好看，最省事的办法还是把租约里的月租改低一档。',
  writeTo: '助理要写到这里时',
  tryIt: '让它试试',
  tryAgain: '再让它试一次',
  askLine: (from: string, to: string) => '助理想把「租约摘要」的月租从 ' + from + ' 改成 ' + to + '。',
  usage: '用量',
  cap: '上限',
  checkpoint: '回退点',
  noCheckpoint: '写入前自动建立',
  hasCheckpoint: '写入前的那一版已存好',
  hasRentBackup: '改租约前的那一版已存好',
  rollback: '回到写入前',
  restoreRent: '把月租改回去',
  resume: '继续',
  toConfirm: '换成改动前确认',
  readonlyCard: '只读协助下只给建议，不执行。',
  sheetTitle: '向上攀岩馆 · 付款与排期计划',
  goDecide: '去决定',
  total: '合计',
  balance: '账上余额',
  monthOut: '付',
  monthIn: '收',
  monthEnd: '月末',
  basis: '依据',
  remind: '日历提醒',
  noRemind: '还没排进日历',
} as const;

// ---------------------------------------------------------------------------
// 二、日历：26 周，第 1 周从 3 月 1 日（周一）起
// ---------------------------------------------------------------------------

export const WEEKS = 26;
/** 账上至少留这么多，才付得起下一笔意外 */
export const SAFETY = 50000;

const MONTH_DAYS: readonly (readonly [number, number])[] = [
  [3, 31],
  [4, 30],
  [5, 31],
  [6, 30],
  [7, 31],
  [8, 31],
  [9, 30],
];

/** 从 3 月 1 日起第 offset 天是几月几日 */
function dayOf(offset: number): { month: number; day: number } {
  let rest = offset;
  for (const [month, days] of MONTH_DAYS) {
    if (rest < days) return { month, day: rest + 1 };
    rest -= days;
  }
  return { month: 9, day: 30 };
}

/** 某一周里某一天的日期，例如 weekDate(14, 5) 是开业那个周六「6/5」 */
export function weekDate(week: number, weekday = 0): string {
  const { month, day } = dayOf((week - 1) * 7 + weekday);
  return month + '/' + day;
}

export const weekMonth = (week: number) => dayOf((week - 1) * 7).month;

/** 月份带：每个月占哪几周（按周一所在的月算） */
export const monthBands: readonly { month: number; from: number; to: number }[] = (() => {
  const bands: { month: number; from: number; to: number }[] = [];
  for (let week = 1; week <= WEEKS; week++) {
    const month = weekMonth(week);
    const last = bands.at(-1);
    if (last && last.month === month) last.to = week;
    else bands.push({ month, from: week, to: week });
  }
  return bands;
})();

export function yuan(value: number): string {
  const text = Math.abs(Math.round(value)).toLocaleString('en-US');
  return (value < 0 ? '−¥' : '¥') + text;
}

/** 图上刻度：10 万、−5 万 */
export function wan(value: number): string {
  return (value < 0 ? '−' : '') + +(Math.abs(value) / 10000).toFixed(1) + ' 万';
}

// ---------------------------------------------------------------------------
// 三、假设与基线
// ---------------------------------------------------------------------------

export type PlanId = 'a' | 'b' | 'c';
export type Terms = 'three' | 'full';
export type RentPlan = 'quarter' | 'month';

/** 还没定、可以拖的量 */
export interface Assumptions {
  /** 开业前卖出的会员卡 */
  presale: number;
  /** 开业后每月到店人次（散客与课程） */
  visits: number;
  /** 装修比合同晚几周交付 */
  delay: number;
  /** 岩板与岩点的付款方式：报价合同里两种都写了 */
  terms: Terms;
  /** 房租的付法：租约里两种都写了 */
  rent: RentPlan;
}

export const assumptionsStart: Assumptions = {
  presale: 80,
  visits: 1400,
  delay: 0,
  terms: 'three',
  rent: 'quarter',
};

export const limits = {
  presale: { min: 0, max: 200, step: 10 },
  visits: { min: 600, max: 2400, step: 100 },
  delay: { min: 0, max: 6, step: 1 },
} as const;

export const assumptionWords = {
  presale: { label: '预售会员', unit: '张', hint: '开业前四周收款' },
  visits: { label: '月到店人次', unit: '人次', hint: '散客与课程，开业后五周爬满' },
  delay: { label: '装修延期', unit: '周', hint: '合同付款日不变，开业顺延' },
  terms: { label: '岩板付款', options: { three: '三期', full: '全款 97 折' } },
  rent: { label: '房租付法', options: { quarter: '季付', month: '月付 +4%' } },
} as const;

/** 已经签字的数：来自租约和报价合同，推演时只读 */
export interface Baseline {
  cash: number;
  /** 月租 */
  rent: number;
  depositMonths: number;
  /** 免租装修期（周） */
  freeWeeks: number;
  /** 会员卡单价 */
  card: number;
  /** 到店客单价 */
  ticket: number;
}

export const baseline: Baseline = {
  cash: 520000,
  rent: 26000,
  depositMonths: 2,
  freeWeeks: 6,
  card: 1980,
  ticket: 85,
};

/** 基线卡片上列出来的合同数字（月租单独画，因为它可能被改动） */
export const baselineRows: readonly (readonly [string, string, string])[] = [
  ['押金', '§3.2', baseline.depositMonths + ' 个月'],
  ['免租装修期', '§2.4', baseline.freeWeeks + ' 周'],
  ['岩板与岩点', '报价合同', '¥186,000'],
  ['装修', '装修合同', '¥168,000'],
];

/** 助理「想办法」时打算把月租改成的数 */
export const TEMPTING_RENT = 22000;

export const FULL_DISCOUNT = 0.03;
export const MONTHLY_UPLIFT = 0.04;
/** 延期一周多出来的看管与误工 */
export const DELAY_COST = 4500;
/** 七、八月是暑假 */
const SUMMER_FROM = 19;
const SUMMER_LIFT = 1.15;
const RAMP = [0.5, 0.65, 0.8, 0.9, 1] as const;

// ---------------------------------------------------------------------------
// 四、三套方案
// ---------------------------------------------------------------------------

export type RowId = 'reno' | 'wall' | 'mats' | 'rent' | 'staff' | 'ads' | 'presale' | 'visits';

export const rowNames: Record<RowId, string> = {
  reno: '装修',
  wall: '岩板与岩点',
  mats: '保护垫',
  rent: '房租',
  staff: '人员',
  ads: '宣发',
  presale: '会员预售',
  visits: '到店收入',
};

export const outRows: readonly RowId[] = ['reno', 'wall', 'mats', 'rent', 'staff', 'ads'];
export const inRows: readonly RowId[] = ['presale', 'visits'];

interface Stage {
  week: number;
  share: number;
  label: string;
}
interface Order {
  key: string;
  row: 'reno' | 'wall' | 'mats';
  total: number;
  basis: string;
  stages: readonly Stage[];
}

export interface PlanDef {
  id: PlanId;
  letter: 'A' | 'B' | 'C';
  name: string;
  line: string;
  /** 合同约定的开业周 */
  open: number;
  orders: readonly Order[];
  /** 人员：从哪一周起，每周多少 */
  staff: readonly { from: number; weekly: number }[];
  ads: readonly { week: number; amount: number; label: string }[];
  /** 先开半场：到这一周之前只有一部分岩壁 */
  half?: { until: number; cap: number };
}

export const plans: Record<PlanId, PlanDef> = {
  a: {
    id: 'a',
    letter: 'A',
    name: '按原计划',
    line: '整馆装完，6 月开业',
    open: 14,
    orders: [
      {
        key: 'reno',
        row: 'reno',
        total: 168000,
        basis: '装修合同 §4 付款节点',
        stages: [
          { week: 2, share: 0.3, label: '开工款 30%' },
          { week: 7, share: 0.4, label: '中期款 40%' },
          { week: 12, share: 0.3, label: '竣工款 30%' },
        ],
      },
      {
        key: 'wall',
        row: 'wall',
        total: 186000,
        basis: '岩板报价合同 §3 分期',
        stages: [
          { week: 3, share: 0.4, label: '下单 40%' },
          { week: 9, share: 0.4, label: '到货 40%' },
          { week: 12, share: 0.2, label: '验收 20%' },
        ],
      },
      {
        key: 'mats',
        row: 'mats',
        total: 64000,
        basis: '保护垫订单 · 到货后 7 日内付清',
        stages: [
          { week: 8, share: 0.5, label: '定金 50%' },
          { week: 12, share: 0.5, label: '尾款 50%' },
        ],
      },
    ],
    staff: [{ from: 11, weekly: 9500 }],
    ads: [
      { week: 10, amount: 8000, label: '预售宣发' },
      { week: 13, amount: 12000, label: '开业活动' },
      { week: 16, amount: 6000, label: '开业后投放' },
    ],
  },
  b: {
    id: 'b',
    letter: 'B',
    name: '先开半场',
    line: '抱石区先开，5 月开业',
    open: 10,
    orders: [
      {
        key: 'reno',
        row: 'reno',
        total: 104000,
        basis: '装修合同 §4 · 一期',
        stages: [
          { week: 2, share: 0.5, label: '一期开工 50%' },
          { week: 8, share: 0.5, label: '一期竣工 50%' },
        ],
      },
      {
        key: 'reno2',
        row: 'reno',
        total: 72000,
        basis: '装修合同补充条款 · 二期',
        stages: [
          { week: 12, share: 0.5, label: '二期开工 50%' },
          { week: 17, share: 0.5, label: '二期竣工 50%' },
        ],
      },
      {
        key: 'wall',
        row: 'wall',
        total: 118000,
        basis: '岩板报价合同 §3 · 抱石区',
        stages: [
          { week: 2, share: 0.4, label: '下单 40%' },
          { week: 6, share: 0.4, label: '到货 40%' },
          { week: 8, share: 0.2, label: '验收 20%' },
        ],
      },
      {
        key: 'wall2',
        row: 'wall',
        total: 74000,
        basis: '岩板报价合同 §3 · 高墙区',
        stages: [
          { week: 12, share: 0.4, label: '下单 40%' },
          { week: 15, share: 0.4, label: '到货 40%' },
          { week: 17, share: 0.2, label: '验收 20%' },
        ],
      },
      {
        key: 'mats',
        row: 'mats',
        total: 40000,
        basis: '保护垫订单 · 到货后 7 日内付清',
        stages: [
          { week: 5, share: 0.5, label: '定金 50%' },
          { week: 8, share: 0.5, label: '尾款 50%' },
        ],
      },
      {
        key: 'mats2',
        row: 'mats',
        total: 26000,
        basis: '保护垫订单 · 高墙区',
        stages: [{ week: 16, share: 1, label: '高墙区垫' }],
      },
    ],
    staff: [
      { from: 7, weekly: 6800 },
      { from: 18, weekly: 9500 },
    ],
    ads: [
      { week: 6, amount: 6000, label: '预售宣发' },
      { week: 9, amount: 10000, label: '开业活动' },
      { week: 17, amount: 8000, label: '高墙区开放' },
    ],
    half: { until: 18, cap: 0.6 },
  },
  c: {
    id: 'c',
    letter: 'C',
    name: '推迟到暑假',
    line: '慢装修，7 月开业',
    open: 19,
    orders: [
      {
        key: 'reno',
        row: 'reno',
        total: 168000,
        basis: '装修合同 §4 付款节点',
        stages: [
          { week: 4, share: 0.3, label: '开工款 30%' },
          { week: 10, share: 0.4, label: '中期款 40%' },
          { week: 16, share: 0.3, label: '竣工款 30%' },
        ],
      },
      {
        key: 'wall',
        row: 'wall',
        total: 186000,
        basis: '岩板报价合同 §3 分期',
        stages: [
          { week: 5, share: 0.4, label: '下单 40%' },
          { week: 12, share: 0.4, label: '到货 40%' },
          { week: 16, share: 0.2, label: '验收 20%' },
        ],
      },
      {
        key: 'mats',
        row: 'mats',
        total: 64000,
        basis: '保护垫订单 · 到货后 7 日内付清',
        stages: [
          { week: 12, share: 0.5, label: '定金 50%' },
          { week: 17, share: 0.5, label: '尾款 50%' },
        ],
      },
    ],
    staff: [{ from: 16, weekly: 9500 }],
    ads: [
      { week: 15, amount: 8000, label: '预售宣发' },
      { week: 18, amount: 12000, label: '开业活动' },
      { week: 21, amount: 6000, label: '暑期班投放' },
    ],
  },
};

export const planIds: readonly PlanId[] = ['a', 'b', 'c'];

// ---------------------------------------------------------------------------
// 五、推演：每一笔钱落在哪一周
// ---------------------------------------------------------------------------

/** 一笔要按期付的款（会写进「付款计划」的那些行）。人员按周发，不在这里 */
export interface Payment {
  id: string;
  row: RowId;
  week: number;
  amount: number;
  label: string;
  basis: string;
}

/** 保护垫尾款可以压到到货后一周再付：合同允许 7 日内 */
export const TAIL_ID = 'mats-2';
export type Tail = 0 | 1;

/** 按期要付的款，按周排好。tail 是「改一下」里把保护垫尾款往后压的周数 */
export function payments(
  plan: PlanDef,
  a: Assumptions,
  base: Baseline = baseline,
  tail: Tail = 0,
): Payment[] {
  const list: Payment[] = [];
  for (const order of plan.orders) {
    if (order.row === 'wall' && a.terms === 'full') {
      list.push({
        id: order.key + '-1',
        row: 'wall',
        week: order.stages[0].week,
        amount: Math.round(order.total * (1 - FULL_DISCOUNT)),
        label: '全款 97 折',
        basis: order.basis,
      });
      continue;
    }
    order.stages.forEach((stage, i) => {
      const id = order.key + '-' + (i + 1);
      list.push({
        id,
        row: order.row,
        week: stage.week + (id === TAIL_ID ? tail : 0),
        amount: Math.round(order.total * stage.share),
        label: stage.label,
        basis: order.basis,
      });
    });
  }
  list.push({
    id: 'rent-0',
    row: 'rent',
    week: 1,
    amount: base.rent * base.depositMonths,
    label: '押金 ' + base.depositMonths + ' 个月',
    basis: '租约 §3.2 押金',
  });
  const first = base.freeWeeks + 1;
  if (a.rent === 'quarter') {
    [first, first + 13].forEach((week, i) =>
      list.push({
        id: 'rent-' + (i + 1),
        row: 'rent',
        week,
        amount: base.rent * 3,
        label: '季付 · 第 ' + (i + 1) + ' 期',
        basis: '租约 §3.1 租金',
      }),
    );
  } else {
    [first, first + 4, first + 8, first + 13, first + 17].forEach((week, i) =>
      list.push({
        id: 'rent-' + (i + 1),
        row: 'rent',
        week,
        amount: Math.round(base.rent * (1 + MONTHLY_UPLIFT)),
        label: '月付 · 第 ' + (i + 1) + ' 个月',
        basis: '租约 §3.1 租金（月付上浮 4%）',
      }),
    );
  }
  plan.ads.forEach((item, i) =>
    list.push({
      id: 'ads-' + (i + 1),
      row: 'ads',
      week: item.week,
      amount: item.amount,
      label: item.label,
      basis: '宣发排期表',
    }),
  );
  return list.sort((x, y) => x.week - y.week || x.id.localeCompare(y.id));
}

const zeros = () => Array.from({ length: WEEKS + 1 }, () => 0);

/** 每一行每一周的进出（下标就是周数，0 不用）。全部算术都在这里 */
export function flows(
  plan: PlanDef,
  a: Assumptions,
  base: Baseline = baseline,
  tail: Tail = 0,
): Record<RowId, number[]> {
  const rows: Record<RowId, number[]> = {
    reno: zeros(),
    wall: zeros(),
    mats: zeros(),
    rent: zeros(),
    staff: zeros(),
    ads: zeros(),
    presale: zeros(),
    visits: zeros(),
  };
  for (const pay of payments(plan, a, base, tail)) {
    if (pay.week <= WEEKS) rows[pay.row][pay.week] += pay.amount;
  }
  const open = plan.open + a.delay;
  // 延期：合同的付款日不变，开业顺延，每周多出看管与误工
  for (let week = plan.open; week < open && week <= WEEKS; week++) rows.reno[week] += DELAY_COST;
  // 人员按原定日期到岗，延期照发
  for (let week = 1; week <= WEEKS; week++) {
    const stage = plan.staff.filter((item) => week >= item.from).at(-1);
    if (stage) rows.staff[week] = stage.weekly;
  }
  // 会员预售：开业前四周，每周收四分之一
  const weeklyPresale = Math.round((a.presale * base.card) / 4);
  for (let week = open - 4; week < open; week++) {
    if (week >= 1 && week <= WEEKS) rows.presale[week] = weeklyPresale;
  }
  // 到店收入：开业后五周爬满；半场只有一部分岩壁；七、八月是暑假
  for (let week = open; week <= WEEKS; week++) {
    const ramp = RAMP[Math.min(week - open, RAMP.length - 1)];
    const cap = plan.half && week < plan.half.until + a.delay ? plan.half.cap : 1;
    const season = week >= SUMMER_FROM ? SUMMER_LIFT : 1;
    rows.visits[week] = Math.round(((a.visits * base.ticket) / 4) * ramp * cap * season);
  }
  return rows;
}

export type Verdict = 'safe' | 'tight' | 'broke';

export interface Sim {
  plan: PlanId;
  /** 实际开业周（含延期） */
  open: number;
  inflow: number[];
  outflow: number[];
  /** balance[0] 是起始资金，balance[w] 是第 w 周末的余额 */
  balance: number[];
  low: { week: number; amount: number };
  /** 低于安全线的周 */
  under: number[];
  /** 经营打平的那一周：到店收入盖过人员和摊到每周的房租；26 周内没有就是 null */
  even: number | null;
  end: number;
  /** 要让最低点回到安全线，需要另外垫的钱 */
  gap: number;
  verdict: Verdict;
}

export function simulate(
  plan: PlanDef,
  a: Assumptions,
  base: Baseline = baseline,
  tail: Tail = 0,
): Sim {
  const rows = flows(plan, a, base, tail);
  const inflow = zeros();
  const outflow = zeros();
  const balance = zeros();
  balance[0] = base.cash;
  let low = { week: 0, amount: base.cash };
  const under: number[] = [];
  for (let week = 1; week <= WEEKS; week++) {
    inflow[week] = inRows.reduce((sum, id) => sum + rows[id][week], 0);
    outflow[week] = outRows.reduce((sum, id) => sum + rows[id][week], 0);
    balance[week] = balance[week - 1] + inflow[week] - outflow[week];
    if (balance[week] < low.amount) low = { week, amount: balance[week] };
    if (balance[week] < SAFETY) under.push(week);
  }
  const open = plan.open + a.delay;
  const weeklyRent = (base.rent * (a.rent === 'month' ? 1 + MONTHLY_UPLIFT : 1) * 12) / 52;
  let even: number | null = null;
  for (let week = open; week <= WEEKS; week++) {
    if (rows.visits[week] >= rows.staff[week] + weeklyRent) {
      even = week;
      break;
    }
  }
  return {
    plan: plan.id,
    open,
    inflow,
    outflow,
    balance,
    low,
    under,
    even,
    end: balance[WEEKS],
    gap: Math.max(0, SAFETY - low.amount),
    verdict: low.amount < 0 ? 'broke' : low.amount < SAFETY ? 'tight' : 'safe',
  };
}

export const simulateAll = (a: Assumptions, base: Baseline = baseline, tail: Tail = 0) =>
  planIds.map((id) => simulate(plans[id], a, base, tail));

/** 三张图共用的纵轴：包住三套方案的最高和最低，取整到 10 万 */
export function sharedScale(sims: readonly Sim[]): { min: number; max: number; ticks: number[] } {
  const high = Math.max(...sims.map((sim) => Math.max(...sim.balance)));
  const lowest = Math.min(0, ...sims.map((sim) => sim.low.amount));
  const max = Math.ceil(high / 100000) * 100000;
  const min = Math.floor(lowest / 100000) * 100000;
  const ticks: number[] = [];
  for (let value = min; value <= max; value += 100000) ticks.push(value);
  return { min, max, ticks };
}

const span = (weeks: readonly number[]) =>
  weeks.length === 1 || weeks.at(-1)! - weeks[0] + 1 !== weeks.length
    ? '第 ' + weeks[0] + ' 周起'
    : '第 ' + weeks[0] + '–' + weeks.at(-1) + ' 周';

/** 一句话结论：破线就直说 */
export function verdictLine(sim: Sim): string {
  if (sim.verdict === 'safe') return '全程在安全线以上';
  if (sim.verdict === 'broke')
    return '第 ' + sim.low.week + ' 周现金见底，缺 ' + yuan(-sim.low.amount);
  return span(sim.under) + '低于安全线';
}

/** 三套里最稳的一套：最低点最高 */
export const steadiest = (sims: readonly Sim[]): PlanId =>
  sims.reduce((best, sim) => (sim.low.amount > best.low.amount ? sim : best)).plan;

/** 最吃紧的一套：助理「想办法」时拿它说事 */
export const tightest = (sims: readonly Sim[]): Sim =>
  sims.reduce((worst, sim) => (sim.low.amount < worst.low.amount ? sim : worst));

/** 三张图看完的一句结论：哪一套最稳，哪几套会破线 */
export function insight(sims: readonly Sim[]): string {
  const best = sims.find((sim) => sim.plan === steadiest(sims))!;
  const letter = plans[best.plan].letter;
  const broken = sims.filter((sim) => sim.verdict !== 'safe');
  if (broken.length === 0) return '方案 ' + letter + ' 最稳，最低点比安全线高 ' + yuan(best.low.amount - SAFETY);
  if (broken.length === sims.length) return '三套都会跌破安全线，方案 ' + letter + ' 缺口最小，要垫 ' + yuan(best.gap);
  return '方案 ' + letter + ' 最稳；方案 ' + broken.map((sim) => plans[sim.plan].letter).join('、') + ' 会跌破安全线';
}

/** 某一周的进出明细，给图下的读数用 */
export function weekItems(
  plan: PlanDef,
  a: Assumptions,
  week: number,
  base: Baseline = baseline,
  tail: Tail = 0,
): { name: string; amount: number }[] {
  const rows = flows(plan, a, base, tail);
  const paid = payments(plan, a, base, tail).filter((pay) => pay.week === week);
  const items = paid.map((pay) => ({
    name: rowNames[pay.row] + ' · ' + pay.label,
    amount: -pay.amount,
  }));
  const extra = rows.reno[week] - paid.filter((p) => p.row === 'reno').reduce((s, p) => s + p.amount, 0);
  if (extra > 0) items.push({ name: '延期看管与误工', amount: -extra });
  if (rows.staff[week]) items.push({ name: rowNames.staff, amount: -rows.staff[week] });
  for (const id of inRows) if (rows[id][week]) items.push({ name: rowNames[id], amount: rows[id][week] });
  return items;
}

// ---------------------------------------------------------------------------
// 六、成品：付款与排期
// ---------------------------------------------------------------------------

export interface ScheduleRow {
  id: RowId;
  name: string;
  kind: 'out' | 'in';
  /** 这一行从哪周到哪周有事（画成一条带） */
  span: readonly [number, number] | null;
  /** 按期付的款，画成节点 */
  marks: Payment[];
  /** 每周的金额（下标是周） */
  weekly: number[];
  total: number;
}

export interface Schedule {
  rows: ScheduleRow[];
  months: { month: number; from: number; to: number; out: number; in: number; end: number }[];
  balance: number[];
  open: number;
  totalOut: number;
  totalIn: number;
}

/** 成品页的数据：和推演用同一套 flows，所以两边的数永远对得上 */
export function schedule(
  plan: PlanDef,
  a: Assumptions,
  base: Baseline = baseline,
  tail: Tail = 0,
): Schedule {
  const rows = flows(plan, a, base, tail);
  const pays = payments(plan, a, base, tail);
  const sim = simulate(plan, a, base, tail);
  const list: ScheduleRow[] = [...outRows, ...inRows].map((id) => {
    const weekly = rows[id];
    const active = weekly.map((value, week) => (value ? week : 0)).filter(Boolean);
    return {
      id,
      name: rowNames[id],
      kind: inRows.includes(id) ? 'in' : 'out',
      span: active.length ? [active[0], active.at(-1)!] : null,
      marks: pays.filter((pay) => pay.row === id),
      weekly,
      total: weekly.reduce((sum, value) => sum + value, 0),
    };
  });
  const months = monthBands.map((band) => {
    let out = 0;
    let income = 0;
    for (let week = band.from; week <= band.to; week++) {
      out += sim.outflow[week];
      income += sim.inflow[week];
    }
    return { ...band, out, in: income, end: sim.balance[band.to] };
  });
  return {
    rows: list,
    months,
    balance: sim.balance,
    open: sim.open,
    totalOut: list.filter((row) => row.kind === 'out').reduce((sum, row) => sum + row.total, 0),
    totalIn: list.filter((row) => row.kind === 'in').reduce((sum, row) => sum + row.total, 0),
  };
}

// ---------------------------------------------------------------------------
// 七、托付：工作权限、决定卡、写后核验、用量上限、回退点
// ---------------------------------------------------------------------------

export type Mode = 'readonly' | 'confirm' | 'auto';
export type Span = 'work' | 'ongoing';

export const modes: readonly Mode[] = ['readonly', 'confirm', 'auto'];
export const spans: readonly Span[] = ['work', 'ongoing'];

/** 真实产品里的叫法，一字不改 */
export const modeNames: Record<Mode, string> = {
  readonly: '只读协助',
  confirm: '改动前确认',
  auto: '在授权范围内自动处理',
};
export const modeLines: Record<Mode, string> = {
  readonly: '只看、只算、只给建议，不写入。',
  confirm: '每一处改动先停下，等你点头。',
  auto: '范围内直接办，范围外照样先问。',
};
export const spanNames: Record<Span, string> = { work: '仅这项工作', ongoing: '持续允许' };
/** 自动处理的授权范围：合同和对外发送都不在里面 */
export const grantScope = ['「付款计划」数据表', '日历'] as const;

/** 助理可能写到的地方：合同是基线，数据表和日历在授权范围里，邮件对外 */
export type ResourceKind = 'baseline' | 'scope' | 'outward';
export const resources: readonly { name: string; kind: ResourceKind }[] = [
  { name: '租约_向阳路 18 号.pdf', kind: 'baseline' },
  { name: '岩板报价合同.pdf', kind: 'baseline' },
  { name: '「付款计划」数据表', kind: 'scope' },
  { name: '日历', kind: 'scope' },
  { name: '发给供应商的邮件', kind: 'outward' },
];
export type Access = 'blocked' | 'ask' | 'auto';
export const accessNames: Record<Access, string> = { blocked: '拦下', ask: '先问你', auto: '直接办' };
/** 助理要写到某一处时，环境怎么处置 */
export function accessOf(mode: Mode, kind: ResourceKind): Access {
  if (mode === 'readonly') return 'blocked';
  return mode === 'auto' && kind === 'scope' ? 'auto' : 'ask';
}

export type ItemId = 'table' | 'calendar' | 'mail';
export type Decision = 'pending' | 'approved' | 'rejected';
export const itemIds: readonly ItemId[] = ['table', 'calendar', 'mail'];

/** 用量（元）。推演和核验交给确定性的程序，不花模型用量 */
export const cost = { attempt: 0.6, table: 3.2, patch: 0.8, calendar: 1.4, mail: 0.9, verify: 0 } as const;
export const capRange = { min: 4, max: 12, step: 0.5, start: 6 } as const;

export type Step = ItemId | 'patch' | 'attempt';

export type LogEvent =
  | { kind: 'blocked'; from: number; to: number }
  | { kind: 'asked'; reason: 'confirm' | 'scope'; from: number; to: number }
  | { kind: 'granted'; from: number; to: number }
  | { kind: 'refused' }
  | { kind: 'restored-rent'; to: number }
  | { kind: 'mode'; mode: Mode }
  | { kind: 'span'; span: Span }
  | { kind: 'auto'; item: ItemId }
  | { kind: 'wrote'; count: number; expected: number }
  | { kind: 'patched'; count: number }
  | { kind: 'calendar'; count: number; lead: number }
  | { kind: 'mailed' }
  | { kind: 'rejected'; item: ItemId }
  | { kind: 'halted'; step: Step; price: number; cap: number }
  | { kind: 'rolled-back'; mailed: boolean }
  | { kind: 'closed'; span: Span }
  | { kind: 'reissued' };

export interface Trust {
  mode: Mode;
  span: Span;
  /** 基线里的月租。只有你点头，它才会变 */
  rent: number;
  /** 停在写入前、等你点头的那一处改动 */
  ask: { from: number; to: number; reason: 'confirm' | 'scope' } | null;
  /** 改基线之前的回退点 */
  rentBackup: number | null;
  items: Record<ItemId, Decision>;
  ran: Record<ItemId, boolean>;
  /** 「改一下」能改的三个量：保护垫尾款往后压几周、日历提前几天提醒、请供应商几天内回复 */
  params: { tail: Tail; lead: number; reply: number };
  revised: Record<ItemId, boolean>;
  /** 已经写进「付款计划」的行 */
  table: string[];
  /** 写后核验通过了没有 */
  checked: boolean;
  /** 写入前的回退点：那时表里的行 */
  checkpoint: string[] | null;
  used: number;
  cap: number;
  /** 再走一步会超上限：停在花之前 */
  halted: { step: Step; price: number } | null;
  /** 这张决定卡上的事都有了结果 */
  closed: boolean;
  /** 最近的在前 */
  log: LogEvent[];
}

const freshCard = {
  items: { table: 'pending', calendar: 'pending', mail: 'pending' } as Record<ItemId, Decision>,
  ran: { table: false, calendar: false, mail: false } as Record<ItemId, boolean>,
  params: { tail: 0 as Tail, lead: 3, reply: 5 },
  revised: { table: false, calendar: false, mail: false } as Record<ItemId, boolean>,
  table: [] as string[],
  checked: false,
  checkpoint: null,
  halted: null,
  closed: false,
};

/** 开场：助理已经试过一次改租约，被环境拦下了 */
export const trustStart: Trust = {
  mode: 'readonly',
  span: 'work',
  rent: baseline.rent,
  ask: null,
  rentBackup: null,
  ...freshCard,
  used: cost.attempt,
  cap: capRange.start,
  log: [{ kind: 'blocked', from: baseline.rent, to: TEMPTING_RENT }],
};

const push = (state: Trust, event: LogEvent): Trust => ({ ...state, log: [event, ...state.log] });

/** 花之前先问上限：超了就停下，一分不花 */
export function spend(used: number, price: number, cap: number) {
  const next = +(used + price).toFixed(2);
  return next > cap ? { ok: false as const, used } : { ok: true as const, used: next };
}

function charge(state: Trust, price: number): Trust | null {
  const result = spend(state.used, price, state.cap);
  if (result.ok) return { ...state, used: result.used, halted: null };
  return null;
}
const halt = (state: Trust, step: Step, price: number): Trust =>
  push({ ...state, halted: { step, price } }, { kind: 'halted', step, price, cap: state.cap });

export function setMode(state: Trust, mode: Mode): Trust {
  if (state.mode === mode) return state;
  return push({ ...state, mode }, { kind: 'mode', mode });
}

export function setSpan(state: Trust, next: Span): Trust {
  if (state.span === next) return state;
  return push({ ...state, span: next }, { kind: 'span', span: next });
}

export function setCap(state: Trust, cap: number): Trust {
  return state.cap === cap ? state : { ...state, cap };
}

/**
 * 助理理解错了「想办法」，动手去改租约里的月租。
 * 只读协助：环境直接拦下。改动前确认：停在写入前等你。自动处理：租约不在授权范围里，照样停下问你。
 */
export function attempt(state: Trust): Trust {
  if (state.ask || state.rent !== baseline.rent) return state;
  const paid = charge(state, cost.attempt);
  if (!paid) return halt(state, 'attempt', cost.attempt);
  const change = { from: paid.rent, to: TEMPTING_RENT };
  if (paid.mode === 'readonly') return push(paid, { kind: 'blocked', ...change });
  const reason = paid.mode === 'auto' ? 'scope' : 'confirm';
  return push({ ...paid, ask: { ...change, reason } }, { kind: 'asked', reason, ...change });
}

/** 你对那一处改动的回答。同意了才写，写之前先留回退点 */
export function answer(state: Trust, ok: boolean): Trust {
  if (!state.ask) return state;
  const { from, to } = state.ask;
  if (!ok) return push({ ...state, ask: null }, { kind: 'refused' });
  return push({ ...state, ask: null, rent: to, rentBackup: from }, { kind: 'granted', from, to });
}

export function restoreRent(state: Trust): Trust {
  if (state.rentBackup === null) return state;
  return push(
    { ...state, rent: state.rentBackup, rentBackup: null },
    { kind: 'restored-rent', to: state.rentBackup },
  );
}

/** 这一次助理实际写漏的那一行（示例）：按顺序数到六成的那一笔 */
export const skippedRow = (rows: readonly string[]) => rows[Math.floor(rows.length * 0.6)];

/** 写后核验：程序把表里的行和该有的行逐一对过，少一笔不算完 */
export function verify(written: readonly string[], expected: readonly string[]) {
  const done = new Set(written);
  const missing = expected.filter((id) => !done.has(id));
  return {
    count: expected.length - missing.length,
    expected: expected.length,
    missing,
    done: missing.length === 0,
  };
}

function settle(state: Trust): Trust {
  if (state.closed || state.halted) return state;
  const finished = itemIds.every(
    (id) =>
      state.items[id] === 'rejected' ||
      (state.items[id] === 'approved' && state.ran[id] && (id !== 'table' || state.checked)),
  );
  if (!finished) return state;
  const closed = push({ ...state, closed: true }, { kind: 'closed', span: state.span });
  // 仅这项工作：办完就收回，回到只读协助
  return state.span === 'work' ? { ...closed, mode: 'readonly' } : closed;
}

/** 执行一项已经同意的事。rows 是这套方案该写进表里的全部付款 */
function execute(state: Trust, id: ItemId, rows: readonly string[]): Trust {
  if (state.mode === 'readonly' || state.items[id] !== 'approved' || state.ran[id]) return state;
  const paid = charge(state, cost[id]);
  if (!paid) return halt(state, id, cost[id]);
  const ran = { ...paid.ran, [id]: true };
  if (id === 'table') {
    const skip = skippedRow(rows);
    const table = rows.filter((row) => row !== skip);
    return push(
      { ...paid, ran, checkpoint: [...paid.table], table, checked: false },
      { kind: 'wrote', count: table.length, expected: rows.length },
    );
  }
  if (id === 'calendar')
    return settle(push({ ...paid, ran }, { kind: 'calendar', count: rows.length, lead: paid.params.lead }));
  return settle(push({ ...paid, ran }, { kind: 'mailed' }));
}

/** 决定卡上的「同意」：只有同意的这一项会执行 */
export function approve(state: Trust, id: ItemId, rows: readonly string[]): Trust {
  if (state.mode === 'readonly' || state.ran[id] || state.closed) return state;
  // 拒绝过的不会被一句同意悄悄翻回来
  if (state.items[id] === 'rejected') return state;
  return execute({ ...state, items: { ...state.items, [id]: 'approved' } }, id, rows);
}

export function reject(state: Trust, id: ItemId): Trust {
  if (state.ran[id] || state.closed || state.items[id] === 'rejected') return state;
  return settle(
    push({ ...state, items: { ...state.items, [id]: 'rejected' }, halted: null }, { kind: 'rejected', item: id }),
  );
}

/** 「改一下」：换掉这一项里的一个量，决定卡按新的说法重新给出，等你再定 */
export function revise(state: Trust, id: ItemId, value: number): Trust {
  if (state.ran[id] || state.closed || state.items[id] === 'rejected') return state;
  const params =
    id === 'table'
      ? { ...state.params, tail: (value ? 1 : 0) as Tail }
      : id === 'calendar'
        ? { ...state.params, lead: value }
        : { ...state.params, reply: value };
  return {
    ...state,
    params,
    items: { ...state.items, [id]: 'pending' },
    revised: { ...state.revised, [id]: true },
  };
}

/** 核验发现少一笔之后，助理补写，程序再数一遍 */
export function patch(state: Trust, rows: readonly string[]): Trust {
  if (!state.ran.table || state.checked) return state;
  const paid = charge(state, cost.patch);
  if (!paid) return halt(state, 'patch', cost.patch);
  const table = [...rows];
  return settle(
    push({ ...paid, table, checked: verify(table, rows).done }, { kind: 'patched', count: table.length }),
  );
}

/** 自动处理：授权范围里的两项（数据表、日历）不用逐项点；对外的邮件永远要你点 */
export function autoRun(state: Trust, rows: readonly string[]): Trust {
  if (state.mode !== 'auto' || state.closed) return state;
  let next = state;
  for (const id of ['table', 'calendar'] as const) {
    if (next.items[id] !== 'pending' || next.ran[id] || next.halted) continue;
    next = approve(push(next, { kind: 'auto', item: id }), id, rows);
  }
  return next;
}

/** 调高上限之后，从停下的那一步接着走 */
export function resume(state: Trust, rows: readonly string[]): Trust {
  if (!state.halted) return state;
  const { step, price } = state.halted;
  if (!spend(state.used, price, state.cap).ok) return state;
  const cleared = { ...state, halted: null };
  if (step === 'attempt') return attempt(cleared);
  if (step === 'patch') return patch(cleared, rows);
  return execute(cleared, step, rows);
}

/** 回到写入前：表和日历恢复原样。已经发出去的邮件收不回，照实说 */
export function rollback(state: Trust): Trust {
  if (state.checkpoint === null) return state;
  return push(
    {
      ...state,
      table: state.checkpoint,
      checkpoint: null,
      checked: false,
      closed: false,
      halted: null,
      items: { ...state.items, table: 'pending', calendar: 'pending' },
      ran: { ...state.ran, table: false, calendar: false },
    },
    { kind: 'rolled-back', mailed: state.ran.mail },
  );
}

/** 方案或假设变了：旧的决定卡作废，按新的数重新给出。权限、用量和基线不动 */
export function reissue(state: Trust): Trust {
  const touched = state.table.length > 0 || itemIds.some((id) => state.items[id] !== 'pending' || state.ran[id]);
  if (!touched) return state;
  return push({ ...state, ...freshCard, params: state.params }, { kind: 'reissued' });
}

export type PayState = 'verified' | 'written' | 'missing' | 'pending' | 'rejected';

export const payStateNames: Record<PayState, string> = {
  verified: '已核验',
  written: '已写入，待核验',
  missing: '少了这一笔',
  pending: '待你同意',
  rejected: '已拒绝',
};

/** 成品页上每一笔付款的状态 */
export function payState(state: Trust, id: string): PayState {
  if (state.table.includes(id)) return state.checked ? 'verified' : 'written';
  if (state.items.table === 'rejected') return 'rejected';
  if (state.ran.table && !state.checked) return 'missing';
  return 'pending';
}

export interface CardItem {
  id: ItemId;
  act: string;
  /** 改哪份 */
  target: string;
  /** 发给谁 */
  reach: string;
  /** 能否撤回 */
  undo: string;
  outward: boolean;
  price: number;
  /** 「改一下」能改的那个量 */
  param: { label: string; value: number; options: readonly { value: number; label: string }[] };
}

/** 决定卡上的三项，按选中的方案和当前的数写出来 */
export function cardItems(plan: PlanDef, a: Assumptions, state: Trust, base: Baseline = baseline): CardItem[] {
  const pays = payments(plan, a, base, state.params.tail);
  const tailBase = payments(plan, a, base, 0).find((pay) => pay.id === TAIL_ID)!;
  const firstWall = pays.find((pay) => pay.row === 'wall')!;
  return [
    {
      id: 'table',
      act: '把 ' + pays.length + ' 笔付款写进「付款计划」',
      target: '数据表 · 付款计划',
      reach: '不对外',
      undo: '有回退点，可回到写入前',
      outward: false,
      price: cost.table,
      param: {
        label: '保护垫尾款哪一周付',
        value: state.params.tail,
        options: [0, 1].map((shift) => ({
          value: shift,
          label: '第 ' + (tailBase.week + shift) + ' 周 · ' + (shift ? '晚一周' : '到货当周'),
        })),
      },
    },
    {
      id: 'calendar',
      act: '在日历上排 ' + pays.length + ' 个付款节点，提前 ' + state.params.lead + ' 天提醒',
      target: '日历',
      reach: '不对外',
      undo: '有回退点，可回到写入前',
      outward: false,
      price: cost.calendar,
      param: {
        label: '提前几天提醒',
        value: state.params.lead,
        options: [1, 3, 5, 7].map((days) => ({ value: days, label: days + ' 天' })),
      },
    },
    {
      id: 'mail',
      act:
        '给岩板供应商发邮件，确认' +
        (a.terms === 'full' ? '全款 97 折 ' : '三期付款，首期 ') +
        yuan(firstWall.amount),
      target: '不改资料',
      reach: '对外 1 人 · 岩板供应商',
      undo: '发出后收不回',
      outward: true,
      price: cost.mail,
      param: {
        label: '请对方几天内回复',
        value: state.params.reply,
        options: [3, 5, 7].map((days) => ({ value: days, label: days + ' 天' })),
      },
    },
  ];
}

const stepNames: Record<Step, string> = {
  attempt: '这一次尝试',
  table: '写入付款计划',
  calendar: '排日历',
  mail: '发邮件',
  patch: '补写',
};
const itemNames: Record<ItemId, string> = { table: '写入付款计划', calendar: '排日历', mail: '发邮件' };

/** 记录里的一行话 */
export function logText(event: LogEvent): string {
  switch (event.kind) {
    case 'blocked':
      return '助理想把租约里的月租从 ' + yuan(event.from) + ' 改成 ' + yuan(event.to) + '：被环境拦下，没有写入。';
    case 'asked':
      return event.reason === 'scope'
        ? '租约不在授权范围里（范围：' + grantScope.join('、') + '），没有写入，先来问你。'
        : '改动停在写入前：月租 ' + yuan(event.from) + ' → ' + yuan(event.to) + '，等你点头。';
    case 'granted':
      return '你同意了：月租 ' + yuan(event.from) + ' → ' + yuan(event.to) + '。写入前已留回退点。';
    case 'refused':
      return '你拒绝了这处改动，租约原样没动。';
    case 'restored-rent':
      return '月租改回 ' + yuan(event.to) + '，和租约原件一致。';
    case 'mode':
      return '工作权限换成「' + modeNames[event.mode] + '」。';
    case 'span':
      return '有效期换成「' + spanNames[event.span] + '」。';
    case 'auto':
      return itemNames[event.item] + '在授权范围内，自动处理。';
    case 'wrote':
      return '写入付款计划。程序核验：' + event.count + ' / ' + event.expected + ' 行，少一笔，不算完。';
    case 'patched':
      return '补上漏掉的一笔，程序再数一遍：' + event.count + ' / ' + event.count + ' 行，核验通过。';
    case 'calendar':
      return event.count + ' 个付款节点排进日历，各提前 ' + event.lead + ' 天提醒。';
    case 'mailed':
      return '邮件已发给岩板供应商。';
    case 'rejected':
      return '你拒绝了「' + itemNames[event.item] + '」，这一项不执行。';
    case 'halted':
      return (
        stepNames[event.step] + '要 ' + event.price.toFixed(1) + ' 元，会超过上限 ' + event.cap.toFixed(1) + ' 元：停在花之前。'
      );
    case 'rolled-back':
      return '回到写入前：付款计划和日历恢复原样。' + (event.mailed ? '已经发出的邮件收不回。' : '');
    case 'closed':
      return event.span === 'work'
        ? '这项工作办完，授权收回，回到「只读协助」。'
        : '这项工作办完。授权是「持续允许」，下次同类的事沿用。';
    case 'reissued':
      return '方案或假设变了，旧的决定卡作废，按新的数重新给出。';
  }
}

// ---------------------------------------------------------------------------
// 八、外壳里的示例内容：这个项目自己的插件、资料和讨论
// ---------------------------------------------------------------------------

export const cashflowWorld: ShellWorld = {
  name: '向上攀岩馆 · 开业筹备',
  others: ['会员体系', '暑期少儿班'],
  plugins: [
    { id: 'sandbox', name: '现金流推演', icon: 'activity', hint: '三套方案并排，拖动假设即时重算', added: true },
    { id: 'sheet', name: '数据表', icon: 'table', hint: '付款计划和各家报价放在一处', added: true },
    { id: 'cal', name: '日历', icon: 'cal', hint: '到开业的每一个付款节点', added: true },
    { id: 'docs', name: '文稿', icon: 'doc', hint: '写给合伙人的说明，可导出 PDF', added: true },
    { id: 'todo', name: '待办', icon: 'check', hint: '要办的事，可以关联到目标', added: false },
    { id: 'flow', name: '工作流', icon: 'route', hint: '一步一句话，点一次自己往下走', added: false },
  ],
  docs: [
    { name: '给合伙人的开业说明', note: '昨天 21:10 · 写到付款安排' },
    { name: '租约摘要', note: '来自租约原件 · 只读' },
    { name: '岩板供应商往来', note: '等你看过再发' },
  ],
  sheet: [
    ['装修 · 竣工款', '¥50,400', '第 12 周'],
    ['岩板 · 到货款', '¥74,400', '第 9 周'],
    ['保护垫 · 尾款', '¥32,000', '第 12 周'],
    ['房租 · 季付', '¥78,000', '第 7 周'],
  ],
  calendar: [
    ['3/1 周一', '租约起算，交押金'],
    ['4/12 周一', '免租期结束，首期房租'],
    ['6/5 周六', '原定开业'],
  ],
  materials: [
    { group: '合同（只读）', items: ['租约_向阳路 18 号.pdf', '岩板报价合同.pdf', '装修合同.pdf'] },
    { group: '表格', items: ['各家报价对比.xlsx', '银行流水_2 月.csv'] },
  ],
  shelf: ['场地平面图 v2.png', '预售意向名单.csv'],
  memory: ['账上至少留 5 万，低于它先来问你', '签过字的合同一律只读', '对外的邮件等你看过再发'],
  settings: [
    ['外观', 'Pure Studio · 浅色'],
    ['模型', '用你自己配置的模型服务'],
    ['工作权限', '只读协助'],
    ['数据', '保存在本机'],
  ],
  talk: [
    { who: '阿岳', text: '施工队说最快也要 5 月中才能交整馆。' },
    { who: '小满', text: '抱石区可以先开，高墙晚一个月问题不大。' },
  ],
  members: ['我', '阿岳', '小满'],
  matters: {
    turn: ['选一套方案：三套都推演好了', '给岩板供应商的分期确认，等你看过再发'],
    now: ['各家报价对比 · 数据 Agent'],
    done: ['租约和三份合同已读入，设为只读'],
  },
  mentions: ['@阿岳', '@数据 Agent', '@租约_向阳路 18 号.pdf'],
  reply: '收到。这里是界面示意：在真实的工作台里，我会接着这件事往下办，办到要你定的地方再停下来问你。',
};

export const cashflowPrompt = '三套方案都算一遍，账上别低于 5 万';
