// Molis AI 母品牌 Logo 与工作台图标体系统一入口。
// 后续品牌视觉套件（成套 Logo / 工作台定制图标）定稿后，仅替换此文件即可全站同步生效。
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Bell,
  BookOpen,
  Box,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  Clock,
  Code2,
  Coins,
  Columns2,
  Copy,
  Disc3,
  Ellipsis,
  Eye,
  File,
  FileText,
  Flag,
  Flower2,
  Folder,
  Gift,
  GitBranch,
  Globe,
  GripVertical,
  Heart,
  Hourglass,
  House,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutGrid,
  Leaf,
  Lightbulb,
  Link as LinkIcon,
  ListChecks,
  Lock,
  type LucideIcon,
  Mail,
  MapPin,
  MessageSquare,
  Mic,
  Minus,
  Monitor,
  Moon,
  Music,
  Package,
  Palette,
  PanelLeft,
  Paperclip,
  Pause,
  Pencil,
  Percent,
  Play,
  Plus,
  Presentation,
  Quote,
  Receipt,
  RotateCcw,
  Route,
  Scale,
  ScrollText,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Soup,
  Sparkles,
  Stamp,
  Star,
  Sun,
  Sunset,
  Table2,
  Tag,
  TriangleAlert,
  Truck,
  Undo2,
  User,
  Users,
  Utensils,
  WandSparkles,
  Waves,
  Wine,
  X,
  ClipboardCheck,
  Trash2,
  Maximize2,
  Minimize2,
  Activity,
  Settings,
  Brain,
  Store,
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

/**
 * 首页工作台里所有界面图标的统一入口：<Glyph name="chat" />。
 * 各章不直接引 lucide-react，换装时只改这张表。物料、花、座位这类插画不算图标，各章自己画。
 */
const GLYPHS = {
  columns: Columns2,
  clipboard: ClipboardCheck,
  trash: Trash2,
  maximize: Maximize2,
  minimize: Minimize2,
  activity: Activity,
  settings: Settings,
  brain: Brain,
  store: Store,
  home: House,
  chat: MessageSquare,
  send: Send,
  tag: Tag,
  layers: Layers,
  package: Package,
  boxes: Boxes,
  gift: Gift,
  wand: WandSparkles,
  spark: Sparkles,
  'arrow-right': ArrowRight,
  'arrow-left': ArrowLeft,
  'arrow-up': ArrowUp,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  check: Check,
  plus: Plus,
  minus: Minus,
  x: X,
  replay: RotateCcw,
  undo: Undo2,
  doc: FileText,
  file: File,
  table: Table2,
  cal: CalendarDays,
  clock: Clock,
  hourglass: Hourglass,
  truck: Truck,
  scale: Scale,
  percent: Percent,
  coins: Coins,
  receipt: Receipt,
  alert: TriangleAlert,
  lock: Lock,
  shield: ShieldCheck,
  badge: BadgeCheck,
  eye: Eye,
  pencil: Pencil,
  copy: Copy,
  link: LinkIcon,
  clip: Paperclip,
  user: User,
  users: Users,
  grid: LayoutGrid,
  folder: Folder,
  panel: PanelLeft,
  mic: Mic,
  search: Search,
  bell: Bell,
  mail: Mail,
  moon: Moon,
  sun: Sun,
  sunset: Sunset,
  waves: Waves,
  pin: MapPin,
  route: Route,
  music: Music,
  disc: Disc3,
  play: Play,
  pause: Pause,
  sliders: SlidersHorizontal,
  flower: Flower2,
  leaf: Leaf,
  seat: Armchair,
  utensils: Utensils,
  soup: Soup,
  wine: Wine,
  scroll: ScrollText,
  stamp: Stamp,
  quote: Quote,
  images: Images,
  palette: Palette,
  slides: Presentation,
  globe: Globe,
  monitor: Monitor,
  bulb: Lightbulb,
  book: BookOpen,
  star: Star,
  heart: Heart,
  grip: GripVertical,
  more: Ellipsis,
  pending: CircleDashed,
  box: Box,
} satisfies Record<string, LucideIcon>;

export type GlyphName = keyof typeof GLYPHS;

export function Glyph({
  name,
  size = 15,
  strokeWidth = 1.65,
  className,
}: {
  name: GlyphName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const Icon = GLYPHS[name];
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
