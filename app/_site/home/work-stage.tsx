'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  Archive,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Bell,
  BookOpen,
  Box,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  ClipboardCheck,
  Clock,
  Columns2,
  Copy,
  ExternalLink,
  FileText,
  Flag,
  Folder,
  GitBranch,
  Globe,
  House,
  LayoutGrid,
  Link2,
  List,
  ListChecks,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  Mic,
  MoreHorizontal,
  PanelLeft,
  Paperclip,
  Pause,
  PenLine,
  Play,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Smile,
  Sparkles,
  SquareTerminal,
  Table2,
  Undo2,
  Upload,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ASSISTANT_BEATS,
  ASSISTANT_IN,
  ASSISTANT_INTERLUDE,
  COSMOS_IN,
  COSMOS_OUT,
  ORBIT_RINGS,
  agents,
  assistantCase,
  assistantInterlude,
  builderCase,
  chapterIndexForProgress,
  chapterLocal,
  clamp,
  cosmosLanes,
  easeInOutCubic,
  easeOutCubic,
  fragments,
  homeChapters,
  homeExplorer,
  homeProject,
  homeWorkMeta,
  imCase,
  lerp,
  mobileWallCards,
  people,
  seg,
  typedSlice,
  type AgentId,
  type CosmosCard,
  type DecisionId,
  type DockPopupId,
  type HomePluginViewId,
  type PersonId,
  type SideToolId,
} from '../../../content/site/home-work';
import media from '../media.json';
import {
  BrandGlyph,
  WorkbenchPluginGlyph,
  WorkbenchSideGlyph,
} from '../brand-icons';
import { productHref } from '../routes';
import { LaunchDial } from './launch-dial';
import { ExpandedPluginWorkspace } from './plugin-expanded';
import { PluginVisual, skinOf } from './plugin-wall';

const WIN_W = 1380;
const WIN_H = 820;
const MOBILE_QUERY = '(max-width: 860px)';
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type OwnerId = PersonId | AgentId;
type OfferStatus = 'done' | 'skip';
type MobileAct = 0 | 1 | 2;

const rv = (s: number, e: number): Vars => ({
  '--s': s,
  '--k': +(1 / (e - s)).toFixed(4),
});

function isPerson(id: OwnerId): id is PersonId {
  return id in people;
}

function MolisMark({ size = 14 }: { size?: number }) {
  return <BrandGlyph size={size} />;
}

function St({ k }: { k: 'idle' | 'run' | 'you' | 'ok' | 'late' }) {
  return (
    <span className="m-hw-st" data-k={k} aria-hidden="true">
      {k === 'ok' ? <Check size={12} strokeWidth={2.4} /> : null}
    </span>
  );
}

const PORTRAIT_MEDIA: Record<PersonId, (typeof media)['home-avatar-lin']> = {
  me: media['home-avatar-me'],
  lin: media['home-avatar-lin'],
  zhou: media['home-avatar-zhou'],
  su: media['home-avatar-su'],
  chen: media['home-avatar-chen'],
};

function Avatar({ id }: { id: PersonId }) {
  const m = PORTRAIT_MEDIA[id];
  const srcSet = m.srcset.map(([src, w]) => `${src} ${w}w`).join(', ');
  return (
    <span className="m-hw-av is-photo" data-p={id}>
      <img
        src={m.src}
        srcSet={srcSet}
        sizes="64px"
        width={26}
        height={26}
        alt=""
        decoding="async"
        className="m-hw-av-img"
        style={{ backgroundColor: m.avg }}
      />
    </span>
  );
}

function Owner({ id }: { id: OwnerId }) {
  if (isPerson(id)) {
    return (
      <span className="m-hw-owner">
        <Avatar id={id} />
        {people[id].name}
      </span>
    );
  }
  return (
    <span className="m-hw-owner is-ai" data-a={id}>
      {id === 'build' ? <SquareTerminal size={12} /> : <Sparkles size={11} />}
      {agents[id].name}
    </span>
  );
}

function ImpactIcon({ kind }: { kind: (typeof imCase.impact)[number]['kind'] }) {
  switch (kind) {
    case 'web':
      return <Globe size={14} />;
    case 'slide':
      return <Presentation size={14} />;
    case 'doc':
      return <BookOpen size={14} />;
    case 'sheet':
      return <Table2 size={14} />;
    case 'app':
      return <Box size={14} />;
    case 'care':
      return <MessageSquare size={14} />;
    case 'person':
      return <User size={14} />;
    case 'gate':
      return <AlertTriangle size={14} />;
  }
}

type OrbitPortraitId = Exclude<PersonId, 'me'>;

/** 几何水粉拼贴风格插画人像：让「人」以鲜明个性与艺术质感区别于方形软件窗口 */
function HumanPortrait({ id }: { id: OrbitPortraitId }) {
  const m = PORTRAIT_MEDIA[id];
  const srcSet = m.srcset.map(([src, w]) => `${src} ${w}w`).join(', ');
  return (
    <img
      src={m.src}
      srcSet={srcSet}
      sizes="120px"
      width={60}
      height={60}
      alt=""
      decoding="async"
      className="mf-human-img"
      style={{ backgroundColor: m.avg }}
    />
  );
}

/** 15 件形成期元素：内层 4 位发光人像在场主体 + 外层 11 件高辨识软件物件 */
function FragmentBody({ f }: { f: (typeof fragments)[number] }) {
  switch (f.kind) {
    case 'slide':
      return (
        <div className="mf-slide">
          <div className="mf-slide-stage">
            <div className="mf-slide-copy">
              <span className="mf-slide-k">KEYNOTE</span>
              <b>Nova 3.0</b>
              <i />
            </div>
            <div className="mf-slide-bars" aria-hidden="true">
              <i style={{ height: '42%' }} />
              <i style={{ height: '68%' }} />
              <i style={{ height: '100%' }} />
            </div>
          </div>
          <div className="mf-slide-strip" aria-hidden="true">
            <i className="on" />
            <i />
            <i />
            <span>{f.meta}</span>
          </div>
        </div>
      );
    case 'canvas':
      return (
        <div className="mf-figma">
          <div className="mf-figma-box">
            <i className="tl" />
            <i className="tr" />
            <i className="bl" />
            <i className="br" />
            <span className="mf-figma-hero" />
            <span className="mf-figma-wire" />
            <span className="mf-figma-dim">390 × 844</span>
          </div>
          <span className="mf-figma-cur">
            <svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true">
              <path d="M1 1l9 4-4 1.5L4.5 10.5z" fill="currentColor" />
            </svg>
            {f.meta}
          </span>
          <em>{f.label}</em>
        </div>
      );
    case 'cal':
      return (
        <div className="mf-cal">
          <div className="mf-cal-top">
            <i />
            <span>{f.sub}</span>
            <i />
          </div>
          <b>{f.meta}</b>
          <span className="mf-cal-ev">{f.label}</span>
        </div>
      );
    case 'mail':
      return (
        <div className="mf-mail">
          <div className="mf-mail-top">
            <Mail size={11} />
            <span>收件 · {f.meta}</span>
          </div>
          <b>{f.label}</b>
          <span className="mf-mail-att">
            <Paperclip size={9} /> 发货单.pdf
          </span>
        </div>
      );
    case 'ticket':
      return (
        <div className="mf-ticket">
          <div className="mf-ticket-top">
            <span className="mf-bug">P0 阻塞</span>
            <code>{f.meta}</code>
          </div>
          <b>{f.label}</b>
        </div>
      );
    case 'doc':
      return (
        <div className="mf-doc">
          <div className="mf-doc-cover" />
          <div className="mf-doc-in">
            <div className="mf-doc-top">
              <FileText size={11} />
              <b>{f.label}</b>
              <em>{f.meta}</em>
            </div>
            <div className="mf-doc-checks">
              <span className="ok">☑ 定价确认</span>
              <span>☐ 离线模式</span>
            </div>
          </div>
        </div>
      );
    case 'sheet':
      return (
        <div className="mf-sheet">
          <div className="mf-sheet-fx">
            <b>fx</b>
            <code>=SUM(B2:B5)</code>
          </div>
          <div className="mf-sheet-grid" aria-hidden="true">
            <span>A</span>
            <span>B</span>
            <span>C</span>
            <i>基础</i>
            <i className="sel">{f.meta}</i>
            <i>1,240</i>
            <i>专业</i>
            <i>¥599</i>
            <i>420</i>
          </div>
        </div>
      );
    case 'chat':
      return (
        <div className="mf-chat">
          <div className="mf-im-rail" aria-hidden="true">
            <span className="mf-im-me" />
            <span className="mf-im-nav is-on">
              <MessageSquare size={10} />
              <em className="mf-im-badge">99+</em>
            </span>
            <span className="mf-im-nav">
              <Users size={10} />
            </span>
            <span className="mf-im-nav">
              <LayoutGrid size={10} />
            </span>
          </div>
          <div className="mf-im-main">
            <div className="mf-im-hd">
              <span className="mf-im-grp">群</span>
              <b>发布群</b>
              <em className="mf-im-cnt">(18)</em>
              <span className="mf-im-act" aria-hidden="true">
                <Video size={9} />
                <i>···</i>
              </span>
            </div>
            <div className="mf-im-msgs">
              <div className="mf-im-row">
                <Avatar id={f.who} />
                <span className="mf-im-bub">{f.label}</span>
                <span className="mf-im-read" aria-hidden="true">
                  <Check size={6} strokeWidth={3} />
                </span>
              </div>
              <div className="mf-im-row is-me">
                <span className="mf-im-bub is-me">
                  <em>@所有人</em> 同步改掉
                </span>
                <Avatar id="me" />
              </div>
            </div>
            <div className="mf-im-foot" aria-hidden="true">
              <span>回复 发布群...</span>
              <span className="mf-im-foot-ic">
                <Smile size={8.5} />
                <Paperclip size={8.5} />
              </span>
            </div>
          </div>
        </div>
      );
    case 'ai':
      return (
        <div className="mf-ai" data-ai-tone={f.tone}>
          <span className="mf-ai-bar">
            <i />
            <i />
            <i />
            {f.label}
          </span>
          <span className="mf-ai-q">{f.meta}</span>
          <span className="mf-lines">
            <i />
            <i />
          </span>
        </div>
      );
    case 'term':
      return (
        <div className="mf-term">
          <span className="mf-term-bar">
            <i className="r" />
            <i className="y" />
            <i className="g" />
            <span>{f.label}</span>
          </span>
          <code>{f.meta}</code>
          <span className="mf-term-ok">✓ 128 passed · 42s</span>
        </div>
      );
    case 'person':
      return (
        <div className="mf-human" data-p={f.who}>
          <span className="mf-human-aura" aria-hidden="true" />
          <span className="mf-human-ring" aria-hidden="true" />
          <span className="mf-human-orb">
            <HumanPortrait id={f.who} />
          </span>
          <div className="mf-human-cap">
            <b>{people[f.who].name}</b>
            <em>{people[f.who].role}</em>
          </div>
        </div>
      );
  }
}

function PluginGlyph({ name, size = 15 }: { name: string; size?: number }) {
  return <WorkbenchPluginGlyph name={name} size={size} />;
}

const COVER_STARS = Array.from({ length: 51 }, (_, j) => ({
  cx: (j * 719) % 899,
  cy: (j * 61) % 96,
  r: j % 7 === 0 ? 1 : 0.47,
  op: j % 3 ? 0.58 : 0.82,
}));
const COVER_RIPPLES = Array.from({ length: 79 }, (_, j) => ({
  x: (j * 97) % 900,
  y: 118 + ((j * 433) % 71),
  w: 6 + ((j * 17) % 54),
}));
const COVER_GLINTS = Array.from({ length: 31 }, (_, j) => ({
  x: ((j * 97) % 72) + 659,
  y: +(116 + j * 2.42).toFixed(2),
  w: 5 + ((j * 17) % 59),
  sw: +(1 + (j % 3) * 0.35).toFixed(2),
}));
const COVER_TREES = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((j) => ({
  x: 823 + j * 12,
  y: +(145 - 3.1 * j).toFixed(1),
  sc: +(0.5 + ((j * 59) % 14) / 20).toFixed(2),
}));

/** 1:1 还原 Molis Work whole-product cover.js 月光湖面与帆船封面插画 */
function ProjectCoverArt() {
  return (
    <div className="m-hw-cover" data-r="f" style={rv(0.3, 0.44)}>
      <svg
        viewBox="0 0 900 190"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
        className="m-hw-cover-svg"
      >
        <defs>
          <linearGradient id="m-hw-csky" x2="0" y2="1">
            <stop stopColor="#182a59" />
            <stop offset="1" stopColor="#8298cb" />
          </linearGradient>
          <clipPath id="m-hw-cglint">
            <path d="M685 111 L752 111 803 198 613 198Z" />
          </clipPath>
          <filter id="m-hw-cgrain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".81"
              numOctaves={3}
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <path fill="url(#m-hw-csky)" d="M0 0h900v190H0z" />
        {COVER_STARS.map((s, idx) => (
          <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} fill="#fffcdb" opacity={s.op} />
        ))}
        <circle cx="721" cy="81" r="47" fill="#fbeac2" />
        <path
          d="M0 110Q82 83 165 103T291 106T405 96T549 98L637 111L900 100V190H0"
          fill="#3c5886"
        />
        <path
          d="M0 86L92 102 180 97 305 113 401 105 503 110 632 117 733 107 774 99 813 97 856 76 900 68V190H0"
          fill="#243963"
        />
        <path d="M0 116H900V190H0Z" fill="#526f9c" />
        <g stroke="#a4b6cd" strokeLinecap="round" opacity=".57">
          {COVER_RIPPLES.map((r, idx) => (
            <path key={idx} d={`M${r.x} ${r.y}h${r.w}`} />
          ))}
        </g>
        <g stroke="#f9daa1" strokeLinecap="round" clipPath="url(#m-hw-cglint)">
          {COVER_GLINTS.map((g, idx) => (
            <path key={idx} strokeWidth={g.sw} d={`M${g.x} ${g.y}h${g.w}`} />
          ))}
        </g>
        <g fill="#0f203e">
          <path d="M0 108Q161 115 276 149T520 172L622 190H0M900 113L872 122L830 139L849 146L806 159L758 190H900Z" />
          <path d="M546 150h86l-14 6h-55Z" />
          <path stroke="#172647" strokeWidth="1.5" d="M587 115v36" />
          <path fill="#f6e6c9" d="M584 119l-24 27h24ZM590 125v20h13Z" />
          {COVER_TREES.map((t, idx) => (
            <path
              key={idx}
              transform={`translate(${t.x} ${t.y}) scale(${t.sc})`}
              d="M0 0v-13h-10l5-10h-3l6-11h-3l6-22 6 22H4l7 11H7l6 10H3V0Z"
            />
          ))}
        </g>
        <path d="M0 0H900V190H0Z" filter="url(#m-hw-cgrain)" opacity=".11" />
      </svg>
      <div className="m-hw-cover-in">
        <small>
          {homeProject.date} · {homeProject.countdown}
        </small>
        <h3>{homeProject.title}</h3>
      </div>
    </div>
  );
}

/** 1:1 还原 whole-product 右下六格并排工具列（始终只展开当前激活的 1 张，其余自动收成 44px 标题条，零拥挤杂乱） */
/** 1:1 对齐 Molis Work apps/workbench/src/browser/shell/side-fit.ts 的列宽与自动折叠规则 */
const SIDE_HEAD = 46;
const SIDE_BLOCK_MIN = 230;
const SIDE_GAP = 10;
const SIDE_MIN = 288;
const SIDE_DEFAULT_WIDTH = 320;
const SIDE_MAX = 460;

interface SideBlockState {
  id: SideToolId;
  folded?: boolean;
}

interface SidePaneState {
  blocks: SideBlockState[];
  recent: SideToolId[];
  width: number | null;
}

function foldForRoom(
  blocks: readonly SideBlockState[],
  recent: readonly SideToolId[],
  room: number,
): Set<SideToolId> {
  const folds = new Set<SideToolId>();
  if (blocks.length === 0) return folds;
  const needed = () =>
    blocks.reduce(
      (sum, block) => sum + (block.folded || folds.has(block.id) ? SIDE_HEAD : SIDE_BLOCK_MIN),
      SIDE_GAP * (blocks.length - 1),
    );
  const byAge = [...blocks].sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  for (const block of byAge.slice(0, -1)) {
    if (needed() <= room) break;
    if (!block.folded) folds.add(block.id);
  }
  return folds;
}

/** 1:1 还原 Molis Work apps/workbench 右侧栏（data-fill 撑满、foldForRoom 多卡堆叠、真实 6 工具 UI） */
function HomeRightColumn({
  blocks,
  autoFolds,
  onToggleFold,
  onTouch,
  onCloseTool,
  onOpenPluginView,
  onOpenBottomChat,
  onNotice,
}: {
  blocks: readonly SideBlockState[];
  autoFolds: ReadonlySet<SideToolId>;
  onToggleFold: (id: SideToolId) => void;
  onTouch: (id: SideToolId) => void;
  onCloseTool: (id: SideToolId) => void;
  onOpenPluginView: (view: HomePluginViewId) => void;
  onOpenBottomChat: () => void;
  onNotice: (msg: string) => void;
}) {
  // 置物架状态（对齐 modules/shelf/src/surface/ui.ts）
  const [shelfQuery, setShelfQuery] = useState('');
  const [shelfMulti, setShelfMulti] = useState(false);
  const [shelfChecked, setShelfChecked] = useState<Record<string, boolean>>({});
  const [shelfMoreOpen, setShelfMoreOpen] = useState(false);
  const [shelfSelectedId, setShelfSelectedId] = useState<string | null>(null);
  const [shelfFolds, setShelfFolds] = useState({ materials: true, results: true, clipboard: true });
  const [shelfRanAction, setShelfRanAction] = useState<string | null>(null);

  // 灵光状态（对齐 plugins/native/lingguang/src/browser/workbench.ts）
  const [ideas, setIdeas] = useState<
    { id: string; title: string; body: string; when: string; brainstorm: string }[]
  >(() => homeExplorer.ideas.map((item) => ({ ...item })));
  const [ideaViewId, setIdeaViewId] = useState<string | null>(null);
  const [ideaTab, setIdeaTab] = useState<'body' | 'brainstorm'>('body');
  const [ideaConvertOpen, setIdeaConvertOpen] = useState(false);
  const [ideaAskOpen, setIdeaAskOpen] = useState(false);
  const [ideaAskInput, setIdeaAskInput] = useState('');
  const [ideaComposing, setIdeaComposing] = useState(false);
  const [ideaDraftTitle, setIdeaDraftTitle] = useState('');
  const [ideaDraftBody, setIdeaDraftBody] = useState('');

  // 资料状态（对齐 apps/workbench/src/side-panel-files.ts）
  const [fileQuery, setFileQuery] = useState('');
  const [filePreviewId, setFilePreviewId] = useState<string | null>(null);

  // 浏览器状态（对齐 apps/workbench/src/side-panel-browser.ts）
  const [webUrl, setWebUrl] = useState('https://nova.molis.ai/preorder');
  const [webSitesOpen, setWebSitesOpen] = useState(false);
  const [webSiteAuto, setWebSiteAuto] = useState(true);
  const [webByAi, setWebByAi] = useState(false);

  // 电脑状态（对齐 apps/workbench/src/side-panel-computer.ts）
  const [pcState, setPcState] = useState<'running' | 'paused' | 'idle'>('running');

  // 讨论状态（对齐 apps/workbench/src/discussion-unified.ts renderDiscussionDockedPane）
  const [talkTopicId, setTalkTopicId] = useState<'main' | 'comp' | 'rehearsal'>('main');
  const [talkDrawerOpen, setTalkDrawerOpen] = useState(false);
  const [talkAttached, setTalkAttached] = useState(false);
  const [talkInput, setTalkInput] = useState('');
  const [talkThreads, setTalkThreads] = useState<
    Record<
      string,
      { who: 'lin' | 'chen' | 'zhou' | 'su' | 'me'; time: string; text: string; attach?: string }[]
    >
  >(() =>
    Object.fromEntries(
      homeExplorer.talkTopics.map((topic) => [topic.id, topic.messages.map((m) => ({ ...m }))]),
    ),
  );

  if (blocks.length === 0) return null;

  const titles: Record<SideToolId, string> = {
    shelf: '置物架',
    idea: '灵光',
    things: '资料',
    web: '浏览器',
    pc: '电脑',
    talk: '讨论',
  };

  const allShelfItems = [...homeExplorer.shelfItems, ...homeExplorer.shelfResults];
  const shelfSelected = shelfSelectedId
    ? (allShelfItems.find((it) => it.id === shelfSelectedId) ?? null)
    : null;
  const sq = shelfQuery.trim().toLowerCase();
  const filteredShelfMaterials = sq
    ? homeExplorer.shelfItems.filter((it) => it.name.toLowerCase().includes(sq))
    : homeExplorer.shelfItems;
  const filteredShelfResults = sq
    ? homeExplorer.shelfResults.filter((it) => it.name.toLowerCase().includes(sq))
    : homeExplorer.shelfResults;
  const shelfSelectedCount = Object.values(shelfChecked).filter(Boolean).length;

  const activeIdea = ideaViewId ? (ideas.find((it) => it.id === ideaViewId) ?? null) : null;

  const allFiles = homeExplorer.fileGroups.flatMap((g) =>
    g.items.map((item) => ({ ...item, source: g.source })),
  );
  const previewFile = filePreviewId ? (allFiles.find((f) => f.id === filePreviewId) ?? null) : null;
  const fq = fileQuery.trim().toLowerCase();
  const filteredFileGroups = homeExplorer.fileGroups
    .map((g) => ({
      ...g,
      items: fq
        ? g.items.filter(
            (it) =>
              it.name.toLowerCase().includes(fq) || it.brief.toLowerCase().includes(fq),
          )
        : g.items,
    }))
    .filter((g) => g.items.length > 0);

  const activeTopic =
    homeExplorer.talkTopics.find((t) => t.id === talkTopicId) ?? homeExplorer.talkTopics[0];
  const activeMessages = talkThreads[talkTopicId] ?? [];

  const sendTalkMessage = () => {
    const text = talkInput.trim();
    if (!text) return;
    setTalkThreads((prev) => ({
      ...prev,
      [talkTopicId]: [
        ...(prev[talkTopicId] ?? []),
        {
          who: 'me',
          time: '刚刚',
          text,
          attach: talkAttached ? 'PRD · Nova 3.0' : undefined,
        },
      ],
    }));
    setTalkInput('');
    setTalkAttached(false);
  };

  const saveNewIdea = () => {
    const title = ideaDraftTitle.trim();
    if (!title) return;
    const next = {
      id: `id-new-${ideas.length + 1}`,
      title,
      body: ideaDraftBody.trim() || '先记在这里，稍后整理或交给助理继续推演。',
      when: '刚刚',
      brainstorm: '可以在这里和助理顺着这条想法继续头脑风暴，或一键转成文档 / 待办。',
    };
    setIdeas((list) => [next, ...list]);
    setIdeaDraftTitle('');
    setIdeaDraftBody('');
    setIdeaComposing(false);
    setIdeaViewId(next.id);
    setIdeaTab('body');
  };

  return (
    <aside className="m-hw-side-col" aria-label="右侧栏">
      {blocks.map((block) => {
        const id = block.id;
        const folded = Boolean(block.folded) || autoFolds.has(id);
        return (
          <section
            key={id}
            className="m-hw-scard"
            data-fill=""
            data-flush=""
            data-fold={folded || undefined}
            data-id={id}
            onPointerDown={() => {
              if (!folded) onTouch(id);
            }}
          >
            <header className="m-hw-scard-hd">
              <button
                type="button"
                className="m-hw-scard-title"
                aria-expanded={!folded}
                onClick={() => onToggleFold(id)}
              >
                {titles[id]}
              </button>
              <button
                type="button"
                className="m-hw-icbtn"
                aria-label={`关闭${titles[id]}`}
                onClick={() => onCloseTool(id)}
              >
                <X size={14} />
              </button>
            </header>

            {folded ? null : (
              <div className="m-hw-scard-body">
                {/* ① 置物架（对齐 modules/shelf/src/surface/ui.ts） */}
                {id === 'shelf' ? (
                  <div className="m-hw-rs-shelf">
                    {shelfSelected ? (
                      <div className="m-hw-rs-subview">
                        <header className="m-hw-rs-subhead">
                          <button
                            type="button"
                            className="m-hw-rs-ic"
                            aria-label="返回材料列表"
                            onClick={() => {
                              setShelfSelectedId(null);
                              setShelfRanAction(null);
                            }}
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <div className="m-hw-rs-subtitle">
                            <b>{shelfSelected.name}</b>
                            <span>{shelfSelected.meta}</span>
                          </div>
                          <button
                            type="button"
                            className="m-hw-rs-chip"
                            onClick={() => onNotice(`已将「${shelfSelected.name}」另存到项目资料`)}
                          >
                            存到资料
                          </button>
                        </header>
                        <div className="m-hw-rs-preview-body">
                          <div className="m-hw-rs-mini-tools">
                            <button
                              type="button"
                              className="m-hw-rs-paper"
                              onClick={() => onNotice('已复制副本文件')}
                            >
                              <Copy size={12} /> 复制文件
                            </button>
                            <button
                              type="button"
                              className="m-hw-rs-paper"
                              onClick={() => onNotice('已将此副本带入当前对话作为材料')}
                            >
                              用作材料
                            </button>
                          </div>
                          <pre className="m-hw-rs-pre">{shelfSelected.preview}</pre>
                          {shelfRanAction ? (
                            <p className="m-hw-rs-run-note">
                              已在隔离副本内完成「{shelfRanAction}」，原文件保持不变。
                            </p>
                          ) : null}
                        </div>
                        <div className="m-hw-rs-actionbar">
                          {homeExplorer.shelfActions.map((act) => (
                            <button
                              key={act}
                              type="button"
                              onClick={() => {
                                setShelfRanAction(act);
                                onNotice(`已在副本中运行「${act}」`);
                              }}
                            >
                              {act}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        <header className="m-hw-rs-bar">
                          <label className="m-hw-rs-search">
                            <Search size={13} aria-hidden="true" />
                            <input
                              type="search"
                              value={shelfQuery}
                              placeholder="搜索材料…"
                              aria-label="搜索材料"
                              onChange={(e) => setShelfQuery(e.target.value)}
                            />
                          </label>
                          <button
                            type="button"
                            className="m-hw-rs-add"
                            onClick={() => onNotice('拖拽文件或 ⌘V 即可上架到副本工作区')}
                          >
                            <Plus size={13} /> 添加
                          </button>
                          <div className="m-hw-rs-menu-wrap">
                            <button
                              type="button"
                              className="m-hw-rs-ic"
                              aria-label="更多"
                              aria-expanded={shelfMoreOpen}
                              onClick={() => setShelfMoreOpen((v) => !v)}
                            >
                              <MoreHorizontal size={14} />
                            </button>
                            {shelfMoreOpen ? (
                              <div className="m-hw-rs-pop" role="menu">
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setShelfMoreOpen(false);
                                    onNotice('已列出 Nova 3.0 发布的固定成果');
                                  }}
                                >
                                  接收项目成果
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setShelfMoreOpen(false);
                                    setShelfMulti((v) => !v);
                                  }}
                                >
                                  {shelfMulti ? '结束多选' : '多选材料'}
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </header>

                        <div className="m-hw-rs-scroll">
                          <div className="m-hw-rs-group">
                            <button
                              type="button"
                              className="m-hw-rs-ghead"
                              aria-expanded={shelfFolds.materials}
                              onClick={() =>
                                setShelfFolds((s) => ({ ...s, materials: !s.materials }))
                              }
                            >
                              <ChevronDown
                                size={12}
                                className={shelfFolds.materials ? undefined : 'is-shut'}
                              />
                              <span>材料</span>
                              <em className="m-hw-num">{filteredShelfMaterials.length}</em>
                            </button>
                            {shelfFolds.materials ? (
                              <ul className="m-hw-rs-list">
                                {filteredShelfMaterials.map((item) => {
                                  const on = Boolean(shelfChecked[item.id]);
                                  return (
                                    <li key={item.id}>
                                      <button
                                        type="button"
                                        className="m-hw-rs-row"
                                        onClick={() => {
                                          if (shelfMulti) {
                                            setShelfChecked((m) => ({
                                              ...m,
                                              [item.id]: !m[item.id],
                                            }));
                                          } else {
                                            setShelfSelectedId(item.id);
                                          }
                                        }}
                                      >
                                        {shelfMulti ? (
                                          <span className="m-hw-ck" data-on={on || undefined}>
                                            {on ? <Check size={10} strokeWidth={3} /> : null}
                                          </span>
                                        ) : (
                                          <span className="m-hw-rs-rowic">
                                            <PluginGlyph name={item.kind} size={13} />
                                          </span>
                                        )}
                                        <span className="m-hw-rs-rownm">{item.name}</span>
                                        <small>{item.meta.split(' · ')[0]}</small>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : null}
                          </div>

                          <div className="m-hw-rs-group">
                            <button
                              type="button"
                              className="m-hw-rs-ghead"
                              aria-expanded={shelfFolds.results}
                              onClick={() =>
                                setShelfFolds((s) => ({ ...s, results: !s.results }))
                              }
                            >
                              <ChevronDown
                                size={12}
                                className={shelfFolds.results ? undefined : 'is-shut'}
                              />
                              <span>生成结果</span>
                              <em className="m-hw-num">{filteredShelfResults.length}</em>
                            </button>
                            {shelfFolds.results ? (
                              <ul className="m-hw-rs-list">
                                {filteredShelfResults.map((item) => (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      className="m-hw-rs-row"
                                      onClick={() => setShelfSelectedId(item.id)}
                                    >
                                      <span className="m-hw-rs-rowic is-ok">
                                        <Sparkles size={13} />
                                      </span>
                                      <span className="m-hw-rs-rownm">{item.name}</span>
                                      <small>结果</small>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </div>

                          <div className="m-hw-rs-group">
                            <button
                              type="button"
                              className="m-hw-rs-ghead"
                              aria-expanded={shelfFolds.clipboard}
                              onClick={() =>
                                setShelfFolds((s) => ({ ...s, clipboard: !s.clipboard }))
                              }
                            >
                              <ChevronDown
                                size={12}
                                className={shelfFolds.clipboard ? undefined : 'is-shut'}
                              />
                              <span>剪贴板历史</span>
                              <em className="m-hw-num">{homeExplorer.shelfClipboard.length}</em>
                            </button>
                            {shelfFolds.clipboard ? (
                              <ul className="m-hw-rs-list">
                                {homeExplorer.shelfClipboard.map((clip) => (
                                  <li key={clip.id}>
                                    <button
                                      type="button"
                                      className="m-hw-rs-row"
                                      onClick={() => onNotice('已复制剪贴板条目，可直接 ⌘V 粘贴')}
                                    >
                                      <span className="m-hw-rs-rowic is-clip">
                                        <Clipboard size={12} />
                                      </span>
                                      <span className="m-hw-rs-rownm">{clip.text}</span>
                                      <small>{clip.when}</small>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </div>
                        </div>

                        {shelfMulti && shelfSelectedCount > 0 ? (
                          <div className="m-hw-rs-actionbar">
                            {homeExplorer.shelfActions.map((act) => (
                              <button
                                key={act}
                                type="button"
                                onClick={() =>
                                  onNotice(`已对选中的 ${shelfSelectedCount} 份材料运行「${act}」`)
                                }
                              >
                                {act}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <footer className="m-hw-rs-foot">
                            <span>副本工作区</span>
                            <span>⌘V 粘贴当前</span>
                          </footer>
                        )}
                      </>
                    )}
                  </div>
                ) : null}

                {/* ② 灵光（对齐 plugins/native/lingguang/src/browser/workbench.ts） */}
                {id === 'idea' ? (
                  <div className="m-hw-rs-idea">
                    {activeIdea ? (
                      <div className="m-hw-rs-subview">
                        <header className="m-hw-rs-subhead">
                          <button
                            type="button"
                            className="m-hw-rs-ic"
                            aria-label="返回灵光列表"
                            onClick={() => {
                              setIdeaViewId(null);
                              setIdeaConvertOpen(false);
                              setIdeaAskOpen(false);
                            }}
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <div className="m-hw-rs-seg" role="tablist" aria-label="正文与头脑风暴">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={ideaTab === 'body'}
                              data-on={ideaTab === 'body' || undefined}
                              onClick={() => setIdeaTab('body')}
                            >
                              正文
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={ideaTab === 'brainstorm'}
                              data-on={ideaTab === 'brainstorm' || undefined}
                              onClick={() => setIdeaTab('brainstorm')}
                            >
                              头脑风暴
                            </button>
                          </div>
                          <span className="m-hw-sp" />
                          <button
                            type="button"
                            className="m-hw-rs-chip"
                            onClick={() => setIdeaAskOpen((v) => !v)}
                          >
                            <Sparkles size={11} /> 交给助理
                          </button>
                          <div className="m-hw-rs-menu-wrap">
                            <button
                              type="button"
                              className="m-hw-rs-chip"
                              aria-expanded={ideaConvertOpen}
                              onClick={() => setIdeaConvertOpen((v) => !v)}
                            >
                              转成 <ChevronDown size={11} />
                            </button>
                            {ideaConvertOpen ? (
                              <div className="m-hw-rs-pop" role="menu">
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setIdeaConvertOpen(false);
                                    onNotice('已转成文稿，保留这条灵光作为来源');
                                  }}
                                >
                                  文档
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setIdeaConvertOpen(false);
                                    onNotice('已转为待办事项');
                                  }}
                                >
                                  转为待办
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setIdeaConvertOpen(false);
                                    onNotice('已创建项目目标并关联来源');
                                  }}
                                >
                                  目标
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </header>

                        {ideaAskOpen ? (
                          <form
                            className="m-hw-rs-askbar"
                            onSubmit={(e) => {
                              e.preventDefault();
                              onNotice(
                                ideaAskInput.trim()
                                  ? `已带这条灵光交给助理：「${ideaAskInput.trim()}」`
                                  : '已将这条灵光带入助理对话',
                              );
                              setIdeaAskInput('');
                              setIdeaAskOpen(false);
                            }}
                          >
                            <input
                              type="text"
                              value={ideaAskInput}
                              placeholder="要助理做什么？"
                              aria-label="要助理做什么"
                              onChange={(e) => setIdeaAskInput(e.target.value)}
                            />
                            <button type="submit" className="m-hw-rs-sendbtn">
                              发送
                            </button>
                          </form>
                        ) : null}

                        {ideaTab === 'body' ? (
                          <div className="m-hw-rs-idea-edit">
                            <h4>{activeIdea.title}</h4>
                            <p>{activeIdea.body}</p>
                            <span className="m-hw-rs-muted">
                              记录于 {activeIdea.when} · 原始灵光不会因转成文档而消失
                            </span>
                          </div>
                        ) : (
                          <div className="m-hw-rs-idea-brain">
                            <div className="m-hw-rs-brain-ctx">{activeIdea.title}</div>
                            <div className="m-hw-rs-brain-reply">
                              <Sparkles size={12} />
                              <p>{activeIdea.brainstorm}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <header className="m-hw-rs-bar m-hw-rs-bar-ghost">
                          <button
                            type="button"
                            className="m-hw-rs-gbtn"
                            onClick={() => setIdeaComposing((v) => !v)}
                          >
                            <Plus size={13} /> 记下
                          </button>
                          <button
                            type="button"
                            className="m-hw-rs-gbtn"
                            onClick={() => onNotice('可导入文本、PDF 或图片记成一条灵光')}
                          >
                            <Upload size={13} /> 导入文件
                          </button>
                          <button
                            type="button"
                            className="m-hw-rs-gbtn"
                            onClick={() => onNotice('贴入网页或视频链接，自动提炼文字记成灵光')}
                          >
                            <Link2 size={13} /> 读取链接
                          </button>
                        </header>

                        {ideaComposing ? (
                          <div className="m-hw-rs-idea-new">
                            <input
                              type="text"
                              value={ideaDraftTitle}
                              placeholder="先扔进来，还没归类也没关系。"
                              aria-label="灵光标题"
                              onChange={(e) => setIdeaDraftTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && ideaDraftTitle.trim()) {
                                  e.preventDefault();
                                  saveNewIdea();
                                }
                              }}
                            />
                            <textarea
                              rows={2}
                              value={ideaDraftBody}
                              placeholder="再说一点（可选）"
                              aria-label="灵光正文"
                              onChange={(e) => setIdeaDraftBody(e.target.value)}
                            />
                            <div className="m-hw-rs-idea-new-acts">
                              <button
                                type="button"
                                className="m-hw-rs-chip"
                                onClick={() => setIdeaComposing(false)}
                              >
                                取消
                              </button>
                              <button
                                type="button"
                                className="m-hw-rs-sendbtn"
                                disabled={!ideaDraftTitle.trim()}
                                onClick={saveNewIdea}
                              >
                                记下
                              </button>
                            </div>
                          </div>
                        ) : null}

                        <ul className="m-hw-rs-idealist">
                          {ideas.map((item) => (
                            <li key={item.id}>
                              <button
                                type="button"
                                className="m-hw-rs-idearow"
                                onClick={() => {
                                  setIdeaViewId(item.id);
                                  setIdeaTab('body');
                                }}
                              >
                                <b>{item.title}</b>
                                <span>{item.body}</span>
                                <small>{item.when}</small>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                ) : null}

                {/* ③ 资料（对齐 apps/workbench/src/side-panel-files.ts） */}
                {id === 'things' ? (
                  <div className="m-hw-rs-files">
                    {previewFile ? (
                      <div className="m-hw-rs-subview">
                        <header className="m-hw-rs-subhead">
                          <button
                            type="button"
                            className="m-hw-rs-ic"
                            aria-label="返回资料列表"
                            onClick={() => setFilePreviewId(null)}
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <div className="m-hw-rs-subtitle">
                            <b>{previewFile.name}</b>
                            <span>
                              {previewFile.source} · {previewFile.status}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="m-hw-rs-chip"
                            onClick={() => onOpenPluginView(previewFile.view)}
                          >
                            <ExternalLink size={11} /> 在插件中打开
                          </button>
                        </header>
                        <section className="m-hw-rs-fcard" aria-label="知识卡片">
                          <span className="m-hw-rs-fcard-k">知识卡片 · 供项目内 Agent 引用</span>
                          <p>{previewFile.brief}</p>
                        </section>
                        <div className="m-hw-rs-preview-body">
                          <p className="m-hw-rs-fexcerpt">{previewFile.excerpt}</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <header className="m-hw-rs-bar">
                          <label className="m-hw-rs-search">
                            <Search size={13} aria-hidden="true" />
                            <input
                              type="search"
                              value={fileQuery}
                              placeholder="找项目资料…"
                              aria-label="找项目资料"
                              onChange={(e) => setFileQuery(e.target.value)}
                            />
                          </label>
                          <button
                            type="button"
                            className="m-hw-rs-ic"
                            aria-label="导入资料"
                            title="导入资料"
                            onClick={() => onNotice('支持导入本地文件、文件夹或在线文档到项目资料')}
                          >
                            <Upload size={14} />
                          </button>
                          <button
                            type="button"
                            className="m-hw-rs-ic"
                            aria-label="刷新列表"
                            title="刷新列表"
                            onClick={() => onNotice('项目资料索引已是最新')}
                          >
                            <RefreshCw size={13} />
                          </button>
                        </header>
                        <div className="m-hw-rs-scroll">
                          {filteredFileGroups.map((group) => (
                            <div key={group.source} className="m-hw-rs-fgrp">
                              <h4>{group.source}</h4>
                              <ul className="m-hw-rs-list">
                                {group.items.map((item) => (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      className="m-hw-rs-row"
                                      onClick={() => setFilePreviewId(item.id)}
                                    >
                                      <span className="m-hw-rs-rowic">
                                        <PluginGlyph name={item.kind} size={13} />
                                      </span>
                                      <span className="m-hw-rs-rownm">{item.name}</span>
                                      <small data-tone={item.tone}>{item.status}</small>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : null}

                {/* ④ 浏览器（对齐 apps/workbench/src/side-panel-browser.ts） */}
                {id === 'web' ? (
                  <div className="m-hw-rs-browser">
                    <form
                      className="m-hw-rs-bbar"
                      onSubmit={(e) => {
                        e.preventDefault();
                        onNotice(`已载入 ${webUrl}`);
                      }}
                    >
                      <button
                        type="button"
                        className="m-hw-rs-ic"
                        aria-label="后退"
                        disabled
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        className="m-hw-rs-ic"
                        aria-label="刷新"
                        onClick={() => onNotice('已刷新预购页')}
                      >
                        <RefreshCw size={13} />
                      </button>
                      <label className="m-hw-rs-addr">
                        <Lock size={11} aria-hidden="true" />
                        <input
                          type="text"
                          value={webUrl}
                          aria-label="地址栏"
                          onChange={(e) => setWebUrl(e.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        className="m-hw-rs-ic"
                        aria-label="站点权限"
                        aria-expanded={webSitesOpen}
                        data-on={webSitesOpen || undefined}
                        onClick={() => setWebSitesOpen((v) => !v)}
                      >
                        <Shield size={13} />
                      </button>
                      <button
                        type="button"
                        className="m-hw-rs-ic"
                        aria-label="把页面交给助理"
                        data-on={webByAi || undefined}
                        onClick={() => setWebByAi((v) => !v)}
                      >
                        <Sparkles size={13} />
                      </button>
                    </form>

                    {webSitesOpen ? (
                      <div className="m-hw-rs-sites">
                        <b>助理在此站可做什么 · nova.molis.ai</b>
                        <div className="m-hw-rs-site-row">
                          <span>阅读与填写草稿（提交发布前仍需确认）</span>
                          <button
                            type="button"
                            role="switch"
                            aria-label="允许助理在此站阅读与填写草稿"
                            aria-checked={webSiteAuto}
                            className="m-hw-sw"
                            onClick={() => setWebSiteAuto((v) => !v)}
                          />
                        </div>
                      </div>
                    ) : null}

                    <div className="m-hw-rs-bview">
                      <div className="m-hw-rs-bpage">
                        <span className="m-hw-rs-btag">NOVA 3.0 · 预购页实景</span>
                        <h4>Nova 3.0 发布会预购页</h4>
                        <p>4 月 18 日 14:00 线上同步直播 · 已锁单 1,240 位</p>
                        <div className="m-hw-rs-bcard">
                          <div>
                            <b>早期预购权益说明</b>
                            <span>原「离线模式」条目已标黄，待定补偿口径</span>
                          </div>
                          <em>待确认</em>
                        </div>
                        <div className="m-hw-rs-bcard is-muted">
                          <div>
                            <b>FAQ 第 12 条</b>
                            <span>已更新为 3.1 版本预告</span>
                          </div>
                          <Check size={13} />
                        </div>
                      </div>
                      {webByAi ? (
                        <span className="m-hw-rs-marker" aria-hidden="true" />
                      ) : null}
                    </div>

                    <div
                      className="m-hw-rs-bctrl"
                      data-mode={webByAi ? 'assistant' : 'person'}
                    >
                      <p>
                        {webByAi
                          ? '文案 Agent 正在核对预购页文案，你点画面或点接管它即停'
                          : '你正在查看此页 · 登录态与常用浏览器隔离'}
                      </p>
                      <button
                        type="button"
                        className="m-hw-rs-chip"
                        onClick={() => setWebByAi((v) => !v)}
                      >
                        {webByAi ? '我来接管' : '交给助理'}
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* ⑤ 电脑（对齐 apps/workbench/src/side-panel-computer.ts） */}
                {id === 'pc' ? (
                  <div className="m-hw-rs-pc">
                    <div className="m-hw-rs-pcview">
                      {pcState === 'idle' ? (
                        <div className="m-hw-rs-pccover">
                          <b>助理还没有开始使用电脑</b>
                          <p>
                            当你让助理操作桌面应用时，这里会实时显示该应用画面与每一步动作，你可以随时暂停、接管或停止。
                          </p>
                          <button
                            type="button"
                            className="m-hw-rs-chip"
                            onClick={() => setPcState('running')}
                          >
                            <Play size={11} /> 查看 Keynote 协作示例
                          </button>
                        </div>
                      ) : (
                        <div className="m-hw-rs-pcscreen">
                          <div className="m-hw-rs-pcwin">
                            <div className="m-hw-rs-pcbar">
                              <i />
                              <i />
                              <i />
                              <span>Keynote — Nova_3.0_发布会_v3.key</span>
                            </div>
                            <div className="m-hw-rs-pcslide">
                              <span className="m-hw-rs-pcbadge">第 7 页 / 18</span>
                              <b>全团队围绕同一件事运转</b>
                              <div className="m-hw-rs-pccols">
                                <span>发布页</span>
                                <span>定价表</span>
                                <span>客服库</span>
                              </div>
                            </div>
                            {pcState === 'running' ? (
                              <span className="m-hw-rs-pcmark" aria-hidden="true" />
                            ) : null}
                          </div>
                        </div>
                      )}
                    </div>

                    {pcState !== 'idle' ? (
                      <div className="m-hw-rs-pcstrip">
                        <div className="m-hw-rs-pcdoing">
                          <b>Keynote</b>
                          <span>
                            {pcState === 'paused'
                              ? '已暂停 · 等你接管或继续'
                              : '替换第 7 页原「离线模式」配图'}
                          </span>
                        </div>
                        <div className="m-hw-rs-pcctrls">
                          {pcState === 'running' ? (
                            <button
                              type="button"
                              className="m-hw-rs-pcbtn"
                              onClick={() => setPcState('paused')}
                            >
                              <Pause size={11} /> 暂停
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="m-hw-rs-pcbtn"
                              onClick={() => setPcState('running')}
                            >
                              <Play size={11} /> 交回助理
                            </button>
                          )}
                          <button
                            type="button"
                            className="m-hw-rs-pcbtn"
                            onClick={() => {
                              setPcState('paused');
                              onNotice('已交由你直接操作 Keynote 窗口');
                            }}
                          >
                            <ArrowLeftRight size={11} /> 接管
                          </button>
                          <button
                            type="button"
                            className="m-hw-rs-pcbtn"
                            aria-label="加入置物架"
                            title="加入置物架"
                            onClick={() => onNotice('已截取当前画面并加入置物架')}
                          >
                            <Archive size={11} />
                          </button>
                          <button
                            type="button"
                            className="m-hw-rs-pcbtn is-stop"
                            onClick={() => setPcState('idle')}
                          >
                            停止
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* ⑥ 讨论（对齐 apps/workbench/src/discussion-unified.ts renderDiscussionDockedPane） */}
                {id === 'talk' ? (
                  <div className="m-hw-rs-talk">
                    <header className="m-hw-rs-dhead">
                      <span className="m-hw-rs-dmark" aria-hidden="true">
                        <MessageSquare size={14} />
                      </span>
                      <div className="m-hw-rs-dtitles">
                        <b>{activeTopic.title}</b>
                        <span>{activeTopic.meta}</span>
                      </div>
                      <div className="m-hw-rs-dacts">
                        <button
                          type="button"
                          className="m-hw-rs-ic"
                          aria-label="切换话题"
                          aria-expanded={talkDrawerOpen}
                          data-on={talkDrawerOpen || undefined}
                          onClick={() => setTalkDrawerOpen((v) => !v)}
                        >
                          <List size={14} />
                        </button>
                        <button
                          type="button"
                          className="m-hw-rs-ic"
                          aria-label="回到底部对话"
                          title="回到底部对话"
                          onClick={() => {
                            onCloseTool('talk');
                            onOpenBottomChat();
                          }}
                        >
                          <Undo2 size={13} />
                        </button>
                      </div>
                    </header>

                    {talkDrawerOpen ? (
                      <div className="m-hw-rs-ddrawer">
                        {homeExplorer.talkTopics.map((topic) => (
                          <button
                            key={topic.id}
                            type="button"
                            className="m-hw-rs-topic"
                            aria-current={topic.id === talkTopicId || undefined}
                            onClick={() => {
                              setTalkTopicId(topic.id);
                              setTalkDrawerOpen(false);
                            }}
                          >
                            <span>{topic.title}</span>
                            {topic.unread > 0 ? (
                              <em className="m-hw-num">{topic.unread}</em>
                            ) : null}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    <div className="m-hw-rs-dmsgs">
                      {activeMessages.map((m, idx) =>
                        m.who === 'me' ? (
                          <div key={idx} className="m-hw-talk-me">
                            {m.attach ? (
                              <span className="m-hw-rs-dobj">
                                <FileText size={11} /> {m.attach}
                              </span>
                            ) : null}
                            <span>{m.text}</span>
                          </div>
                        ) : (
                          <div key={idx} className="m-hw-talk-row">
                            <Avatar id={m.who} />
                            <div>
                              <b>
                                {people[m.who].name}
                                <small className="m-hw-num">{m.time}</small>
                              </b>
                              <p>{m.text}</p>
                            </div>
                          </div>
                        ),
                      )}
                    </div>

                    <form
                      className="m-hw-rs-dcomp"
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendTalkMessage();
                      }}
                    >
                      {talkAttached ? (
                        <div className="m-hw-rs-dchips">
                          <span className="m-hw-rs-dchip">
                            <FileText size={11} /> PRD · Nova 3.0
                            <button
                              type="button"
                              aria-label="移除关联对象"
                              onClick={() => setTalkAttached(false)}
                            >
                              <X size={10} />
                            </button>
                          </span>
                        </div>
                      ) : null}
                      <input
                        type="text"
                        className="m-hw-rs-dinput"
                        value={talkInput}
                        placeholder="发给大家，@ 到某人"
                        aria-label="发到项目讨论"
                        onChange={(e) => setTalkInput(e.target.value)}
                      />
                      <div className="m-hw-rs-dfoot">
                        <button
                          type="button"
                          className="m-hw-rs-gbtn"
                          onClick={() => setTalkAttached((v) => !v)}
                        >
                          <Plus size={12} /> 关联对象
                        </button>
                        <button
                          type="submit"
                          className="m-hw-rs-sendbtn"
                          disabled={!talkInput.trim()}
                        >
                          发送
                        </button>
                      </div>
                    </form>
                  </div>
                ) : null}
              </div>
            )}
          </section>
        );
      })}
    </aside>
  );
}

const PLUGIN_TAB_META: Record<HomePluginViewId, { name: string; icon: string }> = {
  'doc-guests': { name: '发布会嘉宾名单', icon: 'doc' },
  'code-store': { name: '应用商店素材', icon: 'code' },
  pages: { name: '文稿', icon: 'doc' },
  tables: { name: '定价页', icon: 'table' },
  ppt: { name: '发布会 Keynote 定稿', icon: 'slides' },
  feed: { name: '资料', icon: 'mail' },
  todos: { name: '待办', icon: 'check' },
  cal: { name: '日历', icon: 'cal' },
  coding: { name: '开发', icon: 'code' },
  flows: { name: '工作流', icon: 'spark' },
  'all-plugins': { name: '插件', icon: 'box' },
};

/** 旗舰级 Molis Work 工作对象与插件详情页（纯白纸面 + 真实可交互细节 + Nova 3.0 发布数据） */
function HomePluginPage({
  view,
  addedPlugins,
  guestDecision,
  onGuestDecision,
  mergedTable,
  onMergedTable,
  onAddPlugin,
  onOpenView,
  onBackHome,
  onJumpBuilder,
  onNotice,
}: {
  view: HomePluginViewId;
  addedPlugins: Record<string, boolean>;
  guestDecision: 'approved' | 'kept' | null;
  onGuestDecision: (v: 'approved' | 'kept' | null) => void;
  mergedTable: boolean;
  onMergedTable: (v: boolean) => void;
  onAddPlugin: (id: string, name: string) => void;
  onOpenView: (v: HomePluginViewId) => void;
  onBackHome: () => void;
  onJumpBuilder: () => void;
  onNotice: (msg: string) => void;
}) {
  const [groupBy, setGroupBy] = useState<0 | 1>(0);
  const [showDonePages, setShowDonePages] = useState(false);

  // ① 发布会嘉宾名单文档状态
  const [guestZone, setGuestZone] = useState<'all' | 'early' | 'media' | 'partner' | 'investor'>('all');
  const [showOriginTip, setShowOriginTip] = useState(false);
  const [showVersionCompare, setShowVersionCompare] = useState(false);

  // ② 发布会 Keynote 演示工作室状态
  const [slideId, setSlideId] = useState<'s01' | 's04' | 's07' | 's18'>('s07');
  const [slide7Before, setSlide7Before] = useState(false);
  const [frozenChart, setFrozenChart] = useState(false);
  const [chartSyncedMerged, setChartSyncedMerged] = useState(false);

  // ③ 应用商店素材构建工作台状态
  const [storeTab, setStoreTab] = useState<'assets' | 'diff'>('assets');
  const [storePaused, setStorePaused] = useState(false);
  const [storeDoneAll, setStoreDoneAll] = useState(false);

  // ④ 定价页电子表格状态
  const [tableMode, setTableMode] = useState<'summary' | 'orders'>('summary');
  const [selectedTierIdx, setSelectedTierIdx] = useState(0);

  const [todoDone, setTodoDone] = useState<Record<string, boolean>>({});
  const [nudged, setNudged] = useState<Record<string, boolean>>({});
  const [showDoneTodos, setShowDoneTodos] = useState(false);
  const [flowOn, setFlowOn] = useState(true);
  const [flowTrigIdx, setFlowTrigIdx] = useState(0);
  const [flowTargetIdx, setFlowTargetIdx] = useState(0);
  const [flowTried, setFlowTried] = useState(false);
  const [pluginSort, setPluginSort] = useState<0 | 1>(0);

  const PD = homeExplorer.pluginData;

  /* ================= ① 发布会嘉宾名单（Molis Pages 旗舰编辑画布） ================= */
  if (view === 'doc-guests') {
    const G = PD.guestDoc;
    const filteredGuests =
      guestZone === 'all' ? G.guests : G.guests.filter((g) => g.zone === guestZone);
    return (
      <div className="m-hw-wp-page m-hw-wp-doc">
        <header className="m-hw-wp-topbar">
          <button type="button" className="m-hw-wp-crumb" onClick={onBackHome}>
            <ChevronLeft size={14} /> Nova 3.0 发布
          </button>
          <span className="m-hw-wp-sep" aria-hidden="true">
            /
          </span>
          <button type="button" className="m-hw-wp-crumb" onClick={() => onOpenView('pages')}>
            文稿
          </button>
          <span className="m-hw-wp-saved">已存 · {G.version}</span>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-qact"
            aria-pressed={showVersionCompare}
            onClick={() => setShowVersionCompare((v) => !v)}
          >
            <Clock size={12} /> {showVersionCompare ? '收起对照' : '版本对照'}
          </button>
          <button
            type="button"
            className="m-hw-wp-qact"
            onClick={() => onNotice('已导出 Word：干净正文，不含任何 AI 记号或批注')}
          >
            导出 Word
          </button>
        </header>

        {showVersionCompare ? (
          <section className="m-hw-doc-ver" aria-label="版本对照">
            <div className="m-hw-doc-ver-hd">
              <b>第 2 版 → 第 3 版</b>
              <span>共 2 处修改</span>
            </div>
            {G.versions.map((v) => (
              <div key={v.role} className="m-hw-doc-ver-row">
                <div className="m-hw-doc-ver-who">
                  <Avatar id={v.who} />
                  <span>{v.role}</span>
                </div>
                <p>
                  <del>{v.oldText}</del>
                  <ins>{v.newText}</ins>
                </p>
              </div>
            ))}
          </section>
        ) : null}

        <article className="m-hw-doc-article">
          <div className="m-hw-doc-head">
            <h1>{G.title}</h1>
            <div className="m-hw-doc-meta">
              <Avatar id="lin" />
              <span>{G.meta}</span>
              <span
                className="m-hw-doc-badge"
                data-state={guestDecision ? 'ok' : 'wait'}
              >
                {guestDecision === 'approved'
                  ? '已确认定稿'
                  : guestDecision === 'kept'
                    ? '保留原稿'
                    : '等你确认'}
              </span>
            </div>
          </div>

          <div className="m-hw-doc-aiw" data-open={showOriginTip || undefined}>
            <button
              type="button"
              className="m-hw-doc-aim"
              aria-label="查看这段出处"
              aria-expanded={showOriginTip}
              onClick={() => setShowOriginTip((v) => !v)}
            />
            <p>
              {G.aiIntro}
              <button
                type="button"
                className="m-hw-doc-ref"
                onClick={() => setShowOriginTip((v) => !v)}
              >
                1
              </button>
            </p>
            {showOriginTip ? (
              <div className="m-hw-doc-origin">
                <Sparkles size={12} />
                <span>{G.aiSource}</span>
              </div>
            ) : null}
          </div>

          {guestDecision === null ? (
            <section className="m-hw-doc-diffcard" aria-label="待确认修改">
              <div className="m-hw-doc-diffhead">
                <St k="you" />
                <b>林夏建议把 6 位首批内测客户补进前排？</b>
              </div>
              <p className="m-hw-doc-diffline">
                A 区前排共预留 <del>{G.diffOldSeats}</del> <ins>{G.diffNewSeats}</ins>{' '}
                席位，补入 <ins>{G.diffAdded}</ins>，与核心科技媒体共用东门主签到通道。
              </p>
              <div className="m-hw-doc-diffsrc">
                <Mail size={12} />
                <span>{G.diffSource}</span>
              </div>
              <div className="m-hw-doc-diffacts">
                <button
                  type="button"
                  className="m-hw-doc-pri"
                  onClick={() => {
                    onGuestDecision('approved');
                    onNotice('已采用修改，项目首页「发布会嘉宾名单」已标为定稿');
                  }}
                >
                  采用修改
                </button>
                <button
                  type="button"
                  className="m-hw-wp-sbtn"
                  onClick={() => {
                    onGuestDecision('kept');
                    onNotice('已保留原 42 位排布');
                  }}
                >
                  保留原稿
                </button>
              </div>
            </section>
          ) : (
            <div className="m-hw-doc-resolved">
              <p>
                {guestDecision === 'approved' ? G.afterApproved : G.afterKept}
                <span className="m-hw-doc-ref is-static">1</span>
              </p>
              <button
                type="button"
                className="m-hw-wp-qact"
                onClick={() => onGuestDecision(null)}
              >
                撤销决定
              </button>
            </div>
          )}

          <div className="m-hw-doc-seats">
            <div className="m-hw-doc-seatbar">
              <h2>席位分布</h2>
              <div className="m-hw-doc-pills" role="tablist" aria-label="按区位筛选">
                {G.zones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    role="tab"
                    aria-selected={guestZone === z.id}
                    data-on={guestZone === z.id || undefined}
                    onClick={() => setGuestZone(z.id)}
                  >
                    {z.label}
                    <em className="m-hw-num">{z.count}</em>
                  </button>
                ))}
              </div>
            </div>
            <div className="m-hw-doc-grid">
              {filteredGuests.map((g) => (
                <div
                  key={g.seat}
                  className="m-hw-doc-grow"
                  data-new={g.highlight && guestDecision !== 'kept' ? '' : undefined}
                >
                  <span className="m-hw-doc-seatno m-hw-num">{g.seat}</span>
                  <b>{g.name}</b>
                  <span className="m-hw-doc-org">{g.org}</span>
                  <span
                    className="m-hw-doc-gst"
                    data-wait={g.highlight && guestDecision === null ? '' : undefined}
                  >
                    {g.highlight && guestDecision === 'approved' ? '已补入前排' : g.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="m-hw-doc-stop">
            <span>上次停在这里</span>
          </div>

          <div className="m-hw-doc-tail">
            <h2>签到与应急动线</h2>
            <p>{G.stopNote}</p>
          </div>
        </article>
      </div>
    );
  }

  /* ================= ③ 应用商店素材（Molis Coding 左右分屏工作台） ================= */
  if (view === 'code-store') {
    const SB = PD.storeBuild;
    const completedCount = storeDoneAll ? 8 : 6;
    const pct = Math.round((completedCount / 8) * 100);
    return (
      <div className="m-hw-wp-page is-wide">
        <header className="m-hw-wp-topbar">
          <button type="button" className="m-hw-wp-crumb" onClick={onBackHome}>
            <ChevronLeft size={14} /> Nova 3.0 发布
          </button>
          <span className="m-hw-wp-sep" aria-hidden="true">
            /
          </span>
          <span className="m-hw-code-repo m-hw-num">
            {SB.repo} · {SB.branch}
          </span>
          <div className="m-hw-code-seg" role="tablist" aria-label="视图切换">
            <button
              type="button"
              role="tab"
              aria-selected={storeTab === 'assets'}
              data-on={storeTab === 'assets' || undefined}
              onClick={() => setStoreTab('assets')}
            >
              素材成品
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={storeTab === 'diff'}
              data-on={storeTab === 'diff' || undefined}
              onClick={() => setStoreTab('diff')}
            >
              代码改动 <em className="m-hw-num">{SB.diffStats}</em>
            </button>
          </div>
          <span className="m-hw-sp" />
          <div className="m-hw-code-pipe" aria-label="构建阶段">
            <span>
              <St k="ok" /> 已签名提交
            </span>
            <span>
              <St k={storeDoneAll ? 'ok' : 'run'} /> 导出 {completedCount}/8
            </span>
            <span>
              <St k={storeDoneAll ? 'ok' : 'idle'} /> 校验
            </span>
          </div>
        </header>

        <div className="m-hw-code-split">
          <div className="m-hw-code-run">
            <div className="m-hw-code-prompt">{SB.prompt}</div>

            <div className="m-hw-code-goal">
              <div className="m-hw-code-goal-top">
                <span>跑到这样才算完</span>
                <code>{SB.goalCmd}</code>
                <b className="m-hw-num">
                  {completedCount} / 8
                </b>
              </div>
              <div className="m-hw-code-bar">
                <i style={{ width: `${pct}%` }} data-done={storeDoneAll || undefined} />
              </div>
              <div className="m-hw-code-goal-foot">
                <span>
                  {storeDoneAll
                    ? '8 张三端成品已全部通过像素与安全区回归。'
                    : storePaused
                      ? '已暂停导出，文件保持干净，随时可以继续。'
                      : '沙箱内自动导出，卡住或触及发布边界才会叫你。'}
                </span>
                <div className="m-hw-code-gacts">
                  {!storeDoneAll ? (
                    <>
                      <button
                        type="button"
                        className="m-hw-wp-qact"
                        onClick={() => setStorePaused((v) => !v)}
                      >
                        {storePaused ? '继续' : '停一下'}
                      </button>
                      <button
                        type="button"
                        className="m-hw-wp-sbtn"
                        onClick={() => {
                          setStoreDoneAll(true);
                          setStorePaused(false);
                          onNotice('已跑完剩余 2 张导出并通过全部 8 项校验');
                        }}
                      >
                        跑完剩余 2 张
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="m-hw-wp-qact"
                      onClick={() => setStoreDoneAll(false)}
                    >
                      回到进行中
                    </button>
                  )}
                </div>
              </div>
            </div>

            <ol className="m-hw-code-steps">
              {SB.steps.map((s) => {
                const st = storeDoneAll
                  ? 'ok'
                  : s.id === 'st3' && storePaused
                    ? 'idle'
                    : s.state;
                return (
                  <li key={s.id}>
                    <St k={st} />
                    <div>
                      <b>{s.title}</b>
                      <span>
                        {storeDoneAll && s.id === 'st3'
                          ? 'Mac / iPhone 6.9" / iPad 13"（8 / 8 已就绪）'
                          : storeDoneAll && s.id === 'st4'
                            ? '全部 8 张截图安全区与分辨率通过'
                            : s.detail}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="m-hw-code-right">
            {storeTab === 'assets' ? (
              <div className="m-hw-code-gallery">
                {SB.assets.map((asset) => {
                  const st = storeDoneAll ? 'done' : asset.status;
                  const label = storeDoneAll ? '校验通过' : asset.statusLabel;
                  return (
                    <div key={asset.id} className="m-hw-asset-card">
                      <div className="m-hw-asset-stage" data-dev={asset.device}>
                        {asset.device === 'mac' ? (
                          <div className="m-hw-ast-mac">
                            <div className="m-hw-ast-bar">
                              <i />
                              <i />
                              <i />
                            </div>
                            <div className="m-hw-ast-body">
                              <div className="m-hw-ast-sheet">
                                <span className="m-hw-ast-hero" />
                                <span className="m-hw-ast-ln" />
                                <span className="m-hw-ast-ln is-s" />
                              </div>
                              <div className="m-hw-ast-side" />
                            </div>
                          </div>
                        ) : asset.device === 'iphone' ? (
                          <div className="m-hw-ast-phone">
                            <span className="m-hw-ast-island" />
                            <div className="m-hw-ast-pcard">
                              <b>一句话同步 8 处</b>
                              <span className="m-hw-ast-pdot" />
                            </div>
                            <span className="m-hw-ast-ln" />
                            <span className="m-hw-ast-ln is-s" />
                          </div>
                        ) : asset.device === 'ipad' ? (
                          <div className="m-hw-ast-ipad">
                            <span className="m-hw-ast-kicker">发布作战室</span>
                            <div className="m-hw-ast-tiles">
                              <i />
                              <i />
                              <i />
                            </div>
                          </div>
                        ) : (
                          <div className="m-hw-ast-banner">
                            <b>Nova 3.0</b>
                            <span>4 / 18 正式发布</span>
                          </div>
                        )}
                      </div>
                      <div className="m-hw-asset-meta">
                        <div>
                          <b>{asset.title}</b>
                          <span className="m-hw-num">
                            {asset.label} · {asset.dim}
                          </span>
                        </div>
                        <em data-st={st}>{label}</em>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="m-hw-code-diffview">
                <div className="m-hw-code-diffbar">
                  <code>{SB.diffFile}</code>
                  <span className="m-hw-num">{SB.diffStats}</span>
                </div>
                <pre className="m-hw-code-diff">
                  {SB.diffLines.map((line, i) => (
                    <span key={i} className={`is-${line.kind}`}>
                      {line.text}
                    </span>
                  ))}
                </pre>
                <div className="m-hw-code-checks">
                  <h4>自动评审</h4>
                  {SB.checks.map((c) => (
                    <div key={c.label} className="m-hw-code-chk">
                      <St k="ok" />
                      <span>{c.label}</span>
                      <em>{c.status}</em>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'pages') {
    const activeRows =
      groupBy === 0
        ? [[PD.pages.activeGroup, PD.pages.rows] as const]
        : (
            [
              ['等你', PD.pages.rows.filter((r) => r.state === 'you')],
              ['在办', PD.pages.rows.filter((r) => r.state === 'run')],
              ['放着的', PD.pages.rows.filter((r) => r.state === 'idle')],
            ] as const
          ).filter(([, list]) => list.length > 0);
    return (
      <div className="m-hw-wp-page">
        <header className="m-hw-wp-lh">
          <h3>
            文稿 <span className="m-hw-num">{PD.pages.rows.length}</span>
          </h3>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-tok"
            onClick={() => setGroupBy((v) => (v === 0 ? 1 : 0))}
          >
            {groupBy === 0 ? '原来的分组' : '按状态'}
          </button>
          <button
            type="button"
            className="m-hw-wp-sbtn"
            onClick={() => onNotice('直接开始写就行')}
          >
            <Plus size={13} /> 新建
          </button>
        </header>

        {activeRows.map(([gName, rows]) => (
          <div key={gName} className="m-hw-wp-grp">
            <div className="m-hw-wp-lg">
              <span>{gName}</span>
              <em className="m-hw-num">{rows.length}</em>
            </div>
            <div className="m-hw-wp-lrs">
              {rows.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="m-hw-wp-lr"
                  onClick={() => {
                    if (r.id === 'doc-guest') onOpenView('doc-guests');
                    else onNotice(`已打开文稿「${r.name}」`);
                  }}
                >
                  <span className="m-hw-wp-lead">
                    <St k={r.id === 'doc-guest' && guestDecision ? 'ok' : r.state} />
                  </span>
                  <span className="m-hw-wp-nm">{r.name}</span>
                  <span className="m-hw-wp-x">{r.note}</span>
                  <span className="m-hw-wp-wh">
                    <Owner id={r.owner} />
                  </span>
                  <span className="m-hw-wp-tm m-hw-num">{r.time}</span>
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="m-hw-wp-grp">
          <button
            type="button"
            className="m-hw-wp-lg is-btn"
            aria-expanded={showDonePages}
            onClick={() => setShowDonePages((v) => !v)}
          >
            {showDonePages ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>办完</span>
            <em className="m-hw-num">{PD.pages.doneRows.length}</em>
          </button>
          {showDonePages ? (
            <div className="m-hw-wp-lrs">
              {PD.pages.doneRows.map((r) => (
                <div key={r.name} className="m-hw-wp-lr">
                  <span className="m-hw-wp-lead">
                    <St k="ok" />
                  </span>
                  <span className="m-hw-wp-nm is-low">{r.name}</span>
                  <span className="m-hw-wp-x" />
                  <span className="m-hw-wp-wh">
                    <Owner id={r.owner} />
                  </span>
                  <span className="m-hw-wp-tm m-hw-num">{r.time}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  /* ================= ④ 定价页（Molis Dataset 旗舰表格与公式工作台） ================= */
  if (view === 'tables') {
    const rows = mergedTable ? [...PD.tables.rows, PD.tables.mergeRow] : [...PD.tables.rows];
    const totalLocked = rows.reduce((acc, r) => acc + r.locked, 0);
    const totalCap = rows.reduce((acc, r) => acc + r.cap, 0);
    const totalRevenue = rows.reduce((acc, r) => acc + r.locked * r.unitPrice, 0);
    const fillRate = ((totalLocked / totalCap) * 100).toFixed(1);
    const activeRow = rows[Math.min(selectedTierIdx, rows.length - 1)] ?? rows[0];

    return (
      <div className="m-hw-wp-page is-wide">
        <header className="m-hw-wp-topbar">
          <button type="button" className="m-hw-wp-crumb" onClick={onBackHome}>
            <ChevronLeft size={14} /> Nova 3.0 发布
          </button>
          <span className="m-hw-wp-sep" aria-hidden="true">
            /
          </span>
          <b className="m-hw-tb-title">{PD.tables.title}</b>
          <span className="m-hw-tb-signoff">
            <St k="ok" /> {PD.tables.sub}
          </span>
          <span className="m-hw-sp" />
          <div className="m-hw-code-seg" role="tablist" aria-label="表格视图">
            <button
              type="button"
              role="tab"
              aria-selected={tableMode === 'summary'}
              data-on={tableMode === 'summary' || undefined}
              onClick={() => setTableMode('summary')}
            >
              按档位汇总
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tableMode === 'orders'}
              data-on={tableMode === 'orders' || undefined}
              onClick={() => setTableMode('orders')}
            >
              逐笔预购
            </button>
          </div>
          <button
            type="button"
            className="m-hw-wp-qact"
            onClick={() => {
              setSlideId('s04');
              onOpenView('ppt');
            }}
          >
            <Columns2 size={13} /> 看联动图表
          </button>
        </header>

        <div className="m-hw-tb-kpis">
          <div>
            <span>已锁单总计</span>
            <b className="m-hw-num">{totalLocked.toLocaleString()}</b>
            <em>位预购用户</em>
          </div>
          <div>
            <span>预计首发营收</span>
            <b className="m-hw-num">¥{totalRevenue.toLocaleString()}</b>
            <em>不含退改预留</em>
          </div>
          <div>
            <span>首批配额售罄率</span>
            <b className="m-hw-num">{fillRate}%</b>
            <em>余 {(totalCap - totalLocked).toLocaleString()} 席</em>
          </div>
        </div>

        {tableMode === 'summary' ? (
          <>
            <div className="m-hw-tb-fx">
              <span className="m-hw-tb-fxtag">fx</span>
              <span className="m-hw-tb-cellref m-hw-num">
                C{Math.min(selectedTierIdx, rows.length - 1) + 2}
              </span>
              <code>{activeRow.formula}</code>
              <em>实时同步自 nova.molis.ai/preorder</em>
            </div>

            <div className="m-hw-tb-sheet">
              <table className="m-hw-wp-tb is-rich">
                <thead>
                  <tr>
                    <th className="m-hw-tb-idx">#</th>
                    <th>档位</th>
                    <th>公开售价</th>
                    <th className="ra">已锁单</th>
                    <th className="ra">首批容量</th>
                    <th>售罄进度</th>
                    <th className="ra">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const ratio = Math.round((r.locked / r.cap) * 100);
                    const sel = idx === Math.min(selectedTierIdx, rows.length - 1);
                    return (
                      <tr
                        key={r.id}
                        data-sel={sel || undefined}
                        onClick={() => setSelectedTierIdx(idx)}
                      >
                        <td className="m-hw-tb-idx m-hw-num">{idx + 1}</td>
                        <td>
                          <span className="b">{r.tier}</span>
                          <small className="m-hw-tb-aud">{r.audience}</small>
                        </td>
                        <td className="m-hw-num">{r.price}</td>
                        <td className="ra m-hw-num b">{r.locked.toLocaleString()}</td>
                        <td className="ra m-hw-num">{r.cap.toLocaleString()}</td>
                        <td aria-label={`售罄进度 ${ratio}%`}>
                          <div className="m-hw-tb-prog">
                            <span className="m-hw-tb-track">
                              <i
                                style={{ width: `${ratio}%` }}
                                data-hot={ratio >= 83 || undefined}
                              />
                            </span>
                            <span className="m-hw-num">{ratio}%</span>
                          </div>
                        </td>
                        <td className="ra">
                          <span
                            className="m-hw-tb-st"
                            data-hot={r.status === '接近满额' ? 'warn' : r.status === '新同步' ? 'new' : undefined}
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="m-hw-tb-idx">∑</td>
                    <td>合计</td>
                    <td className="m-hw-wp-dash">—</td>
                    <td className="ra m-hw-num">{totalLocked.toLocaleString()}</td>
                    <td className="ra m-hw-num">{totalCap.toLocaleString()}</td>
                    <td className="m-hw-num">{fillRate}%</td>
                    <td className="ra" aria-label="法务签核：苏禾">
                      <Owner id="su" />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="m-hw-wp-tfoot">
              {mergedTable ? (
                <>
                  <span>已并入「首批内测专享」36 位锁单，总营收与 Keynote 第 4 页已联动</span>
                  <button
                    type="button"
                    className="m-hw-wp-qact"
                    onClick={() => onMergedTable(false)}
                  >
                    还原
                  </button>
                </>
              ) : (
                <>
                  <span>{PD.tables.mergePrompt}</span>
                  <button
                    type="button"
                    className="m-hw-wp-sbtn"
                    onClick={() => {
                      onMergedTable(true);
                      onNotice('已并入 36 位内测专享锁单，合计与营收已自动重算');
                    }}
                  >
                    并进来
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="m-hw-tb-sheet">
            <table className="m-hw-wp-tb is-rich">
              <thead>
                <tr>
                  <th>单号</th>
                  <th>预购人</th>
                  <th>档位</th>
                  <th className="ra">实付</th>
                  <th className="ra">来源</th>
                  <th className="ra">时间</th>
                </tr>
              </thead>
              <tbody>
                {PD.tables.liveOrders.map((o) => (
                  <tr key={o.order} data-sel={o.fresh || undefined}>
                    <td className="m-hw-num">{o.order}</td>
                    <td className="b">{o.buyer}</td>
                    <td>{o.tier}</td>
                    <td className="ra m-hw-num">{o.amount}</td>
                    <td className="ra">{o.source}</td>
                    <td className="ra m-hw-num">{o.when}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  /* ================= ② 发布会 Keynote 定稿（旗舰双栏演示工作室） ================= */
  if (view === 'ppt') {
    const chartStale = !frozenChart && mergedTable !== chartSyncedMerged;
    const chartRows = chartSyncedMerged
      ? [...PD.tables.rows, PD.tables.mergeRow]
      : [...PD.tables.rows];
    const chartTotal = chartRows.reduce((s, r) => s + r.locked, 0);
    const maxVal = Math.max(...chartRows.map((r) => r.locked));

    return (
      <div className="m-hw-wp-page is-wide">
        <header className="m-hw-wp-topbar">
          <button type="button" className="m-hw-wp-crumb" onClick={onBackHome}>
            <ChevronLeft size={14} /> Nova 3.0 发布
          </button>
          <span className="m-hw-wp-sep" aria-hidden="true">
            /
          </span>
          <b className="m-hw-tb-title">{PD.ppt.title}</b>
          <span className="m-hw-wp-lsub">{PD.ppt.version}</span>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-qact"
            onClick={() => onOpenView('tables')}
          >
            <Table2 size={13} /> 看定价表
          </button>
          <span className="m-hw-wp-swlbl">
            <span>定稿冻结</span>
            <button
              type="button"
              role="switch"
              aria-label="定稿冻结"
              aria-checked={frozenChart}
              className="m-hw-sw"
              onClick={() => setFrozenChart((v) => !v)}
            >
              <i />
            </button>
          </span>
        </header>

        <div className="m-hw-ppt-studio">
          <aside className="m-hw-ppt-rail" aria-label="幻灯片目录">
            {PD.ppt.slides.map((s) => {
              const cur = s.id === slideId;
              return (
                <button
                  key={s.id}
                  type="button"
                  className="m-hw-ppt-thumb"
                  aria-current={cur || undefined}
                  onClick={() => setSlideId(s.id)}
                >
                  <div className="m-hw-ppt-mini" data-slide={s.id}>
                    {s.id === 's01' ? (
                      <>
                        <span className="m-hw-pm-moon" />
                        <b>Nova 3.0</b>
                      </>
                    ) : s.id === 's04' ? (
                      <div className="m-hw-pm-bars">
                        <i style={{ width: '82%' }} />
                        <i style={{ width: '54%' }} />
                        <i style={{ width: '16%' }} />
                      </div>
                    ) : s.id === 's07' ? (
                      <div className="m-hw-pm-sync">
                        <span />
                        <div className="m-hw-pm-cards">
                          <i />
                          <i />
                        </div>
                      </div>
                    ) : (
                      <div className="m-hw-pm-road">
                        <i />
                        <i />
                        <i />
                      </div>
                    )}
                  </div>
                  <div className="m-hw-ppt-tmeta">
                    <span className="m-hw-num">{s.num}</span>
                    <b>{s.name}</b>
                    {s.id === 's07' ? <em className="is-live">配图中</em> : null}
                    {s.id === 's04' && chartStale ? <em className="is-stale">旧</em> : null}
                  </div>
                </button>
              );
            })}
          </aside>

          <div className="m-hw-ppt-main">
            {slideId === 's07' ? (
              <div className="m-hw-ppt-canvas is-s07" data-before={slide7Before || undefined}>
                <div className="m-hw-ppt-cmeta">
                  <span>07 · COLLABORATION</span>
                  <em>{slide7Before ? '改前旧稿（已撤下离线模式卖点）' : '设计 Agent · 刚刚替换'}</em>
                </div>
                {slide7Before ? (
                  <div className="m-hw-ppt-s07-old">
                    <h4>全功能离线模式</h4>
                    <p>无网环境本地完整读写与同步（已随决策顺延至 3.1，此页不再上台）</p>
                    <div className="m-hw-ppt-oldtag">已由发布群指令撤除 · 切换「改后新版」预览</div>
                  </div>
                ) : (
                  <div className="m-hw-ppt-s07-grid">
                    <div className="m-hw-ppt-s07-copy">
                      <h4>
                        一句话落地，
                        <br />
                        八处同步跟进。
                      </h4>
                      <p>在讨论里定下变更，网页、演示、定价与客服知识库在同一套上下文里自动对齐。</p>
                    </div>
                    <div className="m-hw-ppt-s07-art">
                      <div className="m-hw-ppt-node is-lead">
                        <span>发布页</span>
                        <em>文案 Agent · 已更新</em>
                      </div>
                      <div className="m-hw-ppt-node">
                        <span>定价对比表</span>
                        <em>数据 Agent · 已同步</em>
                      </div>
                      <div className="m-hw-ppt-node">
                        <span>客服知识库</span>
                        <em>客服 Agent · 3 篇就绪</em>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {slideId === 's04' ? (
              <div className="m-hw-ppt-canvas is-s04">
                <div className="m-hw-ppt-s04-top">
                  <div>
                    <span className="m-hw-ppt-kicker">04 · PREORDER TRACTION</span>
                    <h4>{PD.ppt.chartTitle}</h4>
                  </div>
                  <div className="m-hw-ppt-big">
                    <b className="m-hw-num">{chartTotal.toLocaleString()}</b>
                    <span>已锁单人数</span>
                  </div>
                </div>
                <div className="m-hw-ppt-hbars">
                  {chartRows.map((row) => {
                    const share = Math.round((row.locked / chartTotal) * 100);
                    const width = Math.max(8, Math.round((row.locked / maxVal) * 100));
                    return (
                      <div key={row.id} className="m-hw-ppt-hbar">
                        <div className="m-hw-ppt-hbl">
                          <b>{row.tier}</b>
                          <span className="m-hw-num">{row.price}</span>
                        </div>
                        <div className="m-hw-ppt-hbtrack">
                          <i
                            style={{ width: `${width}%` }}
                            data-top={row.locked === maxVal || undefined}
                          />
                        </div>
                        <div className="m-hw-ppt-hbr m-hw-num">
                          <b>{row.locked}</b>
                          <span>{share}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {slideId === 's01' ? (
              <div className="m-hw-ppt-canvas is-s01">
                <ProjectCoverArt />
                <div className="m-hw-ppt-s01-copy">
                  <span>2026 · 04 · 18 · 14:00</span>
                  <h4>Nova 3.0</h4>
                  <p>重新定义人和 AI 一起工作的方式</p>
                </div>
              </div>
            ) : null}

            {slideId === 's18' ? (
              <div className="m-hw-ppt-canvas is-s18">
                <span className="m-hw-ppt-kicker is-dark">18 · ROADMAP & COMMITMENT</span>
                <h4>4 月 18 日准时交付，3.1 免费升级。</h4>
                <div className="m-hw-ppt-road">
                  {PD.ppt.roadmap.map((r, i) => (
                    <div key={r.date} className="m-hw-ppt-rstep" data-cur={i === 0 || undefined}>
                      <span className="m-hw-num">{r.date}</span>
                      <b>{r.title}</b>
                      <p>{r.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="m-hw-ppt-foot">
              {slideId === 's07' ? (
                <>
                  <span className="m-hw-ppt-finfo">
                    <St k="run" /> 设计 Agent 正在精修第 7 页配图 · 源自「撤除离线模式」变更
                  </span>
                  <div className="m-hw-code-seg">
                    <button
                      type="button"
                      data-on={!slide7Before || undefined}
                      onClick={() => setSlide7Before(false)}
                    >
                      改后新版
                    </button>
                    <button
                      type="button"
                      data-on={slide7Before || undefined}
                      onClick={() => setSlide7Before(true)}
                    >
                      改前旧版
                    </button>
                  </div>
                </>
              ) : slideId === 's04' ? (
                <>
                  <span className="m-hw-ppt-finfo">
                    {frozenChart
                      ? '已定稿冻结：定价表再改也不会改动这一页'
                      : chartStale
                        ? '定价表刚有变动，未自动改动排好的页——点右侧手动刷新'
                        : '和《定价页》数据一致'}
                  </span>
                  {chartStale ? (
                    <button
                      type="button"
                      className="m-hw-doc-pri"
                      onClick={() => {
                        setChartSyncedMerged(mergedTable);
                        onNotice('已按最新《定价页》数据刷新第 4 页图表');
                      }}
                    >
                      刷新图表
                    </button>
                  ) : null}
                </>
              ) : (
                <span className="m-hw-ppt-finfo">
                  第 {PD.ppt.slides.find((s) => s.id === slideId)?.num} 页 / 共 18 页 · 16:9 4K 舞台比例
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'feed') {
    return (
      <div className="m-hw-wp-page">
        <header className="m-hw-wp-lh">
          <h3>
            资料与来信 <span className="m-hw-num">{PD.feed.length}</span>
          </h3>
        </header>
        <div className="m-hw-wp-lrs">
          {PD.feed.map((item) => (
            <button
              key={item.name}
              type="button"
              className="m-hw-wp-lr"
              onClick={() => onNotice(`已打开「${item.name}」`)}
            >
              <span className="m-hw-wp-nm">
                {item.name}
                <small>{item.summary}</small>
              </span>
              <span className="m-hw-wp-src">{item.source}</span>
              <span className="m-hw-wp-tm m-hw-num">{item.time}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (view === 'todos') {
    const openCount =
      PD.todos.items.filter((t) => !todoDone[t.id]).length +
      PD.todos.waiting.reduce((acc, w) => acc + w.items.length, 0);
    return (
      <div className="m-hw-wp-page">
        <header className="m-hw-wp-lh">
          <h3>
            待办 <span className="m-hw-num">{openCount}</span>
          </h3>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-sbtn"
            onClick={() => onNotice('在下面输入框说一句就能加待办')}
          >
            <Plus size={13} /> 加一条
          </button>
        </header>

        <div className="m-hw-wp-grp">
          <div className="m-hw-wp-lg">
            <span>要做的</span>
            <em className="m-hw-num">{PD.todos.items.length}</em>
          </div>
          <div className="m-hw-wp-lrs">
            {PD.todos.items.map((t) => {
              const done = Boolean(todoDone[t.id]);
              return (
                <button
                  key={t.id}
                  type="button"
                  className="m-hw-wp-lr"
                  aria-pressed={done}
                  onClick={() => setTodoDone((m) => ({ ...m, [t.id]: !m[t.id] }))}
                >
                  <span className="m-hw-wp-lead">
                    <St k={done ? 'ok' : 'idle'} />
                  </span>
                  <span className={`m-hw-wp-nm${done ? ' is-low' : ''}`}>{t.name}</span>
                  <span className="m-hw-wp-x">{t.note}</span>
                  <span className="m-hw-wp-wh">
                    <Owner id={t.owner} />
                  </span>
                  <span className="m-hw-wp-tm m-hw-num">{t.time}</span>
                </button>
              );
            })}
          </div>
        </div>

        {PD.todos.waiting.map((w) => (
          <div key={w.id} className="m-hw-wp-grp">
            <div className="m-hw-wp-lg">
              <Avatar id={w.who} />
              <span>等{people[w.who].name}</span>
              <em className="m-hw-num">{w.items.length}</em>
              <span className="m-hw-sp" />
              {nudged[w.id] ? (
                <span className="m-hw-wp-nudged">催过了，刚刚</span>
              ) : (
                <button
                  type="button"
                  className="m-hw-wp-sbtn"
                  onClick={() => {
                    setNudged((m) => ({ ...m, [w.id]: true }));
                    onNotice(`已按你的口吻起草给${people[w.who].name}的催问`);
                  }}
                >
                  催一下
                </button>
              )}
            </div>
            <div className="m-hw-wp-lrs">
              {w.items.map((it) => (
                <div key={it.name} className="m-hw-wp-lr">
                  <span className="m-hw-wp-lead">
                    <St k="idle" />
                  </span>
                  <span className="m-hw-wp-nm">{it.name}</span>
                  <span className="m-hw-wp-tm m-hw-num">{it.days}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="m-hw-wp-grp">
          <button
            type="button"
            className="m-hw-wp-lg is-btn"
            aria-expanded={showDoneTodos}
            onClick={() => setShowDoneTodos((v) => !v)}
          >
            {showDoneTodos ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>办完</span>
            <em className="m-hw-num">{PD.todos.done.length}</em>
          </button>
          {showDoneTodos ? (
            <div className="m-hw-wp-lrs">
              {PD.todos.done.map((d) => (
                <div key={d.name} className="m-hw-wp-lr">
                  <span className="m-hw-wp-lead">
                    <St k="ok" />
                  </span>
                  <span className="m-hw-wp-nm is-low">{d.name}</span>
                  <span className="m-hw-wp-tm m-hw-num">{d.time}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (view === 'cal') {
    const count = PD.cal.reduce((acc, d) => acc + d.events.length, 0);
    return (
      <div className="m-hw-wp-page">
        <header className="m-hw-wp-lh">
          <h3>
            日历 <span className="m-hw-num">{count}</span>
          </h3>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-sbtn"
            onClick={() => onNotice('直接开始写就行')}
          >
            <Plus size={13} /> 加一件
          </button>
        </header>
        {PD.cal.map((day) => (
          <div key={day.day} className="m-hw-wp-grp">
            <div className="m-hw-wp-lg">
              <span>{day.day}</span>
              <em className="m-hw-num">{day.events.length}</em>
            </div>
            <div className="m-hw-wp-lrs">
              {day.events.map((ev) => (
                <div key={ev.name} className="m-hw-wp-lr">
                  <span className="m-hw-wp-lead">
                    <St k="idle" />
                  </span>
                  <span className="m-hw-wp-nm">{ev.name}</span>
                  <span className="m-hw-wp-x">{ev.note}</span>
                  <span className="m-hw-wp-tm m-hw-num">{ev.time}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (view === 'coding') {
    return (
      <div className="m-hw-wp-page">
        <header className="m-hw-wp-lh">
          <h3>
            会话 <span className="m-hw-num">{PD.coding.projectRows.length + PD.coding.outsideRows.length}</span>
          </h3>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-sbtn"
            onClick={() => onNotice('已准备新建开发会话')}
          >
            <Plus size={13} /> 新会话
          </button>
        </header>
        <div className="m-hw-wp-grp">
          <div className="m-hw-wp-lg">
            <span>{PD.coding.projectGroup}</span>
            <em className="m-hw-num">{PD.coding.projectRows.length}</em>
          </div>
          <div className="m-hw-wp-lrs">
            {PD.coding.projectRows.map((r) => (
              <button
                key={r.name}
                type="button"
                className="m-hw-wp-lr"
                onClick={() => {
                  if (r.name.includes('应用商店')) onOpenView('code-store');
                  else onNotice(`已打开开发会话「${r.name}」`);
                }}
              >
                <span className="m-hw-wp-lead">
                  <St k={r.state} />
                </span>
                <span className="m-hw-wp-nm">{r.name}</span>
                <span className="m-hw-wp-x">{r.note}</span>
                <span className="m-hw-wp-wh">
                  <Owner id={r.owner} />
                </span>
                <span className="m-hw-wp-tm m-hw-num">{r.time}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="m-hw-wp-grp">
          <div className="m-hw-wp-lg">
            <span>外部工具里的</span>
            <em className="m-hw-num">{PD.coding.outsideRows.length}</em>
          </div>
          <div className="m-hw-wp-lrs">
            {PD.coding.outsideRows.map((r) => (
              <div key={r.name} className="m-hw-wp-lr">
                <span className="m-hw-wp-lead">
                  <St k={r.state} />
                </span>
                <span className="m-hw-wp-nm">{r.name}</span>
                <span className="m-hw-wp-x">{r.note}</span>
                <span className="m-hw-wp-tm m-hw-num">{r.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'flows') {
    return (
      <div className="m-hw-wp-page">
        <header className="m-hw-wp-lh">
          <h3>{PD.flows.title}</h3>
          <span className="m-hw-sp" />
          <button
            type="button"
            className="m-hw-wp-qact"
            onClick={() => setFlowTried(true)}
          >
            <Play size={12} /> {flowTried ? '再试一次' : '试跑一次'}
          </button>
          <button
            type="button"
            role="switch"
            aria-label="开着"
            aria-checked={flowOn}
            className="m-hw-sw"
            onClick={() => setFlowOn((v) => !v)}
          >
            <i />
          </button>
        </header>

        <ol className="m-hw-wp-flow">
          <li>
            <span className="m-hw-wp-fnum">1</span>
            <div>
              <b>
                <button
                  type="button"
                  className="m-hw-wp-tok"
                  onClick={() => setFlowTrigIdx((i) => (i + 1) % PD.flows.triggers.length)}
                >
                  {PD.flows.triggers[flowTrigIdx]}
                </button>{' '}
                开始
              </b>
            </div>
          </li>
          <li>
            <span className="m-hw-wp-fnum">2</span>
            <div>
              <b>在「Nova 3.0 发布」里扫出受影响的对外材料</b>
              <div className="m-hw-wp-fbox">
                {PD.flows.hits.map((h) => (
                  <div key={h.place}>
                    <span>{h.place}</span>
                    <em>{h.status}</em>
                  </div>
                ))}
              </div>
            </div>
          </li>
          <li>
            <span className="m-hw-wp-fnum">3</span>
            <div>
              <b>等我确认</b>
              <span>不点头就不会对外发</span>
            </div>
          </li>
          <li>
            <span className="m-hw-wp-fnum">4</span>
            <div>
              <b>
                同步到{' '}
                <button
                  type="button"
                  className="m-hw-wp-tok"
                  onClick={() => setFlowTargetIdx((i) => (i + 1) % PD.flows.targets.length)}
                >
                  {PD.flows.targets[flowTargetIdx]}
                </button>
              </b>
              {flowTried ? (
                <p className="m-hw-wp-ftry">试跑完成：查出 3 处改动，对外发送已暂停等待确认。</p>
              ) : null}
            </div>
          </li>
        </ol>
      </div>
    );
  }

  // all-plugins（1:1 对齐 b-run.js REG.plugins.render）
  const allItems = [
    ...homeExplorer.pluginsPanel.inUse.map((p) => ({ ...p, inUse: true })),
    ...homeExplorer.pluginsPanel.addable.map((p) => ({
      ...p,
      inUse: Boolean(addedPlugins[p.id]),
      view: undefined as HomePluginViewId | undefined,
    })),
  ];
  const groups =
    pluginSort === 0
      ? (
          [
            ['写作', allItems.filter((p) => p.category === '写作')],
            ['计划', allItems.filter((p) => p.category === '计划')],
            ['数据', allItems.filter((p) => p.category === '数据')],
            ['开发', allItems.filter((p) => p.category === '开发')],
            [
              '资讯与自动化',
              allItems.filter((p) => p.category === '资讯' || p.category === '自动化'),
            ],
          ] as const
        )
      : ([
          ['应用自带', allItems],
          [
            '你做的',
            [
              {
                id: 'war-made',
                icon: 'flag',
                name: '发布作战室',
                desc: '一屏盯住倒计时、排期与撞期告警',
                category: '计划',
                inUse: true,
                view: undefined as HomePluginViewId | undefined,
              },
            ],
          ],
        ] as const);

  return (
    <div className="m-hw-wp-page">
      <header className="m-hw-wp-lh">
        <h3>插件</h3>
        <span className="m-hw-sp" />
        <button
          type="button"
          className="m-hw-wp-tok"
          onClick={() => setPluginSort((v) => (v === 0 ? 1 : 0))}
        >
          {pluginSort === 0 ? '按用途分' : '按来源分'}
        </button>
        <button
          type="button"
          className="m-hw-wp-qact"
          onClick={onJumpBuilder}
        >
          <PenLine size={13} /> 自己做一个
        </button>
      </header>

      <div className="m-hw-wp-pklist">
        {groups.map(([gName, list]) => (
          <div key={gName} className="m-hw-wp-pkgrp">
            <p className="m-hw-wp-pkgh">{gName}</p>
            <div className="m-hw-wp-pkgrid">
              {list.map((pl) => (
                <div key={pl.id} className="m-hw-wp-pkrow">
                  <span className="m-hw-pki">
                    <PluginGlyph name={pl.icon} size={15} />
                  </span>
                  <div className="m-hw-wp-pknm">
                    <b>{pl.name}</b>
                    <span>{pl.desc}</span>
                  </div>
                  {pl.inUse ? (
                    <button
                      type="button"
                      className="m-hw-wp-qact"
                      onClick={() => {
                        if (pl.view) onOpenView(pl.view);
                        else if (pl.id === 'war-made') onJumpBuilder();
                        else onNotice(`「${pl.name}」已在 Nova 3.0 发布中启用`);
                      }}
                    >
                      打开
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="m-hw-wp-sbtn"
                      onClick={() => onAddPlugin(pl.id, pl.name)}
                    >
                      添加
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const ASSISTANT_PORTRAIT = media['home-avatar-assistant'];

function AssistantPortrait({ size, className }: { size: number; className?: string }) {
  const srcSet = ASSISTANT_PORTRAIT.srcset.map(([src, w]) => `${src} ${w}w`).join(', ');
  return (
    <img
      src={ASSISTANT_PORTRAIT.src}
      srcSet={srcSet}
      sizes={`${size * 2}px`}
      width={size}
      height={size}
      alt=""
      decoding="async"
      className={className}
      style={{ backgroundColor: ASSISTANT_PORTRAIT.avg }}
    />
  );
}

/** 个人助理（方向 C-v3：拟人化专属副手晨间交班 + 跨项目记忆增量 + 个人记忆演化 + 唯一待拍板卡） */
function AssistantStage({
  decision,
  onDecide,
  offerState,
  onOfferState,
  desktop,
}: {
  decision: DecisionId | null;
  onDecide: (id: DecisionId | null) => void;
  offerState: Record<string, OfferStatus>;
  onOfferState: (id: string, next: OfferStatus | null) => void;
  desktop: boolean;
}) {
  const A = assistantCase;
  const [memScope, setMemScope] = useState<'global' | 'project' | 'skip' | null>(null);
  const chosen = A.gate.options.find((o) => o.id === decision);
  const memCount = A.memoryBaseCount + (memScope === 'global' || memScope === 'project' ? 1 : 0);
  const learnedScope = A.memoryLearn.scopes.find((s) => s.id === memScope);

  return (
    <div className="m-hw-brief-split">
      {/* 左纸：拟人化专属副手晨间交班 + 四拍差异化能力时间轴（持续闭环 / 跨项目记忆 / 主动起稿 / 底部记忆演化） */}
      <section className="m-hw-brief-paper" aria-label={A.name}>
        <header className="m-hw-as-hero">
          <div className="m-hw-as-av" aria-hidden="true">
            <AssistantPortrait size={52} />
          </div>
          <div className="m-hw-as-intro">
            <div className="m-hw-as-meta">
              <div className="m-hw-as-id">
                <b>{A.name}</b>
              </div>
              <span className="m-hw-as-clock m-hw-num">{A.timeSub}</span>
            </div>

            <p className="m-hw-as-say">
              {A.greetingLead}
              <em>{A.greetingSoft}</em>
            </p>

            <div className="m-hw-as-watch">
              {A.watch.map((w) => (
                <span key={w.id} className={w.active ? 'is-on' : undefined}>
                  <i data-tone={w.tone} aria-hidden="true" />
                  {w.label}
                </span>
              ))}
              <em className="r">
                <i className="m-hw-as-pulse" aria-hidden="true" />
                {A.onlineNote}
              </em>
            </div>
          </div>
        </header>

        <div className="m-hw-as-body">
          <div className="m-hw-as-tl">
            {A.timeline.map((item, idx) => {
              const isDone = item.kind === 'done';
              const st = isDone ? undefined : offerState[item.id];
              return (
                <div
                  key={item.id}
                  className="m-hw-as-row"
                  data-idx={idx}
                  data-tone={item.tone}
                >
                  <div className="m-hw-as-time">
                    <b className="m-hw-num">{item.time}</b>
                    <span>{item.day}</span>
                  </div>
                  <div className="m-hw-as-node" aria-hidden="true">
                    <span
                      className={`m-hw-as-dot is-${item.tone}${isDone || st === 'done' ? ' is-done' : ''}`}
                    >
                      {isDone || st === 'done' ? <Check size={10} strokeWidth={2.5} /> : null}
                    </span>
                  </div>
                  <div
                    className={`m-hw-as-card is-${item.tone}`}
                    data-state={st || undefined}
                  >
                    <div className="m-hw-as-main">
                      <div className="m-hw-as-caprow">
                        <span className={`m-hw-as-badge is-${item.tone}`}>
                          <i aria-hidden="true" />
                          {st === 'done' ? '已处理' : item.ability}
                        </span>
                        {isDone ? (
                          <span className="m-hw-as-donepill">{item.donePill}</span>
                        ) : null}
                      </div>
                      <b className="m-hw-as-headline">
                        {st === 'done' && !isDone ? item.doneText : item.title}
                      </b>

                      {/* 形态 1：持续闭环 — 4 页逐项打勾回执条 */}
                      {'checks' in item ? (
                        <div className="m-hw-as-checks">
                          {item.checks.map((ck) => (
                            <span key={ck}>
                              <Check size={10} strokeWidth={2.6} aria-hidden="true" />
                              {ck}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {/* 形态 2：跨项目记忆 — 源头到当前文档的情报桥 */}
                      {!st && 'bridgeFrom' in item ? (
                        <div className="m-hw-as-bridge">
                          <span className="m-hw-as-br-src">{item.bridgeFrom}</span>
                          <ArrowRight size={11} aria-hidden="true" />
                          <span className="m-hw-as-br-dst">{item.bridgeTo}</span>
                        </div>
                      ) : null}

                      {/* 形态 3：主动起稿 — 按个人口吻直接写好的消息原句草稿 */}
                      {!st && 'draftQuote' in item ? (
                        <div className="m-hw-as-draft">
                          <p>{item.draftQuote}</p>
                          <span>{item.draftHint}</span>
                        </div>
                      ) : null}
                    </div>

                    {!isDone ? (
                      <div className="m-hw-as-act">
                        {st ? (
                          <button
                            type="button"
                            className="m-hw-wp-qbtn"
                            onClick={() => onOfferState(item.id, null)}
                          >
                            {st === 'done' ? '撤销' : '恢复'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="m-hw-wp-btn"
                              onClick={() => onOfferState(item.id, 'done')}
                            >
                              {item.action}
                            </button>
                            <button
                              type="button"
                              className="m-hw-wp-qbtn"
                              onClick={() => onOfferState(item.id, 'skip')}
                            >
                              不用
                            </button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="m-hw-as-learn" data-state={memScope || undefined}>
            <span className="m-hw-as-learn-ic" aria-hidden="true">
              {learnedScope ? <Check size={12} strokeWidth={2.4} /> : <Sparkles size={12} />}
            </span>
            <div className="m-hw-as-learn-tx">
              {learnedScope ? (
                <b>{learnedScope.doneText}</b>
              ) : memScope === 'skip' ? (
                <span>已忽略这条习惯建议，后续不再重复提。</span>
              ) : (
                <>
                  <b>{A.memoryLearn.lead}</b> {A.memoryLearn.text}
                </>
              )}
            </div>
            <div className="m-hw-as-learn-acts">
              {memScope ? (
                <button
                  type="button"
                  className="m-hw-wp-qbtn"
                  onClick={() => setMemScope(null)}
                >
                  {memScope === 'skip' ? '恢复' : '撤销'}
                </button>
              ) : (
                <>
                  {A.memoryLearn.scopes.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      className="m-hw-as-chip"
                      onClick={() => setMemScope(sc.id)}
                    >
                      {sc.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="m-hw-wp-qbtn"
                    onClick={() => setMemScope('skip')}
                  >
                    不用
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 右侧承托区：第 1–3 拍安静同步点亮当前正在演示的助理能力；第 4 拍淡出并升起真实拍板卡 */}
      <div className="m-hw-as-desk">
        {desktop ? (
          <div className="m-hw-as-guide" aria-hidden="true">
            <span className="m-hw-as-guide-k">个人助理在替你做的 4 件事</span>
            <ol className="m-hw-as-guide-list">
              {A.beatGuide.map((g, gi) => (
                <li key={g.num} data-gi={gi} data-tone={g.tone}>
                  <span className="m-hw-as-guide-num m-hw-num">{g.num}</span>
                  <div>
                    <b>{g.name}</b>
                    <span>{g.desc}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        <section
          className="m-hw-confirm-card"
          data-done={chosen ? true : undefined}
          aria-label={A.gate.title}
        >
          <header className="m-hw-confirm-hd">
            <span className="m-hw-confirm-title">
              <St k={chosen ? 'ok' : 'you'} />
              <b>{chosen ? '已确认' : A.gate.title}</b>
              {chosen ? null : <em className="m-hw-num">{A.gate.count}</em>}
            </span>
            <span className="m-hw-confirm-rule">{A.gate.ruleNote}</span>
          </header>

          <div className="m-hw-confirm-body">
            <span className="m-hw-confirm-org">
              <Mail size={12} aria-hidden="true" />
              {A.gate.source}
            </span>

            <h3>{chosen ? A.gate.doneTitle(chosen.label) : A.gate.ask}</h3>

            <div className="m-hw-as-rnote">
              <AssistantPortrait size={20} className="m-hw-as-rnote-av" />
              <span>
                {A.gate.assistantNoteLead}
                <b>{A.gate.assistantNoteFocus}</b>
                {A.gate.assistantNoteTail}
              </span>
            </div>

            {chosen ? (
              <div className="m-hw-confirm-done">
                <div className="m-hw-confirm-bar" aria-hidden="true">
                  <i />
                </div>
                <ul className="m-hw-confirm-runs">
                  {A.gate.doneSteps.map((step) => (
                    <li key={step}>
                      <St k="ok" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="m-hw-wp-btn m-hw-confirm-undo"
                  onClick={() => onDecide(null)}
                >
                  改选方案
                </button>
              </div>
            ) : (
              <div className="m-hw-confirm-ops">
                {A.gate.options.map((o, idx) => (
                  <button
                    key={o.id}
                    type="button"
                    className={`m-hw-confirm-op${'rec' in o ? ' is-pri' : ''}`}
                    onClick={() => onDecide(o.id as DecisionId)}
                  >
                    <span>
                      <b>{o.label}</b>
                      <small>{o.desc}</small>
                    </span>
                    <kbd>{idx + 1}</kbd>
                  </button>
                ))}
              </div>
            )}

            <footer className="m-hw-confirm-foot">
              <span className="m-hw-confirm-mem">
                <BookOpen size={12} aria-hidden="true" />
                已调用 <b className="m-hw-num">{memCount}</b> 条项目与个人记忆
              </span>
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}

function CosmosTile({
  card,
  duplicate,
  onSelect,
}: {
  card: CosmosCard;
  duplicate?: boolean;
  onSelect?: (card: CosmosCard, el: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      className={`m-hw-ctile${card.tall ? ' is-tall' : ''}`}
      data-tile={card.id}
      data-skin={skinOf(card.id)}
      tabIndex={duplicate ? -1 : 0}
      aria-hidden={duplicate || undefined}
      aria-label={`展开「${card.name}」完整工作台`}
      onClick={(e) => onSelect?.(card, e.currentTarget)}
    >
      <span className="m-hw-tile-h">
        <i />
        <span className="m-hw-tile-title">{card.name}</span>
        <span className="m-hw-tile-open" aria-hidden="true">
          <Maximize2 size={10} />
          展开
        </span>
      </span>
      <div className="m-hw-tile-b">
        <PluginVisual id={card.id} />
      </div>
    </button>
  );
}

const RIGHT_TOOLS: readonly { id: SideToolId; label: string }[] = [
  { id: 'shelf', label: '置物架' },
  { id: 'idea', label: '灵光' },
  { id: 'things', label: '资料' },
  { id: 'web', label: '浏览器' },
  { id: 'pc', label: '电脑' },
  { id: 'talk', label: '讨论' },
];

function RightToolGlyph({ id }: { id: SideToolId }) {
  return <WorkbenchSideGlyph id={id} size={14} />;
}

export function HomeWorkStage() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const winboxRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const cosmosRef = useRef<HTMLDivElement>(null);
  const orbitCanvasRef = useRef<HTMLCanvasElement>(null);
  const capTextRef = useRef<HTMLSpanElement>(null);
  const capRef = useRef<HTMLParagraphElement>(null);
  const chapBarRefs = useRef<(HTMLElement | null)[]>([]);
  const chapBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [decision, setDecision] = useState<DecisionId | null>(null);
  const [offerState, setOfferState] = useState<Record<string, OfferStatus>>({});
  const [mobileAct, setMobileAct] = useState<MobileAct>(0);
  const [reducedChapter, setReducedChapter] = useState(0);
  const [caption, setCaption] = useState<string>(homeChapters[0].caption);

  // 形成落定帧（1:1 对齐 Molis Work apps/workbench 项目首页 + 插件视图 + 右侧多卡堆叠栏）
  const [isHomeScene, setIsHomeScene] = useState(true);
  const [dirOpen, setDirOpen] = useState(false);
  const [dockPopup, setDockPopup] = useState<DockPopupId>(null);
  const [sideState, setSideState] = useState<SidePaneState>({
    blocks: [],
    recent: [],
    width: null,
  });
  const [sideResizing, setSideResizing] = useState(false);
  const [activePluginView, setActivePluginView] = useState<HomePluginViewId | null>(null);
  const [guestDecision, setGuestDecision] = useState<'approved' | 'kept' | null>(null);
  const [mergedTable, setMergedTable] = useState(false);
  const [homeSorted, setHomeSorted] = useState(false);
  const [pluginQuery, setPluginQuery] = useState('');
  const [addedPlugins, setAddedPlugins] = useState<Record<string, boolean>>({});
  const [waitingIdx, setWaitingIdx] = useState(0);
  const [waitingDone, setWaitingDone] = useState<Record<string, string>>({});
  const [activePrompt, setActivePrompt] = useState<number | null>(null);
  const [convToggles, setConvToggles] = useState({ ask: false, auto: false, ghost: false });
  const [homeToast, setHomeToast] = useState<string | null>(null);
  const [expandedPlugin, setExpandedPlugin] = useState<{
    card: CosmosCard;
    dx: number;
    dy: number;
    sx: number;
    sy: number;
  } | null>(null);

  const decisionRef = useRef<DecisionId | null>(null);
  const reducedChapterRef = useRef(0);
  const expandedPluginRef = useRef(false);
  const winScaleRef = useRef(0.88);
  const kickRef = useRef<() => void>(() => {});

  const closeExpandedPlugin = useCallback(() => {
    setExpandedPlugin(null);
  }, []);

  const openExpandedPlugin = useCallback((card: CosmosCard, el?: HTMLElement | null) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = winScaleRef.current || 0.88;
    const targetW = WIN_W * scale;
    const targetH = WIN_H * scale;
    let dx = 0;
    let dy = 24;
    let sx = 0.28;
    let sy = 0.28;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 12 && r.height > 12) {
        dx = r.left + r.width * 0.5 - vw * 0.5;
        dy = r.top + r.height * 0.5 - vh * 0.5;
        sx = clamp(r.width / Math.max(1, targetW), 0.16, 0.72);
        sy = clamp(r.height / Math.max(1, targetH), 0.16, 0.72);
      }
    }
    setExpandedPlugin({ card, dx, dy, sx, sy });
  }, []);

  useEffect(() => {
    expandedPluginRef.current = expandedPlugin !== null;
    kickRef.current();
    if (!expandedPlugin) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedPlugin(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedPlugin]);

  const showToast = useCallback((msg: string) => {
    setHomeToast(msg);
  }, []);

  useEffect(() => {
    if (!homeToast) return;
    const id = window.setTimeout(() => setHomeToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [homeToast]);

  useEffect(() => {
    decisionRef.current = decision;
    kickRef.current();
  }, [decision]);

  useEffect(() => {
    reducedChapterRef.current = reducedChapter;
    kickRef.current();
  }, [reducedChapter]);

  const togglePopup = useCallback((id: Exclude<DockPopupId, null>) => {
    setDockPopup((cur) => (cur === id ? null : id));
  }, []);

  const openPluginView = useCallback((view: HomePluginViewId) => {
    setDockPopup(null);
    setPluginQuery('');
    setActivePluginView(view);
  }, []);

  const addPluginToProject = useCallback(
    (id: string, name: string) => {
      setAddedPlugins((m) => ({ ...m, [id]: true }));
      showToast(`「${name}」已加入 Nova 3.0 发布`);
    },
    [showToast],
  );

  // 右侧栏可见高度按 1380×820 逻辑画布扣除精简顶栏(40px)与底栏(58px) = 722px
  const sideRoom = WIN_H - 40 - 58;
  const sideAutoFolds = foldForRoom(sideState.blocks, sideState.recent, sideRoom);
  const sideWidthPx = sideState.width ?? SIDE_DEFAULT_WIDTH;

  // 1:1 对齐 apps/workbench/src/browser/shell/side-panel.ts：
  // press(key): 正在展开显示时关闭；未开或处于折叠条时展开并提到最前
  const pressSideTool = useCallback(
    (id: SideToolId) => {
      setDockPopup(null);
      setSideState((prev) => {
        const folds = foldForRoom(prev.blocks, prev.recent, sideRoom);
        const existing = prev.blocks.find((b) => b.id === id);
        const showing = Boolean(existing && !existing.folded && !folds.has(id));
        if (showing) {
          return {
            ...prev,
            blocks: prev.blocks.filter((b) => b.id !== id),
            recent: prev.recent.filter((r) => r !== id),
          };
        }
        const blocks = existing
          ? prev.blocks.map((b) => (b.id === id ? { id: b.id } : b))
          : [...prev.blocks, { id }];
        const recent = prev.recent.filter((r) => r !== id).concat(id);
        return { ...prev, blocks, recent };
      });
    },
    [sideRoom],
  );

  // 点击卡片标题：展开时手动折成 46px 标题条，折叠时展开并提到最前
  const toggleFoldSideTool = useCallback(
    (id: SideToolId) => {
      setSideState((prev) => {
        const folds = foldForRoom(prev.blocks, prev.recent, sideRoom);
        const existing = prev.blocks.find((b) => b.id === id);
        if (!existing) return prev;
        const showing = !existing.folded && !folds.has(id);
        if (showing) {
          return {
            ...prev,
            blocks: prev.blocks.map((b) => (b.id === id ? { ...b, folded: true } : b)),
          };
        }
        return {
          ...prev,
          blocks: prev.blocks.map((b) => (b.id === id ? { id: b.id } : b)),
          recent: prev.recent.filter((r) => r !== id).concat(id),
        };
      });
    },
    [sideRoom],
  );

  // 点击卡片内部：记为最近使用，空间不够时最后折叠
  const touchSideTool = useCallback((id: SideToolId) => {
    setSideState((prev) => {
      if (prev.recent[prev.recent.length - 1] === id) return prev;
      return { ...prev, recent: prev.recent.filter((r) => r !== id).concat(id) };
    });
  }, []);

  const closeSideTool = useCallback((id: SideToolId) => {
    setSideState((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
      recent: prev.recent.filter((r) => r !== id),
    }));
  }, []);

  const startSideResize = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      const winEl = winRef.current;
      const scale = winEl ? Math.max(0.4, winEl.getBoundingClientRect().width / WIN_W) : 1;
      const startX = e.clientX;
      const startW = sideWidthPx;
      const ac = new AbortController();
      setSideResizing(true);
      window.addEventListener(
        'pointermove',
        (ev: PointerEvent) => {
          const nextW = Math.min(
            SIDE_MAX,
            Math.max(SIDE_MIN, Math.round(startW + (startX - ev.clientX) / scale)),
          );
          setSideState((prev) => (prev.width === nextW ? prev : { ...prev, width: nextW }));
        },
        { signal: ac.signal },
      );
      const finish = () => {
        setSideResizing(false);
        ac.abort();
      };
      window.addEventListener('pointerup', finish, { signal: ac.signal });
      window.addEventListener('pointercancel', finish, { signal: ac.signal });
    },
    [sideWidthPx],
  );

  const selectMobileAct = useCallback((act: MobileAct) => {
    setMobileAct(act);
    setCaption(homeChapters[act + 1].caption);
  }, []);

  const jumpToChapter = useCallback(
    (index: number) => {
      if (window.matchMedia(MOBILE_QUERY).matches) {
        selectMobileAct((index === 0 ? 0 : Math.min(2, index - 1)) as MobileAct);
        return;
      }
      if (window.matchMedia(REDUCE_QUERY).matches) {
        setReducedChapter(index);
        setCaption(homeChapters[index].caption);
        return;
      }
      const track = trackRef.current;
      if (!track) return;
      const range = Math.max(1, track.offsetHeight - window.innerHeight);
      const top =
        window.scrollY +
        track.getBoundingClientRect().top +
        range * homeChapters[index].settle;
      window.scrollTo({ top, behavior: 'smooth' });
    },
    [selectMobileAct],
  );

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const win = winRef.current;
    const winbox = winboxRef.current;
    const cosmos = cosmosRef.current;
    if (!track || !stage || !win || !winbox || !cosmos) return;

    const mobileMedia = window.matchMedia(MOBILE_QUERY);
    const reduceMedia = window.matchMedia(REDUCE_QUERY);

    const scenes = {
      home: win.querySelector<HTMLElement>('[data-scene="home"]'),
      im: win.querySelector<HTMLElement>('[data-scene="im"]'),
      studio: win.querySelector<HTMLElement>('[data-scene="studio"]'),
      brief: win.querySelector<HTMLElement>('[data-scene="brief"]'),
    };
    const cosmosBgEl = stage.querySelector<HTMLElement>('.m-hw-cosmos-bg');
    const cosmosCopyEl = stage.querySelector<HTMLElement>('.m-hw-cosmos-copy');
    const interludeEl = stage.querySelector<HTMLElement>('.m-hw-interlude');
    const laneEls = Array.from(cosmos.querySelectorAll<HTMLElement>('.m-hw-lane'));
    const laneTrackEls = laneEls.map((el) => el.querySelector<HTMLElement>('.m-hw-lane-track'));
    const warTiles = Array.from(
      cosmos.querySelectorAll<HTMLElement>('.m-hw-ctile[data-tile="war"]'),
    );
    const canvasEl = scenes.studio?.querySelector<HTMLElement>('.m-hw-canvas') ?? null;
    const desktopInnerEl = win.querySelector<HTMLElement>('.m-hw-desktop-inner');
    const orbitsEl = win.querySelector<HTMLElement>('.m-hw-orbits');
    const gravityEl = win.querySelector<HTMLElement>('.m-hw-gravity');
    const orbitCanvas = orbitCanvasRef.current;
    const orbitCtx = orbitCanvas?.getContext('2d') ?? null;
    const ORB_CW = 1620;
    const ORB_CH = 980;
    const ORB_OX = 120; // 画布相对 1380×820 窗口向外各溢出的安全留白，消除矩形边界
    const ORB_OY = 80;
    const ORB_CX = 690;
    const ORB_CY = 410;
    let orbitDpr = 0;

    // 18 颗极轻外围微星点（宁静宇宙空间感，绝不杂乱）
    const starSpecs = Array.from({ length: 18 }, (_, idx) => {
      const s1 = Math.sin(idx * 17.13 + 2.41) * 43758.5453;
      const s2 = Math.sin(idx * 63.71 + 5.17) * 24634.6345;
      const s3 = Math.sin(idx * 29.83 + 1.09) * 19384.2917;
      const u1 = s1 - Math.floor(s1);
      const u2 = s2 - Math.floor(s2);
      const u3 = s3 - Math.floor(s3);
      const rNorm = 0.72 + u1 * 0.42;
      return {
        base: (idx / 18) * Math.PI * 2 + u2 * 0.28,
        rx: ORBIT_RINGS[1].rx * rNorm,
        ry: ORBIT_RINGS[1].ry * rNorm,
        speed: 0.045 + u3 * 0.05,
        size: 0.9 + u3 * 0.85,
        warm: idx % 3 === 0,
        phase: u2 * Math.PI * 2,
      };
    });

    const syncOrbitCanvas = () => {
      if (!orbitCanvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (dpr === orbitDpr && orbitCanvas.width === Math.round(ORB_CW * dpr)) return;
      orbitDpr = dpr;
      orbitCanvas.width = Math.round(ORB_CW * dpr);
      orbitCanvas.height = Math.round(ORB_CH * dpr);
    };

    /** 极简光学引力场：仅 2 条带 3D 远近纵深淡隐的极细轨道 + 2 道丝滑流光弧 + 1 道慢呼吸向心引力波 + 极轻中心光井 */
    const drawGravityCosmos = (
      tMs: number,
      convVal: number,
      px: number,
      py: number,
    ) => {
      if (!orbitCtx || !orbitCanvas) return;
      syncOrbitCanvas();
      const dpr = orbitDpr || 1;
      const ctx = orbitCtx;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, ORB_CW, ORB_CH);

      const cx = ORB_CX + ORB_OX + px * 8;
      const cy = ORB_CY + ORB_OY + py * 5;
      const sec = tMs * 0.001;
      const wellPull = 1 - convVal * 0.14;

      // 1. 中心极轻引力光井（纯光影表达引力中心，零蛛网线框）
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.56);
      const well = ctx.createRadialGradient(0, 0, 20, 0, 0, 480);
      well.addColorStop(0, `rgba(224, 134, 82, ${(0.115 + convVal * 0.08).toFixed(3)})`);
      well.addColorStop(0.28, `rgba(218, 148, 102, ${(0.038 + convVal * 0.025).toFixed(3)})`);
      well.addColorStop(0.65, 'rgba(72, 102, 162, 0.022)');
      well.addColorStop(1, 'rgba(72, 102, 162, 0)');
      ctx.fillStyle = well;
      ctx.beginPath();
      ctx.arc(0, 0, 480, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. 两条唯一主轨道：3D 空间透视细线（近前清晰、远背轻隐）
      const drawDepthOrbit = (rx: number, ry: number, frontAlpha: number, backAlpha: number) => {
        const g = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
        g.addColorStop(0, `rgba(30, 38, 56, ${backAlpha.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(30, 38, 56, ${((frontAlpha + backAlpha) * 0.55).toFixed(3)})`);
        g.addColorStop(1, `rgba(30, 38, 56, ${frontAlpha.toFixed(3)})`);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.strokeStyle = g;
        ctx.stroke();
      };
      const r0x = ORBIT_RINGS[0].rx * wellPull;
      const r0y = ORBIT_RINGS[0].ry * wellPull;
      const r1x = ORBIT_RINGS[1].rx * wellPull;
      const r1y = ORBIT_RINGS[1].ry * wellPull;
      drawDepthOrbit(r0x, r0y, 0.16, 0.045);
      drawDepthOrbit(r1x, r1y, 0.125, 0.032);

      // 3. 单道慢呼吸向心引力波
      const wavePhase = (sec * 0.155) % 1;
      const rFrac = 1.02 - Math.pow(wavePhase, 1.6) * 0.86;
      const waveAlpha = Math.sin(wavePhase * Math.PI) * 0.145;
      if (waveAlpha > 0.005) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, ORBIT_RINGS[1].rx * rFrac * wellPull, ORBIT_RINGS[1].ry * rFrac * wellPull, 0, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.strokeStyle =
          rFrac < 0.42
            ? `rgba(216, 122, 70, ${(waveAlpha * 1.15).toFixed(3)})`
            : `rgba(68, 102, 168, ${waveAlpha.toFixed(3)})`;
        ctx.stroke();
      }

      // 4. 每条主轨各 1 道丝滑光学流光弧（长尾渐隐，无大光球噪点）
      const drawSilkArc = (
        rx: number,
        ry: number,
        headAngle: number,
        span: number,
        rgb: string,
        peakAlpha: number,
      ) => {
        const steps = 28;
        ctx.lineCap = 'round';
        for (let s = 0; s < steps; s++) {
          const f0 = s / steps;
          const f1 = (s + 1) / steps;
          const a0 = headAngle - f0 * span;
          const a1 = headAngle - f1 * span;
          // 近前微亮、远背轻隐，贴合 3D 空间感
          const depthMod = 0.55 + 0.45 * ((Math.sin(a0) + 1) * 0.5);
          const fade = Math.pow(1 - f0, 1.9) * depthMod;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry);
          ctx.lineTo(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry);
          ctx.lineWidth = 1.45 * (0.45 + 0.55 * (1 - f0));
          ctx.strokeStyle = `rgba(${rgb}, ${(fade * peakAlpha).toFixed(3)})`;
          ctx.stroke();
        }
      };
      drawSilkArc(r0x, r0y, sec * 0.34, 1.05, '214, 120, 68', 0.52);
      drawSilkArc(r1x, r1y, -sec * 0.2 + 1.2, 0.9, '70, 106, 174', 0.42);

      // 5. 18 颗极克制的外围微星点（点到为止的空间呼吸）
      for (let k = 0; k < starSpecs.length; k++) {
        const m = starSpecs[k];
        const pull = 1 - convVal * 0.58;
        const ang = m.base + sec * m.speed + convVal * 1.4 * m.speed;
        const x = cx + Math.cos(ang) * m.rx * pull;
        const y = cy + Math.sin(ang) * m.ry * pull;
        const twinkle = 0.6 + 0.4 * Math.sin(sec * 1.5 + m.phase);
        const alpha = 0.24 * twinkle * (1 - convVal * 0.45);
        ctx.fillStyle = m.warm
          ? `rgba(212, 120, 68, ${alpha.toFixed(3)})`
          : `rgba(68, 96, 152, ${(alpha * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };
    const fragsWrapEl = win.querySelector<HTMLElement>('.m-hw-frags');
    const footEl = stage.querySelector<HTMLElement>('.m-hw-foot');
    const chrome = Array.from(win.querySelectorAll<HTMLElement>('[data-chrome]'));
    const steps = Array.from(win.querySelectorAll<HTMLElement>('[data-step]'));
    const frags = Array.from(win.querySelectorAll<HTMLElement>('[data-frag]')).map(
      (el, k) => {
        const ring = Number(el.dataset.ring || 0) === 1 ? 1 : 0;
        return {
          el,
          k,
          kind: el.dataset.kind || '',
          ring,
          base: (Number(el.dataset.angle || 0) * Math.PI) / 180,
          speed: Number(el.dataset.speed || 1),
          rot: Number(el.dataset.rot || 0),
          sc: Number(el.dataset.sc || 1),
          tx: Number(el.dataset.tx),
          ty: Number(el.dataset.ty),
          hidden: false,
        };
      },
    );

    const varCache = new WeakMap<HTMLElement, Map<string, string>>();
    const setVar = (el: HTMLElement | null, prop: string, val: string) => {
      if (!el) return;
      let map = varCache.get(el);
      if (!map) {
        map = new Map();
        varCache.set(el, map);
      }
      if (map.get(prop) === val) return;
      map.set(prop, val);
      el.style.setProperty(prop, val);
    };

    const setSleep = (el: HTMLElement | null, sleep: boolean) => {
      if (!el) return;
      if (el.hasAttribute('data-sleep') !== sleep) {
        el.toggleAttribute('data-sleep', sleep);
      }
    };

    const attrCache = new Map<string, boolean>();
    const setFlag = (name: string, on: boolean) => {
      if (attrCache.get(name) === on) return;
      attrCache.set(name, on);
      track.toggleAttribute(name, on);
    };

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let trackRange = Math.max(1, track.offsetHeight - vh);
    let rafId = 0;
    let lastFrameAt = 0;
    let orbitTime = 0;
    let lastChapter = -1;
    let lastAssistantBeat = -1;
    let lastScene = 'home';
    let darkHeader = false;
    let lastHeadIn = -1;
    let lastIntroO = '';
    let lastOrbitsO = '';
    let lastCosmosBgO = '';
    let targetMx = 0;
    let targetMy = 0;
    let orbitMx = 0;
    let orbitMy = 0;
    let winX = 0;
    let winY = 0;
    let winScale = 1;
    let canvasBaseDirty = true;
    let canvasLocalCx = 768;
    let canvasLocalCy = 338;
    let canvasLocalW = 764;
    let canvasLocalH = 560;
    const LANE_PERIODS = [52, 58, 48, 62, 54, 46];
    const LANE_HERO_PHASE = [0.18, 0.56, 0.32, 0.44, 0.62, 0.24];
    const lanePhase = [...LANE_HERO_PHASE];
    const laneVel = LANE_HERO_PHASE.map(() => 0);
    const laneCopyH = LANE_HERO_PHASE.map(() => 0);
    let hoveredLane = -1;
    let lastCmPlane = 0;
    let cosmosSettled = false;
    let activeWarTile: HTMLElement | null = warTiles[1] ?? warTiles[0] ?? null;
    const lastBarFill = Array.from({ length: homeChapters.length }, () => '');

    const applyLaneTracks = () => {
      for (let k = 0; k < laneTrackEls.length; k++) {
        const el = laneTrackEls[k];
        if (!el) continue;
        if (laneCopyH[k] <= 0) {
          const sh = el.scrollHeight;
          if (sh > 120) laneCopyH[k] = sh / 3;
        }
        if (laneCopyH[k] > 0) {
          el.style.transform = `translate3d(0, ${(-lanePhase[k] * laneCopyH[k]).toFixed(2)}px, 0)`;
        }
      }
    };

    const pickNearestWarTile = () => {
      if (warTiles.length === 0) return null;
      const goalX = vw * 0.58;
      const goalY = vh * 0.48;
      let best = warTiles[1] ?? warTiles[0];
      let bestDist = Infinity;
      for (const wt of warTiles) {
        const r = wt.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) continue;
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const dist = Math.hypot(cx - goalX, cy - goalY);
        if (dist < bestDist) {
          bestDist = dist;
          best = wt;
        }
      }
      return best;
    };

    const measureCanvasBase = () => {
      if (!canvasBaseDirty || !canvasEl || !scenes.studio) return;
      const w = canvasEl.offsetWidth;
      const h = canvasEl.offsetHeight;
      if (w < 40 || h < 40) return;
      canvasLocalW = w;
      canvasLocalH = h;
      canvasLocalCx = scenes.studio.offsetLeft + canvasEl.offsetLeft + w * 0.5;
      canvasLocalCy = scenes.studio.offsetTop + canvasEl.offsetTop + h * 0.5;
      canvasBaseDirty = false;
    };

    const readScrollProgress = (rect: DOMRect) => {
      if (reduceMedia.matches) {
        return homeChapters[reducedChapterRef.current].settle;
      }
      return clamp(-rect.top / trackRange);
    };
    let currentP = readScrollProgress(track.getBoundingClientRect());

    const measure = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      trackRange = Math.max(1, track.offsetHeight - vh);
      lastHeadIn = -1;
      canvasBaseDirty = true;
      for (let k = 0; k < laneCopyH.length; k++) laneCopyH[k] = 0;
      if (introRef.current && !mobileMedia.matches) {
        const topA = Math.min(246, vh * 0.27);
        introRef.current.style.top = `${Math.max(76, topA * 0.34).toFixed(0)}px`;
      }
    };

    const placeWindow = (headIn: number) => {
      if (Math.abs(headIn - lastHeadIn) < 0.0002) return;
      lastHeadIn = headIn;
      const topA = Math.min(234, vh * 0.255);
      const topB = 70;
      const bottom = vh < 760 ? 102 : 122;
      const top = lerp(topB, topA, headIn);
      const gutter = Math.max(24, Math.min(52, vw * 0.036));
      const scale = clamp(
        Math.min((vw - gutter * 2) / WIN_W, (vh - top - bottom) / WIN_H),
        0.44,
        0.92,
      );
      const x = (vw - WIN_W * scale) / 2;
      const y = top + (vh - top - bottom - WIN_H * scale) / 2;
      winX = x;
      winY = y;
      winScale = scale;
      winScaleRef.current = scale;
      setVar(stage, '--win-scale', scale.toFixed(4));
      winbox.style.transform = `translate3d(${(x - vw / 2).toFixed(1)}px, ${(y - vh / 2).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    };

    const show = (
      el: HTMLElement | null,
      o: number,
      keepVisible = false,
      sleepWhenHidden = false,
    ) => {
      if (!el) return;
      const hidden = !keepVisible && o < 0.01;
      if (sleepWhenHidden) setSleep(el, hidden);
      const oStr = hidden ? '0' : o.toFixed(3);
      if (el.style.opacity !== oStr) el.style.opacity = oStr;
      const vis = hidden ? 'hidden' : 'visible';
      if (el.style.visibility !== vis) el.style.visibility = vis;
    };

    const clearMobileInline = () => {
      if (introRef.current) {
        introRef.current.style.top = '';
        introRef.current.style.opacity = '';
        introRef.current.style.transform = '';
        introRef.current.style.visibility = '';
      }
      winbox.style.transform = '';
      stage.dataset.tone = 'paper';
      lastHeadIn = -1;
      setSleep(cosmos, false);
      setSleep(cosmosCopyEl, false);
      setSleep(interludeEl, false);
      setSleep(fragsWrapEl, false);
      setSleep(scenes.home, false);
      setSleep(scenes.im, false);
      setSleep(scenes.studio, false);
      setSleep(scenes.brief, false);
    };

    const renderFrame = (trackRect: DOMRect) => {
      const p = currentP;
      const reduce = reduceMedia.matches;
      const f = chapterLocal(p, 0);
      const i = chapterLocal(p, 1);
      const b = chapterLocal(p, 2);
      const root = track;

      // 作战室与 3D 插件宇宙的像素级双向推拉交棒：
      // 1) 白窗壳与左侧聊天先退场 (--shell-o: 1→0)，暗场在背后亮起 (--cm-bg: 0→1)
      // 2) 深色「发布作战室」实时锚定第 3 轨真实 [data-tile="war"] 卡片中心与尺寸做 3D 拉远 (--war-fly: 0→1)
      // 3) 周围 23 座工作台围绕作战室落点同步展开 (--cm-plane: 0→1)，落位后同像素交叉淡化交棒，再平滑启动 6 轨惯性漂移
      // 4) 向上回滚时 6 轨就地惯性刹停不跳变，并锁定离视野中心最近的「发布作战室」卡片直接升起展开回创作台
      const [in0, in1] = COSMOS_IN;
      const [out0, out1] = COSMOS_OUT;
      const [il0, il1] = ASSISTANT_INTERLUDE;
      const [as0, as1] = ASSISTANT_IN;
      const [bt1, bt2, bt3, bt4] = ASSISTANT_BEATS;
      const cosmosMid = (in1 + out0) * 0.5;
      const shellO = reduce
        ? reducedChapterRef.current === 2
          ? 0
          : 1
        : p < cosmosMid
          ? 1 - easeInOutCubic(seg(p, in0, lerp(in0, in1, 0.34)))
          : easeInOutCubic(seg(p, as0, as1));
      const cmBg = reduce
        ? reducedChapterRef.current === 2
          ? 1
          : 0
        : Math.min(
            easeInOutCubic(seg(p, lerp(in0, in1, 0.02), lerp(in0, in1, 0.42))),
            1 - easeInOutCubic(seg(p, out0 + 0.002, out1 + 0.006)),
          );
      const warFly = reduce
        ? 0
        : p < cosmosMid
          ? easeInOutCubic(seg(p, lerp(in0, in1, 0.06), lerp(in0, in1, 0.76)))
          : 1;
      const warTileO = reduce
        ? 1
        : p < cosmosMid
          ? easeInOutCubic(seg(p, lerp(in0, in1, 0.72), lerp(in0, in1, 0.86)))
          : 1;
      const warO = reduce
        ? reducedChapterRef.current === 2
          ? 0
          : 1
        : p < cosmosMid
          ? 1 - easeInOutCubic(seg(p, lerp(in0, in1, 0.76), lerp(in0, in1, 0.9)))
          : 0;
      const cmPlane = reduce
        ? reducedChapterRef.current === 2
          ? 1
          : 0
        : Math.min(
            easeInOutCubic(seg(p, lerp(in0, in1, 0.16), lerp(in0, in1, 0.82))),
            1 - easeInOutCubic(seg(p, out0, out1)),
          );
      lastCmPlane = cmPlane;
      // 底部短句在作战室起势后隐去，等个人助理幕间过渡完全消失后随晨光窗口同步回到视野
      const capOut = reduce
        ? reducedChapterRef.current === 2
          ? 1
          : 0
        : Math.min(
            easeInOutCubic(seg(p, lerp(in0, in1, 0.05), lerp(in0, in1, 0.38))),
            1 - easeInOutCubic(seg(p, as0, as1)),
          );
      const cmCopy = reduce
        ? reducedChapterRef.current === 2
          ? 1
          : 0
        : Math.min(
            easeInOutCubic(seg(p, lerp(in0, in1, 0.24), lerp(in0, in1, 0.8))),
            1 - easeInOutCubic(seg(p, out0, lerp(out0, out1, 0.68))),
          );
      const cmArch = reduce
        ? reducedChapterRef.current === 2
          ? 1
          : 0
        : Math.min(
            easeInOutCubic(seg(p, lerp(in0, in1, 0.48), lerp(in0, in1, 0.94))),
            1 - easeInOutCubic(seg(p, out0, lerp(out0, out1, 0.56))),
          );

      // 插件宇宙 → 个人助理的暗夜破晓幕间（分 4 拍柔和聚焦露出 → 从容停顿 → 向上融解消失，彻底隐去后再升起个人助理界面）
      const ilKickerIn = reduce ? 0 : easeInOutCubic(seg(p, il0, lerp(il0, il1, 0.24)));
      const ilLine1In = reduce ? 0 : easeInOutCubic(seg(p, lerp(il0, il1, 0.06), lerp(il0, il1, 0.32)));
      const ilLine2In = reduce ? 0 : easeInOutCubic(seg(p, lerp(il0, il1, 0.14), lerp(il0, il1, 0.4)));
      const ilDescIn = reduce ? 0 : easeInOutCubic(seg(p, lerp(il0, il1, 0.22), lerp(il0, il1, 0.48)));
      const ilOut = reduce ? 1 : easeInOutCubic(seg(p, lerp(il0, il1, 0.72), il1));
      const ilOutKicker = reduce ? 1 : easeInOutCubic(seg(p, lerp(il0, il1, 0.7), lerp(il0, il1, 0.92)));
      const ilOutLine1 = reduce ? 1 : easeInOutCubic(seg(p, lerp(il0, il1, 0.72), lerp(il0, il1, 0.95)));
      const ilOutLine2 = reduce ? 1 : easeInOutCubic(seg(p, lerp(il0, il1, 0.75), lerp(il0, il1, 0.98)));
      const ilOutDesc = reduce ? 1 : easeInOutCubic(seg(p, lerp(il0, il1, 0.78), il1));
      const ilHold = reduce ? 0 : seg(p, lerp(il0, il1, 0.34), lerp(il0, il1, 0.76));
      const ilGlow = reduce
        ? 0
        : Math.min(
            easeInOutCubic(seg(p, lerp(il0, il1, -0.06), lerp(il0, il1, 0.36))),
            1 - easeInOutCubic(seg(p, lerp(il0, il1, 0.74), il1 + 0.012)),
          );
      const interludeAwake = !reduce && (ilGlow > 0.001 || (ilKickerIn > 0.001 && ilOutDesc < 0.999));

      // 局部隔离 CSS 变量与离场子树休眠：避免向根节点写继承变量引发全树样式重算
      setVar(capRef.current, '--cap-out', capOut.toFixed(4));
      setSleep(interludeEl, !interludeAwake);
      if (interludeAwake && interludeEl) {
        setVar(interludeEl, '--il-glow', ilGlow.toFixed(4));
        setVar(interludeEl, '--il-k-in', ilKickerIn.toFixed(4));
        setVar(interludeEl, '--il-1-in', ilLine1In.toFixed(4));
        setVar(interludeEl, '--il-2-in', ilLine2In.toFixed(4));
        setVar(interludeEl, '--il-d-in', ilDescIn.toFixed(4));
        setVar(interludeEl, '--il-k-out', ilOutKicker.toFixed(4));
        setVar(interludeEl, '--il-1-out', ilOutLine1.toFixed(4));
        setVar(interludeEl, '--il-2-out', ilOutLine2.toFixed(4));
        setVar(interludeEl, '--il-d-out', ilOutDesc.toFixed(4));
        setVar(interludeEl, '--il-out', ilOut.toFixed(4));
        setVar(interludeEl, '--il-hold', ilHold.toFixed(4));
      }

      // 插件宇宙在临近推拉窗口即提前唤醒，保证双向 FLIP 锚点实时可测
      const cosmosAwake =
        cmBg > 0.001 || cmPlane > 0.001 || warFly > 0.001 || (p >= in0 - 0.012 && p <= out1 + 0.012);
      setSleep(cosmos, !cosmosAwake);
      if (cosmosBgEl) {
        const bgO = cmBg <= 0.001 ? '0' : cmBg.toFixed(4);
        if (bgO !== lastCosmosBgO) {
          lastCosmosBgO = bgO;
          cosmosBgEl.style.opacity = bgO;
          cosmosBgEl.style.visibility = cmBg <= 0.001 ? 'hidden' : 'visible';
        }
      }
      if (cosmosAwake) {
        setVar(cosmos, '--cm-plane', cmPlane.toFixed(4));
        if (cmPlane < 0.92) {
          cosmos.style.setProperty('--mx', '0');
          cosmos.style.setProperty('--my', '0');
        }
        if (cmPlane <= 0.002 && p < in0) {
          // 彻底退回创作台且宇宙不可见时，静默归位英雄相位，下次进入仍精准落在中景焦点位
          for (let k = 0; k < lanePhase.length; k++) {
            lanePhase[k] = LANE_HERO_PHASE[k];
            laneVel[k] = 0;
          }
          activeWarTile = warTiles[1] ?? warTiles[0] ?? null;
          cosmosSettled = false;
        }
        applyLaneTracks();
        if (cmPlane >= 0.94 && p >= in1 && p < out0) {
          cosmosSettled = true;
        } else if (cosmosSettled && p < in1 && cmPlane < 0.94) {
          // 从已漂移的宇宙回滚至创作台：原地锁住视野中心最近的发布作战室卡片做无缝反向升起
          cosmosSettled = false;
          activeWarTile = pickNearestWarTile();
        }
      } else if (p < in0) {
        for (let k = 0; k < lanePhase.length; k++) {
          lanePhase[k] = LANE_HERO_PHASE[k];
          laneVel[k] = 0;
        }
        activeWarTile = warTiles[1] ?? warTiles[0] ?? null;
        cosmosSettled = false;
      }
      const copyAwake = cmCopy > 0.001 || cmPlane > 0.001;
      setSleep(cosmosCopyEl, !copyAwake);
      if (copyAwake) {
        setVar(cosmosCopyEl, '--cm-plane', cmPlane.toFixed(4));
        setVar(cosmosCopyEl, '--cm-copy', cmCopy.toFixed(4));
        setVar(cosmosCopyEl, '--cm-arch', cmArch.toFixed(4));
      }

      // 三屏退场接力四屏雾海：复用帧首已读取的 trackRect，零同步重排
      const stageOut = reduce
        ? 0
        : easeInOutCubic(clamp((vh - trackRect.bottom) / Math.max(1, vh * 0.72)));
      const leaving = stageOut > 0.002;
      setFlag('data-leaving', leaving);
      if (
        leaving ||
        (desktopInnerEl && varCache.get(desktopInnerEl)?.get('--stage-out') !== '0.0000')
      ) {
        const outStr = leaving ? stageOut.toFixed(4) : '0.0000';
        setVar(desktopInnerEl, '--stage-out', outStr);
        setVar(footEl, '--stage-out', outStr);
      }

      // 形成（p: 0..0.34）：星轨吸入 (f: 0..0.44) → 项目首页逐层渐进露出 (f: 0.26..0.58) → 充裕全景探索停留平台 (f: 0.58..1.00)
      const headIn = 1 - easeInOutCubic(seg(f, 0.14, 0.44));
      placeWindow(headIn);
      if (introRef.current) {
        const o = 1 - seg(f, 0.16, 0.36);
        const oStr = o < 0.01 ? '0' : o.toFixed(3);
        if (oStr !== lastIntroO) {
          lastIntroO = oStr;
          introRef.current.style.opacity = oStr;
          introRef.current.style.transform = `translate3d(0, ${(-26 * (1 - o)).toFixed(1)}px, 0)`;
          introRef.current.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        }
      }
      const orbO = p >= homeChapters[1].range[0] ? 0 : clamp(1 - (f - 0.24) * 4.2);
      if (orbitsEl) {
        const orbStr = orbO < 0.01 ? '0' : orbO.toFixed(3);
        if (orbStr !== lastOrbitsO) {
          lastOrbitsO = orbStr;
          orbitsEl.style.opacity = orbStr;
          orbitsEl.style.visibility = orbO < 0.01 ? 'hidden' : 'visible';
        }
        setSleep(orbitsEl, orbO < 0.01);
      }

      // 15 件元素同沿双圈星轨运行：引入真实 3D 前后纵深（近大远小、远弧微隐）与滚动向心螺旋引力收束
      const conv = easeInOutCubic(seg(f, 0.08, 0.42));
      const fragOpacity = 1 - seg(f, 0.36, 0.46);
      const fragsHidden = fragOpacity <= 0.001;
      setSleep(fragsWrapEl, fragsHidden);
      if (!fragsHidden) {
        const drift = reduce ? 0 : orbitTime * 0.000155 * (1 - conv);
        const scT = seg(f, 0.28, 0.44);
        frags.forEach((fr) => {
          const isHuman = fr.kind === 'person';
          const trackRing = ORBIT_RINGS[fr.ring];
          // 滚动时附带螺旋引力加速度，真正像被核心吸入工作台
          const ang = fr.base + drift * fr.speed + Math.min(f, 0.48) * 1.85 * fr.speed;
          const depth = Math.sin(ang); // -1=远端背侧, +1=近端前侧
          const radialPull = 1 - conv * 0.12;
          const ox = ORB_CX + Math.cos(ang) * trackRing.rx * radialPull + orbitMx * (8 + depth * 5) * (1 - conv);
          const oy = ORB_CY + depth * trackRing.ry * radialPull + orbitMy * (5 + depth * 3) * (1 - conv);
          const bob = reduce
            ? 0
            : Math.sin(orbitTime * 0.0014 + fr.k * 1.25) * (isHuman ? 2.2 : 2.8) * (1 - conv);
          const curX = lerp(ox, fr.tx, conv);
          const curY = lerp(oy, fr.ty, conv) + bob;
          const depthScale = lerp(1 + depth * 0.075, 1, conv);
          const s = lerp(fr.sc, isHuman ? 0.7 : 0.72, scT) * depthScale;
          const rot = isHuman ? 0 : lerp(fr.rot, 0, conv);
          const depthAlpha = lerp(0.88 + (depth + 1) * 0.06, 1, conv);
          const effOp = (fragOpacity * depthAlpha).toFixed(3);
          const zVal = isHuman ? (depth > 0 ? '8' : '6') : depth > 0 ? '4' : '1';
          if (fr.hidden) {
            fr.el.style.visibility = 'visible';
            fr.hidden = false;
          }
          if (fr.el.style.opacity !== effOp) fr.el.style.opacity = effOp;
          if (fr.el.style.zIndex !== zVal) fr.el.style.zIndex = zVal;
          fr.el.style.transform = isHuman
            ? `translate3d(${(curX - fr.tx).toFixed(1)}px, ${(curY - fr.ty).toFixed(1)}px, 0) scale(${s.toFixed(3)})`
            : `translate3d(${(curX - fr.tx).toFixed(1)}px, ${(curY - fr.ty).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(3)})`;
        });
      }

      if (orbO >= 0.01) {
        if (gravityEl) {
          const coreScale = (1 + conv * 0.12).toFixed(3);
          gravityEl.style.transform = `translate3d(calc(-50% + ${(orbitMx * 8).toFixed(1)}px), calc(-50% + ${(orbitMy * 5).toFixed(1)}px), 0) scale(${coreScale})`;
        }
        drawGravityCosmos(reduce ? 4200 : orbitTime, conv, orbitMx, orbitMy);
      }

      // 窗口外壳与四个场景（进入宇宙时仅外壳与左侧对话退场，作战室本体独立拉远飞入宇宙）
      const chromeO = seg(f, 0.22, 0.38);
      chrome.forEach((el) => show(el, chromeO * shellO, el.classList.contains('m-hw-wt')));
      const homeO = Math.min(seg(f, 0.26, 0.4), 1 - seg(i, 0, 0.09));
      const imO = Math.min(seg(i, 0.04, 0.14), 1 - seg(b, 0, 0.08));
      const studioO = Math.min(seg(b, 0.02, 0.1), 1 - seg(p, in1 + 0.008, in1 + 0.02));
      const briefO = reduce
        ? reducedChapterRef.current === 3
          ? 1
          : 0
        : seg(p, as0 - 0.002, lerp(as0, as1, 0.82));
      // 项目首页在 f > 0.18 时提前唤醒，并将 --f 写到 home 场景实现封面 → 交办行 → 接下来 逐层渐进露出
      const homeEff = homeO * shellO;
      show(scenes.home, homeEff, false, false);
      setSleep(scenes.home, homeEff < 0.01 && f < 0.18);
      if (homeEff >= 0.01 || f >= 0.18) {
        setVar(scenes.home, '--f', (reduce ? 1 : clamp(f, 0, 1)).toFixed(4));
      }

      const imEff = imO * shellO;
      show(scenes.im, imEff, false, true);
      if (imEff >= 0.01) setVar(scenes.im, '--i', i.toFixed(4));

      show(scenes.studio, studioO, false, true);
      if (studioO >= 0.01) {
        measureCanvasBase();
        setVar(scenes.studio, '--b', b.toFixed(4));
        setVar(scenes.studio, '--shell-o', shellO.toFixed(4));
        setVar(scenes.studio, '--war-fly', warFly.toFixed(4));
        setVar(scenes.studio, '--war-o', warO.toFixed(4));
        if (canvasEl) {
          if (warFly <= 0.0005 || !activeWarTile || reduce) {
            setVar(canvasEl, '--war-tx', '0px');
            setVar(canvasEl, '--war-ty', '0px');
            setVar(canvasEl, '--war-sx', '1');
            setVar(canvasEl, '--war-sy', '1');
          } else if (warO > 0.001) {
            const tr = activeWarTile.getBoundingClientRect();
            if (tr.width > 10 && tr.height > 10) {
              const baseCx = winX + canvasLocalCx * winScale;
              const baseCy = winY + canvasLocalCy * winScale;
              const baseW = canvasLocalW * winScale;
              const baseH = canvasLocalH * winScale;
              const tCx = tr.left + tr.width * 0.5;
              const tCy = tr.top + tr.height * 0.5;
              const planeScale = 1.12 - cmPlane * 0.33;
              // 补偿 3D 平面透视投影带来的轻微放大，让四角轮廓与发光边框严丝合缝
              const targetSx =
                ((activeWarTile.offsetWidth * planeScale) / Math.max(1, baseW)) * 1.042;
              const targetSy =
                ((activeWarTile.offsetHeight * planeScale) / Math.max(1, baseH)) * 1.018;
              const tx = ((tCx - baseCx) * warFly) / Math.max(0.1, winScale);
              const ty = ((tCy - baseCy) * warFly) / Math.max(0.1, winScale);
              const sx = lerp(1, targetSx, warFly);
              const sy = lerp(1, targetSy, warFly);
              setVar(canvasEl, '--war-tx', `${tx.toFixed(2)}px`);
              setVar(canvasEl, '--war-ty', `${ty.toFixed(2)}px`);
              setVar(canvasEl, '--war-sx', sx.toFixed(4));
              setVar(canvasEl, '--war-sy', sy.toFixed(4));
            }
          }
        }
      }
      // 同步目标卡片的交叉淡入淡出：起落飞行期隐藏坑位实体，贴合瞬间同像素平滑交棒
      const syncingWar = !reduce && p < cosmosMid && warFly > 0.001 && warO > 0.001 && activeWarTile;
      for (const wt of warTiles) {
        const nextOp = syncingWar && wt === activeWarTile ? warTileO.toFixed(4) : '';
        if (wt.style.opacity !== nextOp) wt.style.opacity = nextOp;
      }

      const briefEff = briefO * shellO;
      show(scenes.brief, briefEff, false, true);
      if (briefEff >= 0.01 && scenes.brief) {
        const b1 = reduce ? 1 : easeOutCubic(seg(p, bt1, bt1 + 0.026));
        const b2 = reduce ? 1 : easeOutCubic(seg(p, bt2, bt2 + 0.026));
        const b3 = reduce ? 1 : easeOutCubic(seg(p, bt3, bt3 + 0.026));
        const bLearn = reduce ? 1 : easeOutCubic(seg(p, bt3 + 0.018, bt3 + 0.036));
        const b4 = reduce ? 1 : easeOutCubic(seg(p, bt4, bt4 + 0.032));
        const beatIdx = reduce
          ? 4
          : p >= bt4 + 0.004
            ? 4
            : p >= bt3 + 0.004
              ? 3
              : p >= bt2 + 0.004
                ? 2
                : p >= bt1 + 0.004
                  ? 1
                  : 0;
        const beatStr = String(beatIdx);
        if (scenes.brief.dataset.beat !== beatStr) scenes.brief.dataset.beat = beatStr;
        setVar(scenes.brief, '--b1', b1.toFixed(4));
        setVar(scenes.brief, '--b2', b2.toFixed(4));
        setVar(scenes.brief, '--b3', b3.toFixed(4));
        setVar(scenes.brief, '--b-learn', bLearn.toFixed(4));
        setVar(scenes.brief, '--b4', b4.toFixed(4));
        setVar(scenes.brief, '--brief-in', (reduce ? 1 : shellO).toFixed(4));
      }

      const scene =
        p >= as0 - 0.012
          ? 'brief'
          : p >= homeChapters[2].range[0]
            ? 'studio'
            : imO > 0.5
              ? 'im'
              : 'home';
      if (scene !== lastScene) {
        root.dataset.scene = scene;
        lastScene = scene;
        const inHome = scene === 'home';
        setIsHomeScene(inHome);
        if (!inHome) {
          setDirOpen(false);
          setDockPopup(null);
          setSideState({ blocks: [], recent: [], width: null });
          setSideResizing(false);
          setActivePluginView(null);
          setHomeSorted(false);
          setHomeToast(null);
        }
      }
      // 形成渐进露出完毕即开启充裕的全景可探索态（f: 0.54..1.00 全程可点击交互）
      setFlag('data-explore', scene === 'home' && f >= 0.54);

      // 底部输入框打字与等待状态（在 IM 与插件创作台稍微拉长打字停留拍，便于自然注意到正在输入）
      const cap = capTextRef.current;
      if (cap) {
        let text = '';
        if (p >= homeChapters[1].range[0] && p < homeChapters[2].range[0]) {
          text = i < 0.37 ? typedSlice(imCase.command, seg(i, 0.2, 0.34)) : '';
        } else if (p >= homeChapters[2].range[0] && p < homeChapters[3].range[0]) {
          text = b < 0.165 ? typedSlice(builderCase.prompt, seg(b, 0.02, 0.14)) : '';
        }
        if (cap.textContent !== text) {
          cap.textContent = text;
          const box = cap.parentElement;
          if (box) {
            box.scrollLeft = box.scrollWidth;
            box.toggleAttribute('data-overflow', box.scrollWidth > box.clientWidth + 2);
          }
        }
        setFlag('data-typing', text.length > 0);
      }
      const waiting =
        (p >= homeChapters[1].range[0] && p < homeChapters[2].range[0] && i >= 0.78) ||
        (p >= as0 && decisionRef.current === null);
      setFlag('data-wait', waiting);

      // 创作台四步
      if (studioO >= 0.01) {
        steps.forEach((el, k) => {
          const state = b >= 0.185 + k * 0.026 ? 'ok' : b >= 0.155 + k * 0.026 ? 'run' : 'idle';
          if (el.dataset.state !== state) el.dataset.state = state;
        });
      }

      // 暗色宇宙卡片展开过半时同步开启轨道漂移与深色顶/底栏态
      const nextDark = cmBg > 0.45;
      if (nextDark !== darkHeader) {
        darkHeader = nextDark;
        stage.dataset.tone = darkHeader ? 'film' : 'paper';
        window.dispatchEvent(new Event('m-tone-refresh'));
      }
      setFlag('data-burst', cmPlane >= 0.92);
      setFlag('data-dark', nextDark);

      // 章节条与底部诗句（个人助理阶段随 4 拍逐条揭示同步切换一句能力提示）
      const chapter = chapterIndexForProgress(p);
      const curBeat =
        chapter === 3 && p >= as0
          ? reduce
            ? 4
            : p >= bt4 + 0.004
              ? 4
              : p >= bt3 + 0.004
                ? 3
                : p >= bt2 + 0.004
                  ? 2
                  : p >= bt1 + 0.004
                    ? 1
                    : 0
          : -1;
      if (chapter !== lastChapter || curBeat !== lastAssistantBeat) {
        lastChapter = chapter;
        lastAssistantBeat = curBeat;
        setCaption(
          curBeat === -1 ? homeChapters[chapter].caption : assistantCase.beatCaptions[curBeat],
        );
        chapBtnRefs.current.forEach((btn, k) => {
          if (btn) btn.setAttribute('aria-current', k === chapter ? 'true' : 'false');
        });
      }
      chapBarRefs.current.forEach((bar, k) => {
        if (!bar) return;
        const fill = reduce
          ? k === chapter
            ? 1
            : 0
          : k < chapter
            ? 1
            : k > chapter
              ? 0
              : chapterLocal(p, k);
        const fStr = fill.toFixed(4);
        if (lastBarFill[k] !== fStr) {
          lastBarFill[k] = fStr;
          bar.style.transform = `scaleX(${fStr})`;
        }
      });
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden || mobileMedia.matches) {
        lastFrameAt = 0;
        return;
      }
      const dt = lastFrameAt ? Math.min(64, now - lastFrameAt) : 16.7;
      lastFrameAt = now;
      // 帧首一次性读取几何布局，后续整帧纯写操作，彻底消除读-写交错引发的强制同步重排
      const rect = track.getBoundingClientRect();
      const targetP = readScrollProgress(rect);
      const reduce = reduceMedia.matches;
      const followK = reduce ? 1 : 1 - Math.pow(1 - 0.2, dt / 16.7);
      currentP =
        Math.abs(targetP - currentP) < 0.0003
          ? targetP
          : lerp(currentP, targetP, followK);

      const inView = rect.bottom > 0 && rect.top < vh;
      const floating = !reduce && currentP < homeChapters[0].range[1] * 0.52;
      if (inView && floating) {
        orbitTime += dt;
        const pK = 1 - Math.pow(1 - 0.1, dt / 16.7);
        orbitMx = lerp(orbitMx, targetMx, pK);
        orbitMy = lerp(orbitMy, targetMy, pK);
      }
      // 滑离插件宇宙时自动收起已展开卡片，避免遮挡后续个人助理场景
      if (
        expandedPluginRef.current &&
        (currentP < COSMOS_IN[0] - 0.01 || currentP > COSMOS_OUT[1] + 0.015)
      ) {
        expandedPluginRef.current = false;
        setExpandedPlugin(null);
      }

      // 6 轨丝滑惯性漂移：展开插件工作台或悬停时原地顺滑刹停，绝不跳回起点
      const cosmosCanDrift =
        !reduce &&
        inView &&
        !expandedPluginRef.current &&
        lastCmPlane >= 0.92 &&
        currentP >= COSMOS_IN[1] - 0.004 &&
        currentP <= COSMOS_OUT[0] + 0.004;
      let cosmosMoving = false;
      for (let k = 0; k < lanePhase.length; k++) {
        const targetVel = cosmosCanDrift && hoveredLane !== k ? 1 : 0;
        const velK = 1 - Math.pow(targetVel > laneVel[k] ? 0.91 : 0.78, dt / 16.7);
        laneVel[k] =
          Math.abs(targetVel - laneVel[k]) < 0.002
            ? targetVel
            : lerp(laneVel[k], targetVel, velK);
        if (laneVel[k] > 0) {
          const dir = k % 2 === 0 ? 1 : -1;
          const delta = ((dt * 0.001) / LANE_PERIODS[k]) * laneVel[k] * dir;
          lanePhase[k] = (((lanePhase[k] + delta) % 1) + 1) % 1;
          cosmosMoving = true;
        }
      }
      renderFrame(rect);

      if (inView && (Math.abs(targetP - currentP) > 0.0003 || floating || cosmosMoving || cosmosCanDrift)) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastFrameAt = 0;
      }
    };

    const kick = () => {
      if (mobileMedia.matches || document.hidden) return;
      if (!rafId) rafId = requestAnimationFrame(tick);
    };
    kickRef.current = kick;

    const onResize = () => {
      measure();
      if (mobileMedia.matches) {
        clearMobileInline();
        return;
      }
      kick();
    };

    const onHash = () => {
      if (
        window.location.hash === '#products' &&
        !mobileMedia.matches &&
        !reduceMedia.matches
      ) {
        const range = Math.max(1, track.offsetHeight - window.innerHeight);
        const target =
          window.scrollY + track.getBoundingClientRect().top + range * homeChapters[0].settle;
        window.scrollTo({ top: target, behavior: 'auto' });
        kick();
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / vw) * 2 - 1;
      const ny = (e.clientY / vh) * 2 - 1;
      if (darkHeader && lastCmPlane >= 0.92) {
        cosmos.style.setProperty('--mx', nx.toFixed(3));
        cosmos.style.setProperty('--my', ny.toFixed(3));
      } else if (currentP < homeChapters[0].range[1] * 0.52) {
        targetMx = nx;
        targetMy = ny;
      }
    };

    measure();
    if (mobileMedia.matches) {
      clearMobileInline();
    } else {
      renderFrame(track.getBoundingClientRect());
      kick();
      if (window.location.hash === '#products') window.setTimeout(onHash, 60);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) kick();
      },
      { threshold: 0 },
    );
    observer.observe(track);
    const onVisibility = () => {
      if (!document.hidden) kick();
    };

    const laneHoverCleanups: Array<() => void> = [];
    laneEls.forEach((laneEl, k) => {
      const onEnter = () => {
        hoveredLane = k;
        kick();
      };
      const onLeave = () => {
        if (hoveredLane === k) hoveredLane = -1;
        kick();
      };
      laneEl.addEventListener('pointerenter', onEnter);
      laneEl.addEventListener('pointerleave', onLeave);
      laneHoverCleanups.push(() => {
        laneEl.removeEventListener('pointerenter', onEnter);
        laneEl.removeEventListener('pointerleave', onLeave);
      });
    });

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    mobileMedia.addEventListener('change', onResize);
    reduceMedia.addEventListener('change', onResize);
    void document.fonts?.ready.then(onResize);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      laneHoverCleanups.forEach((fn) => fn());
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      mobileMedia.removeEventListener('change', onResize);
      reduceMedia.removeEventListener('change', onResize);
    };
  }, []);

  const assistantProps = {
    decision,
    onDecide: setDecision,
    offerState,
    onOfferState: (id: string, next: OfferStatus | null) =>
      setOfferState((prev) => {
        const copy = { ...prev };
        if (next === null) delete copy[id];
        else copy[id] = next;
        return copy;
      }),
  };

  const q = pluginQuery.trim().toLowerCase();
  const inUsePlugins = [
    ...homeExplorer.pluginsPanel.inUse,
    ...homeExplorer.pluginsPanel.addable.filter((p) => addedPlugins[p.id]),
  ];
  const unaddedCount = homeExplorer.pluginsPanel.addable.filter((p) => !addedPlugins[p.id]).length;
  const searchPlugins = q
    ? [...homeExplorer.pluginsPanel.inUse, ...homeExplorer.pluginsPanel.addable].filter((p) =>
        `${p.name} ${p.desc} ${p.id}`.toLowerCase().includes(q),
      )
    : [];
  const pendingDecisions = homeExplorer.waitingDecisions.filter((d) => !waitingDone[d.id]);
  const currentWaiting =
    pendingDecisions[waitingIdx % Math.max(1, pendingDecisions.length)] ?? null;
  const displayHomeRows = homeSorted
    ? [homeProject.rows[0], homeProject.rows[3], homeProject.rows[1], homeProject.rows[2]]
    : homeProject.rows;

  return (
    <section
      ref={trackRef}
      id="molis-work"
      className="m-hw"
      data-scene="home"
      aria-labelledby="m-hw-title"
    >
      <div
        className="m-hw-stage"
        ref={stageRef}
        data-tone="paper"
        data-expanded={expandedPlugin !== null || undefined}
      >
        <div className="m-hw-intro" ref={introRef}>
          <h2 id="m-hw-title" lang="en">
            {homeWorkMeta.heading}
          </h2>
          <p>{homeWorkMeta.statement}</p>
        </div>

        <div id="products" className="m-hw-products">
          <p className="m-hw-sub">{homeWorkMeta.subline}</p>

          {/* ================= 暖石墨 3D 流动插件宇宙（底色在工作台后，卡片同向拉远，左侧主文案浮在最前，点任意卡片展开同款完整工作台） ================= */}
          <div className="m-hw-cosmos-bg" aria-hidden="true" />
          <div className="m-hw-cosmos" ref={cosmosRef} aria-label="插件宇宙">
            <div className="m-hw-cosmos-plane">
              {cosmosLanes.map((lane, laneIdx) => (
                <div
                  key={laneIdx}
                  className="m-hw-lane"
                  data-lane={laneIdx}
                  data-edge={
                    laneIdx === 0 || laneIdx === cosmosLanes.length - 1 ? 'far' : 'focus'
                  }
                >
                  <div className="m-hw-lane-track">
                    {lane.map((card) => (
                      <CosmosTile key={`a-${card.id}`} card={card} onSelect={openExpandedPlugin} />
                    ))}
                    {lane.map((card) => (
                      <CosmosTile
                        key={`b-${card.id}`}
                        card={card}
                        duplicate
                        onSelect={openExpandedPlugin}
                      />
                    ))}
                    {lane.map((card) => (
                      <CosmosTile
                        key={`c-${card.id}`}
                        card={card}
                        duplicate
                        onSelect={openExpandedPlugin}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="m-hw-cosmos-vignette" />
          </div>

          <div className="m-hw-cosmos-copy" aria-hidden="true">
            <div className="m-hw-cosmos-text">
              <span className="m-hw-cosmos-kicker">插件 Builder</span>
              <h3>
                缺一个工具，
                <br />
                就把它说出来。
              </h3>
              <p className="m-hw-cosmos-lead">工作台之外，有趣好用的灵感也能长出来。</p>
              <span className="m-hw-cosmos-hint">点开任意卡片，直接在同款工作台里上手试玩</span>
              <ul className="m-hw-cosmos-arch">
                <li>
                  <b>人机同用</b>
                  <span>人点界面操作，AI 同步调动作、读数据</span>
                </li>
                <li>
                  <b>越改越稳</b>
                  <span>真机实测跑通才交付，改版先试搬旧账不丢失</span>
                </li>
                <li>
                  <b>边界硬锁</b>
                  <span>沙箱与独立库隔离，凭据不经手，关键权限只认你定</span>
                </li>
              </ul>
            </div>
          </div>

          {/* ================= 暖纸晨光幕间（零黑底割裂：宇宙退场溶回暖纸，再温和承接个人助理界面） ================= */}
          <div className="m-hw-interlude" aria-hidden="true">
            <div className="m-hw-interlude-glow" />
            <div className="m-hw-interlude-body">
              <span className="m-hw-il-avwrap">
                <AssistantPortrait size={48} className="m-hw-il-av" />
              </span>
              <span className="m-hw-il-kicker">
                <i />
                {assistantInterlude.kicker}
                <i />
              </span>
              <h3 className="m-hw-il-title">
                <span className="m-hw-il-line is-1">{assistantInterlude.line1}</span>
                <span className="m-hw-il-line is-2">
                  {assistantInterlude.line2Prefix}
                  <em>{assistantInterlude.line2Focus}</em>
                  {assistantInterlude.line2Suffix}
                </span>
              </h3>
              <span className="m-hw-il-rule" />
              <p className="m-hw-il-desc">{assistantInterlude.sentence}</p>
            </div>
          </div>

          <div className="m-hw-winbox" ref={winboxRef}>
            <div className="m-work-window m-hw-win" ref={winRef}>
              {/* ================= 桌面窗口 ================= */}
              <div className="m-hw-desktop-inner">
                {/* 形成阶段：极简双轨光学流光 + 单道向心引力波 + 温润引力核心 */}
                <div className="m-hw-orbits" aria-hidden="true">
                  <canvas
                    ref={orbitCanvasRef}
                    className="m-hw-orbit-canvas"
                    width={1620}
                    height={980}
                  />
                  <span className="m-hw-gravity">
                    <span className="m-hw-grav-arc" />
                    <span className="m-hw-grav-core">
                      <MolisMark size={20} />
                    </span>
                  </span>
                </div>
                <div className="m-hw-winbg" data-chrome />

                <div className="m-hw-wt" data-chrome>
                  <span className="m-hw-lights" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <button
                    type="button"
                    className="m-hw-wt-btn"
                    aria-label="目录"
                    data-tip="项目目录"
                    aria-expanded={isHomeScene && dirOpen}
                    disabled={!isHomeScene}
                    data-on={(isHomeScene && dirOpen) || undefined}
                    onClick={() => {
                      setDirOpen((v) => !v);
                    }}
                  >
                    <PanelLeft size={13.5} strokeWidth={1.65} />
                  </button>
                  <span className="m-hw-wt-nav" aria-hidden="true">
                    <ChevronLeft size={13} strokeWidth={1.6} />
                    <ChevronRight size={13} strokeWidth={1.6} />
                  </span>
                  <span className="m-hw-tabs">
                    <button
                      type="button"
                      className="m-hw-tab"
                      data-tab="home"
                      data-home-inactive={(isHomeScene && Boolean(activePluginView)) || undefined}
                      disabled={!isHomeScene || !activePluginView}
                      onClick={() => setActivePluginView(null)}
                    >
                      <House size={12.5} strokeWidth={1.65} />
                      项目首页
                    </button>
                    {isHomeScene && activePluginView ? (
                      <span className="m-hw-tab is-plug-cur">
                        <PluginGlyph name={PLUGIN_TAB_META[activePluginView].icon} size={12.5} />
                        {PLUGIN_TAB_META[activePluginView].name}
                        <button
                          type="button"
                          className="m-hw-tab-x"
                          aria-label={`关闭${PLUGIN_TAB_META[activePluginView].name}`}
                          onClick={() => setActivePluginView(null)}
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ) : null}
                    <span className="m-hw-tab" data-tab="im">
                      <MessageSquare size={12.5} strokeWidth={1.65} />
                      {imCase.group}
                    </span>
                    <span className="m-hw-tab" data-tab="studio">
                      <Sparkles size={12.5} strokeWidth={1.65} />
                      {builderCase.tab}
                    </span>
                    <span className="m-hw-tab" data-tab="brief">
                      <User size={12.5} strokeWidth={1.65} />
                      {assistantCase.tab}
                    </span>
                    <Plus size={12.5} strokeWidth={1.6} className="m-hw-wt-ic" aria-hidden="true" />
                  </span>
                  <span className="m-hw-sp" />
                  <Columns2 size={13.5} strokeWidth={1.6} className="m-hw-wt-ic" aria-hidden="true" />
                </div>

                {/* ---- 场景 1：1:1 还原 Molis Work whole-product 项目首页（月光帆船插画封面 + 进行中 + 接下来 + 真实插件整页 + 右侧堆叠工具卡） ---- */}
                <div
                  className="m-hw-scene"
                  data-scene="home"
                  data-dir={dirOpen || undefined}
                  data-side={(isHomeScene && sideState.blocks.length > 0) || undefined}
                  data-side-resizing={sideResizing || undefined}
                  style={{ '--side-w': `${sideWidthPx}px` } as CSSProperties}
                >
                  <div className="m-hw-home-wrap">
                    {dirOpen && isHomeScene ? (
                      <aside className="m-hw-dir" aria-label="项目目录">
                        <ul className="m-hw-dir-top">
                          {homeExplorer.directory.top.map((item) => {
                            const active =
                              item.view === null
                                ? activePluginView === null
                                : activePluginView === item.view;
                            return (
                              <li key={item.id} data-on={active || undefined}>
                                <button
                                  type="button"
                                  className="m-hw-dir-btn"
                                  onClick={() => {
                                    setDockPopup(null);
                                    setActivePluginView(item.view);
                                  }}
                                >
                                  {item.icon === 'home' ? (
                                    <House size={13} />
                                  ) : item.icon === 'todo' ? (
                                    <ListChecks size={13} />
                                  ) : (
                                    <CalendarDays size={13} />
                                  )}
                                  <span>{item.name}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                        {homeExplorer.directory.groups.map((g) => (
                          <div key={g.group} className="m-hw-dir-g">
                            <button
                              type="button"
                              className="m-hw-dir-gh"
                              onClick={() => openPluginView(g.view)}
                            >
                              <span style={g.tint ? { color: g.tint } : undefined}>
                                {g.icon === 'home' ? <House size={13} /> : <FileText size={13} />}
                              </span>
                              <span>{g.group}</span>
                            </button>
                            <ul>
                              {g.items.map((it) => (
                                <li key={it.name} data-live={'live' in it || undefined}>
                                  <button
                                    type="button"
                                    className="m-hw-dir-item"
                                    onClick={() =>
                                      openPluginView(
                                        it.name === '发布会嘉宾名单' ? 'doc-guests' : g.view,
                                      )
                                    }
                                  >
                                    <span>{it.name}</span>
                                    {'badge' in it ? <em>{it.badge}</em> : null}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </aside>
                    ) : null}

                    <div className="m-hw-home-paper">
                      <div className="m-hw-main-scroll">
                        {isHomeScene && activePluginView ? (
                          <HomePluginPage
                            view={activePluginView}
                            addedPlugins={addedPlugins}
                            guestDecision={guestDecision}
                            onGuestDecision={setGuestDecision}
                            mergedTable={mergedTable}
                            onMergedTable={setMergedTable}
                            onAddPlugin={addPluginToProject}
                            onOpenView={openPluginView}
                            onBackHome={() => setActivePluginView(null)}
                            onJumpBuilder={() => {
                              setActivePluginView(null);
                              jumpToChapter(2);
                            }}
                            onNotice={showToast}
                          />
                        ) : (
                          <div className="m-hw-wp-home">
                            <ProjectCoverArt />

                            <div className="m-hw-wp-h2" data-r="f" style={rv(0.38, 0.48)}>
                              <h4>进行中的对话与交办</h4>
                              <span className="m-hw-sp" />
                              <button
                                type="button"
                                className="m-hw-wp-qact"
                                aria-pressed={homeSorted}
                                onClick={() => {
                                  setHomeSorted((v) => !v);
                                }}
                              >
                                <Sparkles size={12} />
                                {homeSorted ? '还原顺序' : '智能整理'}
                              </button>
                            </div>

                            {homeSorted ? (
                              <div className="m-hw-wp-tidy">
                                <div>
                                  <b>{homeProject.tidyReason.title}</b>
                                  <span>{homeProject.tidyReason.desc}</span>
                                </div>
                                <button
                                  type="button"
                                  className="m-hw-wp-sbtn"
                                  onClick={() => showToast('记住这个排法了')}
                                >
                                  就这样
                                </button>
                                <button
                                  type="button"
                                  className="m-hw-wp-qact"
                                  onClick={() => setHomeSorted(false)}
                                >
                                  还原
                                </button>
                              </div>
                            ) : null}

                            <div className="m-hw-rows">
                              {displayHomeRows.map((row, k) => {
                                const resolvedGuest =
                                  row.id === 'guest-list' && guestDecision !== null;
                                const rowState = resolvedGuest ? 'ok' : row.state;
                                const rowDesc =
                                  row.id === 'guest-list' && guestDecision === 'approved'
                                    ? '已采用修改 · 前排 48 位定稿 · 文稿'
                                    : row.id === 'guest-list' && guestDecision === 'kept'
                                      ? '保留原 42 位排布 · 文稿'
                                      : row.desc;
                                return (
                                  <button
                                    key={row.title}
                                    type="button"
                                    className="m-hw-ev"
                                    data-you={rowState === 'you' || undefined}
                                    data-r="f"
                                    style={rv(0.4 + k * 0.028, 0.48 + k * 0.028)}
                                    onClick={() => openPluginView(row.pluginId)}
                                  >
                                    <St k={rowState} />
                                    <span className="m-hw-ev-tx">
                                      <b>{row.title}</b>
                                      <span>{rowDesc}</span>
                                    </span>
                                    <span className="m-hw-ev-r">
                                      <Owner id={row.owner} />
                                      <ChevronRight
                                        size={13}
                                        className="m-hw-ev-go"
                                        aria-hidden="true"
                                      />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="m-hw-wp-next" data-r="f" style={rv(0.5, 0.58)}>
                              <div className="m-hw-wp-h2">
                                <h4>接下来</h4>
                                <span className="m-hw-sp" />
                                <button
                                  type="button"
                                  className="m-hw-wp-qact"
                                  onClick={() => openPluginView('todos')}
                                >
                                  <ListChecks size={13} /> 整理主线
                                </button>
                              </div>
                              <div className="m-hw-wp-next-rows">
                                {homeProject.next.map((item) => (
                                  <button
                                    key={item.title}
                                    type="button"
                                    className="m-hw-wp-nrow"
                                    onClick={() => openPluginView(item.pluginId)}
                                  >
                                    <CalendarDays size={14} aria-hidden="true" />
                                    <b>{item.title}</b>
                                    <span className="m-hw-num">{item.when}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {isHomeScene && sideState.blocks.length > 0 ? (
                    <button
                      type="button"
                      className="m-hw-side-divider"
                      aria-label="调整右侧栏宽度"
                      onPointerDown={startSideResize}
                      onDoubleClick={() =>
                        setSideState((prev) => ({ ...prev, width: null }))
                      }
                    />
                  ) : null}

                  <HomeRightColumn
                    blocks={isHomeScene ? sideState.blocks : []}
                    autoFolds={sideAutoFolds}
                    onToggleFold={toggleFoldSideTool}
                    onTouch={touchSideTool}
                    onCloseTool={closeSideTool}
                    onOpenPluginView={openPluginView}
                    onOpenBottomChat={() => setDockPopup('conv')}
                    onNotice={showToast}
                  />

                  {/* ---- 1:1 还原 origin/main 底栏五类浮层（你和设置 / 项目 / 插件 / 待确认 / 对话+信息） ---- */}
                  {isHomeScene && dockPopup === 'me' ? (
                    <section className="m-hw-menu m-hw-menu-me" aria-label="你和设置">
                      {homeExplorer.meMenu.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="m-hw-mrow"
                          onClick={() => {
                            setDockPopup(null);
                            showToast(`打开了「${item.label}」`);
                          }}
                        >
                          {item.icon === 'bell' ? (
                            <Bell size={15} />
                          ) : item.icon === 'mem' ? (
                            <Columns2 size={15} />
                          ) : item.icon === 'sync' ? (
                            <RefreshCw size={15} />
                          ) : (
                            <SlidersHorizontal size={15} />
                          )}
                          <span>{item.label}</span>
                          {item.right ? <em>{item.right}</em> : null}
                        </button>
                      ))}
                    </section>
                  ) : null}

                  {isHomeScene && dockPopup === 'spaces' ? (
                    <section className="m-hw-menu m-hw-menu-proj" aria-label="项目">
                      <p className="m-hw-mhead">项目</p>
                      <button
                        type="button"
                        className="m-hw-mrow"
                        onClick={() => {
                          setDockPopup(null);
                          showToast('当前演示停留在「Nova 3.0 发布」');
                        }}
                      >
                        <House size={15} />
                        <span>{homeExplorer.projectsMenu.personal.name}</span>
                        <em className="is-ic">
                          <PenLine size={12} /> {homeExplorer.projectsMenu.personal.right}
                        </em>
                      </button>
                      <button
                        type="button"
                        className="m-hw-mrow is-cur"
                        onClick={() => setDockPopup(null)}
                      >
                        <Folder size={15} />
                        <span>{homeExplorer.projectsMenu.current.name}</span>
                        <em className="is-wait">{homeExplorer.projectsMenu.current.right}</em>
                      </button>
                      {homeExplorer.projectsMenu.current.children.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          className="m-hw-mrow is-sub"
                          onClick={() => {
                            setDockPopup(null);
                            showToast(`切到事项「${ch}」`);
                          }}
                        >
                          <Flag size={13} />
                          <span>{ch}</span>
                        </button>
                      ))}
                      {homeExplorer.projectsMenu.others.map((o) => (
                        <button
                          key={o}
                          type="button"
                          className="m-hw-mrow"
                          onClick={() => {
                            setDockPopup(null);
                            showToast(`可切换至「${o}」`);
                          }}
                        >
                          <Folder size={15} />
                          <span>{o}</span>
                        </button>
                      ))}
                      <hr />
                      {homeExplorer.projectsMenu.footer.map((f) => (
                        <button
                          key={f.label}
                          type="button"
                          className="m-hw-mrow"
                          onClick={() => {
                            setDockPopup(null);
                            showToast(f.label);
                          }}
                        >
                          {f.icon === 'plus' ? (
                            <Plus size={15} />
                          ) : f.icon === 'box' ? (
                            <Box size={15} />
                          ) : (
                            <ListChecks size={15} />
                          )}
                          <span>{f.label}</span>
                        </button>
                      ))}
                    </section>
                  ) : null}

                  {isHomeScene && dockPopup === 'plugins' ? (
                    <section className="m-hw-menu m-hw-menu-plug" aria-label="插件">
                      <input
                        type="search"
                        className="m-hw-psearch-in"
                        value={pluginQuery}
                        placeholder="找插件"
                        aria-label="找插件"
                        onChange={(e) => setPluginQuery(e.target.value)}
                      />
                      {q ? (
                        <div className="m-hw-pfound">
                          {searchPlugins.length > 0 ? (
                            searchPlugins.map((pl) => {
                              const on =
                                homeExplorer.pluginsPanel.inUse.some((u) => u.id === pl.id) ||
                                Boolean(addedPlugins[pl.id]);
                              return (
                                <button
                                  key={pl.id}
                                  type="button"
                                  className="m-hw-mrow"
                                  onClick={() => {
                                    if (!on) {
                                      addPluginToProject(pl.id, pl.name);
                                      setDockPopup(null);
                                      setPluginQuery('');
                                      return;
                                    }
                                    if ('view' in pl && pl.view) openPluginView(pl.view);
                                    else {
                                      setDockPopup(null);
                                      showToast(`「${pl.name}」已在 Nova 3.0 发布中启用`);
                                    }
                                  }}
                                >
                                  <PluginGlyph name={pl.icon} size={15} />
                                  <span>
                                    {pl.name}
                                    <small>{pl.desc}</small>
                                  </span>
                                  <em>{on ? '' : '添加'}</em>
                                </button>
                              );
                            })
                          ) : (
                            <p className="m-hw-pempty">没有叫这个的。</p>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="m-hw-phead">
                            <span>在用的</span>
                            <small>按住 ⌥ 点，在旁边打开</small>
                          </div>
                          <div className="m-hw-ptiles">
                            {inUsePlugins.map((pl) => (
                              <button
                                key={pl.id}
                                type="button"
                                className="m-hw-ptile"
                                title={pl.name}
                                onClick={() => {
                                  if ('view' in pl && pl.view) openPluginView(pl.view);
                                  else {
                                    setDockPopup(null);
                                    showToast(`「${pl.name}」已在 Nova 3.0 发布中启用`);
                                  }
                                }}
                              >
                                <span>
                                  <PluginGlyph name={pl.icon} size={19} />
                                </span>
                                <b>{pl.name}</b>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      <hr />
                      <button
                        type="button"
                        className="m-hw-mrow"
                        onClick={() => openPluginView('all-plugins')}
                      >
                        <Box size={15} />
                        <span>全部插件</span>
                        <em>{unaddedCount > 0 ? `还有 ${unaddedCount} 个没加` : '已全部添加'}</em>
                      </button>
                      <button
                        type="button"
                        className="m-hw-mrow"
                        onClick={() => {
                          setDockPopup(null);
                          setPluginQuery('');
                          jumpToChapter(2);
                        }}
                      >
                        <PenLine size={15} />
                        <span>自己做一个</span>
                      </button>
                    </section>
                  ) : null}

                  {isHomeScene && dockPopup === 'waiting' ? (
                    <section className="m-hw-wt-pop" aria-label="待确认">
                      <header className="m-hw-wt-phd">
                        <b>
                          待确认{' '}
                          {pendingDecisions.length > 0
                            ? `${(waitingIdx % pendingDecisions.length) + 1} / ${pendingDecisions.length}`
                            : '0 / 0'}
                        </b>
                        <button
                          type="button"
                          className="m-hw-icbtn"
                          aria-label="关闭待确认"
                          onClick={() => setDockPopup(null)}
                        >
                          <X size={14} />
                        </button>
                      </header>
                      {currentWaiting ? (
                        <div className="m-hw-wt-pbody">
                          <span className="m-hw-wt-src">
                            <FileText size={13} /> {currentWaiting.source}
                          </span>
                          <h4>{currentWaiting.question}</h4>
                          <p className="m-hw-wt-diff">
                            <del>{currentWaiting.before}</del>
                            <ins>{currentWaiting.after}</ins>
                          </p>
                          <p className="m-hw-wt-desc">{currentWaiting.detail}</p>
                          <div className="m-hw-wt-btns">
                            <button
                              type="button"
                              className="is-pri"
                              onClick={() => {
                                setWaitingDone((m) => ({
                                  ...m,
                                  [currentWaiting.id]: currentWaiting.okLabel,
                                }));
                                showToast(`已${currentWaiting.okLabel} · ${currentWaiting.source}`);
                              }}
                            >
                              {currentWaiting.okLabel} <kbd>1</kbd>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWaitingDone((m) => ({
                                  ...m,
                                  [currentWaiting.id]: currentWaiting.keepLabel,
                                }));
                                showToast(`已${currentWaiting.keepLabel}`);
                              }}
                            >
                              {currentWaiting.keepLabel} <kbd>2</kbd>
                            </button>
                          </div>
                          <footer className="m-hw-wt-pfoot">
                            <button
                              type="button"
                              onClick={() => setWaitingIdx((i) => i + 1)}
                            >
                              <Clock size={12} /> 稍后
                            </button>
                            <button
                              type="button"
                              onClick={() => showToast(`打开原件「${currentWaiting.source}」`)}
                            >
                              <FileText size={12} /> 看原件
                            </button>
                            <button
                              type="button"
                              className="r"
                              onClick={() => setWaitingDone({})}
                            >
                              <ListChecks size={12} /> 事项清单
                            </button>
                          </footer>
                        </div>
                      ) : (
                        <div className="m-hw-wt-empty">
                          <Check size={16} />
                          <span>当前待确认已全部处理完</span>
                          <button type="button" onClick={() => setWaitingDone({})}>
                            重置演示
                          </button>
                        </div>
                      )}
                    </section>
                  ) : null}

                  {isHomeScene && dockPopup === 'conv' ? (
                    <div
                      className="m-hw-conv-wrap"
                      data-has-side={sideState.blocks.length > 0 || undefined}
                    >
                      <section className="m-hw-conv" aria-label="对话 · 项目首页">
                        <header className="m-hw-conv-hd">
                          <b>对话 · 项目首页</b>
                          <span className="m-hw-conv-ics" aria-hidden="true">
                            <ArrowRight size={13} />
                            <SquareTerminal size={13} />
                            <GitBranch size={13} />
                            <Columns2 size={13} />
                            <Maximize2 size={12} />
                          </span>
                          <button
                            type="button"
                            className="m-hw-icbtn"
                            aria-label="关闭对话"
                            onClick={() => setDockPopup(null)}
                          >
                            <X size={14} />
                          </button>
                        </header>
                        <div className="m-hw-conv-body">
                          {activePrompt !== null ? (
                            <div className="m-hw-conv-msgs">
                              <div className="m-hw-conv-u">
                                {homeExplorer.assistantPrompts[activePrompt].q}
                              </div>
                              <div className="m-hw-conv-a">
                                <span className="m-hw-av is-ai">
                                  <MolisMark size={13} />
                                </span>
                                <p>{homeExplorer.assistantPrompts[activePrompt].a}</p>
                              </div>
                            </div>
                          ) : null}
                          <div className="m-hw-conv-qs">
                            {homeExplorer.assistantPrompts.map((item, idx) => (
                              <button
                                key={item.q}
                                type="button"
                                aria-pressed={activePrompt === idx}
                                onClick={() => setActivePrompt(idx)}
                              >
                                {item.q}
                              </button>
                            ))}
                          </div>
                          <p className="m-hw-conv-hint">
                            说的话只跟「项目首页」有关。输入 @ 可以直接交给某个角色。
                          </p>
                        </div>
                      </section>

                      {sideState.blocks.length === 0 ? (
                        <aside className="m-hw-cinfo" aria-label="对话信息">
                          <span className="m-hw-cinfo-tag">信息</span>
                          <div className="m-hw-kv">
                            <span>带着</span>
                            <b>项目首页</b>
                          </div>
                          <div className="m-hw-kv">
                            <span>放在</span>
                            <b>Nova 3.0 发布</b>
                          </div>
                          <div className="m-hw-kv">
                            <span>参考的记忆</span>
                            <b>2 条</b>
                          </div>
                          {(
                            [
                              ['ask', '每步先问我'],
                              ['auto', '一直办到完'],
                              ['ghost', '无痕'],
                            ] as const
                          ).map(([k, lbl]) => (
                            <div key={k} className="m-hw-kv">
                              <span>{lbl}</span>
                              <button
                                type="button"
                                role="switch"
                                aria-label={lbl}
                                aria-checked={convToggles[k]}
                                className="m-hw-sw"
                                onClick={() =>
                                  setConvToggles((t) => ({ ...t, [k]: !t[k] }))
                                }
                              >
                                <i />
                              </button>
                            </div>
                          ))}
                        </aside>
                      ) : null}
                    </div>
                  ) : null}

                  {homeToast && isHomeScene ? (
                    <output className="m-hw-toast">{homeToast}</output>
                  ) : null}
                </div>

                {/* ---- 场景 2：从 IM 到工作 ---- */}
                <div className="m-hw-scene" data-scene="im">
                  <section className="m-hw-sheet m-hw-chat">
                    <header className="m-hw-sheet-h">
                      <b>{imCase.group}</b>
                      <span>{imCase.groupMeta}</span>
                    </header>
                    <div className="m-hw-msgs">
                      {[imCase.dev, imCase.legal].map((m, k) => (
                        <div
                          key={m.time}
                          className="m-hw-msg"
                          data-r="i"
                          style={rv(0.08 + k * 0.08, 0.14 + k * 0.08)}
                        >
                          <Avatar id={m.who} />
                          <div>
                            <p className="m-hw-who">
                              {people[m.who].name} · {people[m.who].role}{' '}
                              <time>{m.time}</time>
                            </p>
                            <p>{m.text}</p>
                          </div>
                        </div>
                      ))}
                      <div className="m-hw-msg" data-r="i" style={rv(0.37, 0.42)}>
                        <Avatar id="me" />
                        <div>
                          <p className="m-hw-who">
                            我 <time>{imCase.commandTime}</time>
                          </p>
                          <p>
                            <span className="m-hw-at">{imCase.commandMention}</span>
                            {imCase.command.replace(imCase.commandMention, '')}
                          </p>
                        </div>
                      </div>
                      <div className="m-hw-msg is-ai" data-r="i" style={rv(0.43, 0.49)}>
                        <span className="m-hw-av is-photo">
                          <AssistantPortrait size={24} className="m-hw-av-img" />
                        </span>
                        <div>
                          <p className="m-hw-who">
                            个人助理 <time>{imCase.commandTime}</time>
                          </p>
                          <p>{imCase.ack}</p>
                          <p className="m-hw-sum" data-r="i" style={rv(0.84, 0.9)}>
                            <St k="run" />
                            {imCase.summary}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="m-hw-sheet m-hw-impact">
                    <header className="m-hw-sheet-h" data-r="i" style={rv(0.42, 0.48)}>
                      <b>「离线模式」受影响 8 处</b>
                      <span>同步拆解并分发</span>
                      <em className="m-hw-num">7 推进 · 1 待定</em>
                    </header>
                    <div className="m-hw-ripple" aria-hidden="true">
                      {[0, 1, 2].map((k) => (
                        <i key={k} data-r="i" style={rv(0.46 + k * 0.05, 0.62 + k * 0.05)} />
                      ))}
                      <b />
                    </div>
                    <span className="m-hw-origin-tag" data-r="i" style={rv(0.44, 0.5)}>
                      {imCase.sourceLabel}
                    </span>
                    <svg className="m-hw-links" viewBox="0 0 872 670" aria-hidden="true">
                      {imCase.impact.map((n, k) => {
                        const col = k < 4 ? 0 : 1;
                        const y = col === 0 ? 92 + (k % 4) * 124 : 148 + (k % 4) * 124;
                        const x = col === 0 ? 228 : 552;
                        const decide = 'decision' in n;
                        const d = decide
                          ? `M74 328 C 122 574, 384 584, ${x} ${y}`
                          : `M74 328 C ${74 + (x - 74) * 0.48} 328, ${74 + (x - 74) * 0.48} ${y}, ${x} ${y}`;
                        return (
                          <g key={n.id}>
                            <path
                              pathLength={1}
                              d={d}
                              data-r="i"
                              data-you={decide || undefined}
                              style={rv(0.49 + k * 0.035, 0.56 + k * 0.035)}
                            />
                            {!decide ? (
                              <path
                                pathLength={1}
                                d={d}
                                className="m-hw-beam"
                                data-r="i"
                                style={rv(0.56 + k * 0.035, 0.64 + k * 0.035)}
                              />
                            ) : null}
                          </g>
                        );
                      })}
                    </svg>
                    {imCase.impact.map((n, k) => {
                      const col = k < 4 ? 0 : 1;
                      const y = col === 0 ? 92 + (k % 4) * 124 : 148 + (k % 4) * 124;
                      const decide = 'decision' in n;
                      return (
                        <div
                          key={n.id}
                          className="m-hw-node"
                          data-you={decide || undefined}
                          data-r="i"
                          style={
                            {
                              ...rv(0.51 + k * 0.035, 0.59 + k * 0.035),
                              left: col === 0 ? 228 : 552,
                              top: y + 12,
                            } as Vars
                          }
                        >
                          <span className="m-hw-node-ic" data-you={decide || undefined}>
                            <ImpactIcon kind={n.kind} />
                          </span>
                          <div className="m-hw-node-tx">
                            <b>{n.name}</b>
                            <span>{n.action}</span>
                          </div>
                          <St k={decide ? 'you' : 'run'} />
                        </div>
                      );
                    })}
                    <p className="m-hw-need" data-r="i" style={rv(0.8, 0.86)}>
                      <AlertTriangle size={14} />
                      {imCase.impact[7].decision}
                    </p>
                  </section>
                </div>

                {/* ---- 场景 3：插件创作台（3 位 UI Agent 并行开工合表 → 可拨动「Nova 3.0 发布彩排台」） ---- */}
                <div className="m-hw-scene" data-scene="studio">
                  <section className="m-hw-sheet m-hw-talk">
                    <header className="m-hw-sheet-h">
                      <b>{builderCase.tab}</b>
                      <span>3 UI Agents 并行</span>
                    </header>
                    <div className="m-hw-ask-bubble" data-r="b" style={rv(0.145, 0.18)}>
                      {builderCase.prompt}
                    </div>
                    <div className="m-hw-msg is-ai" data-r="b" style={rv(0.165, 0.2)}>
                      <span className="m-hw-av is-ai">
                        <MolisMark size={13} />
                      </span>
                      <div>
                        <p className="m-hw-who">插件创作台</p>
                        <p>{builderCase.aiReply}</p>
                      </div>
                    </div>
                    <ol className="m-hw-agents">
                      {builderCase.uiAgents.map((ag) => (
                        <li key={ag.id} data-step data-state="idle" data-tone={ag.tone}>
                          <span className="m-hw-st" data-k="idle" aria-hidden="true">
                            <Check size={11} strokeWidth={2.4} />
                          </span>
                          <div className="m-hw-ag-copy">
                            <div>
                              <b>{ag.code}</b>
                              <em>{ag.role}</em>
                              <span>{ag.metric}</span>
                            </div>
                            <p>{ag.task}</p>
                          </div>
                        </li>
                      ))}
                      <li className="is-merge" data-step data-state="idle">
                        <span className="m-hw-st" data-k="idle" aria-hidden="true">
                          <Check size={11} strokeWidth={2.4} />
                        </span>
                        <div className="m-hw-ag-copy">
                          <div>
                            <b>三层合表</b>
                            <em>沙箱实跑通过</em>
                          </div>
                          <p>已同步真实日历、8 处口径与预购单</p>
                        </div>
                      </li>
                    </ol>
                    <p className="m-hw-installed" data-r="b" style={rv(0.27, 0.3)}>
                      <Check size={12} /> {builderCase.installed}
                    </p>
                  </section>

                  <section className="m-hw-canvas">
                    <LaunchDial showBuildLayers interactive />
                  </section>
                </div>

                {/* ---- 场景 4：个人助理（2 秒扫读版） ---- */}
                <div className="m-hw-scene" data-scene="brief">
                  <AssistantStage {...assistantProps} desktop />
                </div>

                {/* ---- 精简大屏底栏：三圆 · 500×38 胶囊 · 右六格（高分大屏精致比例） ---- */}
                <div className="m-hw-bar" data-chrome>
                  <span className="m-hw-rings">
                    <button
                      type="button"
                      className="m-hw-dock-ring"
                      aria-label="你和设置"
                      data-tip="你和设置"
                      aria-expanded={isHomeScene && dockPopup === 'me'}
                      disabled={!isHomeScene}
                      data-on={(isHomeScene && dockPopup === 'me') || undefined}
                      onClick={() => togglePopup('me')}
                    >
                      <User size={13.5} strokeWidth={1.65} />
                    </button>
                    <button
                      type="button"
                      className="m-hw-dock-ring"
                      aria-label="项目"
                      data-tip="切换项目"
                      aria-expanded={isHomeScene && dockPopup === 'spaces'}
                      disabled={!isHomeScene}
                      data-on={(isHomeScene && dockPopup === 'spaces') || undefined}
                      onClick={() => togglePopup('spaces')}
                    >
                      <Folder size={13.5} strokeWidth={1.65} />
                    </button>
                    <button
                      type="button"
                      className="m-hw-dock-ring"
                      aria-label="插件"
                      data-tip="插件"
                      aria-expanded={isHomeScene && dockPopup === 'plugins'}
                      disabled={!isHomeScene}
                      data-on={(isHomeScene && (dockPopup === 'plugins' || Boolean(activePluginView))) || undefined}
                      onClick={() => togglePopup('plugins')}
                    >
                      <LayoutGrid size={13.5} strokeWidth={1.65} />
                    </button>
                  </span>

                  <div
                    className="m-hw-capsule"
                    data-on={(isHomeScene && (dockPopup === 'conv' || dockPopup === 'waiting')) || undefined}
                  >
                    <button
                      type="button"
                      className="m-hw-stt"
                      aria-label="待确认"
                      data-tip="待确认"
                      aria-expanded={isHomeScene && dockPopup === 'waiting'}
                      disabled={!isHomeScene}
                      data-has-wait={(isHomeScene && pendingDecisions.length > 0) || undefined}
                      data-on={(isHomeScene && dockPopup === 'waiting') || undefined}
                      onClick={() => togglePopup('waiting')}
                    >
                      <ClipboardCheck size={13.5} strokeWidth={1.65} />
                    </button>
                    <button
                      type="button"
                      className="m-hw-cap-hit"
                      aria-label="对话 · 项目首页"
                      data-tip="与助理对话"
                      aria-expanded={isHomeScene && dockPopup === 'conv'}
                      disabled={!isHomeScene}
                      onClick={() => togglePopup('conv')}
                    >
                      <span className="m-hw-cap-text">
                        <span ref={capTextRef} className="m-hw-typed" />
                        <span className="m-hw-caret" aria-hidden="true" />
                        <span className="m-hw-ph">{homeWorkMeta.inputPlaceholder}</span>
                      </span>
                    </button>
                    <Plus size={13.5} strokeWidth={1.65} className="m-hw-bare" aria-hidden="true" />
                    <Mic size={13} strokeWidth={1.65} className="m-hw-bare" aria-hidden="true" />
                    <span className="m-hw-send" aria-hidden="true">
                      <ArrowUp size={13} strokeWidth={2.1} />
                    </span>
                  </div>

                  <span className="m-hw-tools">
                    {RIGHT_TOOLS.map(({ id, label }) => {
                      const active = isHomeScene && sideState.blocks.some((b) => b.id === id);
                      return (
                        <button
                          key={id}
                          type="button"
                          className="m-hw-dock-tool"
                          aria-label={label}
                          data-tip={label}
                          aria-pressed={active}
                          disabled={!isHomeScene}
                          data-on={active || undefined}
                          onClick={() => pressSideTool(id)}
                        >
                          <RightToolGlyph id={id} />
                        </button>
                      );
                    })}
                  </span>
                </div>
                <span className="m-hw-outer-note" data-chrome>
                  {homeWorkMeta.honestNote}
                </span>

                {/* ---- 形成阶段：15 件软件物件与个性化人像同沿双圈星轨差异速流动 ---- */}
                <div className="m-hw-frags" aria-hidden="true">
                  {fragments.map((f) => (
                    <span
                      key={f.id}
                      className="m-hw-frag"
                      data-frag
                      data-fid={f.id}
                      data-kind={f.kind}
                      data-ring={f.ring}
                      data-angle={f.angle}
                      data-speed={f.speed}
                      data-rot={f.rot}
                      data-sc={f.sc}
                      data-tx={f.target[0]}
                      data-ty={f.target[1]}
                      style={{ left: f.target[0], top: f.target[1] }}
                    >
                      <FragmentBody f={f} />
                    </span>
                  ))}
                </div>
              </div>

              {/* ================= 手机单栏 ================= */}
              <div className="m-hw-mobile-inner">
                <div className="m-hwm-cover">
                  <span>{homeProject.date}</span>
                  <b>{homeProject.title}</b>
                  <em>{homeProject.countdown}</em>
                </div>

                {mobileAct === 0 ? (
                  <div className="m-hwm-act" key="im">
                    <div className="m-hwm-sheet">
                      {[imCase.dev, imCase.legal].map((m) => (
                        <div key={m.time} className="m-hw-msg">
                          <Avatar id={m.who} />
                          <div>
                            <p className="m-hw-who">
                              {people[m.who].name} · {people[m.who].role} <time>{m.time}</time>
                            </p>
                            <p>{m.text}</p>
                          </div>
                        </div>
                      ))}
                      <div className="m-hw-msg">
                        <Avatar id="me" />
                        <div>
                          <p className="m-hw-who">我</p>
                          <p>
                            <span className="m-hw-at">{imCase.commandMention}</span>
                            {imCase.command.replace(imCase.commandMention, '')}
                          </p>
                        </div>
                      </div>
                      <div className="m-hw-msg is-ai">
                        <span className="m-hw-av is-photo">
                          <AssistantPortrait size={24} className="m-hw-av-img" />
                        </span>
                        <div>
                          <p className="m-hw-who">个人助理</p>
                          <p>{imCase.ack}</p>
                        </div>
                      </div>
                    </div>
                    <div className="m-hwm-sheet">
                      <p className="m-hwm-h">
                        「离线模式」受影响 8 处 <span>7 推进 · 1 待定</span>
                      </p>
                      <ul className="m-hwm-impact">
                        {imCase.impact.map((n) => (
                          <li key={n.id} data-you={'decision' in n || undefined}>
                            <span className="m-hw-node-ic" data-you={'decision' in n || undefined}>
                              <ImpactIcon kind={n.kind} />
                            </span>
                            <div>
                              <b>{n.name}</b>
                              <span>{n.action}</span>
                            </div>
                            <St k={'decision' in n ? 'you' : 'run'} />
                          </li>
                        ))}
                      </ul>
                      <p className="m-hw-need">{imCase.impact[7].decision}</p>
                    </div>
                  </div>
                ) : null}

                {mobileAct === 1 ? (
                  <div className="m-hwm-act" key="builder">
                    <div className="m-hwm-sheet">
                      <div className="m-hw-ask-bubble">{builderCase.prompt}</div>
                    </div>
                    <div className="m-hwm-war">
                      <PluginVisual id="war" />
                    </div>
                    <div className="m-hwm-wall">
                      {mobileWallCards.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className="m-hw-ctile is-m"
                          data-tile={t.id}
                          data-skin={skinOf(t.id)}
                          onClick={(e) => openExpandedPlugin(t, e.currentTarget)}
                        >
                          <span className="m-hw-tile-h">
                            <i />
                            <span className="m-hw-tile-title">{t.name}</span>
                          </span>
                          <div className="m-hw-tile-b">
                            <PluginVisual id={t.id} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {mobileAct === 2 ? (
                  <div className="m-hwm-act" key="assistant">
                    <AssistantStage {...assistantProps} desktop={false} />
                  </div>
                ) : null}

                <p className="m-hwm-note">{homeWorkMeta.honestNote}</p>
              </div>
            </div>
          </div>

          {/* ================= 点击插件宇宙任意卡片 → 同款 1380×820 Molis Work 工作台聚焦展开 ================= */}
          {expandedPlugin ? (
            <dialog
              open
              className="m-hw-ex-overlay"
              aria-modal="true"
              aria-label={`${expandedPlugin.card.name} · 完整工作台`}
            >
              <button
                type="button"
                className="m-hw-ex-backdrop"
                aria-label="返回插件宇宙"
                onClick={closeExpandedPlugin}
              />
              <div
                className="m-hw-ex-shell"
                style={
                  {
                    '--ex-dx': `${expandedPlugin.dx.toFixed(1)}px`,
                    '--ex-dy': `${expandedPlugin.dy.toFixed(1)}px`,
                    '--ex-sx': expandedPlugin.sx.toFixed(3),
                    '--ex-sy': expandedPlugin.sy.toFixed(3),
                  } as Vars
                }
              >
                <div className="m-hw-win m-work-window m-hw-ex-win">
                  <div className="m-hw-winbg" />
                  <div className="m-hw-wt">
                    <span className="m-hw-lights" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="m-hw-wt-btn" aria-hidden="true">
                      <PanelLeft size={13.5} strokeWidth={1.65} />
                    </span>
                    <span className="m-hw-wt-nav" aria-hidden="true">
                      <ChevronLeft size={13} strokeWidth={1.6} />
                      <ChevronRight size={13} strokeWidth={1.6} />
                    </span>
                    <span className="m-hw-tabs">
                      <span className="m-hw-tab">
                        <House size={12.5} strokeWidth={1.65} />
                        项目首页
                      </span>
                      <span className="m-hw-tab is-ex-active">
                        <Sparkles size={12.5} strokeWidth={1.65} />
                        {expandedPlugin.card.name}
                        <em className="m-hw-ex-tag">{expandedPlugin.card.tag}</em>
                      </span>
                    </span>
                    <span className="m-hw-sp" />
                    <button
                      type="button"
                      className="m-hw-ex-close"
                      onClick={closeExpandedPlugin}
                    >
                      <X size={13} />
                      返回插件宇宙
                      <kbd>Esc</kbd>
                    </button>
                  </div>

                  <div className="m-hw-ex-body">
                    <ExpandedPluginWorkspace card={expandedPlugin.card} />
                  </div>

                  <div className="m-hw-bar">
                    <span className="m-hw-rings" aria-hidden="true">
                      <span className="m-hw-dock-ring">
                        <User size={13.5} strokeWidth={1.65} />
                      </span>
                      <span className="m-hw-dock-ring">
                        <Folder size={13.5} strokeWidth={1.65} />
                      </span>
                      <span className="m-hw-dock-ring" data-on="">
                        <LayoutGrid size={13.5} strokeWidth={1.65} />
                      </span>
                    </span>

                    <div className="m-hw-capsule m-hw-ex-capsule">
                      <span className="m-hw-stt" aria-hidden="true">
                        <Sparkles size={13} strokeWidth={1.7} />
                      </span>
                      <span className="m-hw-ex-prompt" title={expandedPlugin.card.prompt}>
                        {expandedPlugin.card.prompt}
                      </span>
                      <span className="m-hw-send is-ex-send" aria-hidden="true">
                        <ArrowUp size={13} strokeWidth={2.1} />
                      </span>
                    </div>

                    <span className="m-hw-tools" aria-hidden="true">
                      {RIGHT_TOOLS.map(({ id }) => (
                        <span key={id} className="m-hw-dock-tool">
                          <RightToolGlyph id={id} />
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              </div>
            </dialog>
          ) : null}

          <div className="m-hw-foot">
            <p className="m-hw-cap" ref={capRef} aria-live="polite">
              <span className="m-hw-cap-d">{caption}</span>
              <span className="m-hw-cap-m">{homeChapters[mobileAct + 1].caption}</span>
            </p>
            <div className="m-hw-rail">
              <fieldset className="m-hw-chap" aria-label="演示章节">
                {homeChapters.map((c, k) => (
                  <button
                    key={c.id}
                    type="button"
                    ref={(el) => {
                      chapBtnRefs.current[k] = el;
                    }}
                    className={k === 0 ? 'is-desktop-only' : undefined}
                    aria-current={k === 0 ? 'true' : 'false'}
                    data-mobile-on={k - 1 === mobileAct || undefined}
                    onClick={() => jumpToChapter(k)}
                  >
                    {c.name}
                    <i aria-hidden="true">
                      <b
                        ref={(el) => {
                          chapBarRefs.current[k] = el;
                        }}
                      />
                    </i>
                  </button>
                ))}
              </fieldset>
              <span className="m-hw-rail-sep" aria-hidden="true" />
              <Link
                href={productHref.work}
                className="m-hw-more"
                aria-label={homeWorkMeta.moreLabel}
              >
                {homeWorkMeta.moreLabel}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <span className="m-hw-burst-note">{homeWorkMeta.honestNote}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
