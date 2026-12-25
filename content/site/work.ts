// Molis Work Desktop 产品页（/work）的文案与产品名词。
// 结构：开屏（四张工作台轮换）→ 破题（四重痛点）→ 看全局、接得上、留得住 → 每个人的工作台 → 敢交托 → 个人助理 → 收尾。
// 演示用的示例数据和判定在 work-break.ts（破题）、work-trust.ts（敢交托）、work-story/（礼盒故事）和 work-cases/（四张工作台）。画面里的名字、数字、时间都是示意。

/**
 * 工作台名词表：页面、演示和企业版共用同一套叫法（与首页工作台一致）。
 * 新写界面文字时从这里取词，不另起别名。
 */
export const workTerms = {
  /** Molis Work Desktop 的主窗口，也指人和 AI 共用的整个工作环境 */
  bench: '工作台',
  /** 一件事的全部：资料、进展、决定和成果 */
  project: '项目',
  home: '项目主页',
  /** 装进项目的工具，人能点，AI 也能调用 */
  plugin: '插件',
  builder: '插件创作台',
  assistant: '个人助理',
  /** 替你做事的 AI 角色，写成「对账 Agent」 */
  agent: 'Agent',
  /** 需要人拍板的事，只有这一个叫法，不写成审批、弹窗或提醒 */
  confirm: '待确认',
  /** 带进项目的原件 */
  sources: '资料',
  /** 一个数字或一句话指回的原文位置 */
  origin: '出处',
  /** 过程留痕，按时间排 */
  record: '记录',
  readonly: '只读',
  rollback: '回退点',
  /** 摸索出来、留给下次用的做法 */
  rule: '规矩',
  /** 底栏输入框的占位文字 */
  input: '发消息，@ 引用，/ 命令',
  /** 底栏左侧三个圆钮 */
  rings: ['你和设置', '项目', '插件'],
  /** 底栏右侧六格工具，键与 brand-icons 的 SideToolId 一致 */
  tools: {
    shelf: '置物架',
    idea: '灵光',
    things: '资料',
    web: '浏览器',
    pc: '电脑',
    talk: '讨论',
  },
  /** 所有演示窗口外的诚实标注 */
  note: '界面示意 · 示例数据',
} as const;

export const workHero = {
  name: 'Molis Work Desktop',
  stage: '开发中',
  /** 负责人 2026-10-30 改定的开场句 */
  title: '工作，不止于 AI 对话。',
  /** docs/studio-intro.md 原句 */
  what: '人和 AI 共用的沉浸式工作空间。',
  go: '报名内测',
  docs: '文档',
  source: '源码',
};

/**
 * 破题：四个彼此纠缠的真实痛点。每一条写清桌面上发生了什么、现有工具为什么没有从根上解决，
 * 以及 Molis Work 的回答（同时是下面四幕的入口）。不点名任何产品。
 */
export const workBreak = {
  title: '有了这么多能干的 AI，为什么还是这么忙？',
  pains: [
    {
      id: 'attention',
      name: '注意力被榨干',
      short: '注意力',
      line: '四个窗口同时冒红点和「是否允许」，进展要一个个去问。',
      cause: '每个工具各自抢注意力，没有「全局」这一层。',
      answer: '看全局',
      href: '#hw-arrival',
    },
    {
      id: 'context',
      name: '上下文散在各处',
      short: '上下文',
      line: '同一段背景讲了三遍，产出在下载夹，决定在群聊第 213 楼。',
      cause: '上下文跟着工具走，不跟着事情走。',
      answer: '接得上',
      href: '#hw-ripple',
    },
    {
      id: 'keep',
      name: '攒不住，接不上',
      short: '攒不住',
      line: '新会话一片空白，搭档接手先爬楼，你改过的地方 AI 不知道。',
      cause: '产出是聊天记录里的附件，不是大家共同操作的那份真内容。',
      answer: '留得住',
      href: '#hw-builder',
    },
    {
      id: 'trust',
      name: '不敢放手',
      short: '不敢放手',
      line: '「已完成」无从核对，权限按命令一条条问，花了多少事后才知道。',
      cause: '边界靠提示词叮嘱，不在环境里。',
      answer: '敢交托',
      href: '#wk-trust',
    },
  ],
  turn: 'Molis Work 不是换一个更好看的聊天框。它把这些收进同一个工作现场。',
} as const;

/** 「长出来的样子」一章：四张形态不同的工作台。第二句化用 docs/pitch/molis-work-pitch.html 的「半年后」 */
export const workCases = {
  name: '长出来的样子',
  line: '同一个安装包，半年后是四张不同的桌子。',
};

export const workEnd = {
  ask: '你想先拿哪件事来试？',
  hint: '比如：每个月底的对账',
  /** docs/studio-intro.md 原句 */
  belief: '判断归人，执行可以托付。',
  /** docs/pitch/molis-work-pitch.html 第 9 节原句 */
  hopes: [
    '做成的事，越来越多。',
    '做事的人，越来越从容。',
    '做过的事，都有积累。',
    '重要的事，自己做主。',
  ],
  release: 'Molis Work Desktop 开发中，插件创作处于预览阶段。',
  own: '工作数据保存在本机，使用 AI 时会调用你配置的模型服务。',
};
