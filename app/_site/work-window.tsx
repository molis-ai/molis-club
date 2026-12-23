import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Box,
  CalendarDays,
  Columns2,
  Files,
  House,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  PanelLeft,
  Plus,
  SquareStack,
} from 'lucide-react';
import './work-window.css';

type WorkWindowProps = {
  title: string;
  tab: string;
  prompt: string;
  className?: string;
  attention?: boolean;
  onAction?: () => void;
  actionLabel?: string;
  children: ReactNode;
};

/** 两处演示使用同一套 Workbench Frame。页签与工具为场景布景，只有真能推进演示的动作进入键盘顺序。 */
export function WorkWindow({
  title,
  tab,
  prompt,
  className = '',
  attention,
  onAction,
  actionLabel,
  children,
}: WorkWindowProps) {
  const input = (
    <>
      <span className="m-ww-dot" aria-hidden="true" />
      <span className="m-ww-value">{prompt}</span>
      <span className="m-ww-send" aria-hidden="true">
        <ArrowUp />
      </span>
    </>
  );
  return (
    <div
      className={`m-work-window ${className}`}
      data-attention={attention || undefined}
    >
      <div className="m-ww-top">
        <span className="m-ww-lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="m-ww-history" aria-hidden="true">
          <PanelLeft />
          <ArrowLeft />
          <ArrowRight />
        </span>
        <span className="m-ww-project">
          <House aria-hidden="true" />
          <span>{title}</span>
        </span>
        <span className="m-ww-tab">
          <SquareStack aria-hidden="true" />
          <span>{tab}</span>
        </span>
        <Plus className="m-ww-plus" aria-hidden="true" />
        <span className="m-ww-caption">界面示意</span>
        <Columns2 aria-hidden="true" />
      </div>
      <div className="m-work-sheet">{children}</div>
      <div className="m-ww-bar">
        <span className="m-ww-circles" aria-hidden="true">
          <span>M</span>
          <span>
            <Box />
          </span>
          <span>
            <LayoutGrid />
          </span>
        </span>
        {onAction ? (
          <button
            className="m-ww-input"
            type="button"
            onClick={onAction}
            aria-label={actionLabel ?? prompt}
          >
            {input}
          </button>
        ) : (
          <div className="m-ww-input">{input}</div>
        )}
        <span className="m-ww-tools" aria-hidden="true">
          <Files />
          <BookOpen />
          <CalendarDays />
          <Lightbulb />
          <MessageSquare />
        </span>
      </div>
    </div>
  );
}
