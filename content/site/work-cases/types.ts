// /work「长出来的样子」一章四个案例的公共类型。四幕各演一个案例，每个案例一份自己的文件：
// quarterly.ts（专注 · 品牌季刊）、popup.ts（协作 · 快闪展）、shop.ts（生长 · 小店经营系统）、cashflow.ts（托付 · 现金流推演）。
// 本目录的文件会被 node --test 直接加载：只写可擦除的类型语法，互相引用时带 .ts 后缀。

export type CaseId = 'quarterly' | 'popup' | 'shop' | 'cashflow';

/** 一幕里的一拍：既是这一幕的说明，也是切换演示的入口 */
export interface CaseCue {
  readonly id: string;
  readonly label: string;
  readonly line: string;
  /** 这一拍在产品里的阶段；和整页的阶段（开发中）相同就不标 */
  readonly stage?: '预览' | '开发中';
}

export interface CaseMeta {
  readonly id: CaseId;
  /** 幕名：专注、协作、生长、托付 */
  readonly label: string;
  /** 这一幕的一句话 */
  readonly title: string;
  /** 案例与形态，例如「一本品牌季刊 · 多媒介出版台」 */
  readonly scene: string;
  /** 整幕的阶段标注；团队协作标「开发中」 */
  readonly stage?: '预览' | '开发中';
  /** 这一幕在页面上的底色，见 app/_site/work/cases/cases.css */
  readonly tone: 'linen' | 'moon' | 'wheat' | 'mist';
  readonly cues: readonly CaseCue[];
  /** 背后依托的真实产品机制，用产品里的叫法 */
  readonly mechanisms: readonly string[];
  /** 开屏主舞台上这张工作台的页签；icon 是 brand-icons 的 Glyph 名 */
  readonly tab: { readonly label: string; readonly icon: string };
  /** 窗口的无障碍名称 */
  readonly windowLabel: string;
}

export const casesNote = '界面示意 · 示例数据';
