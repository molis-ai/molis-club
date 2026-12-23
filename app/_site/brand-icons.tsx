// Molis AI 母品牌 Logo 与工作台图标体系统一入口。
// 后续品牌视觉套件（成套 Logo / 工作台定制图标）定稿后，仅替换此文件即可全站同步生效。
import {
  Bell,
  BookOpen,
  Box,
  CalendarDays,
  Check,
  Clock,
  Code2,
  Columns2,
  FileText,
  Flag,
  Folder,
  GitBranch,
  Globe,
  House,
  Image as ImageIcon,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  Mail,
  MessageSquare,
  Monitor,
  Presentation,
  Search,
  ShieldAlert,
  Sparkles,
  Table2,
  Tag,
  User,
} from 'lucide-react';
import type { SideToolId } from '../../content/site/home-work';

/** 顶栏与品牌识别位母品牌 Logo（后续直接换为新 SVG 或定稿图） */
export function BrandLogo({ size = 30 }: { size?: number }) {
  return (
    <img
      src="/site/molis-logo-clear-64.png"
      srcSet="/site/molis-logo-clear-64.png 2x, /site/molis-logo-clear-96.png 3x"
      width={size}
      height={size}
      alt=""
    />
  );
}

/** 工作台内部、引力核与 AI 身份位使用的单色品牌符号（单点可替换） */
export function BrandGlyph({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="2.8" fill="currentColor" opacity="0.78" />
    </svg>
  );
}

/** 置物架定制线框图标 */
export function ShelfGlyph({ size = 14.5 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 4v16M10 4v16M14 5l4 15M4 20h16" />
    </svg>
  );
}

/** 工作台右下六格核心工具图标映射 */
export function WorkbenchSideGlyph({ id, size = 14.5 }: { id: SideToolId; size?: number }) {
  switch (id) {
    case 'shelf':
      return <ShelfGlyph size={size} />;
    case 'idea':
      return <Lightbulb size={size} strokeWidth={1.65} />;
    case 'things':
      return <Folder size={size} strokeWidth={1.65} />;
    case 'web':
      return <Globe size={size} strokeWidth={1.65} />;
    case 'pc':
      return <Monitor size={size} strokeWidth={1.65} />;
    case 'talk':
      return <MessageSquare size={size} strokeWidth={1.65} />;
  }
}

/** 工作台插件与对象统一图标映射 */
export function WorkbenchPluginGlyph({ name, size = 15 }: { name: string; size?: number }) {
  switch (name) {
    case 'home':
      return <House size={size} strokeWidth={1.65} />;
    case 'doc':
      return <FileText size={size} strokeWidth={1.65} />;
    case 'table':
      return <Table2 size={size} strokeWidth={1.65} />;
    case 'slides':
      return <Presentation size={size} strokeWidth={1.65} />;
    case 'mail':
      return <Mail size={size} strokeWidth={1.65} />;
    case 'check':
      return <Check size={size} strokeWidth={1.8} />;
    case 'cal':
      return <CalendarDays size={size} strokeWidth={1.65} />;
    case 'code':
      return <Code2 size={size} strokeWidth={1.65} />;
    case 'spark':
      return <Sparkles size={size} strokeWidth={1.65} />;
    case 'flag':
      return <Flag size={size} strokeWidth={1.65} />;
    case 'shield':
      return <ShieldAlert size={size} strokeWidth={1.65} />;
    case 'search':
      return <Search size={size} strokeWidth={1.65} />;
    case 'todo':
      return <ListChecks size={size} strokeWidth={1.65} />;
    case 'tag':
      return <Tag size={size} strokeWidth={1.65} />;
    case 'img':
      return <ImageIcon size={size} strokeWidth={1.65} />;
    case 'split':
      return <Columns2 size={size} strokeWidth={1.65} />;
    case 'bulb':
      return <Lightbulb size={size} strokeWidth={1.65} />;
    case 'branch':
      return <GitBranch size={size} strokeWidth={1.65} />;
    case 'clock':
      return <Clock size={size} strokeWidth={1.65} />;
    case 'folder':
      return <Folder size={size} strokeWidth={1.65} />;
    case 'bell':
      return <Bell size={size} strokeWidth={1.65} />;
    case 'book':
      return <BookOpen size={size} strokeWidth={1.65} />;
    case 'grid':
      return <LayoutGrid size={size} strokeWidth={1.65} />;
    case 'user':
      return <User size={size} strokeWidth={1.65} />;
    default:
      return <Box size={size} strokeWidth={1.65} />;
  }
}
