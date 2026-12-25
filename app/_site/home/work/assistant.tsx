'use client';
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  abilities,
  actOf,
  clockAt,
  minuteAt,
  myEvening,
  nightActs,
  nightCopy,
  nightDays,
  storyTime,
  timeLabel,
  trackAt,
  type AbilityId,
  type SketchId,
} from '../../../../content/site/home-assistant';
import { ChapterHead, FitStage, Glyph } from './kit';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  seg,
  usePhone,
  useReducedMotion,
  useScrollProgress,
  useVisible,
} from './motion';
import './assistant.css';

// 个人助理：你不在的时候。
// 桌面：一段很高的滚动加粘性舞台，滚动就是时间；舞台里的线稿由 createEngine 按进度逐帧直接写样式。
// 减少动态 / 无脚本：清晨的结尾画面，加夜里四件事。手机：把时间竖过来，一盏灯沿着线往下走。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type Pt = { x: number; y: number };

const abilityName = (id: AbilityId) => abilities.find((a) => a.id === id)?.name ?? '';

/** 大字只在逗号后面换行，不把一个词拆到两行 */
function Phrases({ text }: { text: string }) {
  const parts = text.split('，');
  return (
    <>
      {parts.map((part, i) => (
        <span key={i} className="m-hwn-phrase">
          {part}
          {i < parts.length - 1 ? '，' : ''}
        </span>
      ))}
    </>
  );
}

/* ================= 「我」这一行的小线稿 ================= */

const SKETCH: Record<SketchId | 'bell', ReactNode> = {
  laptop: (
    <>
      <path d="M3.4 10.1V9.5a.8.8 0 0 1 .8-.8h7.6a.8.8 0 0 1 .8.8v.6" />
      <path d="M2.4 10.1h11.2a.7.7 0 0 1 .7.7v.3a1.3 1.3 0 0 1-1.3 1.3H3a1.3 1.3 0 0 1-1.3-1.3v-.3a.7.7 0 0 1 .7-.7z" />
    </>
  ),
  bowl: (
    <>
      <path d="M2.8 8.2h10.4a5.2 5.2 0 0 1-10.4 0z" />
      <path d="M6.4 5.6c-.5-.8.5-1.3 0-2.2M9.4 5.6c-.5-.8.5-1.3 0-2.2" />
    </>
  ),
  book: (
    <>
      <path d="M8 5.1C6.7 4.1 4.7 3.9 3 4.3v7.2c1.7-.4 3.7-.2 5 .8 1.3-1 3.3-1.2 5-.8V4.3c-1.7-.4-3.7-.2-5 .8z" />
      <path d="M8 5.1v7.2" />
    </>
  ),
  moon: <path d="M12.2 9.6A4.9 4.9 0 0 1 6.4 3.8a4.9 4.9 0 1 0 5.8 5.8z" />,
  run: (
    <>
      <circle cx="10.2" cy="3.3" r="1.25" />
      <path d="M9.3 5.6 7.4 8.9l2.5 1.5-.5 3.1M7.4 8.9 5.6 11l-2.3.2M6.2 6.6l3.1-1 1.9 1.9 1.7.2" />
    </>
  ),
  cup: (
    <>
      <path d="M3.6 6.4h7.2v3.2a3.6 3.6 0 0 1-7.2 0z" />
      <path d="M10.8 7.4h1a1.5 1.5 0 0 1 0 3h-1.1M3 13.4h8.4M6 4.6c-.4-.7.4-1.1 0-1.9M8.4 4.6c-.4-.7.4-1.1 0-1.9" />
    </>
  ),
  chair: <path d="M5 2.6v6.8h6.2M5 9.4v4M11.2 9.4v4M3.8 2.6h2.4" />,
  bell: (
    <>
      <path d="M8 2.6a3.7 3.7 0 0 0-3.7 3.7v2.6L3 11h10l-1.3-2.1V6.3A3.7 3.7 0 0 0 8 2.6z" />
      <path d="M6.7 12.7a1.4 1.4 0 0 0 2.6 0" />
    </>
  ),
};

function Sketch({ name, size = 16 }: { name: SketchId | 'bell'; size?: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {SKETCH[name]}
    </svg>
  );
}

/* ================= 几何：一整夜铺在一屏里 ================= */

/** 礼盒线上的八处刻度（轨道上的比例） */
const TICKS = Array.from({ length: 8 }, (_, k) => 0.068 + k * 0.0235);
/** 灯走过的路，一段一段按故事进度画出来。ease：这一段带缓动；kind：hop 是换线，fetch 是去取记忆的来回 */
const SEGS = [
  { k: 'A', a: 0, b: 0.05 },
  { k: 'B', a: 0.05, b: 0.165 },
  { k: 'C', a: 0.175, b: 0.205, ease: true },
  { k: 'D', a: 0.205, b: 0.24 },
  { k: 'E', a: 0.24, b: 0.3 },
  { k: 'F', a: 0.31, b: 0.345, ease: true, kind: 'hop' },
  { k: 'G', a: 0.365, b: 0.42, ease: true, kind: 'fetch' },
  { k: 'I', a: 0.475, b: 0.53, ease: true, kind: 'fetch' },
  { k: 'J1', a: 0.53, b: 0.555 },
  { k: 'J2', a: 0.575, b: 0.61 },
  { k: 'K', a: 0.61, b: 0.7 },
  { k: 'L', a: 0.7, b: 0.88 },
] as const satisfies readonly {
  k: string;
  a: number;
  b: number;
  ease?: boolean;
  kind?: 'hop' | 'fetch';
}[];
type SegKey = (typeof SEGS)[number]['k'];

/** 灯从礼盒线换到年礼线的起跳点（礼盒线上的比例） */
const HOP_FROM = 0.348;
/** 灯停下来等的地方、那道线、越过去之后落脚的地方（年礼线上的比例） */
const WAIT_AT = 0.935;
const BOUND_AT = 0.955;
const CROSS_TO = 0.99;

interface Frame {
  W: number;
  H: number;
  padX: number;
  xL: number;
  xR: number;
  yMe: number;
  ys: readonly [number, number, number];
  amp: number;
}

/** 滚动舞台：随视口比例排 */
function frameFor(W: number, H: number): Frame {
  const padX = clamp(W * 0.039, 20, 56);
  return {
    W,
    H,
    padX,
    xL: padX + clamp(W * 0.185, 212, 256),
    xR: W - padX - 16,
    yMe: H * 0.3,
    ys: [H * 0.445, H * 0.575, H * 0.68],
    amp: clamp(H * 0.0075, 3, 6),
  };
}

const n1 = (v: number) => v.toFixed(1);
const cub = (a: Pt, c1: Pt, c2: Pt, b: Pt) =>
  `M${n1(a.x)} ${n1(a.y)}C${n1(c1.x)} ${n1(c1.y)} ${n1(c2.x)} ${n1(c2.y)} ${n1(b.x)} ${n1(b.y)}`;

function buildGeo(fr: Frame) {
  const { H, xL, xR, yMe, ys, amp } = fr;
  const xPast = xL - 86;
  const xBead = xL - 46;
  const wl = (xR - xL) * 0.62;
  const phase = [0.5, 2.3, 4.1];
  const k = (Math.PI * 2) / wl;
  const xAt = (f: number) => xL + f * (xR - xL);
  const wy = (i: number, x: number) => ys[i] + amp * Math.sin((x - xL) * k + phase[i]);
  const dwy = (i: number, x: number) => amp * k * Math.cos((x - xL) * k + phase[i]);
  const pt = (i: number, f: number): Pt => ({ x: xAt(f), y: wy(i, xAt(f)) });
  /** 沿第 i 根弦从 xa 到 xb 的一段，用端点斜率拼出来的平滑曲线 */
  const wave = (i: number, xa: number, xb: number) => {
    const n = Math.max(1, Math.ceil(Math.abs(xb - xa) / 48));
    const dx = (xb - xa) / n;
    let d = `M${n1(xa)} ${n1(wy(i, xa))}`;
    for (let j = 0; j < n; j++) {
      const x0 = xa + dx * j;
      const x1 = x0 + dx;
      d += `C${n1(x0 + dx / 3)} ${n1(wy(i, x0) + (dwy(i, x0) * dx) / 3)} ${n1(x1 - dx / 3)} ${n1(
        wy(i, x1) - (dwy(i, x1) * dx) / 3,
      )} ${n1(x1)} ${n1(wy(i, x1))}`;
    }
    return d;
  };

  const bead1: Pt = { x: xBead, y: wy(0, xBead) };
  const bead2: Pt = { x: xBead, y: yMe };
  const la = pt(0, 0.25);
  const lb = pt(0, 0.213);
  const knot: Pt = { x: (la.x + lb.x) / 2, y: (la.y + lb.y) / 2 };
  const hop = pt(0, HOP_FROM);
  const qP = pt(1, 0.4);
  const fork = pt(1, 0.5);
  const dx = qP.x - bead1.x;
  // 两粒记忆落定在分叉口右上，和选中的那条答复排成一摞：因为记得这两件，所以这样答
  const dock: [Pt, Pt] = [
    { x: fork.x + 16, y: fork.y - 43 },
    { x: fork.x + 16, y: fork.y - 65 },
  ];
  const bP = pt(1, BOUND_AT);

  const segs: Record<SegKey, string> = {
    A: wave(0, xAt(0), xAt(0.05)),
    B: wave(0, xAt(0.05), xAt(0.25)),
    C: cub(la, { x: la.x + 26, y: la.y - 48 }, { x: lb.x - 26, y: lb.y - 48 }, lb),
    D: wave(0, xAt(0.213), xAt(0.27)),
    E: wave(0, xAt(0.27), xAt(HOP_FROM)),
    F: cub(hop, { x: hop.x + 36, y: hop.y }, { x: qP.x - 36, y: qP.y }, qP),
    G: cub(
      qP,
      { x: qP.x - dx * 0.22, y: ys[0] - H * 0.075 },
      { x: bead1.x + dx * 0.35, y: ys[0] - H * 0.095 },
      bead1,
    ),
    I: cub(
      bead1,
      { x: bead1.x + dx * 0.3, y: ys[0] + H * 0.08 },
      { x: qP.x - dx * 0.3, y: ys[1] - H * 0.015 },
      qP,
    ),
    J1: wave(1, xAt(0.4), xAt(0.5)),
    J2: wave(1, xAt(0.5), xAt(0.61)),
    K: wave(1, xAt(0.61), xAt(0.8)),
    L: wave(1, xAt(0.8), xAt(WAIT_AT)),
  };

  return {
    ...fr,
    xPast,
    xBead,
    xAt,
    wy,
    pt,
    bead1,
    bead2,
    knot,
    qP,
    fork,
    dock,
    bP,
    t8: pt(0, TICKS[7]),
    ticks: TICKS.map((f) => pt(0, f)),
    wait: pt(1, WAIT_AT),
    crossed: pt(1, CROSS_TO),
    segs,
    segM: wave(1, xAt(WAIT_AT), xAt(CROSS_TO)),
    mePast: `M${n1(xPast)} ${n1(yMe)}H${n1(xL)}`,
    meLine: `M${n1(xL)} ${n1(yMe)}H${n1(xR)}`,
    strPast: [0, 1, 2].map((i) => wave(i, xPast, xL)),
    strMain: [0, 1, 2].map((i) => wave(i, xL, xR)),
    // 第二粒记忆从「我」这行落到灯旁，贴着那一小段虚线往下
    drop: cub(
      bead2,
      { x: bead2.x + 10, y: lerp(bead2.y, bead1.y, 0.3) },
      { x: bead1.x - 12, y: lerp(bead2.y, bead1.y, 0.72) },
      { x: bead1.x - 13, y: bead1.y - 7 },
    ),
    stub: `M${n1(fork.x)} ${n1(fork.y)}c26 2 50 15 76 30`,
    feed: dock.map(
      (dk) =>
        `M${n1(dk.x - 5)} ${n1(dk.y)}C${n1(dk.x - 15)} ${n1(dk.y)} ${n1(fork.x)} ${n1(fork.y - 24)} ${n1(
          fork.x,
        )} ${n1(fork.y - 5)}`,
    ),
  };
}
type Geo = ReturnType<typeof buildGeo>;

/** 第一次渲染用的画面（之后由引擎按真实尺寸重排） */
const SCROLL_GEO = buildGeo(frameFor(1280, 736));
/** 静态版的夜景条：1180×408 的逻辑画布，由 FitStage 等比缩放 */
const STRIP = { W: 1180, H: 408 };
const STRIP_GEO = buildGeo({
  ...STRIP,
  padX: 2,
  xL: 222,
  xR: 1162,
  yMe: 58,
  ys: [166, 258, 356],
  amp: 5,
});

const at = (x: number, y: number, ax = 0, ay = 0): CSSProperties => ({
  transform: `translate(${n1(x)}px,${n1(y)}px) translate(${-ax * 100}%,${-ay * 100}%)`,
});
const knotTransform = (g: Geo, s: number) =>
  `translate(${n1(g.knot.x)} ${n1(g.knot.y)}) scale(${s.toFixed(3)}) translate(${n1(-g.knot.x)} ${n1(-g.knot.y)})`;

/* ================= 线稿：礼盒线、年礼线、灯和它走过的路 ================= */
// 这里渲染的是落定画面（清晨、灯停在线前）。静态版直接用它；滚动版挂上引擎后按进度改写。
// data-k 是给引擎找元素用的钩子。

const NightArt = memo(function NightArt({ geo, crossed = false }: { geo: Geo; crossed?: boolean }) {
  const [said, ...kept] = nightCopy.memories[1].split('：');
  const lamp = crossed ? geo.crossed : geo.wait;
  return (
    <div className="m-hwn-art" aria-hidden="true">
      <svg className="m-hwn-svg" data-k="svg" viewBox={`0 0 ${geo.W} ${geo.H}`}>
        <path className="m-hwn-string m-hwn-past" data-k="mePast" d={geo.mePast} />
        <path className="m-hwn-string" data-k="meLine" d={geo.meLine} />
        {geo.strPast.map((d, i) => (
          <path key={i} className="m-hwn-string m-hwn-past" data-k="strPast" d={d} />
        ))}
        {geo.strMain.map((d, i) => (
          <path key={i} className="m-hwn-string" data-k="strMain" d={d} />
        ))}
        <line
          className="m-hwn-bound"
          data-k="bound"
          x1={n1(geo.bP.x)}
          x2={n1(geo.bP.x)}
          y1={n1(geo.bP.y - 44)}
          y2={n1(geo.bP.y + 44)}
        />
        <path className="m-hwn-stub" data-k="stub" d={geo.stub} />
        <line
          className="m-hwn-strike"
          data-k="strike"
          x1={n1(geo.fork.x + 44)}
          y1={n1(geo.fork.y + 24)}
          x2={n1(geo.fork.x + 56)}
          y2={n1(geo.fork.y + 8)}
        />
        {SEGS.map((sg) => (
          <path
            key={sg.k}
            className="m-hwn-trail"
            data-k={`seg-${sg.k}`}
            data-kind={'kind' in sg ? sg.kind : undefined}
            d={geo.segs[sg.k]}
            transform={sg.k === 'C' ? knotTransform(geo, 0.4) : undefined}
            style={sg.k === 'C' ? { strokeWidth: 4.25 } : undefined}
          />
        ))}
        <path
          className="m-hwn-trail"
          data-k="seg-M"
          d={geo.segM}
          style={{ visibility: crossed ? 'visible' : 'hidden' }}
        />
        <path className="m-hwn-trail" data-k="drop" data-kind="fetch" d={geo.drop} />
        {geo.feed.map((d, i) => (
          <path key={i} className="m-hwn-feed" data-k="feed" d={d} />
        ))}
        <circle className="m-hwn-ghost" data-k="ghost" r="3.2" cx={n1(geo.bead1.x)} cy={n1(geo.bead1.y)} />
        <circle className="m-hwn-ghost" data-k="ghost" r="3.2" cx={n1(geo.bead2.x)} cy={n1(geo.bead2.y)} />
        {geo.ticks.map((p, i) => (
          <g key={i} data-k="tick" transform={`translate(${n1(p.x)} ${n1(p.y)})`}>
            <circle className="m-hwn-tick" r="2.7" data-ok="" />
            {/* 第八处不另打勾：收紧的小结就是它的记号 */}
            <path
              className="m-hwn-chk"
              d="M-3.6 -10.4l2.5 2.7 4.9-5.6"
              style={{ strokeDashoffset: i < 7 ? 0 : 12 }}
            />
          </g>
        ))}
        <g className="m-hwn-q" data-k="qDot" transform={`translate(${n1(geo.qP.x)} ${n1(geo.qP.y)})`}>
          <circle r="7.5" />
          <text textAnchor="middle" y="3.5">
            ?
          </text>
        </g>
      </svg>

      <div className="m-hwn-labs">
        <div className="m-hwn-lab" data-k="meName" style={at(geo.padX, geo.yMe, 0, 0.5)}>
          {nightCopy.me}
        </div>
        {nightCopy.projects.map((name, i) => (
          <div
            key={name}
            className="m-hwn-lab"
            data-k="lineName"
            style={at(geo.padX, geo.wy(i, geo.xPast), 0, 0.5)}
          >
            {name}
          </div>
        ))}
        {myEvening.map((e) => (
          <div
            key={e.label}
            className="m-hwn-me-item"
            data-k="meItem"
            data-on=""
            style={at(geo.xAt(trackAt(e.minute)), geo.yMe)}
          >
            <Sketch name={e.sketch} />
            <span>{e.label}</span>
          </div>
        ))}
        <div className="m-hwn-lab" data-k="t8Name" style={at(geo.t8.x, geo.t8.y + 12, 0.5, 0)}>
          {nightCopy.tick8}
        </div>
        <div
          className="m-hwn-lab"
          data-tone="warn"
          data-k="t8Note"
          style={{ ...at(geo.t8.x, geo.t8.y + 30, 0.5, 0), opacity: 0 }}
        >
          {nightCopy.tick8Note}
        </div>
        <div
          className="m-hwn-bell"
          data-k="bell"
          style={{ ...at(geo.xAt(0.413), geo.yMe - 20, 0, 0.5), opacity: 0 }}
        >
          <span className="m-hwn-bell-ico" data-k="bellIco">
            <Sketch name="bell" />
            <i data-k="bellSlash" />
          </span>
          <span data-k="bellText">{nightCopy.bell}</span>
        </div>
        <div
          className="m-hwn-lab"
          data-tone="ink"
          data-k="qLab"
          style={{ ...at(geo.qP.x - 8, geo.qP.y + 16), opacity: 0.6 }}
        >
          {nightCopy.question}
        </div>
        {/* 取珠的那一刻，两粒记忆在各自那行读出来 */}
        <div
          className="m-hwn-lab"
          data-tone="mem"
          data-k="memLab"
          style={{ ...at(geo.padX, geo.bead1.y - 16, 0, 1), opacity: 0 }}
        >
          {nightCopy.memories[0]}
        </div>
        <div
          className="m-hwn-lab m-hwn-said"
          data-tone="mem"
          data-k="memLab"
          style={{ ...at(geo.padX, geo.bead2.y + 13), opacity: 0 }}
        >
          <small>{said}</small>
          {kept.join('：')}
        </div>
        {nightCopy.memories.map((text, i) => (
          <div
            key={text}
            className="m-hwn-lab"
            data-tone="dock"
            data-k="dockLab"
            style={at(geo.dock[i].x + 12, geo.dock[i].y, 0, 0.5)}
          >
            {text}
          </div>
        ))}
        <div
          className="m-hwn-lab m-hwn-fork-a"
          data-k="forkA"
          style={{ ...at(geo.fork.x + 86, geo.fork.y + 31, 0, 0.5), opacity: 0.5 }}
        >
          {nightCopy.forkUsual}
          <i data-k="forkAStrike" style={{ transform: 'scaleX(1)' }} />
        </div>
        <div
          className="m-hwn-lab m-hwn-fork-b"
          data-k="forkB"
          data-on=""
          style={at(geo.fork.x + 28, geo.fork.y - 20, 0, 0.5)}
        >
          {nightCopy.forkChosen}
        </div>
        <div
          className="m-hwn-lab"
          data-tone="ink"
          data-k="boundLab"
          style={at(geo.bP.x - 10, geo.bP.y + 60, 1, 0.5)}
        >
          {nightCopy.boundary}
        </div>
      </div>

      <div className="m-hwn-dots">
        <div className="m-hwn-at" data-k="meDotWrap" style={at(geo.xAt(trackAt(830)), geo.yMe)}>
          <div className="m-hwn-me-dot" data-k="meDot" />
        </div>
        {geo.dock.map((dk, i) => (
          <div key={i} className="m-hwn-at" data-k="beadWrap" style={at(dk.x, dk.y)}>
            <div className="m-hwn-bead" data-k="bead" />
          </div>
        ))}
        <div
          className="m-hwn-lamp"
          data-k="lamp"
          data-waiting={crossed ? undefined : ''}
          style={at(lamp.x, lamp.y)}
        />
      </div>
    </div>
  );
});

/* ================= 清晨：信纸与字条 ================= */

type Phase = 'idle' | 'edit' | 'sent';

interface Morning {
  phase: Phase;
  /** 信的正文；改过之后是改完的那一版 */
  text: string;
  field: RefObject<HTMLTextAreaElement | null>;
  send: () => void;
  edit: () => void;
}

function useMorning(): Morning {
  const [phase, setPhase] = useState<Phase>('idle');
  const [text, setText] = useState<string>(nightCopy.letter);
  const field = useRef<HTMLTextAreaElement>(null);
  const send = () => {
    if (phase === 'sent') return;
    const edited = field.current?.value.trim();
    if (phase === 'edit' && edited) setText(edited);
    setPhase('sent');
  };
  const edit = () => {
    if (phase === 'idle') setPhase('edit');
  };
  return { phase, text, field, send, edit };
}

/** typing：滚动版里信是随进度一个字一个字写出来的，引擎按 data-ch 逐字点亮 */
function Letter({ m, typing = false }: { m: Morning; typing?: boolean }) {
  const { phase, field } = m;
  useEffect(() => {
    const el = field.current;
    if (phase !== 'edit' || !el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
    const r = el.getBoundingClientRect();
    if (r.top < 72 || r.bottom > window.innerHeight - 8) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [phase, field]);

  return (
    <figure className="m-hwn-letter" data-k="letter" data-phase={phase} aria-label={nightCopy.letterLabel}>
      <div className="m-hwn-letter-paper" data-k="paper">
        <div className="m-hwn-letter-text">
          {phase === 'edit' ? (
            <textarea
              ref={field}
              className="m-hwn-letter-field"
              defaultValue={m.text}
              aria-label={nightCopy.letterEditLabel}
              rows={4}
              spellCheck={false}
            />
          ) : phase === 'idle' && typing ? (
            <>
              <span className="m-hwn-sr">{m.text}</span>
              <span aria-hidden="true">
                {Array.from(m.text).map((ch, i) => (
                  <span key={i} data-ch="">
                    {ch}
                  </span>
                ))}
              </span>
              <i className="m-hwn-caret" data-k="caret" aria-hidden="true" />
            </>
          ) : (
            m.text
          )}
        </div>
        <span className="m-hwn-letter-tag" data-k="tag">
          {phase === 'sent' ? nightCopy.tagSent : nightCopy.tagUnsent}
        </span>
      </div>
    </figure>
  );
}

function Note({ m }: { m: Morning }) {
  const [hi, ...rest] = nightCopy.note;
  const ask = rest[rest.length - 1];
  return (
    <div className="m-hwn-note" data-k="note" data-phase={m.phase}>
      <p className="m-hwn-note-hi">{hi}</p>
      {rest.slice(0, -1).map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className="m-hwn-note-ask">{ask}</p>
      {m.phase !== 'sent' && (
        <div className="m-hwn-note-acts">
          <button type="button" className="m-hw-btn" onClick={m.send}>
            {m.phase === 'edit' ? nightCopy.sendEdited : nightCopy.send}
          </button>
          {m.phase === 'idle' && (
            <button type="button" className="m-hw-btn" data-ghost="" onClick={m.edit}>
              {nightCopy.edit}
            </button>
          )}
        </div>
      )}
      <div aria-live="polite">
        {m.phase === 'sent' && (
          <>
            <ul className="m-hwn-done">
              {nightCopy.done.map((line, i) => (
                <li key={line} style={{ '--i': i } as Vars}>
                  <Glyph name="check" size={15} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <p className="m-hwn-final">{nightCopy.final}</p>
          </>
        )}
      </div>
    </div>
  );
}

/* ================= 滚动版的引擎 ================= */

interface Engine {
  draw: (progress: number) => void;
  /** 字条的状态变了（改信、发出），重画一帧 */
  refresh: () => void;
  /** 发出之后，灯越过那道线 */
  cross: () => void;
  destroy: () => void;
}

function createEngine(stage: HTMLElement): Engine {
  const one = <T extends Element = HTMLElement>(k: string) => {
    const el = stage.querySelector<T>(`[data-k="${k}"]`);
    if (!el) throw new Error(`night: missing ${k}`);
    return el;
  };
  const many = <T extends Element = HTMLElement>(k: string) =>
    Array.from(stage.querySelectorAll<T>(`[data-k="${k}"]`));

  const svg = one<SVGSVGElement>('svg');
  const mePast = one<SVGPathElement>('mePast');
  const meLine = one<SVGPathElement>('meLine');
  const strPast = many<SVGPathElement>('strPast');
  const strMain = many<SVGPathElement>('strMain');
  const ghost = many<SVGCircleElement>('ghost');
  const bound = one<SVGLineElement>('bound');
  const stub = one<SVGPathElement>('stub');
  const strike = one<SVGLineElement>('strike');
  const feed = many<SVGPathElement>('feed');
  const drop = one<SVGPathElement>('drop');
  const segs = SEGS.map((sg) => ({
    ...sg,
    ease: 'ease' in sg,
    kind: 'kind' in sg ? sg.kind : null,
    el: one<SVGPathElement>(`seg-${sg.k}`),
    len: 0,
  }));
  const segC = segs[2];
  const segM = { el: one<SVGPathElement>('seg-M'), len: 0 };
  const ticks = many<SVGGElement>('tick').map((g) => ({
    g,
    dot: g.querySelector('circle') as SVGCircleElement,
    chk: g.querySelector('path') as SVGPathElement,
  }));
  const qDot = one<SVGGElement>('qDot');

  const meName = one('meName');
  const lineNames = many('lineName');
  const meItems = many('meItem');
  const t8Name = one('t8Name');
  const t8Note = one('t8Note');
  const bell = one('bell');
  const bellIco = one('bellIco');
  const bellSlash = one('bellSlash');
  const bellText = one('bellText');
  const qLab = one('qLab');
  const memLab = many('memLab');
  const dockLab = many('dockLab');
  const forkA = one('forkA');
  const forkAStrike = one('forkAStrike');
  const forkB = one('forkB');
  const boundLab = one('boundLab');
  const meDotWrap = one('meDotWrap');
  const meDot = one('meDot');
  const beadWraps = many('beadWrap');
  const beads = many('bead');
  const lamp = one('lamp');

  const sky = many('sky');
  const stars = one('stars');
  const sunEve = one('sunEve');
  const moon = one('moon');
  const sunMorn = one('sunMorn');
  const digits = many('digit');
  const mins = one('mins');
  const dayEl = one('day');
  const abil = many('abil');
  const capOpen = one('capOpen');
  const cap1 = one('cap1');
  const a1s = many('a1s');
  const cap2 = one('cap2');
  const cap3 = one('cap3');
  const cap4 = one('cap4');
  const letter = one('letter');
  const paper = one('paper');
  const tag = one('tag');
  const note = one('note');

  let geo: Geo = SCROLL_GEO;
  let W = 0;
  let H = 0;
  let lastP = 0;
  let lastS = -1;
  let crossT = 0;
  let crossRaf = 0;
  let chars: HTMLElement[] | null = null;
  let typedN = -1;

  const put = (el: HTMLElement, p: Pt) => {
    el.style.transform = `translate(${n1(p.x)}px,${n1(p.y)}px)`;
  };
  const place = (el: HTMLElement, x: number, y: number, ax = 0, ay = 0) => {
    el.style.transform = at(x, y, ax, ay).transform as string;
  };
  const op = (el: HTMLElement | SVGElement, v: number) => {
    el.style.opacity = v <= 0.002 ? '0' : v >= 0.998 ? '1' : v.toFixed(3);
  };
  const flag = (el: Element, name: string, on: boolean) => el.toggleAttribute(`data-${name}`, on);
  const dash = (el: SVGGeometryElement) => {
    const len = el.getTotalLength();
    el.style.strokeDasharray = n1(len + 1);
    return len;
  };

  function layout() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!W || !H) return;
    geo = buildGeo(frameFor(W, H));
    const g = geo;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    mePast.setAttribute('d', g.mePast);
    meLine.setAttribute('d', g.meLine);
    g.strPast.forEach((d, i) => strPast[i].setAttribute('d', d));
    g.strMain.forEach((d, i) => strMain[i].setAttribute('d', d));
    [g.bead1, g.bead2].forEach((b, i) => {
      ghost[i].setAttribute('cx', n1(b.x));
      ghost[i].setAttribute('cy', n1(b.y));
    });
    for (const sg of segs) {
      sg.el.setAttribute('d', g.segs[sg.k]);
      sg.len = dash(sg.el);
    }
    segM.el.setAttribute('d', g.segM);
    segM.len = dash(segM.el);
    drop.setAttribute('d', g.drop);
    dash(drop);
    g.feed.forEach((d, i) => {
      feed[i].setAttribute('d', d);
      feed[i].style.strokeDasharray = '80';
    });
    stub.setAttribute('d', g.stub);
    stub.style.strokeDasharray = '90';
    strike.setAttribute('x1', n1(g.fork.x + 44));
    strike.setAttribute('y1', n1(g.fork.y + 24));
    strike.setAttribute('x2', n1(g.fork.x + 56));
    strike.setAttribute('y2', n1(g.fork.y + 8));
    strike.style.strokeDasharray = '20';
    bound.setAttribute('x1', n1(g.bP.x));
    bound.setAttribute('x2', n1(g.bP.x));
    bound.setAttribute('y1', n1(g.bP.y - 44));
    bound.setAttribute('y2', n1(g.bP.y + 44));
    g.ticks.forEach((p, i) => ticks[i].g.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)})`));

    place(meName, g.padX, g.yMe, 0, 0.5);
    lineNames.forEach((el, i) => place(el, g.padX, g.wy(i, g.xPast), 0, 0.5));
    meItems.forEach((el, i) => place(el, g.xAt(trackAt(myEvening[i].minute)), g.yMe));
    place(t8Name, g.t8.x, g.t8.y + 12, 0.5, 0);
    place(t8Note, g.t8.x, g.t8.y + 30, 0.5, 0);
    place(bell, g.xAt(0.413), g.yMe - 20, 0, 0.5);
    place(qLab, g.qP.x - 8, g.qP.y + 16);
    place(memLab[0], g.padX, g.bead1.y - 16, 0, 1);
    place(memLab[1], g.padX, g.bead2.y + 13);
    memLab[1].style.maxWidth = `${Math.max(120, Math.round(g.xBead - g.padX - 6))}px`;
    dockLab.forEach((el, i) => place(el, g.dock[i].x + 12, g.dock[i].y, 0, 0.5));
    place(forkA, g.fork.x + 86, g.fork.y + 31, 0, 0.5);
    place(forkB, g.fork.x + 28, g.fork.y - 20, 0, 0.5);
    place(boundLab, g.bP.x - 10, g.bP.y + 60, 1, 0.5);
    // 字条：矮视口下往上收，发出之后长高也不压到底
    note.style.top = `${Math.round(Math.max(96, Math.min(H * 0.33, H - 452)))}px`;
    // 窄一些的桌面上往左让一让，不压住右下角的信纸
    const room = W - g.padX - letter.offsetWidth - 16 - note.offsetWidth / 2;
    note.style.left = `${Math.round(Math.min(W * 0.5, Math.max(note.offsetWidth / 2 + g.padX, room)))}px`;
    typedN = -1;
  }

  /** 故事进度 s 时灯在哪（不含越线） */
  function lampAt(s: number) {
    let cur = segs[0];
    for (const sg of segs) {
      if (s >= sg.a) cur = sg;
      else break;
    }
    const t = seg(s, cur.a, cur.b);
    return cur.el.getPointAtLength(cur.len * (cur.ease ? easeInOutCubic(t) : t));
  }

  /** 信纸上已经写出的比例 */
  function type(t: number) {
    if (stage.dataset.phase !== 'idle') {
      chars = null;
      typedN = -1;
      return;
    }
    if (!chars) chars = Array.from(letter.querySelectorAll<HTMLElement>('[data-ch]'));
    const n = Math.round(chars.length * clamp(t));
    if (n === typedN) return;
    typedN = n;
    chars.forEach((c, i) => {
      c.style.visibility = i < n ? 'visible' : 'hidden';
    });
    const caret = letter.querySelector<HTMLElement>('[data-k="caret"]');
    if (!caret) return;
    const on = n > 0 && n < chars.length;
    caret.style.visibility = on ? 'visible' : 'hidden';
    if (on) {
      const c = chars[n - 1];
      caret.style.transform = `translate(${c.offsetLeft + c.offsetWidth + 2}px,${c.offsetTop}px)`;
    }
  }

  function render(s: number) {
    const g = geo;
    const min = minuteAt(s);
    const sent = stage.dataset.phase === 'sent';
    const editing = stage.dataset.phase === 'edit';

    // 时钟：呼吸段按整点跳，分钟淡下去
    const clock = clockAt(s);
    const str = String(clock.hour).padStart(2, '0') + String(clock.minute).padStart(2, '0');
    for (let i = 0; i < 4; i++) if (digits[i].textContent !== str[i]) digits[i].textContent = str[i];
    if (dayEl.textContent !== clock.day) dayEl.textContent = clock.day;
    flag(mins, 'coarse', clock.coarse);

    // 天色
    const night = seg(min, 60, 170) * (1 - seg(min, 600, 720));
    op(sky[0], 1 - seg(min, 20, 150));
    op(sky[1], night);
    op(sky[2], seg(min, 590, 700) * (1 - seg(min, 765, 830)));
    op(sky[3], seg(min, 735, 830));
    op(stars, Math.pow(night, 1.4));

    // 日、月
    const uE = seg(min, 0, 75);
    // 太阳落在「晚饭」和「绘本」之间，沉到「我」这条线上就没了
    sunEve.style.transform = `translate(${n1(lerp(0.4, 0.372, uE) * W)}px,${n1(lerp(0.105, 0.275, easeInOutCubic(uE)) * H)}px) translate(-50%,-50%)`;
    op(sunEve, 1 - seg(uE, 0.35, 0.85));
    const uM = seg(min, 80, 690);
    moon.style.transform = `translate(${n1(lerp(0.372, 0.8, uM) * W)}px,${n1((0.25 - Math.sin(Math.PI * uM) * 0.165) * H)}px) translate(-50%,-50%)`;
    op(moon, seg(uM, 0, 0.09) * (1 - seg(uM, 0.9, 1)));
    const uS = seg(min, 690, 830);
    sunMorn.style.transform = `translate(${n1(lerp(0.878, 0.846, uS) * W)}px,${n1(lerp(0.275, 0.105, easeOutCubic(uS)) * H)}px) translate(-50%,-50%)`;
    op(sunMorn, seg(uS, 0, 0.3));

    // 我
    put(meDotWrap, { x: g.xAt(trackAt(min)), y: g.yMe });
    flag(meDot, 'asleep', min >= 258 && min < 738);
    meItems.forEach((el, i) => flag(el, 'on', min >= myEvening[i].minute - 1));

    // 灯走过的路。去取记忆的来回弧线，灯回到年礼线后就收干净，不和落定的标注抢
    const fetchFade = 0.44 * (1 - seg(s, 0.532, 0.562));
    for (const sg of segs) {
      const t = seg(s, sg.a, sg.b);
      const e = sg.ease ? easeInOutCubic(t) : t;
      sg.el.style.strokeDashoffset = n1((sg.len + 1) * (1 - e));
      if (sg.kind === 'fetch') sg.el.style.opacity = fetchFade.toFixed(3);
      sg.el.style.visibility = t > 0 && (sg.kind !== 'fetch' || fetchFade > 0.004) ? 'visible' : 'hidden';
    }
    // 小圈收成一个结
    const ks = lerp(1, 0.4, easeInOutCubic(seg(s, 0.222, 0.25)));
    segC.el.setAttribute('transform', knotTransform(g, ks));
    segC.el.style.strokeWidth = (1.7 / ks).toFixed(2);

    // 八处
    ticks.forEach((tk, i) => {
      let c: number;
      if (i < 7) {
        const pk = 0.05 + (0.115 * (TICKS[i] - 0.05)) / 0.2;
        c = seg(s, pk, pk + 0.008);
      } else {
        c = seg(s, 0.217, 0.226);
        flag(tk.dot, 'flag', s >= 0.155 && c <= 0);
      }
      flag(tk.dot, 'ok', c > 0);
      tk.chk.style.strokeDashoffset = (12 * (1 - (i < 7 ? c : 0))).toFixed(2);
    });
    op(t8Name, lerp(0.55, 1, seg(s, 0.15, 0.165)));
    op(t8Note, seg(s, 0.155, 0.17) * (1 - seg(s, 0.215, 0.232)));

    // 克制：没有响的铃
    op(bell, seg(s, 0.298, 0.312) * (1 - seg(s, 0.385, 0.41)));
    bellSlash.style.transform = `rotate(-38deg) scaleX(${seg(s, 0.318, 0.336).toFixed(3)})`;
    op(bellIco, lerp(1, 0.45, seg(s, 0.33, 0.35)));
    op(bellText, seg(s, 0.305, 0.322));

    // 来问
    // 字条浮出来的时候，分叉口那一摞标注让开，免得从字条后面露出半截
    const clear = 1 - seg(s, 0.88, 0.925);
    const qIn = easeOutCubic(seg(s, 0.295, 0.315));
    qDot.setAttribute('transform', `translate(${n1(g.qP.x)} ${n1(g.qP.y)}) scale(${qIn.toFixed(3)})`);
    op(qLab, qIn * lerp(1, 0.6, seg(s, 0.6, 0.64)) * clear);

    // 记忆小珠：灯到第一粒，第二粒自己落到灯旁，一起带回年礼线，停在分叉口上方
    const dropLen = drop.getTotalLength();
    const dropT = easeInOutCubic(seg(s, 0.445, 0.475));
    const dockT = easeOutCubic(seg(s, 0.555, 0.578));
    let b1: Pt;
    let b2: Pt;
    if (s < 0.475) {
      b1 = g.bead1;
      b2 = drop.getPointAtLength(dropLen * dropT);
      drop.style.strokeDashoffset = n1((dropLen + 1) * (1 - dropT));
    } else {
      const near = seg(s, 0.475, 0.49);
      const f1 = lampAt(clamp(s - 0.01, 0.475, 0.555));
      const f2 = lampAt(clamp(s - 0.02, 0.475, 0.555));
      b1 = { x: lerp(f1.x - 9 * near, g.dock[0].x, dockT), y: lerp(f1.y + 7 * near, g.dock[0].y, dockT) };
      b2 = { x: lerp(f2.x - 13, g.dock[1].x, dockT), y: lerp(f2.y - 7, g.dock[1].y, dockT) };
      drop.style.strokeDashoffset = '0';
    }
    drop.style.opacity = fetchFade.toFixed(3);
    drop.style.visibility = dropT > 0 && fetchFade > 0.004 ? 'visible' : 'hidden';
    put(beadWraps[0], b1);
    put(beadWraps[1], b2);
    op(beads[0], seg(s, 0.412, 0.428));
    op(beads[1], seg(s, 0.43, 0.445));
    op(memLab[0], seg(s, 0.405, 0.42) * (1 - seg(s, 0.485, 0.505)));
    op(memLab[1], seg(s, 0.43, 0.445) * (1 - seg(s, 0.485, 0.505)));
    const dockIn = seg(s, 0.56, 0.588) * clear;
    dockLab.forEach((el) => op(el, dockIn));
    const feedT = seg(s, 0.562, 0.588);
    feed.forEach((f) => {
      f.style.strokeDashoffset = (80 * (1 - feedT)).toFixed(1);
      f.style.visibility = feedT > 0 ? 'visible' : 'hidden';
    });

    // 分叉：因为记得，所以这次答得不一样
    const stubIn = seg(s, 0.5, 0.53);
    const decide = easeInOutCubic(seg(s, 0.562, 0.59));
    stub.style.strokeDashoffset = (90 * (1 - stubIn)).toFixed(1);
    op(stub, stubIn * lerp(1, 0.42, decide));
    strike.style.strokeDashoffset = (20 * (1 - decide)).toFixed(1);
    strike.style.visibility = decide > 0 ? 'visible' : 'hidden';
    op(forkA, seg(s, 0.512, 0.535) * lerp(0.9, 0.5, decide) * clear);
    forkAStrike.style.transform = `scaleX(${decide.toFixed(3)})`;
    op(forkB, seg(s, 0.518, 0.54) * lerp(0.6, 1, decide) * clear);
    flag(forkB, 'on', decide > 0.5);

    // 边界：你定过的线，从第一帧就淡淡地在
    const bIn = seg(s, 0.84, 0.87);
    op(bound, lerp(0.2, 0.62, bIn));
    op(boundLab, bIn);

    // 灯
    const crossing = sent && s > 0.86;
    const ce = easeInOutCubic(crossT);
    put(lamp, crossing ? segM.el.getPointAtLength(segM.len * ce) : lampAt(s));
    segM.el.style.strokeDashoffset = n1((segM.len + 1) * (1 - (crossing ? ce : 0)));
    segM.el.style.visibility = crossing && ce > 0 ? 'visible' : 'hidden';
    lamp.style.setProperty('--n', night.toFixed(3));
    flag(lamp, 'waiting', s >= 0.88 && !sent);

    // 文字
    const env = (a: number, b: number) => seg(s, a, a + 0.02) * (1 - seg(s, b - 0.02, b));
    const show = (el: HTMLElement, v: number) => {
      op(el, v);
      el.style.transform = `translateY(${n1((1 - v) * 10)}px)`;
      el.style.visibility = v > 0.002 ? 'visible' : 'hidden';
    };
    show(capOpen, 1 - seg(s, 0.035, 0.055));
    show(cap1, env(0.06, 0.275));
    op(a1s[0], seg(s, 0.146, 0.16));
    op(a1s[1], seg(s, 0.222, 0.236));
    show(cap2, env(0.3, 0.378));
    show(cap3, env(0.39, 0.64));
    show(cap4, env(0.74, 0.855));
    const lit = s >= 0.855 ? 3 : s >= 0.7 && s < 0.85 ? 2 : s >= 0.375 && s < 0.635 ? 1 : s >= 0.055 && s < 0.27 ? 0 : -1;
    abil.forEach((el, i) => flag(el, 'on', i === lit));

    // 信纸：展开，逐字写出，盖上「没发」
    const tL = easeOutCubic(seg(s, 0.7, 0.735));
    letter.style.visibility = tL > 0 ? 'visible' : 'hidden';
    letter.style.transform = editing
      ? 'translateY(-6px) rotate(0deg) scale(1.03)'
      : `translateY(${n1((1 - tL) * -16)}px) rotate(${lerp(4, 2.2, tL).toFixed(2)}deg)`;
    paper.style.clipPath = tL >= 1 ? 'none' : `inset(-14px -4px ${n1((1 - tL) * 100)}% -4px)`;
    op(letter, seg(tL, 0, 0.25));
    type(seg(s, 0.735, 0.8));
    const tagT = sent ? 1 : easeOutCubic(seg(s, 0.8, 0.816));
    op(tag, tagT);
    tag.style.transform = `rotate(4deg) scale(${lerp(1.5, 1, tagT).toFixed(3)})`;

    // 字条
    const tN = easeOutCubic(seg(s, 0.885, 0.945));
    note.style.visibility = tN > 0 ? 'visible' : 'hidden';
    note.style.pointerEvents = tN > 0.85 ? 'auto' : 'none';
    op(note, tN);
    note.style.transform = `translate(-50%,${n1((1 - tN) * 26)}px) rotate(-0.6deg) scale(${lerp(0.965, 1, tN).toFixed(4)})`;
    note.toggleAttribute('inert', tN <= 0.85);
  }

  function draw(progress: number, force = false) {
    lastP = progress;
    if (!W) return;
    const s = storyTime(progress);
    if (!force && s === lastS) return;
    lastS = s;
    render(s);
  }

  layout();
  draw(0, true);
  const ro = new ResizeObserver(() => {
    layout();
    draw(lastP, true);
  });
  ro.observe(stage);

  return {
    draw: (progress) => draw(progress),
    refresh: () => draw(lastP, true),
    cross() {
      cancelAnimationFrame(crossRaf);
      const t0 = performance.now();
      const step = (now: number) => {
        crossT = clamp((now - t0) / 1700);
        draw(lastP, true);
        if (crossT < 1) crossRaf = requestAnimationFrame(step);
      };
      crossRaf = requestAnimationFrame(step);
    },
    destroy() {
      cancelAnimationFrame(crossRaf);
      ro.disconnect();
    },
  };
}

/* ================= 滚动版 ================= */

const STARS: readonly (readonly [number, number, number, number])[] = [
  [34, 8, 0, 3],
  [46, 16, 1.4, 2],
  [57, 5, 2.6, 2.5],
  [66, 19, 0.8, 2],
  [74, 9, 3.3, 3],
  [90, 14, 2, 2.5],
  [27, 20, 4.1, 2],
  [83, 23, 1.1, 2],
  [52, 24, 3, 2],
];
const SKIES = ['dusk', 'night', 'dawn', 'day'] as const;

function Abilities() {
  return (
    <ul className="m-hwn-abil">
      <li className="m-hwn-kicker">{nightCopy.name}</li>
      {abilities.map((a) => (
        <li key={a.id} data-k="abil">
          {a.name}
        </li>
      ))}
    </ul>
  );
}

function NightScroll() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const m = useMorning();
  const { phase } = m;
  const visible = useVisible(stage, 0.01);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const e = createEngine(el);
    engine.current = e;
    return () => {
      e.destroy();
      engine.current = null;
    };
  }, []);

  const onFrame = useCallback((progress: number) => engine.current?.draw(progress), []);
  useScrollProgress(track, onFrame, 64);

  useEffect(() => {
    engine.current?.refresh();
    if (phase === 'sent') engine.current?.cross();
  }, [phase]);

  const loop = actOf('loop');
  return (
    <div className="m-hwn-track" ref={track}>
      <div className="m-hwn-stage" ref={stage} data-phase={phase} data-paused={visible ? undefined : ''}>
        {SKIES.map((name) => (
          <div key={name} className="m-hwn-sky" data-sky={name} data-k="sky" />
        ))}
        <div className="m-hwn-stars" data-k="stars" aria-hidden="true">
          {STARS.map(([x, y, delay, size], i) => (
            <i
              key={i}
              style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }}
            />
          ))}
        </div>
        <div className="m-hwn-orb" data-orb="eve" data-k="sunEve" aria-hidden="true" />
        <div className="m-hwn-orb" data-orb="moon" data-k="moon" aria-hidden="true" />
        <div className="m-hwn-orb" data-orb="morn" data-k="sunMorn" aria-hidden="true" />

        <div className="m-hwn-clock" aria-hidden="true">
          <div className="m-hwn-time">
            <span data-k="digit">1</span>
            <span data-k="digit">8</span>
            <span className="m-hwn-colon">:</span>
            <span className="m-hwn-mins" data-k="mins">
              <span data-k="digit">4</span>
              <span data-k="digit">0</span>
            </span>
          </div>
          <span className="m-hwn-day" data-k="day">
            {nightDays[0]}
          </span>
        </div>

        <NightArt geo={SCROLL_GEO} />

        <div className="m-hwn-cap">
          <Abilities />
          <div className="m-hwn-line" data-k="capOpen">
            <h3 className="m-hwn-big">{nightCopy.open}</h3>
          </div>
          <div className="m-hwn-line" data-k="cap1">
            <p className="m-hwn-big">{loop.line}</p>
            <p className="m-hwn-small">
              {nightCopy.loopSubs.map((text) => (
                <span key={text} data-k="a1s">
                  {text}
                </span>
              ))}
            </p>
          </div>
          <div className="m-hwn-line" data-k="cap2">
            <p className="m-hwn-big">{actOf('quiet').line}</p>
          </div>
          <div className="m-hwn-line" data-k="cap3">
            <p className="m-hwn-big">{actOf('memory').line}</p>
          </div>
          <div className="m-hwn-line" data-k="cap4">
            <p className="m-hwn-big">{actOf('draft').line}</p>
          </div>
        </div>
        {/* 画面里的时刻和小字对读屏不可见，这里按顺序再说一遍 */}
        <ol className="m-hwn-sr">
          {nightActs.map((act) => (
            <li key={act.id}>
              {timeLabel(act.minute)} {act.line} {act.sub}
            </li>
          ))}
        </ol>

        <Letter m={m} typing />
        <Note m={m} />
      </div>
    </div>
  );
}

/* ================= 静态版（减少动态 / 无脚本）：清晨，和夜里的四件事 ================= */

function NightStatic() {
  const m = useMorning();
  const quiet = actOf('quiet');
  const moments = nightActs
    .filter((act) => act.ability)
    .map((act) => ({
      ...act,
      at: act.id === 'memory' ? quiet.minute : act.minute,
      sub: act.id === 'memory' ? `${quiet.sub.replace(/^[\d:]+\s*/, '')}${act.sub}` : act.sub,
    }));
  return (
    <div className="m-hwn-static">
      <div className="m-hwn-orb" data-orb="morn" aria-hidden="true" />
      <div className="m-hw-wrap">
        <ChapterHead id="assistant" />
        <FitStage width={STRIP.W} height={STRIP.H} className="m-hwn-strip">
          <NightArt geo={STRIP_GEO} crossed={m.phase === 'sent'} />
        </FitStage>
        <ol className="m-hwn-moments">
          {moments.map((act) => (
            <li key={act.id}>
              <p className="m-hwn-moment-meta">
                <span className="num">{timeLabel(act.at)}</span>
                <b>{act.ability && abilityName(act.ability)}</b>
              </p>
              <h4>
                <Phrases text={act.line} />
              </h4>
              <p>{act.sub}</p>
            </li>
          ))}
        </ol>
        <div className="m-hwn-morning">
          <Note m={m} />
          <Letter m={m} />
        </div>
      </div>
    </div>
  );
}

/* ================= 手机：时间竖过来，一盏灯沿着线往下走 ================= */

function LoopArt() {
  const xs = Array.from({ length: 8 }, (_, i) => 14 + i * 32);
  return (
    <svg className="m-hwn-mini" viewBox="0 0 280 64" aria-hidden="true">
      <path className="m-hwn-string" d="M0 40H280" />
      <path className="m-hwn-trail" d="M0 40H258" />
      <path className="m-hwn-trail" d="M246 40c7-13-9-19-9-7 0 6 5 9 9 7z" style={{ strokeWidth: 1.4 }} />
      {xs.map((x, i) => (
        <g key={x} transform={`translate(${x} 40)`}>
          <circle className="m-hwn-tick" r="2.7" data-ok="" />
          {i < 7 && <path className="m-hwn-chk" d="M-3.6 -10.4l2.5 2.7 4.9-5.6" style={{ strokeDashoffset: 0 }} />}
        </g>
      ))}
      <text className="m-hwn-mini-text" x="238" y="60" textAnchor="middle">
        {nightCopy.tick8}
      </text>
    </svg>
  );
}

function QuietArt() {
  return (
    <span className="m-hwn-mini-bell" aria-hidden="true">
      <span className="m-hwn-bell-ico">
        <Sketch name="bell" size={22} />
        <i style={{ transform: 'rotate(-38deg) scaleX(1)' }} />
      </span>
    </span>
  );
}

function MemoryArt() {
  return (
    <div className="m-hwn-mini-mem" aria-hidden="true">
      {nightCopy.memories.map((text) => (
        <p key={text} className="m-hwn-mini-bead">
          {text}
        </p>
      ))}
      <svg viewBox="0 0 28 44" width="28" height="44">
        <path className="m-hwn-feed" d="M4 0v14c0 12 10 8 10 20v10" style={{ opacity: 0.7 }} />
      </svg>
      <p className="m-hwn-mini-usual">{nightCopy.forkUsual}</p>
      <p className="m-hwn-mini-chosen">{nightCopy.forkChosen}</p>
    </div>
  );
}

type PhoneRow =
  | { kind: 'me'; minute: number; label: string; sketch: SketchId }
  | { kind: 'act'; minute: number; act: (typeof nightActs)[number] };

/** 把「我」的一晚和五幕按时刻排成一列；同一时刻「我」在前 */
const PHONE_ROWS: readonly PhoneRow[] = [
  ...myEvening.map((e) => ({ kind: 'me' as const, ...e })),
  ...nightActs.map((act) => ({ kind: 'act' as const, minute: act.minute, act })),
].sort((a, b) => a.minute - b.minute || (a.kind === 'me' ? -1 : 1));

function NightPhone() {
  const m = useMorning();
  const run = PHONE_ROWS.filter((r) => !(r.kind === 'act' && r.act.id === 'boundary'));
  const boundary = actOf('boundary');
  return (
    <div className="m-hwn-phone" data-phase={m.phase}>
      <div className="m-hwn-psky" aria-hidden="true">
        <div className="m-hwn-orb" data-orb="eve" />
        <div className="m-hwn-pnight">
          <div className="m-hwn-orb" data-orb="moon" />
          {STARS.slice(0, 6).map(([x, y, delay, size], i) => (
            <i
              key={i}
              style={{ left: `${(x * 1.7) % 92}%`, top: `${y * 3.6 + 6}%`, width: size, height: size, animationDelay: `${delay}s` }}
            />
          ))}
        </div>
        <div className="m-hwn-orb" data-orb="morn" />
      </div>

      <header className="m-hwn-phead">
        <p className="m-hw-kicker">{nightCopy.name}</p>
        <h3 className="m-hw-line">
          <Phrases text={nightCopy.open} />
        </h3>
      </header>

      <div className="m-hwn-run">
        <div className="m-hwn-rail" aria-hidden="true">
          <div className="m-hwn-plamp">
            <div className="m-hwn-lamp" data-waiting={m.phase === 'sent' ? undefined : ''} />
          </div>
        </div>
        <ol className="m-hwn-tl">
          {run.map((row) =>
            row.kind === 'me' ? (
              <li key={`me-${row.minute}`} className="m-hwn-row" data-kind="me">
                <span className="m-hwn-row-time num">{timeLabel(row.minute)}</span>
                <span className="m-hwn-row-node" aria-hidden="true" />
                <p className="m-hwn-row-me">
                  <Sketch name={row.sketch} />
                  {row.label}
                </p>
              </li>
            ) : (
              <li key={row.act.id} className="m-hwn-row" data-kind="act">
                <span className="m-hwn-row-time num">{timeLabel(row.minute)}</span>
                <span className="m-hwn-row-node" aria-hidden="true" />
                <div className="m-hwn-row-act">
                  {row.act.ability && <p className="m-hwn-row-abil">{abilityName(row.act.ability)}</p>}
                  <h4>
                    <Phrases text={row.act.line} />
                  </h4>
                  <p>{row.act.sub}</p>
                  {row.act.id === 'loop' && <LoopArt />}
                  {row.act.id === 'quiet' && <QuietArt />}
                  {row.act.id === 'memory' && <MemoryArt />}
                  {row.act.id === 'draft' && <Letter m={m} />}
                </div>
              </li>
            ),
          )}
        </ol>
      </div>

      <div className="m-hwn-pbound">
        <span className="m-hwn-row-time num">{timeLabel(boundary.minute)}</span>
        <span className="m-hwn-pbound-line" aria-hidden="true" />
        <div className="m-hwn-row-act">
          <p className="m-hwn-row-abil">{boundary.ability && abilityName(boundary.ability)}</p>
          <h4>
            <Phrases text={boundary.line} />
          </h4>
          <p>{boundary.sub}</p>
        </div>
      </div>
      <Note m={m} />
    </div>
  );
}

/* ================= 入口 ================= */

export function Assistant() {
  const reduced = useReducedMotion();
  const phone = usePhone();
  const scroll = !reduced && !phone;
  return (
    <section
      className="m-hw-chapter m-hwn"
      id="hw-assistant"
      data-chapter="assistant"
      data-mode={scroll ? 'scroll' : 'static'}
      aria-label={nightCopy.name}
    >
      {scroll ? (
        <NightScroll />
      ) : (
        <>
          <NightStatic />
          <NightPhone />
        </>
      )}
    </section>
  );
}
