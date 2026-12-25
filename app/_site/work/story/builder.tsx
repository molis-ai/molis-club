'use client';
import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AGENTS,
  BOX,
  BUDGET,
  BUILD_LINES,
  DISCOUNT_NOTE,
  FILES,
  ITEMS,
  MARGIN_FULL,
  MARGIN_LINE,
  QTYS,
  SHIP,
  START_STATE,
  WEIGHT_FULL,
  builderCopy,
  calc,
  grams,
  itemOf,
  money0,
  money1,
  pack,
  pct,
  runAction,
  sayFor,
  setQty,
  stockText,
  toggleItem,
  whyText,
  type ItemId,
  type Layout,
  type Qty,
  type SayAction,
  type ToolState,
} from '../../../../content/site/work-story/home-builder';
import './builder.css';
import { ItemArt, ItemIcon, Num } from './giftbox';
import {
  AgentMark,
  Avatar,
  ChapterHead,
  DemoNote,
  FitStage,
  Glyph,
  Workbench,
  type WorkbenchTab,
} from './kit';
import { useReducedMotion } from './motion';

// 「插件 Builder」旗舰案例：定制礼盒台。
// 一句抱怨 → 三位 UI Agent 同时各长出一件看得见的部件（盒子、物料架、账）→ 合上成为可玩的成品。
// 服务端与减少动态时直接是成品；有脚本、不减少动态时，滚到这一章才播一次搭建，可重播。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const TABS: readonly WorkbenchTab[] = [
  { id: 'home', label: builderCopy.tabs[0], icon: 'home' },
  { id: 'chat', label: builderCopy.tabs[1], icon: 'chat' },
  { id: 'builder', label: builderCopy.tabs[2], icon: 'wand' },
];
const PLACEABLE = ITEMS.filter((item) => item.w > 0);
const LEDGER = ['cost', 'margin', 'weight', 'date', 'qty'] as const;
type LedgerKey = (typeof LEDGER)[number];

/* ---------- 搭建过程的画面状态 ---------- */

type LinePart = string | { readonly file: string };
interface AgentLine {
  readonly mode: 'idle' | 'run' | 'done';
  readonly parts: readonly LinePart[];
}
interface Build {
  /** 三块还分着：各带虚线轮廓和 Agent 小标 */
  readonly apart: boolean;
  /** 搭建还没开始，轮廓半隐 */
  readonly idle: boolean;
  /** 成品可以动手了 */
  readonly live: boolean;
  readonly reply: boolean;
  readonly agents: boolean;
  readonly installed: boolean;
  readonly replay: boolean;
  readonly say: boolean;
  readonly sketch: 'off' | 'draw' | 'done';
  /** 盒子和格位显形 */
  readonly tray: boolean;
  readonly lid: boolean;
  /** 物料架上已经长出来的几件 */
  readonly rows: readonly ItemId[];
  /** 刚长出来、出处还亮着的几件 */
  readonly fresh: readonly ItemId[];
  readonly file: { readonly name: string; readonly out: boolean } | null;
  readonly stock: boolean;
  readonly rate: boolean;
  /** 账上已经有标签的行数 */
  readonly labels: number;
  /** 账上已经有数的行 */
  readonly values: readonly LedgerKey[];
  readonly lines: readonly AgentLine[];
  /** 变一次，账上的数字从 0 重新滚一遍 */
  readonly zero: number;
}

const BUILT: Build = {
  apart: false,
  idle: false,
  live: true,
  reply: true,
  agents: true,
  installed: true,
  replay: true,
  say: true,
  sketch: 'off',
  tray: true,
  lid: true,
  rows: ITEMS.map((item) => item.id),
  fresh: [],
  file: null,
  stock: true,
  rate: true,
  labels: LEDGER.length,
  values: LEDGER,
  lines: AGENTS.map((agent) => ({ mode: 'done', parts: [agent.done] })),
  zero: 0,
};
const BLANK: Build = {
  apart: true,
  idle: true,
  live: false,
  reply: false,
  agents: false,
  installed: false,
  replay: false,
  say: false,
  sketch: 'off',
  tray: false,
  lid: false,
  rows: [],
  fresh: [],
  file: null,
  stock: false,
  rate: false,
  labels: 0,
  values: [],
  lines: AGENTS.map(() => ({ mode: 'idle', parts: [] })),
  zero: 0,
};

type BuildPatch = Partial<Build> | ((build: Build) => Partial<Build>);
const buildReducer = (build: Build, patch: BuildPatch): Build => ({
  ...build,
  ...(typeof patch === 'function' ? patch(build) : patch),
});

/* ---------- 成品的状态 ---------- */

interface View {
  readonly tool: ToolState;
  /** 每件最近一次在盒里的位置；拿出去的那件留在原地淡出 */
  readonly slots: Layout;
  /** 刚放进来、要播落下动画的几件 */
  readonly drops: readonly ItemId[];
  /** 动过几次手；0 表示还是初始画面，不播替换动画 */
  readonly moves: number;
  /** 运费跳过几次档 */
  readonly bumps: number;
  readonly note: string;
  /** 放不下过几次 */
  readonly nudges: number;
}
type ViewAction =
  | { readonly type: 'reset'; readonly tool: ToolState }
  | { readonly type: 'put'; readonly id: ItemId }
  | { readonly type: 'toggle'; readonly id: ItemId }
  | { readonly type: 'qty'; readonly qty: Qty }
  | { readonly type: 'act'; readonly kind: SayAction }
  | { readonly type: 'clear-note' };

const EMPTY: ToolState = { ...START_STATE, box: [] };
const viewOf = (tool: ToolState): View => ({
  tool,
  slots: pack(tool.box) ?? {},
  drops: [],
  moves: 0,
  bumps: 0,
  note: '',
  nudges: 0,
});

function moveTo(view: View, tool: ToolState): View {
  if (tool === view.tool) return view;
  const added = tool.box.filter((id) => !view.tool.box.includes(id));
  const shipBefore = calc(view.tool.box, view.tool.qty).ship;
  const shipAfter = calc(tool.box, tool.qty).ship;
  return {
    ...view,
    tool,
    slots: { ...view.slots, ...pack(tool.box) },
    drops: [...view.drops.filter((id) => tool.box.includes(id) && !added.includes(id)), ...added],
    moves: view.moves + 1,
    bumps: view.bumps + (shipBefore === shipAfter ? 0 : 1),
    note: '',
  };
}

function viewReducer(view: View, action: ViewAction): View {
  switch (action.type) {
    case 'reset':
      return viewOf(action.tool);
    case 'put':
      return view.tool.box.includes(action.id)
        ? view
        : moveTo(view, { ...view.tool, box: [...view.tool.box, action.id] });
    case 'toggle': {
      const { state, rejected } = toggleItem(view.tool, action.id);
      if (rejected)
        return { ...view, note: builderCopy.full(itemOf(rejected).short), nudges: view.nudges + 1 };
      return moveTo(view, state);
    }
    case 'qty':
      return moveTo(view, setQty(view.tool, action.qty));
    case 'act':
      return moveTo(view, runAction(view.tool, action.kind));
    case 'clear-note':
      return view.note ? { ...view, note: '' } : view;
  }
}

/**
 * 标记点是否已经滚到视口里或视口上方。跳转、快速滑过时标记点可能一帧都没在视口里停留，
 * 所以把观察范围向上延伸：只要它到了视口底边以上就算到了。
 */
function useReached(ref: RefObject<Element | null>) {
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || reached) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setReached(true);
      },
      { rootMargin: '100000px 0px 0px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, reached]);
  return reached;
}

/** 同一种动画要连播两次时，在 a / b 两个同样的关键帧之间换名字，浏览器才会重播 */
const flip = (count: number) => (count ? (count % 2 ? 'a' : 'b') : undefined);

export function Builder() {
  const [build, patch] = useReducer(buildReducer, BUILT);
  const [view, dispatch] = useReducer(viewReducer, START_STATE, viewOf);
  const reduced = useReducedMotion();
  const sentinel = useRef<HTMLSpanElement>(null);
  const seen = useReached(sentinel);
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  /** 播一遍搭建：三位 Agent 同时开工，各长各的，最后合上 */
  const play = useCallback(() => {
    clearTimers();
    const at = (ms: number, run: () => void) => {
      timers.current.push(window.setTimeout(() => run(), ms));
    };
    const line = (index: number, mode: AgentLine['mode'], parts: readonly LinePart[]) =>
      patch((b) => ({ lines: b.lines.map((l, i) => (i === index ? { mode, parts } : l)) }));
    const put = (id: ItemId) => dispatch({ type: 'put', id });

    dispatch({ type: 'reset', tool: EMPTY });
    patch({ ...BLANK, idle: false });
    at(250, () => patch({ reply: true }));
    at(700, () => patch({ agents: true }));

    // Agent 01 · 盒子：一笔画出轮廓 → 分格 → 放一件吸附 → 再放两件自己排布
    at(1000, () => {
      line(0, 'run', [BUILD_LINES.box[0]]);
      patch({ sketch: 'draw' });
    });
    at(2550, () => {
      line(0, 'run', [BUILD_LINES.box[1]]);
      patch({ sketch: 'done', tray: true });
    });
    at(3750, () => {
      line(0, 'run', [BUILD_LINES.box[2]]);
      put('sun');
    });
    at(4750, () => {
      line(0, 'run', [BUILD_LINES.box[3]]);
      put('bean');
    });
    at(5350, () => put('wash'));
    at(6050, () => line(0, 'done', [AGENTS[0].done]));

    // Agent 02 · 物料架：一份份读文件，读完一份长出对应的物料
    FILES.forEach((source, i) => {
      const t = 1000 + i * 760;
      at(t, () => {
        line(1, 'run', ['正在读 ', { file: source.file }, ` → ${source.say}`]);
        patch({ file: { name: source.file, out: false } });
      });
      at(t + 430, () => {
        if (source.stock) {
          line(2, 'run', [BUILD_LINES.ledger[2]]);
          patch((b) => ({ stock: true, values: [...b.values, 'date'] }));
        }
        if (source.rate) {
          line(2, 'run', [BUILD_LINES.ledger[3]]);
          patch({ rate: true });
        }
      });
      source.items.forEach((id, k) => {
        at(t + 430 + k * 110, () =>
          patch((b) => ({ rows: [...b.rows, id], fresh: [...b.fresh, id] })),
        );
        at(t + 1400 + k * 110, () => patch((b) => ({ fresh: b.fresh.filter((x) => x !== id) })));
      });
      at(t + 640, () => patch({ file: { name: source.file, out: true } }));
    });
    at(6300, () => line(1, 'done', [AGENTS[1].done]));

    // Agent 03 · 账：空量表 → 标签 → 接上盒子，数字从 0 滚起来
    at(1000, () => line(2, 'run', [BUILD_LINES.ledger[0]]));
    LEDGER.forEach((_, i) => at(1500 + i * 220, () => patch({ labels: i + 1 })));
    at(2850, () => {
      line(2, 'run', [BUILD_LINES.ledger[1]]);
      patch((b) => ({ values: [...b.values, 'cost', 'margin', 'weight', 'qty'], zero: b.zero + 1 }));
    });
    at(6500, () => line(2, 'done', [AGENTS[2].done]));

    // 合上：轮廓溶掉，三块滑到一起，盖子探出来，补齐这一单的默认内容
    at(6850, () => patch({ apart: false, lid: true }));
    at(7100, () => put('honey'));
    at(7300, () => put('card'));
    at(7650, () => patch({ say: true, installed: true, live: true }));
    at(8150, () => patch({ replay: true }));
  }, [clearTimers]);

  // 有脚本且不减少动态：没滚到之前先收成空轮廓，滚到了播一次
  useEffect(() => {
    if (reduced || started.current) return;
    if (!seen) {
      dispatch({ type: 'reset', tool: EMPTY });
      patch(BLANK);
      return;
    }
    started.current = true;
    play();
  }, [reduced, seen, play]);
  useEffect(() => clearTimers, [clearTimers]);

  // 「放不下」的提示过一会儿自己收掉
  useEffect(() => {
    if (!view.nudges) return;
    const id = window.setTimeout(() => dispatch({ type: 'clear-note' }), 2600);
    return () => window.clearTimeout(id);
  }, [view.nudges]);

  const { tool } = view;
  const sum = calc(tool.box, tool.qty);
  const layout = pack(tool.box) ?? {};
  const say = sayFor(tool);
  const has = (id: ItemId) => tool.box.includes(id);
  const moved = view.moves > 0 || undefined;
  const rowCopy = builderCopy.ledger;

  const ledgerBody: Record<LedgerKey, { src: string; body: ReactNode }> = {
    cost: {
      src: rowCopy.cost.src,
      body: (
        <>
          <Num className="m-wsb-big" value={sum.cost} format={money1} zero={build.zero} />
          <div className="m-wsb-mix" aria-hidden="true">
            {ITEMS.map((item) => (
              <i
                key={item.id}
                data-tone={item.tone}
                title={`${item.name} ${money1(item.price)} · ${item.src}`}
                style={{ flexGrow: has(item.id) ? item.price : 0 }}
              />
            ))}
            <i data-tone="ink" title={rowCopy.boxCost} style={{ flexGrow: BOX.cost }} />
          </div>
        </>
      ),
    },
    margin: {
      src: rowCopy.margin.src,
      body: (
        <>
          <Num className="m-wsb-val" value={sum.margin} format={pct} zero={build.zero} />
          <div className="m-wsb-track" aria-hidden="true">
            <i style={{ width: `${Math.min(1, Math.max(0, sum.margin / MARGIN_FULL)) * 100}%` }} />
            <u style={{ left: `${(MARGIN_LINE / MARGIN_FULL) * 100}%` }} />
          </div>
          <span className="m-wsb-flag">{rowCopy.margin.low}</span>
        </>
      ),
    },
    weight: {
      src: rowCopy.weight.src,
      body: (
        <>
          <div className="m-wsb-wline">
            <Num className="m-wsb-val" value={sum.weight} format={grams} zero={build.zero} />
            <span
              className="m-wsb-chip"
              data-in={build.rate || undefined}
              data-bump={flip(view.bumps)}
              title={sum.ship === SHIP.within ? rowCopy.weight.within : rowCopy.weight.over}
            >
              <span className="num">运费 ¥{sum.ship}</span>
            </span>
          </div>
          <div className="m-wsb-track m-wsb-track-weight" aria-hidden="true">
            <i style={{ width: `${Math.min(1, sum.weight / WEIGHT_FULL) * 100}%` }} />
            <u
              className="m-wsb-tick"
              data-in={build.rate || undefined}
              style={{ left: `${(SHIP.limit / WEIGHT_FULL) * 100}%` }}
            >
              <span>{rowCopy.weight.tick}</span>
            </u>
          </div>
        </>
      ),
    },
    date: {
      src: rowCopy.date.src,
      body: (
        <>
          <span className="m-wsb-val">
            <span key={sum.md} className="num" data-swap={moved}>
              {sum.md}
            </span>
            <small>{sum.weekday}</small>
          </span>
          <span key={whyText(sum)} className="m-wsb-why" data-swap={moved}>
            {whyText(sum)}
          </span>
        </>
      ),
    },
    qty: {
      src: DISCOUNT_NOTE[tool.qty],
      body: (
        <>
          <div className="m-wsb-seg">
            {QTYS.map((qty) => (
              <button
                key={qty}
                type="button"
                className="num"
                aria-pressed={tool.qty === qty}
                aria-label={`${qty} 盒`}
                onClick={() => dispatch({ type: 'qty', qty })}
              >
                {qty}
              </button>
            ))}
          </div>
          <div className="m-wsb-tot">
            <div>
              <span>{rowCopy.qty.total}</span>
              <Num value={BUDGET * tool.qty} format={money0} zero={build.zero} />
            </div>
            <div>
              <span>{rowCopy.qty.profit}</span>
              <Num value={sum.unit * tool.qty} format={money0} zero={build.zero} />
            </div>
          </div>
        </>
      ),
    },
  };
  const ledgerState: Record<LedgerKey, Record<string, true | undefined>> = {
    cost: {},
    margin: { 'data-low': sum.margin < MARGIN_LINE || undefined },
    weight: { 'data-over': sum.weight > SHIP.limit || undefined },
    date: { 'data-late': (sum.late !== null && sum.late.short > 0) || undefined },
    qty: {},
  };

  return (
    <section className="m-ws-chapter m-wsb" id="hw-builder" data-chapter="builder">
      <div className="m-ws-wrap">
        <ChapterHead id="builder" />
        <div className="m-wsb-stage">
          <span ref={sentinel} className="m-wsb-sentinel" aria-hidden="true" />
          <FitStage>
            <Workbench tabs={TABS} active="builder" label={builderCopy.title}>
              <div className="m-wsb-root">
                {/* ---------- 左栏：那句话，和三位 Agent 各自在做的事 ---------- */}
                <div className="m-wsb-chat">
                  <div className="m-wsb-msg">
                    <Avatar id="me" size={26} />
                    <p className="m-wsb-bubble">{builderCopy.ask}</p>
                  </div>
                  <div className="m-wsb-msg m-wsb-reply" data-in={build.reply || undefined}>
                    <AgentMark size={26} />
                    <p>{builderCopy.reply}</p>
                  </div>
                  <ul
                    className="m-wsb-agents"
                    data-in={build.agents || undefined}
                    data-busy={!build.live || undefined}
                  >
                    {AGENTS.map((agent, i) => {
                      const current = build.lines[i];
                      const text = current.parts
                        .map((part) => (typeof part === 'string' ? part : part.file))
                        .join('');
                      return (
                        <li key={agent.no} className="m-wsb-ag" data-tone={agent.tone} data-mode={current.mode}>
                          <div className="m-wsb-ag-h">
                            <i />
                            <b>Agent {agent.no}</b>
                            <span>{agent.name}</span>
                          </div>
                          <span className="m-wsb-ag-st" aria-hidden="true" />
                          <p className="m-wsb-ag-line">
                            <span key={text} data-swap={!build.live || undefined}>
                              {current.parts.map((part, k) =>
                                typeof part === 'string' ? (
                                  part
                                ) : (
                                  <span key={k} className="m-wsb-fn">
                                    {part.file}
                                  </span>
                                ),
                              )}
                            </span>
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="m-wsb-installed" data-in={build.installed || undefined}>
                    <Glyph name="check" size={11} strokeWidth={2} />
                    {builderCopy.installed}
                  </p>
                  {/* 减少动态或没有脚本时不播搭建，也就没有重播 */}
                  {!reduced && (
                    <button
                      type="button"
                      className="m-wsb-replay"
                      data-in={build.replay || undefined}
                      disabled={!build.replay}
                      onClick={play}
                    >
                      <Glyph name="replay" size={12} />
                      {builderCopy.replay}
                    </button>
                  )}
                </div>

                {/* ---------- 右侧：三块部件，合上就是成品 ---------- */}
                <div
                  className="m-wsb-canvas"
                  data-apart={build.apart || undefined}
                  data-idle={build.idle || undefined}
                >
                  <div className="m-wsb-bar">
                    <span className="m-wsb-bar-ic" aria-hidden="true">
                      <Glyph name="gift" size={15} />
                    </span>
                    <b>{builderCopy.title}</b>
                    <span className="m-wsb-bar-meta">{builderCopy.meta}</span>
                    <details className="m-wsb-files">
                      <summary>
                        <Glyph name="file" size={12} />
                        {builderCopy.filesLabel(FILES.length)}
                      </summary>
                      <ul>
                        {FILES.map((source) => (
                          <li key={source.file}>
                            <b>{source.file}</b>
                            <span>{source.say.replace(/，交给 Agent 03$/, '')}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>

                  <div className="m-wsb-cols" inert={!build.live}>
                    {/* Agent 02 · 物料架 */}
                    <div className="m-wsb-region m-wsb-shelf" data-tone="blue">
                      <span className="m-wsb-badge" aria-hidden="true">
                        <i />
                        Agent {AGENTS[1].no} · {AGENTS[1].name}
                      </span>
                      <div className="m-wsb-reader" aria-hidden="true">
                        {build.file && (
                          <span
                            key={build.file.name}
                            className="m-wsb-file"
                            data-out={build.file.out || undefined}
                          >
                            <Glyph name="file" size={12} />
                            {build.file.name}
                          </span>
                        )}
                      </div>
                      <div className="m-wsb-items">
                        {ITEMS.map((item) => {
                          const on = has(item.id);
                          const stock = stockText(item, on, tool.qty);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className="m-wsb-row"
                              data-tone={item.tone}
                              data-in={build.rows.includes(item.id) || undefined}
                              data-on={on || undefined}
                              data-fresh={build.fresh.includes(item.id) || undefined}
                              data-ask={
                                (build.live && say.action?.kind === 'add-cup' && item.id === 'cup') ||
                                undefined
                              }
                              aria-pressed={on}
                              title={`${item.name}${item.spec ? `（${item.spec}）` : ''} · 出处 ${item.src}`}
                              onClick={() => dispatch({ type: 'toggle', id: item.id })}
                            >
                              <span className="m-wsb-thumb">
                                <ItemIcon item={item} />
                              </span>
                              <span className="m-wsb-row-t">
                                <span className="m-wsb-name">{item.name}</span>
                                <span className="m-wsb-stock num" data-short={stock.short || undefined}>
                                  {build.stock ? stock.text : '—'}
                                </span>
                                <span className="m-wsb-meta num">
                                  {money1(item.price)} · {item.grams} g
                                </span>
                                <span className="m-wsb-src">{item.src}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Agent 01 · 盒子 */}
                    <div className="m-wsb-region m-wsb-mid" data-tone="accent">
                      <span className="m-wsb-badge" aria-hidden="true">
                        <i />
                        Agent {AGENTS[0].no} · {AGENTS[0].name}
                      </span>
                      <div className="m-wsb-boxwrap" data-nudge={flip(view.nudges)}>
                        <div
                          className="m-wsb-lid"
                          data-in={build.lid || undefined}
                          data-band={has('band') || undefined}
                          aria-hidden="true"
                        >
                          <span className="m-wsb-band">
                            <i />
                            {builderCopy.lidMark}
                          </span>
                        </div>
                        <div className="m-wsb-box" data-ghost={!build.tray || undefined}>
                          <div className="m-wsb-tray">
                            <div className="m-wsb-cells" data-in={build.tray || undefined} aria-hidden="true">
                              {Array.from({ length: BOX.cols * BOX.rows }, (_, i) => (
                                <i key={i} style={{ '--i': i } as Vars} />
                              ))}
                            </div>
                            {PLACEABLE.map((item) => {
                              const on = has(item.id);
                              const slot = layout[item.id] ?? view.slots[item.id] ?? { col: 0, row: 0 };
                              const vars: Vars = {
                                '--col': slot.col,
                                '--row': slot.row,
                                '--w': item.w,
                                '--h': item.h,
                              };
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  className="m-wsb-blk"
                                  data-tone={item.tone}
                                  data-shape={`${item.w}x${item.h}`}
                                  data-out={!on || undefined}
                                  data-drop={view.drops.includes(item.id) || undefined}
                                  style={vars}
                                  disabled={!on}
                                  aria-hidden={!on || undefined}
                                  aria-label={builderCopy.takeOut(item.name)}
                                  title={`${item.name} · ${money1(item.price)} · ${item.grams} g · 出处 ${item.src}`}
                                  onClick={() => dispatch({ type: 'toggle', id: item.id })}
                                >
                                  <ItemArt item={item} />
                                  <span>{item.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <svg
                          className="m-wsb-sketch"
                          data-state={build.sketch}
                          viewBox="0 0 428 296"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <rect className="a" x="1" y="1" width="426" height="294" rx="23" pathLength="1" />
                          <rect className="b" x="16.5" y="16.5" width="395" height="263" rx="12" pathLength="1" />
                        </svg>
                      </div>
                      <div className="m-wsb-boxcap">
                        <span className="num">{builderCopy.boxCount(sum.cells)}</span>
                        <em aria-live="polite">{view.note}</em>
                      </div>
                      <div className="m-wsb-say" data-in={build.say || undefined}>
                        <AgentMark size={26} />
                        <div className="m-wsb-say-body" aria-live="polite">
                          <div key={say.text} data-swap={moved}>
                            <p>{say.text}</p>
                            {say.action && (
                              <button
                                type="button"
                                className="m-ws-btn"
                                onClick={() =>
                                  say.action && dispatch({ type: 'act', kind: say.action.kind })
                                }
                              >
                                {say.action.label}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Agent 03 · 账 */}
                    <div className="m-wsb-region m-wsb-ledger" data-tone="sage">
                      <span className="m-wsb-badge" aria-hidden="true">
                        <i />
                        Agent {AGENTS[2].no} · {AGENTS[2].name}
                      </span>
                      {LEDGER.map((key, i) => (
                        <div
                          key={key}
                          className="m-wsb-lr"
                          data-row={key}
                          data-sk={build.labels <= i || undefined}
                          data-skv={!build.values.includes(key) || undefined}
                          {...ledgerState[key]}
                        >
                          <div className="m-wsb-lh">
                            <span className="m-wsb-lk">{rowCopy[key].label}</span>
                            <span className="m-wsb-lsrc">{ledgerBody[key].src}</span>
                          </div>
                          <div className="m-wsb-lbody">{ledgerBody[key].body}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Workbench>
          </FitStage>
        </div>
        <DemoNote />
      </div>
    </section>
  );
}
