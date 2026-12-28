// Molis Work Desktop 产品页（/work）的文案与产品名词。
// 结构：开屏（从周五到周一）→ 破题 → 改一个数 → 往下问一句 → 说一句就有 → 敢交托 → 个人助理 → 收尾。
// 故事和各屏标题在 work-season.ts，破题、敢交托、个人助理各有一份 work-<名>.ts，四张工作台在 work-cases/。画面里的名字、数字、时间都是示意。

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
  source: '源码',
};

/** 破题：四重痛点。每一条在旧桌面上各占三件事，收进工作台后各落到一个真实控件上 */
export const workBreak = {
  pains: [
    { id: 'attention', name: '注意力被榨干', short: '注意力', cause: '每个工具各自抢注意力，没有「全局」这一层。' },
    { id: 'context', name: '上下文散在各处', short: '上下文', cause: '上下文跟着工具走，不跟着事情走。' },
    { id: 'keep', name: '攒不住，接不上', short: '攒不住', cause: '产出是聊天记录里的附件，不是大家共同操作的那份真内容。' },
    { id: 'trust', name: '不敢放手', short: '不敢放手', cause: '边界靠提示词叮嘱，不在环境里。' },
  ],
} as const;
