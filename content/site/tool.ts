// Molis Tool 页（4 幕精简版：首屏交互体验 + 范围自动演示 + 一件事自动接力 + 诚实收尾）。
// 信、花苗、价钱、人名都是虚构的。需要 AI 的动作用写好的结果，页面上标「示意」；
// 统计、合计、裁切预览在访客的浏览器里当场计算。

import { products } from './products';

export const toolHero = {
  name: products.tool.name,
  line: '光标在哪里，软件就在哪里。',
  go: '关注 Molis Tool 的进展',
  state: '还在开发，没有公开的安装包。',
  /** 首屏油画里的东西，编号和 public/site/tool/table-map.png 对应 */
  things: {
    1: '花和水罐',
    2: '茶杯',
    3: '几本书',
    4: '一封信',
    11: '眼镜',
  } as Record<number, string>,
  painting: '一幅油画：窗边的桌子上有花、茶杯、书和一封信，窗外是花园。',
  touch: '画里的东西',
};

export const toolMark = {
  sketch: '示意',
  local: '本机',
};

/** 贯穿前三幕的那封信：英文原文，和写好的译文 */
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

/** 信里那张清单的译文 */
export const listZh = letter.rows
  .map((row) => `${row.zh} ${row.pots} 盆，每盆 ${row.price} 元`)
  .join('；');

/** 写好的译文：单词、整句或整封信 */
export function translationOf(text: string): string | null {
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
  return all.find(([en]) => text.length > 5 && en!.includes(text))?.[1] ?? null;
}

/** 第二幕：范围阶梯（自动演完，也可轻点 5 级档位切换） */
export const toolReach = {
  title: '它认得出你指的是什么。',
  more: '从一个词到整张桌面，范围不同，动作跟着变。',
  rungs: ['1 个词', '1 句英文', '这一段', '整封邮件', '整张桌面'] as const,
  range: '切换范围',
  label:
    '界面示意：桌上开着一封英文信。取景框自动从一个词扩到一句、一段、整封信，最后框住整张桌面，每一级能做的事都不一样。',
};

/** 第三幕：一件事从读到回信（4 步自动接力，做完即收） */
export const toolErrand = {
  title: '一封信，从读到写好回信。',
  doneTitle: '从读信到写好回信，没有离开过这封信。',
  more: '上一步的结果就是下一步的材料，原来那封信一个字没动。',
  whole: '整封邮件',
  next: '接下来',
  replay: '再看一遍',
  steps: {
    table: { title: '提取文档表格', act: '提取文档表格' },
    sum: { title: '合计表格数值', act: '合计表格数值' },
    reply: { title: '起草英文回信', act: '起草英文回信' },
    put: { title: '放进回复', act: '放进回复' },
  },
  columns: ['花苗', '盆', '单价', '小计'],
  total: '合计',
  reply: (pots: number, sum: string) => [
    'Hi Nora,',
    `See you on Saturday at ten. I will bring all ${pots} pots, ${sum} in total.`,
    'I could use a hand carrying them.',
  ],
  replyTo: '回复 Nora',
  sent: '还没有发送',
  label:
    '界面示意：同一封英文信，依次自动提取表格、合计、起草英文回信并放进回复框。做完自动收起，原信未动。',
};

/** 第四幕：诚实事实铭牌与静谧收尾 */
export const toolEnd = {
  title: '停在哪，就在哪做完。',
  painting: '夜里，桌上的灯还亮着，窗外的花园暗下来了。',
  facts: [
    ['现在', '有 Mac 开发版本，还没有公开提供安装包'],
    ['方向', '围绕眼前的文字、文件与画面，探索更轻、更直接的随手完成方式'],
    ['仍在打磨', '跨应用触发、上下文理解与本机和 AI 能力的配合还在持续验证'],
    [
      '往后',
      '先单独做好，也计划成为 Molis Work 的基础能力。接哪些、什么时候接，还没有定',
    ],
  ] as const,
  note: '页面上的界面是设计稿，内容是虚构的。标「本机」的，当场在你的浏览器里算；标「示意」的，是写好的样子。',
};

/** 动作条与结果卡上的文字 */
export const toolBar = {
  region: '对这一块可以做的事（示意）',
  piece: '图片的一块',
  table: '表格 · 4 行 3 列',
  word: '1 个词',
  english: '1 句英文',
  close: '收起',
  original: '画',
  actions: {
    translate: '翻译',
    explain: '解释词句',
    tally: '统计文字',
    crop: '裁切',
    convert: '转换图片',
    table: '提取文档表格',
    sum: '合计表格数值',
    decide: '提取决定与待办',
    reply: '起草回复',
    put: '放进回复',
  },
  tally: ['字符', '非空白字符', '词', '行'],
} as const;
