import {
  ArrowUp,
  ChevronUp,
  ListChecks,
  MessageSquarePlus,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { readPaintings } from '../../../content/site/molis-read';

export type PaintingKey = keyof typeof readPaintings;

/** 真实油画底景：上一版 Molis Work 的四时辰山间红顶书房油画，与「花园与陶器」陶土红天生呼应 */
export function StudioPainting({
  name,
  eager = false,
}: {
  name: PaintingKey;
  eager?: boolean;
}) {
  const { src, alt } = readPaintings[name];
  return (
    <img
      className="rd-painting"
      src={src}
      alt={alt}
      width={1920}
      height={960}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      draggable={false}
    />
  );
}

/** 真实 macOS 窗口红黄绿三点（低饱和柔和处理，融进暖陶纸顶栏） */
export function WindowDots() {
  return (
    <span className="rd-dots" aria-hidden="true">
      <i data-dot="close" />
      <i data-dot="min" />
      <i data-dot="zoom" />
    </span>
  );
}

/** 直接复用 Molis Read 源码 src/AssistantDock.tsx 里的双眸翻开书 SVG */
export function AssistantIcon() {
  return (
    <span className="rd-assist-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        stroke="currentColor"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3.5 5.5Q7.8 4 12 7q4.2-3 8.5-1.5v12q-4.3-1.4-8.5 1.6-4.2-3-8.5-1.6z" />
        <path d="M8.6 9.8v2.4m6.8-2.4v2.4" strokeWidth="2" />
      </svg>
    </span>
  );
}

/** 左下角低存在感圆形 Corner 入口（个人 / 查找 / 设置，对应 read-040-assistant-actions.png） */
export function CornerBar() {
  return (
    <div className="rd-corner" aria-hidden="true">
      <span>
        <User size={13} strokeWidth={1.7} />
      </span>
      <span>
        <Search size={13} strokeWidth={1.7} />
      </span>
      <span>
        <Settings size={13} strokeWidth={1.7} />
      </span>
    </div>
  );
}

/** 底部居中悬浮的真实 AssistantDock 胶囊（#fffaf3，暖阴影，双眸翻开书图标） */
export function FloatingDock({
  placeholder,
  variant = 'reading',
}: {
  placeholder: string;
  variant?: 'reading' | 'canvas';
}) {
  return (
    <div className="rd-dock-shell" aria-hidden="true">
      <div className="rd-dock-pill">
        <AssistantIcon />
        <span className="rd-dock-text">{placeholder}</span>
        {variant === 'canvas' ? (
          <span className="rd-dock-btn">
            <MessageSquarePlus size={13} strokeWidth={1.7} />
            <span>新对话</span>
          </span>
        ) : (
          <>
            <span className="rd-dock-btn">
              <ListChecks size={13} strokeWidth={1.7} />
              <span>任务</span>
            </span>
            <span className="rd-dock-btn is-icon">
              <ChevronUp size={13} strokeWidth={1.8} />
            </span>
          </>
        )}
        <span className="rd-dock-send">
          <ArrowUp size={14} strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}
