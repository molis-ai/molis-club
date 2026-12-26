// Molis Tool 页（2026-12-25 按同系列的统一风格重做，方案见 specs/tool-rebuild/）。
// 动作名取自 molis-tool 的 plugins/*/capability.mjs；「裁切」「压缩」沿用统一原型的叫法。
// 信、花苗、价钱、人名都是虚构的。需要 AI 的动作用写好的结果，页面上标「示意」；
// 统计、合计、裁切、压缩、CSV 在访客的浏览器里真的算。

import { products } from './products';

export const toolHero = {
  name: products.tool.name,
  line: '光标在哪里，软件就在哪里。',
  go: '关注 Molis Tool 的进展',
  state: '还在开发，没有公开的安装包。',
  /** 画里的东西，编号和 public/site/tool/*-map.png 对应 */
  things: {
    1: '花和水罐',
    2: '茶杯',
    3: '几本书',
    4: '一封信',
    5: '一张明信片',
    6: '账本',
    7: '录音机',
    8: '花苗',
    9: '剪刀',
    10: '洒水壶',
    11: '眼镜',
    12: '平板',
    13: '台灯',
  } as Record<number, string>,
  painting: '一幅油画：窗边的桌子上有花、茶杯、书和一封信，窗外是花园。',
  touch: '画里的东西',
};

export const toolMark = {
  sketch: '示意',
  local: '本机',
};

/** 贯穿全页的那封信：英文原文，和写好的译文 */
export const letter = {
  app: '邮件',
  subject: ['Saturday swap: what to bring', '周六花苗交换会：带些什么'],
  from: 'Nora',
  time: '今天 09:12',
  hello: ['Hi Lin,', '林，你好：'],
  paragraphs: [
    [
      [
        'Could you bring the seedlings to the plant swap on Saturday at ten?',
        '周六十点的交换会，你能把花苗带来吗？',
      ],
      [
        'The south gate opens at nine, so there is time to unload.',
        '南门九点就开，来得及卸货。',
      ],
    ],
    [
      [
        'Here is what people asked for so far:',
        '到现在为止，大家想要的有这些：',
      ],
    ],
  ],
  rows: [
    { en: 'Tomato', zh: '番茄', pots: 12, price: 4.5 },
    { en: 'Basil', zh: '罗勒', pots: 8, price: 3 },
    { en: 'Mint', zh: '薄荷', pots: 6, price: 2.5 },
    { en: 'Strawberry', zh: '草莓', pots: 10, price: 5 },
  ],
  closing: [
    'Let me know the total, and whether you need a hand carrying them.',
    '告诉我一共多少钱，搬的时候要不要人搭把手。',
  ],
} as const;

/** 停在一个词上时的译文 */
export const words: Record<string, string> = {
  saturday: '周六',
  swap: '交换；交换会',
  what: '什么',
  to: '去；到',
  bring: '带来',
  hi: '你好',
  could: '能不能',
  you: '你',
  the: '这、那（特指）',
  seedlings: '花苗，幼苗',
  plant: '植物',
  on: '在……那天',
  at: '在',
  ten: '十点',
  south: '南面的',
  gate: '大门',
  opens: '打开',
  nine: '九点',
  so: '所以',
  there: '（表示有）',
  is: '是',
  time: '时间',
  unload: '卸货',
  here: '这里',
  people: '大家',
  asked: '要了；请求',
  for: '为了',
  far: '远；so far 到目前为止',
  tomato: '番茄',
  basil: '罗勒',
  mint: '薄荷',
  strawberry: '草莓',
  let: '让',
  me: '我',
  know: '知道',
  total: '总数',
  and: '和',
  whether: '是否',
  need: '需要',
  a: '一个',
  hand: '帮手；手',
  carrying: '搬运',
  them: '它们',
};

export const toolReach = {
  title: '它认得出你指的是什么。',
  more: '从一个词到整张桌面，一级一级往外扩。',
  /** 范围阶梯，从小到大 */
  rungs: ['1 个词', '1 句英文', '这一段', '整封邮件', '整张桌面'],
  /** 这一段里能摘出来的事 */
  found: [
    ['要做', '周六十点，把花苗带到交换会'],
    ['留意', '南门九点就开，来得及卸货'],
  ],
  range: '范围',
  wider: '扩大',
  tighter: '缩小',
  label:
    '界面示意：桌上开着一封英文信。取景框从一个词扩到一句、一段、整封信，最后框住整张桌面，每一级能做的事都不一样。',
};

export const toolErrand = {
  title: '一封信，从读到写好回信。',
  more: '上一步的结果就是下一步的材料，原来那封信一个字没动。',
  /** 做完以后，标题换成量出来的数 */
  walked: (px: number) => `从读信到写好回信，光标只走了 ${px} 像素。`,
  stayed: '从读信到写好回信，没有离开过这封信。',
  tapped: (times: number) => `从读信到写好回信，只点了 ${times} 下。`,
  whole: '整封邮件',
  next: '接下来',
  steps: {
    translate: { title: '翻译', act: '翻译' },
    table: { title: '提取文档表格', act: '提取文档表格' },
    sum: { title: '合计表格数值', act: '合计表格数值' },
    reply: { title: '起草回复', act: '起草回复' },
    english: { title: '翻译', act: '翻译成英文' },
    put: { title: '', act: '放进回复' },
  },
  columns: ['花苗', '盆', '单价', '小计'],
  total: '合计',
  csv: '存为 CSV',
  csvName: '花苗交换会.csv',
  copy: '复制',
  copied: '已复制',
  reply: (pots: number, sum: string) => ({
    zh: ['Nora，你好：', `周六十点我过来，${pots} 盆都带上，一共 ${sum} 元。`],
    en: [
      'Hi Nora,',
      `See you on Saturday at ten. I will bring all ${pots} pots, ${sum} in total.`,
    ],
  }),
  /** 回信里留给人定的那一句 */
  hands: [
    {
      zh: '搬的时候，想请一个人搭把手。',
      en: 'I could use a hand carrying them.',
    },
    {
      zh: '搬得动，不用人帮忙。',
      en: 'I can carry them myself, no help needed.',
    },
  ],
  pick: '换一句',
  replyTo: '回复 Nora',
  sent: '还没有发送',
  label:
    '界面示意：同一封英文信，依次翻译、提取表格、合计、起草回复、译成英文，最后放进回复框。每一步的结果都留着，可以点回去。',
};

/** 第四幕：同一张桌子上的五样东西 */
export const toolDesk = {
  title: '换一样东西，换一组动作。',
  more: '信、账本、明信片、录音和网页，都摊在同一张桌子上。',
  painting:
    '俯看同一张桌子：信、账本、明信片、录音机和开着网页的平板，摊在晨光里。',
};

/** 停在这几样东西上，读到的是里面的内容 */
export const toolGoods = {
  4: { kind: '文字', name: '一封信' },
  5: { kind: '图片', name: '明信片' },
  6: { kind: '表格', name: '账本' },
  7: { kind: '录音', name: '窗外' },
  12: { kind: '网页', name: '剩余名额' },
} as const;

export const goods = {
  decide: {
    lines: [
      ['定了', '周六十点交换会，南门九点开'],
      ['要做', '带四样花苗，一共 36 盆'],
      ['要回', '一共多少钱，要不要人帮忙搬'],
    ],
    note: '原信没有写的，不替你补。',
  },
  crop: {
    drag: '四个角都能拖',
    corners: ['左上角', '右上角', '左下角', '右下角'],
    pixels: '像素',
  },
  compress: { quality: '画质' },
  ledger: {
    head: ['月份', '花掉', '收回'],
    rows: [
      ['四月', 86, 40],
      ['五月', 52.5, 138],
      ['六月', 31, 164.5],
      ['七月', 18, 96],
      ['八月', 24, 72],
    ] as [string, number, number][],
    picked: (cells: number) => `选中 ${cells} 格`,
    sum: '合计',
    average: '平均',
    chart: '每月收回（元）',
    label: '账本。拖过几格，就算那几格；方向键移动，按住 Shift 扩选。',
  },
  clip: {
    play: '播放',
    stop: '停下',
    from: '起点',
    to: '终点',
    seconds: '秒',
    label: '波形',
  },
  watch: {
    site: 'plant-swap.example',
    now: '剩余名额',
    count: 12,
    when: ['剩余名额少于', '时提醒我'],
    every: '每 30 分钟看一次，只读这一块。',
    fewer: '减一个',
    more: '加一个',
    start: '开始关注',
    on: '关注中',
    pause: '暂停',
  },
} as const;

/** 第五幕：收起来，回头再接 */
export const toolResume = {
  title: '先收起来，有事它叫你。',
  more: '刚才做过的，也都在菜单栏里留着。',
  painting: '窗边的几盆花苗，旁边是录音机和洒水壶。',
  bar: {
    app: '备忘录',
    browser: '浏览器',
    menus: ['文件', '编辑', '格式', '显示'],
    /** 每看一次，过去半小时 */
    clocks: ['10:54', '11:24', '11:54', '12:24', '12:54', '13:24', '13:54'],
    day: '周四',
    open: '打开接续',
    close: '收起接续',
  },
  note: {
    title: '周六带去',
    label: '便签，可以接着写',
    text: '番茄 12 盆，罗勒 8 盆，\n薄荷 6 盆，草莓 10 盆。\n纸箱要三个，',
  },
  /** 被看着的那个网页 */
  page: {
    title: '周六花苗交换会 · 报名',
    line: '南门进。九点布置，十点开始换。',
    count: '剩余名额',
  },
  asked: (below: number) => `少于 ${below} 位时提醒我`,
  panel: {
    title: '接续',
    recent: '刚才',
    go: '回到网页',
    later: '稍后',
    back: '回到那里',
  },
  /** 余位一格一格往下掉 */
  counts: [12, 9, 7, 5, 3, 1, 0] as number[],
  now: (n: number) => `剩余名额 ${n}`,
  hit: (n: number) => `只剩 ${n} 位了`,
  why: (below: number, was: number) =>
    `你说过，少于 ${below} 位就叫你。原来有 ${was} 位`,
} as const;

/** 第六幕：装上「计算与换算」，三个软件里一起多出来。动作名取自能力包 */
export const toolPlug = {
  title: '开关一开，邮件、网页、便签都会算。',
  more: '伦敦的时间、英寸、算式，当场换算好。关掉就一起收走。',
  painting: '傍晚的同一张桌子，桌上有一盏台灯。',
  name: '计算与换算',
  mail: {
    app: '邮件',
    from: 'Nora',
    before: 'Quick call on ',
    sum: 'Thu 20 May, 14:00 London time',
    after: '?',
    act: '换算时区',
  },
  web: {
    app: 'crate-shop.example',
    title: 'Wooden crate',
    before: 'Inside width ',
    sum: '18 in',
    act: '换算单位',
  },
  note: {
    app: '便签',
    before: '一共 ',
    sum: '12 × 4.5 + 8 × 3 + 6 × 2.5 + 10 × 5',
    after: ' 元',
    act: '计算算式',
  },
  /** 没装的时候，那里本来就有的 */
  had: { bar: '翻译', menu: ['拷贝', '查询'] },
  beijing: (time: string) => `北京时间 5 月 20 日 周四 ${time}`,
} as const;

/** 信里那张清单的译文 */
export const listZh = letter.rows
  .map((row) => `${row.zh} ${row.pots} 盆，每盆 ${row.price} 元`)
  .join('；');

/** 写好的译文：整句、整封，和页面自己的标题 */
export function translationOf(text: string): string | null {
  const own = ownWords[text];
  if (own) return own;
  if (/^[a-z]+$/i.test(text)) return words[text.toLowerCase()] ?? null;
  const all = [
    [...letter.subject],
    [...letter.hello],
    ...letter.paragraphs.flatMap((lines) => lines.map((line) => [...line])),
    [letter.rows.at(-1)!.en, `${listZh}。`],
    [...letter.closing],
  ];
  const said = all.filter(([en]) => text.includes(en!));
  if (said.length) return said.map(([, zh]) => zh).join('');
  // 只选了半句，就译它所在的那一句
  return all.find(([en]) => text.length > 5 && en!.includes(text))?.[1] ?? null;
}

export const toolEnd = {
  title: '停在哪，就在哪做完。',
  painting: '夜里，桌上的灯还亮着，窗外的花园暗下来了。',
  facts: [
    ['现在', '有 Mac 开发版本，还没有公开提供安装包'],
    ['开发版里能用的', '文字、文件、PDF、表格，都在本机处理'],
    ['还在试的', '跨应用使用，接上真实的 AI 和系统服务'],
    [
      '往后',
      '先单独做好，也计划成为 Molis Work 的基础能力。接哪些、什么时候接，还没有定',
    ],
  ],
  note: '页面上的界面是设计稿，内容是虚构的。标「本机」的，当场在你的浏览器里算；标「示意」的，是写好的样子。',
};

/** 动作条、卡片上的字 */
export const toolBar = {
  region: '对这一块可以做的事（示意）',
  piece: '图片的一块',
  table: '表格 · 4 行 3 列',
  word: '1 个词',
  picked: '选中',
  english: '1 句英文',
  sentence: (n: number) => `1 句 · ${n} 字`,
  chars: (n: number) => `${n} 字`,
  close: '收起',
  back: '看上一份',
  forward: '看下一份',
  save: '存储…',
  copy: '复制',
  copied: '已复制',
  copyFailed: '没能复制',
  put: '放回原处',
  undo: '撤销',
  original: '画',
  actions: {
    translate: '翻译',
    tally: '统计文字',
    tidy: '整理空白',
    crop: '裁切',
    compress: '压缩',
    convert: '转换图片',
    explain: '解释词句',
    table: '提取文档表格',
    sum: '合计表格数值',
    csv: '生成 CSV 副本',
    decide: '提取决定与待办',
    chart: '绘制图表',
    clip: '截取音频片段',
    watch: '关注这块',
    calc: '计算算式',
    reply: '起草回复',
  },
  tally: ['字符', '非空白字符', '词', '行'],
};

/** 页面自己的标题，也能翻译、能放回原处 */
export const ownWords: Record<string, string> = {
  [toolHero.line]: 'Where the cursor is, the software is.',
  [toolReach.title]: 'It knows what you are pointing at.',
  [toolReach.more]: 'From one word to the whole desk, one step at a time.',
  [toolErrand.title]: 'One letter, from reading to reply.',
  [toolDesk.title]: 'Another thing, another set of actions.',
  [toolResume.title]: 'Put it away. It calls you when it matters.',
  [toolPlug.title]: 'One switch, and mail, web and notes can all do the math.',
  [toolEnd.title]: 'Where you stop is where it gets done.',
};
