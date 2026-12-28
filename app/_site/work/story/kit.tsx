import type { CSSProperties, ReactNode } from 'react';
import type { PersonId } from '../../../../content/site/work-story/people';
import { BrandGlyph, Glyph, type GlyphName } from '../../brand-icons';
import media from '../../media.json';
import './kit.css';

// /work 各屏的窗口共用的部件。图标一律走 app/_site/brand-icons.tsx 的 <Glyph>。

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

/**
 * 窗口里并排的几块，手机上一次只看一块。根元素写 data-part={at}，每块写 data-p="序号"（一块属于几段就写几个，空格隔开）。
 * 显示和隐藏在 kit.css 里按断点做：桌面上这排分段钮不画，几块照常并排。
 */
export function PartTabs({
  names,
  at,
  onPick,
}: {
  names: readonly string[];
  at: number;
  onPick: (at: number) => void;
}) {
  return (
    <fieldset className="m-ws-parts" aria-label="这扇窗口里的几段">
      {names.map((name, i) => (
        <button key={name} type="button" aria-pressed={i === at} onClick={() => onPick(i)}>
          {name}
        </button>
      ))}
    </fieldset>
  );
}

// 工作台窗口外壳在 shell.tsx（要记住面板开合，是客户端组件），这里转出给各章用。
export { Workbench, type WorkbenchTab } from './shell';

export { Glyph, type GlyphName };
