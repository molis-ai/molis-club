// Molis Work 产品页（/work）的文案与产品名词。
// 结构：开屏（周五到周一总览）→ 改一个数（交互 #1）→ 往下问一句 → 缺一件工具（含 CLI 扩展）→ 敢交托（交互 #2）→ 收尾。
// 故事与各屏标题在 work-season.ts，敢交托在 work-trust.ts。画面里的名字、数字、时间都是示意。

/**
 * 工作台名词表：页面、演示和企业版共用同一套叫法（与首页工作台一致）。
 * 新写界面文字时从这里取词，不另起别名。
 */
export const workTerms = {
  /** Molis Work 的主窗口，也指人和 AI 共用的整个工作环境 */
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
  name: 'Molis Work',
  stage: '开发中',
  /** 负责人 2026-10-30 改定的开场句 */
  title: '工作，不止于 AI 对话。',
  /** docs/studio-intro.md 原句 */
  what: '人和 AI 共用的沉浸式工作空间。',
  go: '报名内测',
  source: '源码',
};
