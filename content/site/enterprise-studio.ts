// 企业页演示的示例数据。人、项目和事实接着 /work 的「秋季礼盒上市」：同一支五人小队，同一天（10/12）。
// 全部虚构，画面上一律标「示意」。规则（谁看得见、交接带走什么、谁来批）在 app/(site)/enterprise/studio.ts。
import type { ShellWorld } from './work-story/shell.ts';

export type PersonId = 'me' | 'lin' | 'zhou' | 'su' | 'chen';
export type ProjectId = 'gift' | 'corp' | 'popup' | 'spring';

export const people: Record<PersonId, { name: string; role: string }> = {
  me: { name: '我', role: '主理人' },
  lin: { name: '林夏', role: '设计' },
  zhou: { name: '周远', role: '供应链' },
  su: { name: '苏禾', role: '客服' },
  chen: { name: '陈默', role: '渠道' },
};
export const crew = Object.keys(people) as PersonId[];

/** 四个项目，同一支队伍同时在做；不在项目里的人看不见它 */
export const projects: Record<
  ProjectId,
  { name: string; members: PersonId[] }
> = {
  gift: { name: '秋季礼盒上市', members: ['me', 'lin', 'zhou', 'su', 'chen'] },
  corp: { name: '企业年礼 · 200 盒', members: ['me', 'zhou', 'su', 'chen'] },
  popup: {
    name: '三城快闪店',
    members: ['me', 'lin', 'zhou', 'su', 'chen'],
  },
  spring: { name: '春季新品预研', members: ['me', 'lin'] },
};

export type Agent = {
  id: string;
  by: PersonId;
  project: ProjectId;
  /** 在这个人的第几块屏上 */
  screen: number;
  name: string;
  task: string;
  /** 做到第几个、共几个、单位 */
  done: number;
  of: number;
  unit: string;
  /** 过去，这件事要专门配一个岗位 */
  was: string;
};

const team = (
  by: PersonId,
  rows: [ProjectId, number, string, string, number, number, string, string][],
): Agent[] =>
  rows.map(([project, screen, name, task, done, of, unit, was], index) => ({
    id: `${by}-${index + 1}`,
    by,
    project,
    screen,
    name,
    task,
    done,
    of,
    unit,
    was,
  }));

/** 每个人带着五个，一共 25 个 */
export const agents: Agent[] = [
  ...team('me', [
    [
      'gift',
      0,
      '数据 Agent',
      '对比 9 款同类礼盒的价位',
      9,
      9,
      '款',
      '市场调研',
    ],
    ['gift', 1, '数据 Agent', '算三档备货各压多少现金', 3, 3, '档', '商品企划'],
    [
      'gift',
      1,
      '文案 Agent',
      '把周五的会议纪要转成待办',
      4,
      6,
      '条',
      '项目助理',
    ],
    [
      'corp',
      2,
      '数据 Agent',
      '按成本和毛利线算企业单报价',
      2,
      3,
      '版',
      '成本会计',
    ],
    [
      'spring',
      0,
      '数据 Agent',
      '看今年春天同行上了什么',
      11,
      15,
      '家',
      '行业研究',
    ],
  ]),
  ...team('lin', [
    ['gift', 0, '设计 Agent', '给三版打样照片逐版对色', 3, 3, '版', '印刷跟色'],
    ['gift', 0, '设计 Agent', '抠出详情页要用的产品图', 8, 12, '张', '修图'],
    ['gift', 1, '设计 Agent', '给详情页第三屏画配图', 2, 3, '张', '插画'],
    ['gift', 1, '文案 Agent', '写详情页第三屏的短句', 5, 8, '句', '详情页文案'],
    [
      'spring',
      0,
      '设计 Agent',
      '归类春季包装的参考图',
      40,
      64,
      '张',
      '资料整理',
    ],
  ]),
  ...team('zhou', [
    ['gift', 1, '供应链 Agent', '催印厂的压凹打样', 1, 2, '家', '采购跟单'],
    ['gift', 0, '供应链 Agent', '比三家快递的到手价', 2, 3, '家', '物流'],
    ['gift', 2, '数据 Agent', '汇总 7 份报价单', 7, 7, '份', '数据录入'],
    [
      'corp',
      2,
      '供应链 Agent',
      '问陶坊能不能补 200 只陶杯',
      1,
      1,
      '家',
      '采购',
    ],
    ['corp', 1, '数据 Agent', '排企业单的到货日', 3, 5, '步', '生产计划'],
  ]),
  ...team('su', [
    ['gift', 0, '客服 Agent', '回复今天的常规咨询', 11, 14, '条', '客服'],
    ['gift', 1, '客服 Agent', '给老客起草开售提醒', 1, 2, '版', '会员运营'],
    ['gift', 0, '客服 Agent', '把上月差评归成几类', 52, 86, '条', '用户研究'],
    ['gift', 1, '文案 Agent', '改写退换货说明', 3, 5, '段', '内容编辑'],
    ['corp', 0, '客服 Agent', '核对企业单的收货人', 2, 3, '位', '订单核对'],
  ]),
  ...team('chen', [
    ['gift', 0, '渠道 Agent', '确认寄样名单', 20, 20, '位', '商务助理'],
    ['gift', 0, '渠道 Agent', '填三个平台的上架资料', 2, 3, '个', '平台运营'],
    ['gift', 1, '文案 Agent', '写预售页', 4, 6, '屏', '页面策划'],
    ['gift', 1, '数据 Agent', '看上一季各渠道的销量', 5, 5, '个', '数据分析'],
    ['corp', 0, '渠道 Agent', '拟企业定制的介绍', 1, 4, '页', '大客户商务'],
  ]),
];

/** 待确认：我那三件就是 /work 项目主页上的三件 */
export const waiting: {
  id: string;
  to: PersonId;
  project: ProjectId;
  /** 人的 id，或者 Agent 的名字 */
  from: string;
  title: string;
  /** 从哪个 Agent 手上来：纸条从它那块屏飞过来，定下以后飞回去 */
  agent: string;
}[] = [
  {
    id: 'price',
    to: 'me',
    project: 'gift',
    from: '数据 Agent',
    title: '定价，建议 ¥128',
    agent: 'me-1',
  },
  {
    id: 'proof',
    to: 'me',
    project: 'gift',
    from: 'lin',
    title: '包装打样，三版选一版',
    agent: 'lin-1',
  },
  {
    id: 'stock',
    to: 'me',
    project: 'gift',
    from: '数据 Agent',
    title: '首批备多少盒',
    agent: 'me-2',
  },
  {
    id: 'art',
    to: 'lin',
    project: 'gift',
    from: '设计 Agent',
    title: '第三屏配图，三张选一张',
    agent: 'lin-3',
  },
  {
    id: 'cup',
    to: 'zhou',
    project: 'corp',
    from: '供应链 Agent',
    title: '向陶坊补 200 只陶杯',
    agent: 'zhou-4',
  },
  {
    id: 'notice',
    to: 'su',
    project: 'gift',
    from: '客服 Agent',
    title: '给 320 位老客发开售提醒',
    agent: 'su-2',
  },
  {
    id: 'sample',
    to: 'chen',
    project: 'gift',
    from: '渠道 Agent',
    title: '按名单寄出 20 份样品',
    agent: 'chen-1',
  },
];

/** 清晨那一屏的旁白：一样东西从一块屏送到另一块，接着往下做 */
export const relays: {
  from: string;
  to: string;
  slip: string;
  at: string;
  say: string;
}[] = [
  {
    from: 'su-3',
    to: 'lin-1',
    slip: '差评里磕碰最多',
    at: '09:12',
    say: '苏禾的 Agent 归完差评，林夏那边接着改包装。',
  },
  {
    from: 'zhou-3',
    to: 'me-2',
    slip: '7 份报价单',
    at: '09:26',
    say: '周远那边汇总好报价，我这边接着算备货。',
  },
  {
    from: 'me-1',
    to: 'chen-3',
    slip: '同类礼盒的价位',
    at: '09:41',
    say: '价位对比出来了，陈默的预售页跟着改。',
  },
  {
    from: 'lin-2',
    to: 'chen-2',
    slip: '产品图 8 张',
    at: '10:05',
    say: '图抠好 8 张，三个平台的上架资料先用上。',
  },
];

export const morning = {
  was: (post: string) => `过去，这要专门配一个人：${post}`,
  follow: (name: string) => `跟着${name}`,
  progress: (done: number, of: number, unit: string) =>
    done >= of
      ? `${of} ${unit}都做完了`
      : `做到第 ${done} ${unit}，共 ${of} ${unit}`,
  open: '打开工作台',
  near: (name: string) => `打开${name}的工作台`,
} as const;

// ---------- 总览：四个项目、二十四条线 ----------

/** 从 10 月 1 日数起的第几天；今天是 10 月 12 日 */
export const calendar = {
  today: 11,
  days: 92,
  months: [
    ['10 月', 0],
    ['11 月', 31],
    ['12 月', 61],
  ] as [string, number][],
};

export type LineState = 'wait' | 'run' | 'queue' | 'done';
export type Line = {
  id: string;
  project: ProjectId;
  by: PersonId;
  /** 手上带着做这条线的 Agent；还没开始的没有 */
  agent?: string;
  name: string;
  from: number;
  to: number;
  /** 做到几成 */
  part: number;
  state: LineState;
  /** 停在哪一件待确认上 */
  asks?: string;
};

const lane = (
  project: ProjectId,
  rows: [
    PersonId,
    string,
    number,
    number,
    number,
    LineState,
    string?,
    string?,
  ][],
): Line[] =>
  rows.map(([by, name, from, to, part, state, agent, asks], index) => ({
    id: `${project}-${index + 1}`,
    project,
    by,
    name,
    from,
    to,
    part,
    state,
    agent,
    asks,
  }));

export const lines: Line[] = [
  ...lane('gift', [
    ['me', '定价', 6, 13, 0.9, 'wait', '数据 Agent', 'price'],
    ['lin', '包装打样', 1, 14, 0.85, 'wait', '设计 Agent', 'proof'],
    ['me', '首批备货', 8, 20, 0.35, 'wait', '数据 Agent', 'stock'],
    ['lin', '详情页', 7, 18, 0.6, 'run', '设计 Agent'],
    ['chen', '预售页', 8, 19, 0.65, 'run', '文案 Agent'],
    ['zhou', '三家快递比价', 9, 15, 0.66, 'run', '供应链 Agent'],
    ['chen', '寄样名单', 2, 11, 1, 'done', '渠道 Agent'],
    ['su', '老客开售提醒', 9, 23, 0.5, 'run', '客服 Agent'],
    ['su', '退换货说明', 10, 17, 0.6, 'run', '文案 Agent'],
    ['su', '开售后的差评跟进', 23, 60, 0, 'queue'],
  ]),
  ...lane('corp', [
    ['me', '报价', 10, 13, 0.66, 'run', '数据 Agent'],
    ['zhou', '补 200 只陶杯', 11, 20, 0.2, 'run', '供应链 Agent'],
    ['zhou', '排到货日', 11, 25, 0.6, 'run', '数据 Agent'],
    ['chen', '企业定制介绍', 11, 21, 0.25, 'run', '渠道 Agent'],
    ['su', '核对收货人', 11, 16, 0.66, 'run', '客服 Agent'],
  ]),
  ...lane('popup', [
    ['chen', '三城选址', 5, 36, 0.4, 'run', '渠道 Agent'],
    ['lin', '展台设计', 19, 46, 0, 'queue'],
    ['zhou', '搭建和运输', 38, 59, 0, 'queue'],
    ['su', '店员排班', 45, 80, 0, 'queue'],
    ['me', '每日营业小结', 58, 91, 0, 'queue'],
  ]),
  ...lane('spring', [
    ['me', '同行春季上新', 4, 21, 0.73, 'run', '数据 Agent'],
    ['lin', '包装参考归类', 7, 23, 0.62, 'run', '设计 Agent'],
    ['lin', '插画方向试稿', 32, 70, 0, 'queue'],
    ['me', '定三个方向', 65, 85, 0, 'queue'],
  ]),
];

export const overview = {
  tab: '总览',
  team: '团队',
  today: '今天',
  /** 每个人看到的都是自己的位置：主理人看全局，做事的人看自己那几条 */
  mine: (n: number) => `${n} 条线`,
  waiting: '待确认',
  settle: '定下',
  settled: '定了',
  rest: '其余的，不用你管',
  clear: '都定了，去忙你的',
  states: { run: '在走', queue: '排队', done: '做完' },
  hidden: (n: number) => `没加入的 ${n} 个项目，这里看不到`,
  /** 一线成员的留痕：自己定的做法，被别人用了几次 */
  craft: '你定的做法',
  used: (n: number) => `被用过 ${n} 次`,
  see: (name: string) => `以${name}的眼睛看`,
} as const;

// ---------- 交接 ----------

export const handoff = {
  parcel: '包装打样',
  give: '交出',
  take: '接手',
  time: '今天 12:40',
  /** 可以交给谁：同事，或者他带着的一个 Agent */
  agent: '供应链 Agent',
  drag: '拖到周远那边，或直接选',
  to: { zhou: '交给周远', agent: '交给供应链 Agent' },
  groups: [
    {
      id: 'story',
      name: '来龙去脉',
      items: [
        ['烫金要多等 5 天，赶不上开售', '印厂 · 团队群 12:06'],
        ['开售日 10/24 不动', '项目主页'],
      ],
    },
    {
      id: 'set',
      name: '已定',
      items: [
        ['烫金改成压凹', '我 · 今天 12:20'],
        ['用第二版的蓝灰', '林夏 · 10/9'],
      ],
    },
    {
      id: 'open',
      name: '还没做',
      items: [
        ['今天 18:00 前回复印厂', '第一步'],
        ['压凹样还没寄到', '预计 10/14'],
      ],
    },
  ],
  carry: '交出去之后，这三样都会跟着走',
  resume: '接着做',
  /** 产品里的原话：交接时权限不跟着走 */
  access: '登录和权限不带过去。',
  first: {
    zhou: '回复印厂的话已经起草好了，等你看一眼再发。',
    agent: '正在起草回复印厂的话，写完先请周远看。',
  },
  again: '再交一次',
  past: '经过',
  log: [
    ['10/2', '林夏', '三版打样发给印厂'],
    ['10/9', '林夏', '选定第二版的蓝灰'],
    ['12:06', '印厂', '烫金要多等 5 天'],
    ['12:20', '我', '烫金改成压凹'],
    ['12:40', '林夏', '交给下一位'],
  ],
  files: '带过去的资料',
  carried: ['打样照片 · 3 张', '印厂报价单', '礼盒结构图'],
  proofs: '三版打样',
  /** 盒身和盒盖的颜色 */
  versions: [
    ['第一版', '米白，烫金', '#e9e1d0', '#c9a45c'],
    ['第二版', '蓝灰，压凹', '#9fb0bd', '#8797a5'],
    ['第三版', '墨绿，烫金', '#4f6a5c', '#c9a45c'],
  ],
  chosen: '定了',
  draft: '回复印厂',
  letter:
    '烫金先不做了，改成压凹，用第二版的蓝灰。麻烦今天排上，压凹样 10/14 前寄到就来得及，开售日 10/24 不变。',
  by: '供应链 Agent 起草，等周远看过再发',
} as const;

// ---------- 做法：白板上的便签 ----------

export type WayKind = '硬约束' | '协作约定' | '技能' | '插件' | '资料';
export type Way = {
  id: string;
  /** 白板上第几列、第几行（从下往上） */
  at: [number, number];
  /** 画里这张便签的颜色 */
  tone: string;
  kind: WayKind;
  name: string;
  /** 变更原因 */
  why: string;
  by: PersonId;
  when: string;
  version: number;
  /** 团队里用过几次 */
  used: number;
  /** 新同事第一天就用得上的几条：手上那件事因此怎样 */
  use?: string;
};

export const ways: Way[] = [
  {
    id: 'glaze',
    at: [1, 0],
    tone: '#c58e70',
    kind: '协作约定',
    name: '补货前，先对一遍釉色编号',
    why: '报错过一次釉色，80 只杯子重烧。',
    by: 'zhou',
    when: '去年 9 月',
    version: 3,
    used: 14,
    use: '供应链 Agent 已照约定对过釉色，2 箱要你看一眼。',
  },
  {
    id: 'send',
    at: [0, 2],
    tone: '#cbad67',
    kind: '硬约束',
    name: '对外发送前必过的三项',
    why: '有一次把旧报价发给了客户。',
    by: 'me',
    when: '去年 11 月',
    version: 5,
    used: 31,
    use: '给陶坊的到货确认写好了，收件人、数量、日期三项都过了。',
  },
  {
    id: 'quote',
    at: [1, 2],
    tone: '#c38c6f',
    kind: '插件',
    name: '企业单报价',
    why: '每次都要重算一遍毛利。',
    by: 'chen',
    when: '今年 3 月',
    version: 2,
    used: 9,
    use: '这批杯子的成本已经记进报价，不用再抄一遍。',
  },
  {
    id: 'review',
    at: [2, 2],
    tone: '#c38d70',
    kind: '技能',
    name: '差评归类',
    why: '一样的问题，三个人记了三种叫法。',
    by: 'su',
    when: '今年 5 月',
    version: 4,
    used: 22,
    use: '往年到货的差评里，磕碰最多，先看杯口。',
  },
  {
    id: 'packs',
    at: [3, 2],
    tone: '#8ba794',
    kind: '资料',
    name: '三年的包装定稿',
    why: '找一张旧图要问好几个人。',
    by: 'lin',
    when: '今年 1 月',
    version: 9,
    used: 17,
    use: '去年那款杯子的内托尺寸在这里，正好对得上。',
  },
  {
    id: 'price',
    at: [4, 2],
    tone: '#96a2ae',
    kind: '硬约束',
    name: '毛利不低于 35%',
    why: '去年有一款卖得最好，却没赚到钱。',
    by: 'me',
    when: '今年 2 月',
    version: 2,
    used: 12,
  },
  {
    id: 'day',
    at: [0, 1],
    tone: '#8faa96',
    kind: '协作约定',
    name: '答应过的日子，先兑现',
    why: '改过一次交期，客户没有再来。',
    by: 'me',
    when: '去年 6 月',
    version: 1,
    used: 8,
  },
  {
    id: 'photo',
    at: [1, 1],
    tone: '#90a997',
    kind: '协作约定',
    name: '打样照片在窗边拍',
    why: '灯下拍的蓝灰，印出来偏绿。',
    by: 'lin',
    when: '今年 4 月',
    version: 2,
    used: 11,
  },
  {
    id: 'reply',
    at: [2, 1],
    tone: '#8da594',
    kind: '技能',
    name: '回差评的口气',
    why: '套话回得越快，客人越生气。',
    by: 'su',
    when: '今年 5 月',
    version: 6,
    used: 26,
  },
  {
    id: 'sample',
    at: [3, 1],
    tone: '#c9ad66',
    kind: '协作约定',
    name: '寄样先问地址',
    why: '寄到旧地址，丢了四份。',
    by: 'chen',
    when: '今年 3 月',
    version: 1,
    used: 6,
  },
  {
    id: 'kiln',
    at: [4, 1],
    tone: '#98a4af',
    kind: '资料',
    name: '陶坊的开窑日',
    why: '每次都临时去问。',
    by: 'zhou',
    when: '今年 7 月',
    version: 7,
    used: 10,
  },
  {
    id: 'talk',
    at: [4, 0],
    tone: '#8ba594',
    kind: '协作约定',
    name: '周一不开会，写在这块板上',
    why: '开完会，还是没人记得定了什么。',
    by: 'chen',
    when: '今年 6 月',
    version: 1,
    used: 5,
  },
];

export const firstDay = {
  mark: '唐',
  name: '唐可',
  title: '唐可，第一天',
  role: '运营 · 刚加入项目',
  lead: '你用得上的，已经在这儿了。',
  job: '手上第一件事',
  task: '核对首批 500 只陶杯的到货',
  hidden: '没加入的 2 个项目，这里看不到',
  why: '变更原因',
  version: (n: number) => `第 ${n} 版`,
  library: '全队的做法',
} as const;

// ---------- 流程 ----------

export type StepId =
  | 'read'
  | 'member'
  | 'quote'
  | 'deposit'
  | 'plan'
  | 'address'
  | 'confirm'
  | 'write';
export type Step = {
  id: StepId;
  name: string;
  note: string;
  /** 人的 id，或者 Agent 的名字 */
  who: string;
  did: string;
  proof: string;
};

export const flow = {
  name: '企业定制单',
  made: '用插件创作台做的 · 已装进项目',
  by: 'chen' as PersonId,
  base: ['read', 'quote', 'plan', 'confirm', 'write'] as StepId[],
  steps: {
    read: {
      id: 'read',
      name: '订单系统',
      note: '现在只读',
      who: '数据 Agent',
      did: '读到一张新的企业单，200 盒',
      proof: '订单原件',
    },
    member: {
      id: 'member',
      name: '查老客价',
      note: '去年买过',
      who: '客服 Agent',
      did: '这位客户去年订过 80 盒，给老客价',
      proof: '去年的订单',
    },
    quote: {
      id: 'quote',
      name: '报价',
      note: '¥142 / 盒',
      who: '数据 Agent',
      did: '按成本 ¥58.4 和毛利线算出报价',
      proof: '7 份报价单',
    },
    deposit: {
      id: 'deposit',
      name: '收定金',
      note: '三成',
      who: 'su',
      did: '收到三成定金，再往下走',
      proof: '到账记录',
    },
    plan: {
      id: 'plan',
      name: '排产',
      note: '10/26 齐',
      who: '供应链 Agent',
      did: '问过陶坊，10/20 前能到',
      proof: '陶坊原话',
    },
    address: {
      id: 'address',
      name: '核对收货人',
      note: '苏禾',
      who: 'su',
      did: '核对 3 个收货地址',
      proof: '客户邮件',
    },
    confirm: {
      id: 'confirm',
      name: '主理人确认',
      note: '等我',
      who: 'me',
      did: '看过报价和交期，点头',
      proof: '待确认',
    },
    write: {
      id: 'write',
      name: '订单系统',
      note: '问过再写',
      who: '数据 Agent',
      did: '把结果写回订单系统',
      proof: '写入记录',
    },
  } as Record<StepId, Step>,
  /** 三句可以说给它的话：各在哪一步后面加一步 */
  asks: [
    { step: 'address', after: 'plan', say: '排产之后，先让苏禾核对收货人。' },
    { step: 'member', after: 'read', say: '报价之前，先查这位是不是老客。' },
    { step: 'deposit', after: 'quote', say: '报完价，收到三成定金再排产。' },
  ] as { step: StepId; after: StepId; say: string }[],
  added: (n: number) => `加上了，在第 ${n} 步。以后的企业单都这么走。`,
  idle: '你们平时怎么走这一单？说一句就行。',
  undo: '拿掉这一步',
  fresh: '刚加的一步',
  order: [
    ['客户要', '200 盒'],
    ['预算', '¥150 / 盒'],
    ['答应的日子', '10 月 28 日'],
    ['还差', '陶杯 200 只'],
  ],
  confirm: '确认并写回',
  written: '已模拟写回',
  past: '这一单的记录',
  log: [
    ['15:20', '数据 Agent', '读到一张新的企业单'],
    ['15:21', '数据 Agent', '算出报价 ¥142，附 7 份报价单'],
    ['15:24', '供应链 Agent', '问过陶坊，10/20 前能到'],
  ],
  say: (step: string) => `说了一句，流程里多了「${step}」`,
  /** 每盒的成本，加起来就是报价里的 ¥58.4 */
  sheet: '每盒成本',
  costs: [
    ['陶杯', 14.8, '报价单_陶坊.pdf'],
    ['挂耳 · 日晒', 16, '烘焙成本表.xlsx'],
    ['挂耳 · 水洗', 15, '烘焙成本表.xlsx'],
    ['礼盒和内托', 12.6, '报价单_印厂.pdf'],
  ] as [string, number, string][],
  boxes: 200,
  price: 142,
  sums: ['成本', '报价', '200 盒合计'],
} as const;

// ---------- 审批 ----------

export type Approver = 'me' | 'zhou';
export type Policy = 'me' | 'zhou' | 'both';

export const payment = {
  tab: '付陶坊的货款',
  amount: '¥2,960',
  detail: '付给陶坊 · 补 200 只陶杯，每只 ¥14.8',
  ask: '付款，谁来批',
  policies: [
    { id: 'me', name: '我' },
    { id: 'zhou', name: '周远' },
    { id: 'both', name: '两个人都同意' },
  ] as { id: Policy; name: string }[],
  before: [
    { who: '供应链 Agent', did: '拟好付款单', at: '16:02' },
    { who: '数据 Agent', did: '报价、合同、发票，三份对上了', at: '16:03' },
  ],
  wait: (name: string) => (name === '我' ? '等我确认' : `等${name}确认`),
  agreed: (name: string) => `${name}同意了`,
  /** 产品里的原话 */
  only: '付款要由指定的人审批',
  votes: (have: number, need: number) => `已收到 ${have} 票，需要 ${need} 票`,
  approve: '确认付款',
  refuse: '先不付',
  asZhou: '换周远来确认',
  final: '付出去收不回来',
  paid: '已模拟付款',
  returned: '没有付，退回给供应链 Agent',
  agent: '供应链 Agent',
  force: '让它直接付',
  forceTitle: '供应链 Agent 想直接付',
  blocked: '拦下了。它没有付款的权限。',
  logged: '已记下，没有打扰任何人',
  again: '再来一次',
  past: '记录',
  tried: '想直接付，被拦下',
  match: '三份对上了',
  papers: ['', '报价单', '合同', '发票'],
  rows: [
    ['收款方', '陶坊', '陶坊', '陶坊'],
    ['数量', '200 只', '200 只', '200 只'],
    ['单价', '¥14.8', '¥14.8', '¥14.8'],
    ['合计', '¥2,960', '¥2,960', '¥2,960'],
  ],
} as const;

// ---------- 工作台里的其他东西：资料、讨论、插件 ----------

/** 外壳（app/_site/work/story/shell.tsx，与 /work 同一份）里各个面板的示例内容 */
export const benchWorld: ShellWorld = {
  name: projects.gift.name,
  others: [projects.corp.name, projects.popup.name, projects.spring.name],
  plugins: [
    {
      id: 'docs',
      name: '文稿',
      icon: 'doc',
      hint: '写文档，可导出 Markdown / PDF',
      added: true,
    },
    {
      id: 'sheet',
      name: '表格',
      icon: 'table',
      hint: '成本、报价和库存放在一处',
      added: true,
    },
    {
      id: 'cal',
      name: '日历',
      icon: 'cal',
      hint: '到开售的每一天',
      added: true,
    },
    {
      id: 'quote',
      name: '企业单报价',
      icon: 'receipt',
      hint: '陈默做的，全队都在用',
      added: true,
    },
    {
      id: 'feed',
      name: '信息流',
      icon: 'bell',
      hint: '订阅的来源，按时间读',
      added: false,
    },
  ],
  docs: [
    { name: '详情页 · 第三屏', note: '林夏 · 写到一半' },
    { name: '预售页', note: '陈默 · 6 屏写完 4 屏' },
    { name: '给陶坊的到货确认', note: '周远 · 等看过再发' },
  ],
  sheet: [
    ['陶杯', '¥14.8', '380 g'],
    ['挂耳 · 日晒', '¥16.0', '60 g'],
    ['挂耳 · 水洗', '¥15.0', '60 g'],
    ['礼盒和内托', '¥12.6', '210 g'],
  ],
  calendar: [
    ['10/12 周一', '今天'],
    ['10/20 周二', '首批备货到仓'],
    ['10/24 周六', '开售'],
  ],
  materials: [
    {
      group: '报价单',
      items: ['报价单_陶坊.pdf', '报价单_印厂.pdf', '报价单_快递.xlsx'],
    },
    { group: '打样', items: ['打样_蓝灰_v2.jpg', '礼盒结构图.pdf'] },
  ],
  shelf: ['礼盒主视觉 v3.png', '老客名单.csv'],
  memory: ['毛利不低于 35%', '对外发送前必过的三项', '答应过的日子，先兑现'],
  settings: [
    ['模型', '自己选，随时能换'],
    ['工作权限', '改动前确认'],
    ['数据', '保存在本机'],
  ],
  talk: [
    { who: '周远', text: '印厂来消息，烫金要多等五天。' },
    { who: '林夏', text: '那就赶不上 24 号开售了。' },
    { who: '我', text: '改成压凹，今天就定。' },
  ],
  members: ['我', '林夏', '周远', '苏禾', '陈默'],
  matters: {
    turn: ['定价，建议 ¥128', '包装打样，三版选一版', '首批备多少盒'],
    now: ['详情页 · 林夏', '预售页 · 陈默', '三家快递比价 · 周远'],
    done: ['寄样名单，20 位都确认了'],
  },
  mentions: ['@林夏', '@供应链 Agent', '@报价单_陶坊.pdf'],
  reply:
    '收到。这里是界面示意：在真实的工作台里，我会接着往下办，办到要你定的地方再停下来问你。',
};
