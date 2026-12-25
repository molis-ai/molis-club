import type { CSSProperties, ReactNode } from 'react';
import {
  homeChapters,
  homeWorkMeta,
  type ChapterId,
  type PersonId,
} from '../../../../content/site/work-story/home-work';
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
      className="m-ws-av"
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
    <span className="m-ws-agent" style={{ width: size, height: size }} aria-hidden="true">
      <BrandGlyph size={Math.round(size * 0.62)} />
    </span>
  );
}

/** 章首：小标加一句话，文字来自 content/site/work-story/home-work.ts */
export function ChapterHead({ id, as: Tag = 'h3' }: { id: ChapterId; as?: 'h2' | 'h3' }) {
  const chapter = homeChapters.find((c) => c.id === id);
  if (!chapter) return null;
  return (
    <header className="m-ws-head">
      <p className="m-ws-kicker">
        {chapter.name}
        {chapter.stage && <span className="m-ws-stage">{chapter.stage}</span>}
      </p>
      <Tag className="m-ws-line">{chapter.line}</Tag>
    </header>
  );
}

/** 「界面示意 · 示例数据」。每个演示画面下方放一处 */
export function DemoNote() {
  return <p className="m-ws-note">{homeWorkMeta.honestNote}</p>;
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
    <div className={`m-ws-fit ${className}`} style={vars}>
      <div className="m-ws-canvas">{children}</div>
    </div>
  );
}

// 工作台窗口外壳在 shell.tsx（要记住面板开合，是客户端组件），这里转出给各章用。
export { Workbench, type WorkbenchTab } from './shell';

export { Glyph, type GlyphName };
