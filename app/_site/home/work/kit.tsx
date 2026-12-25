import type { CSSProperties, ReactNode } from 'react';
import {
  homeChapters,
  homeWorkMeta,
  type ChapterId,
  type PersonId,
} from '../../../../content/site/home-work';
import { BrandGlyph, Glyph, type GlyphName } from '../../brand-icons';
import media from '../../media.json';
import './kit.css';

// 首页 Molis Work 段各章共用的部件。图标一律走 app/_site/brand-icons.tsx 的 <Glyph>。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** 人像：五位同事和个人助理 */
export function Avatar({ id, size = 22 }: { id: PersonId | 'assistant'; size?: number }) {
  const m = media[`home-avatar-${id}`];
  return (
    <img
      className="m-hw-av"
      src={m.srcset[0][0] as string}
      srcSet={m.srcset.map(([src, w]) => `${src} ${w}w`).join(', ')}
      sizes={`${size * 2}px`}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      decoding="async"
      style={{ width: size, height: size, backgroundColor: m.avg }}
    />
  );
}

/** AI 的身份标记：Agent 和个人助理在界面里都用它，不画脸 */
export function AgentMark({ size = 20 }: { size?: number }) {
  return (
    <span className="m-hw-agent" style={{ width: size, height: size }} aria-hidden="true">
      <BrandGlyph size={Math.round(size * 0.62)} />
    </span>
  );
}

/** 章首：小标加一句话，文字来自 content/site/home-work.ts */
export function ChapterHead({ id, as: Tag = 'h3' }: { id: ChapterId; as?: 'h2' | 'h3' }) {
  const chapter = homeChapters.find((c) => c.id === id);
  if (!chapter) return null;
  return (
    <header className="m-hw-head">
      <p className="m-hw-kicker">{chapter.name}</p>
      <Tag className="m-hw-line">{chapter.line}</Tag>
    </header>
  );
}

/** 「界面示意 · 示例数据」。每个演示画面下方放一处 */
export function DemoNote() {
  return <p className="m-hw-note">{homeWorkMeta.honestNote}</p>;
}

/**
 * 等比缩放舞台：children 按 width × height 的逻辑画布排版（默认 1280×760），整体随容器宽度缩放。
 * 手机（≤860px）不缩放，画布变成普通文档流，各章用媒体查询重排。
 * 缩放后指针坐标要用 getBoundingClientRect 换算。
 */
export function FitStage({
  children,
  width = 1280,
  height = 760,
  className = '',
}: {
  children: ReactNode;
  width?: number;
  height?: number;
  className?: string;
}) {
  const vars: Vars = { '--fw': width, '--fh': height };
  return (
    <div className={`m-hw-fit ${className}`} style={vars}>
      <div className="m-hw-canvas">{children}</div>
    </div>
  );
}

export interface WorkbenchTab {
  id: string;
  label: string;
  icon?: GlyphName;
}

/**
 * 工作台窗口外壳：顶栏页签、正文、底部输入条。铺满父元素（父元素要有定位和尺寸）。
 * 给了 onTab 的页签是真按钮；setDressing 里列的页签只是布景，不进键盘顺序。
 * 页签带 data-slot="tab-<id>"，输入条带 data-slot="composer"，出场动画用它们找落点。
 * 外层可以用 CSS 变量调外壳的显隐：--hw-win-a（外框底色与阴影）、--hw-chrome（顶栏与底栏）、--hw-body-a（正文白底）。
 */
export function Workbench({
  tabs,
  active,
  onTab,
  setDressing = [],
  children,
  label,
  prompt,
  className = '',
}: {
  tabs: readonly WorkbenchTab[];
  active: string;
  onTab?: (id: string) => void;
  setDressing?: readonly string[];
  children: ReactNode;
  label: string;
  /** 输入条里已经写着的一句话；不给就显示占位字 */
  prompt?: string;
  className?: string;
}) {
  return (
    <figure className={`m-hw-win ${className}`} aria-label={label}>
      <div className="m-hw-win-top">
        <span className="m-hw-win-lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="m-hw-win-panel" aria-hidden="true">
          <Glyph name="panel" size={14} />
        </span>
        <div className="m-hw-win-tabs">
          {tabs.map((tab) => {
            const on = tab.id === active;
            const inner = (
              <>
                {tab.icon && <Glyph name={tab.icon} size={13} />}
                {tab.label}
              </>
            );
            return onTab && !setDressing.includes(tab.id) ? (
              <button
                key={tab.id}
                type="button"
                className="m-hw-win-tab"
                data-on={on || undefined}
                data-slot={`tab-${tab.id}`}
                aria-pressed={on}
                onClick={() => onTab(tab.id)}
              >
                {inner}
              </button>
            ) : (
              <span
                key={tab.id}
                className="m-hw-win-tab"
                data-on={on || undefined}
                data-slot={`tab-${tab.id}`}
              >
                {inner}
              </span>
            );
          })}
        </div>
      </div>
      <div className="m-hw-win-body">{children}</div>
      <div className="m-hw-win-dock" aria-hidden="true">
        <span className="m-hw-win-round">
          <Glyph name="user" size={14} />
        </span>
        <span className="m-hw-win-round">
          <Glyph name="folder" size={14} />
        </span>
        <span className="m-hw-win-round">
          <Glyph name="grid" size={14} />
        </span>
        <div className="m-hw-win-composer" data-slot="composer">
          <AgentMark size={20} />
          <span data-filled={prompt ? '' : undefined}>{prompt ?? homeWorkMeta.inputPlaceholder}</span>
          <Glyph name="plus" size={14} />
        </div>
      </div>
    </figure>
  );
}

export { Glyph, type GlyphName };
