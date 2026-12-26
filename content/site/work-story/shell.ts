// 工作台外壳的文字与示例内容（/work 各章共用的窗口）。
// 控件的叫法、位置和状态取自真实产品 molis-ai/molis-work 的 main（a59944258a，2026-12-25）：
// apps/workbench/src/immersive-shell.ts、assistant-dock.ts、work-line-parts.ts、side-panel.ts 与 resources/locales/zh.json。
// 示例内容沿用「秋季礼盒上市」这一个故事，全部是示例数据。
import { story } from './home-work.ts';

/** 真实产品里的叫法，一字不改 */
export const shellWords = {
  directory: '目录',
  previous: '上一步',
  next: '下一步',
  tabs: '打开的标签页',
  home: '项目主页',
  closeTab: '关闭标签',
  open: '打开',
  find: '找插件，或刚关掉的标签',
  layout: '布局',
  beside: '在旁边并排看',
  merge: '合并成一栏',
  you: '你和设置',
  project: '项目',
  plugins: '插件',
  settings: '设置',
  memory: '记忆',
  switchProject: '切换项目',
  personal: '个人空间',
  jotTitle: '记到个人空间',
  jotPlaceholder: '写一句，回车就存',
  jotHint: '只有你能看到，不用换过去。',
  findPlugin: '找插件',
  inUse: '在用的',
  besideHint: '按住 ⌥ 点，在旁边打开',
  openBeside: '在旁边打开',
  add: '添加',
  remove: '移除',
  allPlugins: '全部插件',
  makeOne: '自己做一个',
  noPlugins: '没有符合条件的插件',
  say: '发消息，@ 引用，/ 命令',
  send: '发送',
  addFile: '添加文件或图片…',
  idle: '没有在办的',
  running: (n: number) => '在办 ' + n + ' 件',
  yourTurn: (n: number) => '该你 ' + n + ' 件',
  lists: { turn: '该你的', now: '在办', next: '接下来', done: '办完' },
  assistant: '助理',
  minimize: '最小化',
  maximize: '最大化',
  restore: '还原',
  newWork: '开始一项新工作',
  allWork: '全部工作',
  besideTools: '在旁边打开',
  close: '关闭',
  members: '成员',
  note: '界面示意 · 示例数据',
};

export type SidePage = 'shelf' | 'idea' | 'things' | 'web' | 'pc' | 'talk';

/** 底栏右侧的工具，顺序与真实产品一致 */
export const sideTools: readonly { id: SidePage; name: string }[] = [
  { id: 'shelf', name: '置物架' },
  { id: 'idea', name: '灵光' },
  { id: 'things', name: '项目资料' },
  { id: 'web', name: '浏览器' },
  { id: 'pc', name: '电脑' },
  { id: 'talk', name: '讨论' },
];

export interface ShellPlugin {
  id: string;
  name: string;
  /** brand-icons 的 Glyph 名 */
  icon: string;
  hint: string;
  /** 一开始就在这个项目里 */
  added: boolean;
}

export const shellPlugins: readonly ShellPlugin[] = [
  { id: 'docs', name: '文稿', icon: 'doc', hint: '写文档，可导出 Markdown / PDF', added: true },
  { id: 'sheet', name: '表格', icon: 'table', hint: '成本、报价和库存放在一处', added: true },
  { id: 'cal', name: '日历', icon: 'cal', hint: '到开售的每一天', added: true },
  { id: 'todo', name: '待办', icon: 'check', hint: '要办的事，可以关联到目标', added: false },
  { id: 'feed', name: '信息流', icon: 'bell', hint: '订阅的来源，按时间读', added: false },
  { id: 'flow', name: '工作流', icon: 'route', hint: '一步一句话，点一次自己往下走', added: false },
];

/** 窗口里的示例内容。换一个故事就换一份：各面板、右侧的块和外壳自带的页面都从这里取 */
export interface ShellWorld {
  readonly name: string;
  readonly others: readonly string[];
  readonly plugins: readonly ShellPlugin[];
  readonly docs: readonly { readonly name: string; readonly note: string }[];
  readonly sheet: readonly (readonly [string, string, string])[];
  readonly calendar: readonly (readonly [string, string])[];
  readonly materials: readonly { readonly group: string; readonly items: readonly string[] }[];
  readonly shelf: readonly string[];
  readonly memory: readonly string[];
  readonly settings: readonly (readonly [string, string])[];
  readonly talk: readonly { readonly who: string; readonly text: string }[];
  readonly members: readonly string[];
  readonly matters: { readonly turn: readonly string[]; readonly now: readonly string[]; readonly done: readonly string[] };
  readonly mentions: readonly string[];
  readonly reply: string;
}

export const shellProject: ShellWorld = {
  name: story.project,
  plugins: shellPlugins,
  calendar: [
    [story.today, '今天'],
    ['10/20 周二', '首批备货到仓'],
    [story.launch, '开售'],
  ],
  others: ['春季快闪店'],
  docs: [
    { name: '详情页 · 第三屏', note: '昨天 18:40 · 写到一半' },
    { name: '礼盒文案 · 三种风味', note: '文案 Agent · 周五' },
    { name: '给陶坊的补货询价', note: '等你看过再发' },
  ],
  sheet: [
    ['挂耳 · 日晒', '¥16.0', '60 g'],
    ['挂耳 · 水洗', '¥15.0', '60 g'],
    ['咖啡豆 200 g', '¥38.0', '215 g'],
    ['陶杯', '¥22.0', '380 g'],
  ],
  materials: [
    { group: '报价单', items: ['报价单_滤杯厂.pdf', '报价单_陶坊.pdf', '报价单_印厂.pdf'] },
    { group: '表格', items: ['烘焙成本表.xlsx', '快递协议价.xlsx'] },
  ],
  shelf: ['礼盒主视觉 v3.png', '老客预约名单.csv'],
  memory: ['毛利线定在 35%，低于它先来问你', '对外的邮件一律等你看过再发', '开售日 ' + story.launch + ' 不动'],
  settings: [
    ['外观', 'Pure Studio · 浅色'],
    ['模型', '用你自己配置的模型服务'],
    ['工作权限', '改动前确认'],
    ['数据', '保存在本机'],
  ],
  talk: [
    { who: '周远', text: '印厂来消息，烫金版要多等五天。' },
    { who: '林夏', text: '那就赶不上 24 号开售了。' },
  ],
  members: ['我', '林夏', '周远', '苏禾', '陈默'],
  /** 状态圆点开的清单 */
  matters: {
    turn: ['定价：建议 ¥128，等你拿主意', '给陶坊的补货询价，等你看过再发'],
    now: ['详情页配图 · 设计 Agent', '预售页 · 文案 Agent'],
    done: ['成本表：7 份报价单已汇总'],
  },
  mentions: ['@林夏', '@数据 Agent', '@烘焙成本表.xlsx'],
  reply: '收到。这里是界面示意：在真实的工作台里，我会接着这件事往下办，办到要你定的地方再停下来问你。',
};
