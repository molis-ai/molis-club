// 首页 Molis Work 段的故事底稿。各章共用同一件事：四个人的咖啡工作室，十二天后上市一款秋季礼盒。
// 人物、日期、数字都从这里取，各章自己的数据在 content/site/home-<章>.ts。
// 画廊（gallery）用独立案例，不进这个故事。全部是示例数据。
// 本目录的文件会被 node --test 直接加载：只写可擦除的类型语法，互相引用时带 .ts 后缀。

export type ChapterId = 'arrival' | 'ripple' | 'builder' | 'gallery' | 'assistant';

export interface HomeChapter {
  readonly id: ChapterId;
  /** 章名，只做小标 */
  readonly name: string;
  /** 这一章的一句话 */
  readonly line: string;
  /** 这一章在产品里的阶段；和页面整体的「开发中」一样就不写 */
  readonly stage?: string;
}

export const homeWorkMeta = {
  heading: 'Molis Work',
  statement: '正在重新定义人和 AI 一起工作的方式。',
  subline: '人和 AI 共用的沉浸式工作空间。',
  honestNote: '界面示意 · 示例数据',
  moreLabel: '了解 Molis Work',
  inputPlaceholder: '发消息，@ 引用，/ 命令',
} as const;

/**
 * 章节顺序就是页面顺序。要加一章（例如 Molis Link）：在这里加一项，
 * 再到 app/_site/home/work/chapters.tsx 登记它的组件。
 */
export const homeChapters: readonly HomeChapter[] = [
  { id: 'arrival', name: '看全局', line: '一个适合做这件事的工作环境，围绕你逐渐形成。' },
  { id: 'ripple', name: '接得上', line: '在群里说一句，牵连到的每件事都开始往前走。', stage: '团队协作 · 开发中' },
  { id: 'builder', name: '留得住', line: '缺一个工具，就把它说出来。', stage: '插件创作 · 预览' },
  { id: 'gallery', name: '每个人的工作台', line: '每个人都可以拥有为自己量身定制的软件。' },
  { id: 'assistant', name: '个人助理', line: '你只顾得上一件事。其余的，它替你看着。', stage: '跨项目记忆 · 开发中' },
] as const;

export type PersonId = 'me' | 'lin' | 'zhou' | 'su' | 'chen';
export type AgentId = 'data' | 'design' | 'copy' | 'care';

export const people: Record<PersonId, { name: string; role: string }> = {
  me: { name: '我', role: '主理人' },
  lin: { name: '林夏', role: '设计' },
  zhou: { name: '周远', role: '供应链' },
  su: { name: '苏禾', role: '客服' },
  chen: { name: '陈默', role: '渠道' },
};

export const agents: Record<AgentId, { name: string }> = {
  data: { name: '数据 Agent' },
  design: { name: '设计 Agent' },
  copy: { name: '文案 Agent' },
  care: { name: '客服 Agent' },
};

export const assistantName = '个人助理';

/** 整页共用的事实。改任何一个数，先核对各章有没有引用。 */
export const story = {
  project: '秋季礼盒上市',
  intent: '秋天，出一款礼盒吧。',
  product: '挂耳咖啡 12 包（三种风味）加一只陶杯',
  today: '10/12 周一',
  launch: '10/24 周六',
  launchTime: '10:00',
  daysLeft: 12,
  /** 每盒成本，来自 7 份报价单 */
  unitCost: 58.4,
  quoteFiles: 7,
  platformFee: 0.06,
  shipping: 6,
  /** 拍摄、打样、开模的前期投入 */
  upfront: 9800,
  /** 我定过的毛利线 */
  marginLine: 0.35,
  suggestedPrice: 128,
  /** 预约了首批的老客 */
  reservations: 320,
  /** 中午印厂通知：烫金要多等几天。群里决定改压凹，开售日不动，牵连八处 */
  craftDelayDays: 5,
  rippleCount: 8,
  /** 下午来的企业定制单 */
  corp: { boxes: 200, budget: 150, promise: '10 月 28 日' },
} as const;

/** 工作台右下六格工具（app/_site/brand-icons.tsx 的图标映射用） */
export type SideToolId = 'shelf' | 'idea' | 'things' | 'web' | 'pc' | 'talk';

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** 把 value 在 [start, end] 区间内归一到 0–1 */
export function seg(value: number, start: number, end: number): number {
  return clamp((value - start) / (end - start));
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** 金额：¥1,234 或 ¥58.4 */
export function yuan(value: number, digits = 0): string {
  return (
    '¥' +
    value.toLocaleString('zh-CN', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  );
}
