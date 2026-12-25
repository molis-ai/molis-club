'use client';
import { useEffect, useReducer, useRef } from 'react';
import { people, story, type PersonId } from '../../../../content/site/work-story/home-work';
import {
  PRICE_MAX,
  PRICE_MIN,
  flowOf,
  homeCopy,
  pricingCopy,
  proofCopy,
  proofVersions,
  rivals,
  stockCopy,
  stockOptions,
  type PluginId,
  type ProofId,
  type StockSize,
} from '../../../../content/site/work-story/home-project';
import { Avatar, Glyph, Workbench, type GlyphName, type WorkbenchTab } from './kit';
import { useReducedMotion } from './motion';
import { OwnerChip, ReducedMotion } from './plugin-parts';
import { PricingPlugin } from './plugin-pricing';
import { ProofPlugin } from './plugin-proof';
import { StockPlugin } from './plugin-stock';
import './project-home.css';

// 01 项目主页：人每天进入工作状态的入口。以「事情」为中心：等我拿主意的三件事各带一张插件缩略，
// AI 办完的只留一行，上次停下的地方可以接着做。三件事点进去各是一只专属插件，定完回来首页跟着变。
// 桌面上它就是整只工作台窗口，铺满父元素（1280×760 的逻辑画布）；手机上是一张随内容长高的卡。

type View = 'home' | PluginId;
type FlowKey = 'presale' | 'art';
type FlowState = 'wait' | 'run' | 'done';

interface State {
  view: View;
  /** 打开过的插件页签，按打开顺序 */
  tabs: PluginId[];
  price: number;
  proof: ProofId;
  stock: StockSize;
  decided: Record<PluginId, boolean>;
  /** 刚定下、首页还没来得及演示变化的事 */
  fresh: PluginId[];
  /** 首页上刚收起、要亮一下的行 */
  lit: PluginId[];
  flow: Record<FlowKey, FlowState>;
  inquiry: 'draft' | 'editing' | 'sent';
  inquiryText: string;
  resumed: boolean;
}

type Action =
  | { type: 'go'; view: View }
  | { type: 'price'; value: number }
  | { type: 'proof'; value: ProofId }
  | { type: 'stock'; value: StockSize }
  | { type: 'decide'; id: PluginId }
  | { type: 'redo'; id: PluginId }
  | { type: 'settle' }
  | { type: 'flow-done'; key: FlowKey }
  | { type: 'inquiry'; to: State['inquiry']; text?: string }
  | { type: 'resume' };

const initial: State = {
  view: 'home',
  tabs: [],
  price: story.suggestedPrice,
  proof: 'B',
  stock: 500,
  decided: { pricing: false, proof: false, stock: false },
  fresh: [],
  lit: [],
  flow: { presale: 'wait', art: 'wait' },
  inquiry: 'draft',
  inquiryText: homeCopy.ask.text,
  resumed: false,
};

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'go': {
      const view = action.view;
      const tabs = view !== 'home' && !state.tabs.includes(view) ? [...state.tabs, view] : state.tabs;
      return { ...state, view, tabs, lit: [] };
    }
    case 'price':
      return state.decided.pricing ? state : { ...state, price: action.value };
    case 'proof':
      return state.decided.proof ? state : { ...state, proof: action.value };
    case 'stock':
      return state.decided.stock ? state : { ...state, stock: action.value };
    case 'decide':
      return {
        ...state,
        decided: { ...state.decided, [action.id]: true },
        fresh: state.fresh.includes(action.id) ? state.fresh : [...state.fresh, action.id],
      };
    case 'redo': {
      const key = flowOf[action.id];
      return {
        ...state,
        decided: { ...state.decided, [action.id]: false },
        fresh: state.fresh.filter((id) => id !== action.id),
        flow: key ? { ...state.flow, [key]: 'wait' } : state.flow,
      };
    }
    case 'settle': {
      if (!state.fresh.length) return state;
      const flow = { ...state.flow };
      for (const id of state.fresh) {
        const key = flowOf[id];
        if (key && flow[key] === 'wait') flow[key] = 'run';
      }
      return { ...state, fresh: [], lit: state.fresh, flow };
    }
    case 'flow-done':
      return state.flow[action.key] === 'run'
        ? { ...state, flow: { ...state.flow, [action.key]: 'done' } }
        : state;
    case 'inquiry':
      return {
        ...state,
        inquiry: action.to,
        inquiryText: action.text?.trim() || state.inquiryText,
      };
    case 'resume':
      return { ...state, resumed: true };
  }
}

const PLUGINS: Record<PluginId, { name: string; icon: GlyphName }> = {
  pricing: { name: pricingCopy.name, icon: 'tag' },
  proof: { name: proofCopy.name, icon: 'layers' },
  stock: { name: stockCopy.name, icon: 'package' },
};
const ORDER: readonly PluginId[] = ['pricing', 'proof', 'stock'];
const TEAM: readonly PersonId[] = ['me', 'lin', 'zhou', 'su', 'chen'];

export function ProjectHome({ live, start }: { live: boolean; /** 一打开就停在哪个插件上；不给就是项目主页 */ start?: PluginId }) {
  const [state, dispatch] = useReducer(reduce, initial, (base) =>
    start ? { ...base, view: start, tabs: [start] } : base,
  );
  const reduced = useReducedMotion();
  const go = (view: View) => dispatch({ type: 'go', view });

  // 回到首页后稍停一下，再让刚定下的那一行收起、下游的事动起来
  const freshCount = state.fresh.length;
  useEffect(() => {
    if (state.view !== 'home' || !freshCount) return;
    const timer = setTimeout(() => dispatch({ type: 'settle' }), reduced ? 0 : 620);
    return () => clearTimeout(timer);
  }, [state.view, freshCount, reduced]);
  const { presale, art } = state.flow;
  useEffect(() => {
    if (presale !== 'run') return;
    const timer = setTimeout(() => dispatch({ type: 'flow-done', key: 'presale' }), reduced ? 0 : 1500);
    return () => clearTimeout(timer);
  }, [presale, reduced]);
  useEffect(() => {
    if (art !== 'run') return;
    const timer = setTimeout(() => dispatch({ type: 'flow-done', key: 'art' }), reduced ? 0 : 1500);
    return () => clearTimeout(timer);
  }, [art, reduced]);

  const tabs: WorkbenchTab[] = [
    { id: 'home', label: homeCopy.tabs.home, icon: 'home' },
    { id: 'chat', label: homeCopy.tabs.chat, icon: 'chat' },
    ...state.tabs.map((id) => ({ id, label: PLUGINS[id].name, icon: PLUGINS[id].icon })),
  ];

  return (
    <div className="m-wsp" data-view={state.view} inert={!live}>
      <ReducedMotion value={reduced}>
        <Workbench
          tabs={tabs}
          active={state.view}
          onTab={(id) => go(id as View)}
          setDressing={['chat']}
          label={homeCopy.label}
        >
          <div className="m-wsp-body">
            {state.view === 'home' && <HomeView state={state} dispatch={dispatch} go={go} />}
            {state.view === 'pricing' && (
              <PricingPlugin
                price={state.price}
                decided={state.decided.pricing}
                onChange={(value) => dispatch({ type: 'price', value })}
                onDecide={() => dispatch({ type: 'decide', id: 'pricing' })}
                onRedo={() => dispatch({ type: 'redo', id: 'pricing' })}
                onHome={() => go('home')}
              />
            )}
            {state.view === 'proof' && (
              <ProofPlugin
                pick={state.proof}
                decided={state.decided.proof}
                onPick={(value) => dispatch({ type: 'proof', value })}
                onDecide={() => dispatch({ type: 'decide', id: 'proof' })}
                onRedo={() => dispatch({ type: 'redo', id: 'proof' })}
                onHome={() => go('home')}
              />
            )}
            {state.view === 'stock' && (
              <StockPlugin
                pick={state.stock}
                decided={state.decided.stock}
                price={state.price}
                priceDecided={state.decided.pricing}
                onPick={(value) => dispatch({ type: 'stock', value })}
                onDecide={() => dispatch({ type: 'decide', id: 'stock' })}
                onRedo={() => dispatch({ type: 'redo', id: 'stock' })}
                onHome={() => go('home')}
              />
            )}
          </div>
        </Workbench>
      </ReducedMotion>
    </div>
  );
}

/* =====================================================================
   首页
   ===================================================================== */

function HomeView({
  state,
  dispatch,
  go,
}: {
  state: State;
  dispatch: (action: Action) => void;
  go: (view: View) => void;
}) {
  const pending = ORDER.filter((id) => !state.decided[id] || state.fresh.includes(id));
  const settled = ORDER.filter((id) => state.decided[id] && !state.fresh.includes(id));
  const status = homeCopy.status(pending.length);
  const justSettled = state.lit.length > 0;

  const settledText = (id: PluginId) =>
    id === 'pricing'
      ? homeCopy.settled.pricing(state.price)
      : id === 'proof'
        ? homeCopy.settled.proof(state.proof)
        : homeCopy.settled.stock(state.stock);

  return (
    <div className="m-wsp-home">
      <div className="m-wsp-main">
        <Cover />

        <p className="m-wsp-status" data-fresh={justSettled || undefined} aria-live="polite">
          {status.length === 3 ? (
            <>
              {status[0]}
              <b className="num">{status[1]}</b>
              {status[2]}
            </>
          ) : (
            status[0]
          )}
        </p>

        {pending.length > 0 && (
          <div className="m-wsp-wait">
            {pending.map((id) => (
              <button key={id} type="button" className="m-wsp-item" onClick={() => go(id)}>
                <span className="m-wsp-thumb" data-slot={`th-${id}`}>
                  <Thumb id={id} state={state} />
                </span>
                <span className="m-wsp-item-t">
                  <b>{homeCopy.items[id].title}</b>
                  <span>{homeCopy.items[id].desc}</span>
                </span>
                <OwnerChip owner={homeCopy.items[id].owner} />
                <span className="m-wsp-go" aria-hidden="true">
                  <Glyph name="arrow-right" size={15} />
                </span>
              </button>
            ))}
          </div>
        )}

        {settled.length > 0 && (
          <div className="m-wsp-dones">
            {settled.map((id) => {
              const [title, sub] = settledText(id);
              return (
                <button
                  key={id}
                  type="button"
                  className="m-wsp-item"
                  data-settled=""
                  data-fresh={state.lit.includes(id) || undefined}
                  onClick={() => go(id)}
                >
                  <span className="m-wsp-thumb" data-slot={`th-${id}`}>
                    <Thumb id={id} state={state} />
                  </span>
                  <span className="m-wsp-item-t">
                    <b className="num">{title}</b>
                    <span className="num">{sub}</span>
                  </span>
                  <span className="m-wsp-settled-mark">
                    <Glyph name="check" size={14} />
                    {homeCopy.settledMark}
                  </span>
                  <span className="m-wsp-go" aria-hidden="true">
                    <Glyph name="arrow-right" size={15} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <AskCard state={state} dispatch={dispatch} />

        <div className="m-wsp-resume">
          <span className="m-wsp-lab-in">{homeCopy.resume.label}</span>
          <Glyph name="doc" size={15} />
          <span className="m-wsp-resume-t">{homeCopy.resume.title}</span>
          <span className="m-wsp-resume-w num">{homeCopy.resume.when}</span>
          {state.resumed ? (
            <span className="m-wsp-pill m-wsp-opened">{homeCopy.resume.opened}</span>
          ) : (
            <button
              type="button"
              className="m-wsp-resume-go"
              aria-label={homeCopy.resume.go}
              onClick={() => dispatch({ type: 'resume' })}
            >
              <Glyph name="arrow-right" size={15} />
            </button>
          )}
        </div>

        <p className="m-wsp-lab">{homeCopy.flowLabel}</p>
        <FlowRows state={state} />

        <p className="m-wsp-over">
          <span className="m-wsp-lab-in">{homeCopy.overLabel}</span>
          {homeCopy.over.map((text) => (
            <span key={text} className="m-wsp-over-i num">
              <Glyph name="check" size={13} />
              {text}
            </span>
          ))}
        </p>
      </div>

      <Side go={go} />
    </div>
  );
}

/** 封面：一幅秋日的静物。礼盒、陶杯、三包挂耳，远处一轮斜阳 */
function Cover() {
  const leaf = 'M0-9c-5 3-6 7-4.4 11 .8 2 2.2 3 4.4 3.4 2.2-.4 3.6-1.4 4.4-3.4C6 7 5 3 0-9z';
  return (
    <div className="m-wsp-cover">
      <svg
        className="m-wsp-cover-art"
        viewBox="0 0 780 116"
        preserveAspectRatio="xMaxYMid slice"
        aria-hidden="true"
      >
        <circle className="cv-halo" cx="548" cy="60" r="84" />
        <circle className="cv-sun" cx="548" cy="60" r="43" />
        <path className="cv-hill-a" d="M216 116C306 74 396 54 500 68s168-4 280-22v70z" />
        <path className="cv-hill-b" d="M330 116c76-34 162-38 246-24s136-10 204-14v38z" />
        <path className="cv-table" d="M408 116c66-18 262-23 372-17v17z" />

        {/* 三包挂耳，斜靠在盒子前 */}
        <g className="cv-wide" transform="translate(540 66)">
          <ellipse className="cv-shadow" cx="30" cy="41" rx="38" ry="3.5" />
          <g transform="rotate(-13 12 40)">
            <rect className="cv-bag cv-bag-1" x="0" y="6" width="24" height="34" rx="2.5" />
            <path className="cv-bag-l" d="M4 13h16M8 24h8" />
          </g>
          <g transform="rotate(-2 30 40)">
            <rect className="cv-bag cv-bag-2" x="18" y="4" width="24" height="36" rx="2.5" />
            <path className="cv-bag-l" d="M22 11h16M26 22h8" />
          </g>
          <g transform="rotate(10 48 40)">
            <rect className="cv-bag cv-bag-3" x="36" y="6" width="24" height="34" rx="2.5" />
            <path className="cv-bag-l" d="M40 13h16M44 24h8" />
          </g>
        </g>

        {/* 礼盒 */}
        <g transform="translate(612 38)">
          <ellipse className="cv-shadow" cx="52" cy="69" rx="70" ry="5" />
          <rect className="cv-box" x="5" y="24" width="94" height="44" rx="3" />
          <rect className="cv-box-shade" x="5" y="24" width="94" height="7" />
          <rect className="cv-lid" x="0" y="11" width="104" height="16" rx="3" />
          <rect className="cv-band" x="45" y="11" width="13" height="57" />
          <path
            className="cv-bow"
            d="M51.5 11c-7-13-23-12-19-2 2.4 5.4 12 4.6 19 2zm0 0c7-13 23-12 19-2-2.4 5.4-12 4.6-19 2z"
          />
          <path className="cv-tag-s" d="M72 27c5 6 6 10 5 15" />
          <path className="cv-tag" d="M70 41l13-3 3 13-13 3z" />
          <path className="cv-edge" d="M9 64h86" />
        </g>

        {/* 陶杯 */}
        <g transform="translate(732 70)">
          <ellipse className="cv-shadow" cx="15" cy="37.5" rx="24" ry="3.5" />
          <path className="cv-cup" d="M0 8h30v17a11 11 0 0 1-11 11h-8A11 11 0 0 1 0 25z" />
          <path className="cv-cup-rim" d="M0 8h30" />
          <path className="cv-cup-h" d="M30 13h3.5a5.5 5.5 0 0 1 0 11H30" />
          <path className="cv-steam" d="M10 3c-3.5-5.5 3.5-8.5 0-14M20 3c-3.5-5.5 3.5-8.5 0-14" />
        </g>

        {/* 一枝叶子，和几片落下来的 */}
        <path className="cv-stem" d="M770 0c-18 10-30 24-36 44" />
        <path className="cv-leaf cv-l3" transform="translate(752 12) rotate(118) scale(1.1)" d={leaf} />
        <path className="cv-leaf cv-l1" transform="translate(744 30) rotate(64)" d={leaf} />
        <path className="cv-leaf cv-l2" transform="translate(764 22) rotate(-158) scale(.9)" d={leaf} />
        <path className="cv-leaf cv-l1 cv-wide" transform="translate(452 26) rotate(28)" d={leaf} />
        <path className="cv-leaf cv-l2" transform="translate(600 16) rotate(-36) scale(.8)" d={leaf} />
        <path className="cv-leaf cv-l3 cv-wide" transform="translate(386 62) rotate(112) scale(.7)" d={leaf} />
        <path className="cv-leaf cv-l1" transform="translate(686 24) rotate(-14) scale(.62)" d={leaf} />
        <path className="cv-leaf cv-l2 cv-wide" transform="translate(498 88) rotate(74) scale(.56)" d={leaf} />
      </svg>
      <div className="m-wsp-cover-t">
        <span className="m-wsp-cover-m num" data-slot="date">
          {homeCopy.date}
        </span>
        <p className="m-wsp-cover-h">
          <span data-slot="title">{story.project}</span>
        </p>
      </div>
    </div>
  );
}

/** 每件事左边那张缩略：就是点进去那只插件的微缩，跟着当前的选择变 */
function Thumb({ id, state }: { id: PluginId; state: State }) {
  if (id === 'pricing') {
    const at = (price: number) => 10 + ((price - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 72;
    const x = at(state.price);
    return (
      <svg className="m-wsp-th" width="92" height="44" viewBox="0 0 92 44" aria-hidden="true">
        <path className="th-area" d="M10 28C22 18 34 13 44 13s28 5 38 13v6H10z" />
        <path className="th-curve" d="M10 28C22 18 34 13 44 13s28 5 38 13" />
        <line className="th-axis" x1="8" x2="84" y1="32" y2="32" />
        {rivals.map((r) => (
          <circle key={r.price} className="th-dot" cx={at(r.price)} cy="32" r="1.5" />
        ))}
        <line className="th-mark" x1={x} x2={x} y1="8" y2="32" />
        <circle className="th-grip" cx={x} cy="32" r="3.4" />
      </svg>
    );
  }
  if (id === 'proof')
    return (
      <span className="m-wsp-th m-wsp-th-proof" aria-hidden="true">
        {proofVersions.map((v) => (
          <i
            key={v.id}
            data-on={(state.decided.proof && state.proof === v.id) || undefined}
            style={{ background: v.shot }}
          />
        ))}
      </span>
    );
  return (
    <span className="m-wsp-th m-wsp-th-stock" aria-hidden="true">
      {stockOptions.map((o) => (
        <i
          key={o.size}
          data-on={state.stock === o.size || undefined}
          style={{ height: Math.round((o.size / 800) * 28) }}
        />
      ))}
    </span>
  );
}

/** 留在首页上的确认卡：Skill 写好的询价，点一下发出，或者改一句 */
function AskCard({ state, dispatch }: { state: State; dispatch: (action: Action) => void }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const editing = state.inquiry === 'editing';
  useEffect(() => {
    if (editing) field.current?.focus({ preventScroll: true });
  }, [editing]);
  const ask = homeCopy.ask;

  if (state.inquiry === 'sent')
    return (
      <p className="m-wsp-sent num">
        <Glyph name="check" size={14} />
        {ask.sent}
      </p>
    );
  const text = () => field.current?.value ?? state.inquiryText;
  return (
    <div className="m-wsp-ask" data-edit={editing || undefined}>
      <div className="m-wsp-ask-m">
        <p className="m-wsp-ask-h">
          <Glyph name="send" size={15} />
          <b>{ask.title}</b>
          <span>{ask.hint}</span>
        </p>
        {editing ? (
          <textarea
            ref={field}
            className="m-wsp-ask-q"
            defaultValue={state.inquiryText}
            rows={2}
            spellCheck={false}
            aria-label={ask.field}
          />
        ) : (
          <p className="m-wsp-ask-q">{state.inquiryText}</p>
        )}
      </div>
      <div className="m-wsp-ask-b">
        <button
          type="button"
          className="m-ws-btn m-wsp-sm"
          onClick={() => dispatch({ type: 'inquiry', to: 'sent', text: text() })}
        >
          {ask.send}
        </button>
        <button
          type="button"
          className="m-ws-btn m-wsp-sm"
          data-ghost=""
          onClick={() =>
            dispatch({ type: 'inquiry', to: editing ? 'draft' : 'editing', text: text() })
          }
        >
          {editing ? ask.editDone : ask.edit}
        </button>
      </div>
    </div>
  );
}

/** 不需要我的事：往前走着的带转圈，走完的带对勾 */
function FlowRows({ state }: { state: State }) {
  const f = homeCopy.flow;
  const litFlow = state.lit.map((id) => flowOf[id]);
  const rows = [
    {
      key: 'presale' as const,
      ...f.presale,
      st: state.flow.presale,
      text: f.presale[state.flow.presale](state.price),
    },
    { key: 'art' as const, ...f.art, st: state.flow.art, text: f.art[state.flow.art](state.proof) },
    { key: 'cost' as const, ...f.cost, st: 'done' as const, text: f.cost.done },
    { key: 'samples' as const, ...f.samples, st: 'done' as const, text: f.samples.done },
  ];
  return (
    <div className="m-wsp-flow">
      {rows.map((row) => (
        <div
          key={row.key}
          className="m-wsp-flow-row"
          data-st={row.st}
          data-fresh={(row.key === 'presale' || row.key === 'art') && litFlow.includes(row.key) ? '' : undefined}
        >
          <span className="m-wsp-flow-mark" data-slot={row.key === 'cost' ? 'line-cost' : undefined}>
            {row.st === 'done' ? (
              <Glyph name="check" size={13} />
            ) : row.st === 'run' ? (
              <i className="m-wsp-spin" />
            ) : (
              <i className="m-wsp-hold" />
            )}
          </span>
          <span className="m-wsp-flow-n">{row.name}</span>
          <OwnerChip owner={row.owner} />
          <span className="m-wsp-flow-s num">{row.text}</span>
        </div>
      ))}
    </div>
  );
}

/** 右边安静的一栏：常用入口、一起做这件事的人、到开售的两周 */
function Side({ go }: { go: (view: View) => void }) {
  const weeks = homeCopy.weeks;
  const dates = Array.from({ length: 14 }, (_, i) => weeks.first + i);
  return (
    <aside className="m-wsp-side">
      <p className="m-wsp-lab">{homeCopy.favLabel}</p>
      <div className="m-wsp-fav">
        {homeCopy.favs.map((fav) => {
          const slot =
            fav.id === 'pricing' || fav.id === 'proof' || fav.id === 'sheet' ? `tool-${fav.id}` : undefined;
          const inner = (
            <>
              <span className="m-wsp-fav-ic" data-slot={slot}>
                <Glyph name={fav.icon} size={16} />
              </span>
              {fav.name}
            </>
          );
          return fav.id === 'pricing' || fav.id === 'proof' ? (
            <button key={fav.id} type="button" className="m-wsp-fav-i" onClick={() => go(fav.id)}>
              {inner}
            </button>
          ) : (
            <span key={fav.id} className="m-wsp-fav-i">
              {inner}
            </span>
          );
        })}
      </div>

      <div className="m-wsp-team">
        {TEAM.map((id) => (
          <span key={id} className="m-wsp-mate">
            <span className="m-wsp-mate-av" data-slot={id === 'me' ? undefined : `p-${id}`}>
              <Avatar id={id} size={30} />
            </span>
            {people[id].name}
          </span>
        ))}
      </div>

      <div className="m-wsp-cal">
        <p className="m-wsp-lab">{weeks.label}</p>
        <div className="m-wsp-cal-g" aria-hidden="true">
          {weeks.days.map((day) => (
            <span key={day} className="m-wsp-cal-d">
              {day}
            </span>
          ))}
          {dates.map((date) => (
            <span
              key={date}
              className="m-wsp-cal-c num"
              data-today={date === weeks.today || undefined}
              data-launch={date === weeks.launch || undefined}
              data-past={date > weeks.launch || undefined}
            >
              <b>{date}</b>
              {date === weeks.today && <i>{weeks.todayMark}</i>}
              {date === weeks.launch && <i>{weeks.launchMark}</i>}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}
