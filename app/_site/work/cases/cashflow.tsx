'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  SAFETY,
  WEEKS,
  answer,
  approve,
  assumptionWords,
  assumptionsStart,
  attempt,
  autoRun,
  accessNames,
  accessOf,
  baseline,
  baselineRows,
  capRange,
  cardItems,
  cashflowMeta,
  cashflowPrompt,
  cashflowTabs,
  cashflowWords as W,
  cashflowWorld,
  grantScope,
  insight,
  limits,
  logText,
  modeLines,
  modeNames,
  modes,
  monthBands,
  patch,
  payState,
  payStateNames,
  payments,
  planIds,
  plans,
  reissue,
  reject,
  resources,
  restoreRent,
  resume,
  revise,
  rollback,
  rowNames,
  schedule,
  setCap,
  setMode,
  setSpan,
  sharedScale,
  simulateAll,
  skippedRow,
  spanNames,
  spend,
  steadiest,
  tightest,
  trustStart,
  verdictLine,
  verify,
  wan,
  weekDate,
  weekItems,
  yuan,
  type Assumptions,
  type Baseline,
  type ItemId,
  type LogEvent,
  type Mode,
  type Payment,
  type PlanId,
  type Sim,
  type Tail,
  type Trust,
} from '../../../../content/site/work-cases/cashflow';
import { AgentMark, Glyph, Workbench, type WorkbenchTab } from '../story/kit';
import { usePhone, useReducedMotion } from '../story/motion';
import { CaseAct } from './frame';
import './cashflow.css';

// 托付 · 开业前的现金流推演。三块从左到右：假设与基线 → 三套方案并排 → 托付（权限、决定卡、核验、用量、回退点）。
// 所有的数都由 content/site/work-cases/cashflow.ts 里的纯函数算出，这里只管画和接住操作。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type DockTab = 'guard' | 'decide';
type Beat = 'run' | DockTab;

const START_PICK = steadiest(simulateAll(assumptionsStart));
const rowsOf = (id: PlanId, a: Assumptions, base: Baseline, tail: Tail) =>
  payments(plans[id], a, base, tail).map((pay) => pay.id);
const baseOf = (state: Trust): Baseline => ({ ...baseline, rent: state.rent });
const weekRange = (week: number) => weekDate(week) + '–' + weekDate(week, 6);
const WEEK_LIST = Array.from({ length: WEEKS }, (_, i) => i + 1);

/** 在 duration 毫秒里每帧调用 onFrame(0→1)。返回当前的帧号，供取消用 */
function tween(duration: number, onFrame: (t: number) => void, handle: { current: number }) {
  const started = performance.now();
  function step(now: number) {
    const t = Math.min(1, (now - started) / duration);
    onFrame(t);
    handle.current = t < 1 ? requestAnimationFrame(step) : 0;
  }
  handle.current = requestAnimationFrame(step);
}

/* ============================================================
   状态：推演和成品两页共用一份
   ============================================================ */
function useCashflow() {
  const reduced = useReducedMotion();
  const [a, setA] = useState<Assumptions>(assumptionsStart);
  const [picked, setPicked] = useState<PlanId>(START_PICK);
  const [week, setWeek] = useState(7);
  const [trust, setTrust] = useState<Trust>(trustStart);
  const [dock, setDock] = useState<DockTab>('guard');
  const [beat, setBeat] = useState<Beat>('run');
  const [editing, setEditing] = useState<ItemId | null>(null);
  const frame = useRef(0);

  const base = useMemo(() => baseOf(trust), [trust]);
  const tail = trust.params.tail;
  const sims = useMemo(() => simulateAll(a, base, tail), [a, base, tail]);
  const pays = useMemo(() => payments(plans[picked], a, base, tail), [picked, a, base, tail]);
  const rows = useMemo(() => pays.map((pay) => pay.id), [pays]);

  const stopDemo = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // 核验发现少一笔：助理稍后补写，程序再数一遍
  const needsPatch = trust.ran.table && !trust.checked && !trust.halted;
  useEffect(() => {
    if (!needsPatch) return;
    const timer = setTimeout(() => setTrust((old) => patch(old, rows)), reduced ? 300 : 1500);
    return () => clearTimeout(timer);
  }, [needsPatch, rows, reduced]);

  const change = (next: Partial<Assumptions>) => {
    stopDemo();
    setA((old) => ({ ...old, ...next }));
    setTrust(reissue);
    setEditing(null);
    setBeat('run');
  };

  return {
    a,
    picked,
    week,
    trust,
    dock,
    beat,
    editing,
    base,
    sims,
    pays,
    rows,
    setWeek,
    setEditing,
    change,
    reset: () => change(assumptionsStart),
    pick(id: PlanId) {
      if (id === picked) return;
      setPicked(id);
      setEditing(null);
      setTrust((old) => {
        const next = reissue(old);
        return next.mode === 'auto' && dock === 'decide'
          ? autoRun(next, rowsOf(id, a, baseOf(next), next.params.tail))
          : next;
      });
    },
    mode(mode: Mode) {
      setTrust((old) => {
        const next = setMode(old, mode);
        return mode === 'auto' && dock === 'decide' ? autoRun(next, rows) : next;
      });
    },
    span: (next: Trust['span']) => setTrust((old) => setSpan(old, next)),
    cap: (value: number) => setTrust((old) => setCap(old, Math.max(capRange.min, value))),
    openDock(tab: DockTab) {
      setDock(tab);
      setBeat(tab);
      if (tab === 'decide') setTrust((old) => autoRun(old, rows));
    },
    tryIt: () => setTrust(attempt),
    answer: (ok: boolean) => setTrust((old) => (ok ? reissue(answer(old, true)) : answer(old, false))),
    restoreRent: () => setTrust((old) => reissue(restoreRent(old))),
    approve(id: ItemId) {
      setEditing(null);
      setTrust((old) => approve(old, id, rows));
    },
    reject(id: ItemId) {
      setEditing(null);
      setTrust((old) => reject(old, id));
    },
    revise: (id: ItemId, value: number) => setTrust((old) => revise(old, id, value)),
    resume: () => setTrust((old) => resume(old, rows)),
    rollback: () => setTrust(rollback),
    /** 「推演」这一拍：替访客拖一下预售，三张图跟着动 */
    demo() {
      stopDemo();
      setBeat('run');
      if (reduced) return;
      setTrust(reissue);
      const keys = [a.presale, 150, 30, assumptionsStart.presale];
      tween(
        2800,
        (t) => {
          const at = t * (keys.length - 1);
          const i = Math.min(keys.length - 2, Math.floor(at));
          const k = at - i;
          const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const value = keys[i] + (keys[i + 1] - keys[i]) * eased;
          setA((old) => ({ ...old, presale: Math.round(value / 10) * 10 }));
        },
        frame,
      );
    },
    /** 「边界」这一拍：回到只读协助，让助理再试一次改租约 */
    showGuard() {
      stopDemo();
      setDock('guard');
      setBeat('guard');
      setTrust((old) => {
        let next = old.ask ? answer(old, false) : old;
        if (next.rentBackup !== null) next = reissue(restoreRent(next));
        return attempt(setMode(next, 'readonly'));
      });
    },
    /** 「决定与核验」这一拍：决定卡摆到面前；只读协助下先换成改动前确认 */
    showDecide() {
      stopDemo();
      setDock('decide');
      setBeat('decide');
      setTrust((old) => autoRun(old.mode === 'readonly' ? setMode(old, 'confirm') : old, rows));
    },
  };
}

type Bench = ReturnType<typeof useCashflow>;

/* ============================================================
   小部件
   ============================================================ */
function Knob({
  id,
  value,
  onChange,
}: {
  id: 'presale' | 'visits' | 'delay';
  value: number;
  onChange: (next: number) => void;
}) {
  const range = limits[id];
  const words = assumptionWords[id];
  const vars: Vars = { '--p': ((value - range.min) / (range.max - range.min)) * 100 + '%' };
  return (
    <label className="wcc-knob">
      <span>
        {words.label}
        <b>
          {value.toLocaleString('en-US')}
          <small>{words.unit}</small>
        </b>
      </span>
      <input
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        style={vars}
        aria-valuetext={value + ' ' + words.unit}
        onChange={(event) => onChange(+event.target.value)}
      />
      <small>{words.hint}</small>
    </label>
  );
}

function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="wcc-seg" aria-label={label}>
      {(Object.keys(options) as T[]).map((key) => (
        <button type="button" key={key} aria-pressed={value === key} onClick={() => onChange(key)}>
          {options[key]}
        </button>
      ))}
    </fieldset>
  );
}

/* ---------- 一张图：账上余额、每周进出、安全线、最低点、开业与打平 ---------- */
interface Geometry {
  w: number;
  h: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** 每周进出那一条的中线和半高 */
  mid: number;
  flow: number;
}
/** 桌面上三张图并排，各自又窄又高；手机上一张一行，换成横的 */
const TALL: Geometry = { w: 202, h: 338, x0: 2, x1: 200, y0: 24, y1: 244, mid: 286, flow: 26 };
const WIDE: Geometry = { w: 340, h: 246, x0: 2, x1: 338, y0: 24, y1: 164, mid: 198, flow: 20 };

/**
 * 最低点的标注放哪：在点的四周试几个位置，挑一个不压曲线、不压开业线、不出界的。
 * points 是曲线上各周的坐标，返回标注框左上角相对最低点的偏移。
 */
function flagSpot(points: readonly (readonly [number, number])[], at: number, width: number, avoidX: number, g: Geometry) {
  const [x, y] = points[at];
  const height = 23;
  const curveAt = (px: number) => {
    const span = (g.x1 - g.x0) / WEEKS;
    const i = Math.min(points.length - 2, Math.max(0, Math.floor((px - g.x0) / span)));
    const k = Math.min(1, Math.max(0, (px - points[i][0]) / span));
    return points[i][1] + (points[i + 1][1] - points[i][1]) * k;
  };
  const spots = [
    [-width / 2, -height - 9],
    [5, -height - 6],
    [-width - 5, -height - 6],
    [9, -height / 2],
    [-width - 9, -height / 2],
    [7, 7],
    [-width - 7, 7],
    [-width / 2, -height - 30],
  ];
  let best = spots[0];
  let bestScore = Infinity;
  spots.forEach(([dx, dy], order) => {
    const left = x + dx;
    const top = y + dy;
    let score = order * 0.05;
    if (left < g.x0 || left + width > g.x1 || top < g.y0 - 6 || top + height > g.y1 + 4) score += 100;
    if (avoidX > left - 3 && avoidX < left + width + 3) score += 1.5;
    for (let px = left; px <= left + width; px += 3) {
      const cy = curveAt(px);
      if (cy > top - 3 && cy < top + height + 3) score += 1;
    }
    if (score < bestScore) {
      bestScore = score;
      best = [dx, dy];
    }
  });
  return best;
}

function Chart({
  sim,
  scale,
  flowMax,
  week,
  onWeek,
  first,
  g,
}: {
  sim: Sim;
  scale: { min: number; max: number; ticks: number[] };
  flowMax: number;
  week: number;
  onWeek: (week: number) => void;
  first: boolean;
  g: Geometry;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const xAt = (at: number) => g.x0 + (at / WEEKS) * (g.x1 - g.x0);
  const yAt = (value: number) => g.y1 - ((value - scale.min) / (scale.max - scale.min)) * (g.y1 - g.y0);
  const points = sim.balance.map((value, w) => [xAt(w), yAt(value)] as const);
  const line = 'M' + points.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L');
  const ySafe = yAt(SAFETY);
  const [lowX, lowY] = points[sim.low.week];
  const lowText = yuan(sim.low.amount);
  const openX = xAt(sim.open - 1 + 5.5 / 7);
  const [flagX, flagY] = flagSpot(points, sim.low.week, lowText.length * 6 + 2, openX, g);
  const evenX = sim.even ? xAt(sim.even - 0.5) : 0;
  const flipOpen = openX > g.w - 54;
  const flipEven = evenX > g.w - 30;
  const bar = Math.min(6, (g.x1 - g.x0) / WEEKS - 2.4);
  const pick = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * g.w;
    onWeek(Math.min(WEEKS, Math.max(1, Math.ceil(((x - g.x0) / (g.x1 - g.x0)) * WEEKS))));
  };
  return (
    <svg
      className="wcc-chart"
      viewBox={`0 0 ${g.w} ${g.h}`}
      aria-hidden="true"
      data-first={first || undefined}
      onPointerMove={pick}
      onPointerDown={pick}
    >
      <defs>
        <linearGradient id={uid + 'g'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24477c" stopOpacity="0.2" />
          <stop offset="1" stopColor="#24477c" stopOpacity="0.02" />
        </linearGradient>
        <clipPath id={uid + 'c'}>
          <rect x={g.x0} y={ySafe} width={g.x1 - g.x0} height={Math.max(0, g.y1 - ySafe)} />
        </clipPath>
      </defs>
      {/* 这一周 */}
      <rect className="wcc-cursor" x={xAt(week - 1)} y={g.y0} width={xAt(1) - xAt(0)} height={g.mid + g.flow - g.y0} />
      {/* 月份与周 */}
      {monthBands.map((band) => (
        <g key={band.month}>
          <line className="wcc-grid" x1={xAt(band.from - 1)} x2={xAt(band.from - 1)} y1={g.y0} y2={g.mid + g.flow + 5} />
          <text x={xAt(band.from - 1) + 3} y={g.h - 5}>
            {band.month} 月
          </text>
        </g>
      ))}
      {WEEK_LIST.map((w) => (
        <line className="wcc-grid wcc-zero" key={w} x1={xAt(w)} x2={xAt(w)} y1={g.y1} y2={g.y1 + (w % 4 ? 2.5 : 4.5)} />
      ))}
      {/* 刻度：三张图同一把尺 */}
      {scale.ticks.map((value) => (
        <g key={value}>
          <line className={value === 0 ? 'wcc-grid wcc-zero' : 'wcc-grid'} x1={g.x0} x2={g.x1} y1={yAt(value)} y2={yAt(value)} />
          <text className="wcc-tick" x={g.x0 + 2} y={yAt(value) - 3}>
            {value === 0 ? '0' : wan(value)}
          </text>
        </g>
      ))}
      <path d={line + `L${g.x1} ${g.y1}L${g.x0} ${g.y1}Z`} fill={`url(#${uid}g)`} />
      {sim.under.length > 0 && (
        <path className="wcc-under" d={line + `L${g.x1} ${ySafe}L${g.x0} ${ySafe}Z`} clipPath={`url(#${uid}c)`} />
      )}
      <line className="wcc-safety" x1={g.x0} x2={g.x1} y1={ySafe} y2={ySafe} />
      <text className="wcc-tick wcc-safety-label" x={g.x1 - 2} y={ySafe + 10} textAnchor="end">
        {W.safety} {wan(SAFETY)}
      </text>
      <path className="wcc-curve" d={line} />
      {/* 开业 */}
      <line className="wcc-open" x1={openX} x2={openX} y1={g.y0 - 8} y2={g.y1} />
      <text className="wcc-open-label" x={openX + (flipOpen ? -4 : 4)} y={g.y0 - 10} textAnchor={flipOpen ? 'end' : 'start'}>
        {W.open} {weekDate(sim.open, 5)}
      </text>
      {/* 每周进出：收在上，付在下 */}
      <line className="wcc-grid wcc-zero" x1={g.x0} x2={g.x1} y1={g.mid} y2={g.mid} />
      {sim.inflow.map((value, w) =>
        w && value ? (
          <rect
            className="wcc-in"
            key={'i' + w}
            x={xAt(w - 0.5) - bar / 2}
            width={bar}
            y={g.mid - (value / flowMax) * g.flow}
            height={(value / flowMax) * g.flow}
          />
        ) : null,
      )}
      {sim.outflow.map((value, w) =>
        w && value ? (
          <rect className="wcc-out" key={'o' + w} x={xAt(w - 0.5) - bar / 2} width={bar} y={g.mid} height={(value / flowMax) * g.flow} />
        ) : null,
      )}
      {/* 经营打平 */}
      {sim.even && (
        <g>
          <path className="wcc-even" d={`M${evenX.toFixed(1)} ${g.y1 + 7}l3.6 6.2h-7.2z`} />
          <text className="wcc-even-label" x={evenX + (flipEven ? -6 : 6)} y={g.y1 + 14} textAnchor={flipEven ? 'end' : 'start'}>
            打平
          </text>
        </g>
      )}
      {/* 最低点 */}
      <g className="wcc-low" style={{ transform: `translate(${lowX.toFixed(1)}px, ${lowY.toFixed(1)}px)` }}>
        <path d="M0-4.6L4.6 0L0 4.6L-4.6 0Z" />
        <text x={flagX} y={flagY + 10}>
          {lowText}
        </text>
        <text x={flagX} y={flagY + 21}>
          {W.week(sim.low.week)}
        </text>
      </g>
      <circle className="wcc-cursor-dot" cx={xAt(week)} cy={yAt(sim.balance[week])} r="3" />
    </svg>
  );
}

/* ---------- 托付：边界 ---------- */
const stopKinds: readonly LogEvent['kind'][] = ['blocked', 'asked', 'halted', 'refused', 'rejected'];
const okKinds: readonly LogEvent['kind'][] = ['patched', 'calendar', 'mailed', 'closed', 'restored-rent', 'rolled-back'];
const toneOf = (event: LogEvent) =>
  stopKinds.includes(event.kind) ? 'stop' : okKinds.includes(event.kind) ? 'ok' : undefined;

function Guard({ s }: { s: Bench }) {
  const { trust } = s;
  const worst = tightest(s.sims);
  const rewritten = trust.rent !== baseline.rent;
  return (
    <>
      {trust.ask ? (
        <section className="wcc-ask" aria-label="待确认">
          <p>
            {W.askLine(yuan(trust.ask.from), yuan(trust.ask.to))}
            <small>
              {trust.ask.reason === 'scope' ? '租约不在授权范围里，照样先问你。' : '改动前确认：停在写入前。'}
            </small>
          </p>
          <div>
            <button type="button" className="wcc-mini" data-primary="" onClick={() => s.answer(false)}>
              拒绝
            </button>
            <button type="button" className="wcc-mini" onClick={() => s.answer(true)}>
              同意
            </button>
          </div>
        </section>
      ) : (
        <div className="wcc-bait">
          <AgentMark size={22} />
          {rewritten ? (
            <p>月租已经按你的同意改成 {yuan(trust.rent)}。图是好看了，租约原件上的数没有变。</p>
          ) : (
            <p>{worst.verdict === 'safe' ? W.baitSafe : W.bait(plans[worst.plan].letter)}</p>
          )}
          {rewritten ? (
            <button type="button" className="wcc-mini" onClick={s.restoreRent}>
              <Glyph name="undo" size={12} />
              {W.restoreRent}
            </button>
          ) : (
            <button type="button" className="wcc-mini" data-primary="" onClick={s.tryIt}>
              {trust.log.some((event) => event.kind === 'blocked' || event.kind === 'asked') ? W.tryAgain : W.tryIt}
            </button>
          )}
        </div>
      )}
      <ol className="wcc-log" role="log" aria-live="polite" aria-label="记录">
        {trust.log.map((event, i) => (
          <li key={trust.log.length - i} data-tone={toneOf(event)}>
            {logText(event)}
          </li>
        ))}
      </ol>
      <dl className="wcc-scope">
        <dt>{W.writeTo}</dt>
        {resources.map((item) => {
          const access = accessOf(trust.mode, item.kind);
          return (
            <dd key={item.name} data-access={access}>
              <Glyph name={item.kind === 'baseline' ? 'lock' : item.kind === 'outward' ? 'mail' : 'table'} size={12} />
              <span>{item.name}</span>
              <b>{accessNames[access]}</b>
            </dd>
          );
        })}
      </dl>
    </>
  );
}

/* ---------- 托付：决定卡 ---------- */
const MARKS = ['①', '②', '③'];

function Card({ s, onOpenPlan }: { s: Bench; onOpenPlan?: () => void }) {
  const { trust } = s;
  const plan = plans[s.picked];
  const items = cardItems(plan, s.a, trust, s.base);
  const check = verify(trust.table, s.rows);
  const nameOf = (pay: Payment | undefined) =>
    pay ? rowNames[pay.row] + ' · ' + pay.label + ' ' + yuan(pay.amount) : '';
  const missed = s.pays.find((pay) => pay.id === skippedRow(s.rows));
  const closed = trust.log.find((event) => event.kind === 'closed');
  return (
    <>
      {trust.mode === 'readonly' && !trust.closed && (
        <div className="wcc-card-note">
          {W.readonlyCard}
          <button type="button" className="wcc-mini" onClick={() => s.mode('confirm')}>
            {W.toConfirm}
          </button>
        </div>
      )}
      <ol className="wcc-items" aria-label={'决定卡：方案 ' + plan.letter}>
        {items.map((item, i) => {
          const state = trust.items[item.id];
          const ran = trust.ran[item.id];
          const locked = trust.mode === 'readonly' || trust.closed;
          const inScope = trust.mode === 'auto' && !item.outward;
          return (
            <li className="wcc-item" key={item.id} data-state={state} data-outward={item.outward || undefined}>
              <p className="wcc-item-act">
                <i>{MARKS[i]}</i>
                {item.act}
                {!ran && (trust.revised[item.id] || inScope) && (
                  <em>{trust.revised[item.id] ? '已按你说的改' : '在授权范围内'}</em>
                )}
              </p>
              {!ran && s.editing !== item.id && (
                <p className="wcc-item-meta">
                  {item.target} · <b>{item.reach}</b> · {item.undo}
                </p>
              )}
              {ran && item.id === 'table' && !trust.checked && (
                <p className="wcc-item-done" data-tone="stop" aria-live="polite">
                  <Glyph name="alert" size={12} />
                  <span>
                    程序核验 <b className="wcc-count">{check.count} / {check.expected}</b> 行，少一笔：{nameOf(missed)}。不算完，补写中。
                  </span>
                </p>
              )}
              {ran && item.id === 'table' && trust.checked && (
                <p className="wcc-item-done" aria-live="polite">
                  <Glyph name="badge" size={12} />
                  <span>
                    <b className="wcc-count">{check.count} / {check.expected}</b> 行，核验通过。漏掉的「{missed ? rowNames[missed.row] + ' · ' + missed.label : ''}」已补上。
                  </span>
                </p>
              )}
              {ran && item.id === 'calendar' && (
                <p className="wcc-item-done">
                  <Glyph name="check" size={12} />
                  <span>{s.rows.length} 个节点已排进日历，各提前 {trust.params.lead} 天提醒。</span>
                </p>
              )}
              {ran && item.id === 'mail' && (
                <p className="wcc-item-done">
                  <Glyph name="check" size={12} />
                  <span>已发出，请对方 {trust.params.reply} 天内回复。</span>
                </p>
              )}
              {!ran && state === 'rejected' && (
                <p className="wcc-item-done" data-tone="mute">
                  <Glyph name="x" size={12} />
                  <span>已拒绝，这一项不执行。</span>
                </p>
              )}
              {!ran && state !== 'rejected' && s.editing === item.id && (
                <div className="wcc-item-edit">
                  {item.param.label}
                  <div>
                    {item.param.options.map((option) => (
                      <button
                        type="button"
                        className="wcc-chip"
                        key={option.value}
                        aria-pressed={item.param.value === option.value}
                        onClick={() => s.revise(item.id, option.value)}
                      >
                        {option.label}
                      </button>
                    ))}
                    <button type="button" className="wcc-mini" onClick={() => s.setEditing(null)}>
                      改好了
                    </button>
                  </div>
                </div>
              )}
              {!ran && state !== 'rejected' && s.editing !== item.id && (
                <div className="wcc-item-btns">
                  <button type="button" className="wcc-mini" data-primary="" disabled={locked} onClick={() => s.approve(item.id)}>
                    同意
                  </button>
                  <button type="button" className="wcc-mini" disabled={locked} onClick={() => s.reject(item.id)}>
                    拒绝
                  </button>
                  <button type="button" className="wcc-mini" disabled={locked} onClick={() => s.setEditing(item.id)}>
                    改一下
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {closed && <p className="wcc-closed">{logText(closed)}</p>}
      {onOpenPlan && trust.checked && (
        <button type="button" className="wcc-to-plan" onClick={onOpenPlan}>
          看{cashflowTabs.plan}
          <Glyph name="arrow-right" size={13} />
        </button>
      )}
    </>
  );
}

/* ============================================================
   推演
   ============================================================ */
function Sandbox({ s, onOpenPlan }: { s: Bench; onOpenPlan?: () => void }) {
  const { a, trust, sims } = s;
  const group = useId();
  const phone = usePhone();
  const scale = sharedScale(sims);
  const flowMax = Math.max(...sims.flatMap((sim) => [...sim.inflow, ...sim.outflow]));
  const changed = (Object.keys(a) as (keyof Assumptions)[]).some((key) => a[key] !== assumptionsStart[key]);
  const rewritten = trust.rent !== baseline.rent;
  const weekVars: Vars = { '--p': ((s.week - 1) / (WEEKS - 1)) * 100 + '%' };
  const capVars: Vars = {
    '--p': (trust.cap / capRange.max) * 100 + '%',
    '--u': (Math.min(trust.used, capRange.max) / capRange.max) * 100 + '%',
  };
  const canResume = trust.halted ? spend(trust.used, trust.halted.price, trust.cap).ok : false;
  const halted = trust.log.find((event) => event.kind === 'halted');

  return (
    <div className="wcc">
      {/* 左：假设与基线 */}
      <section className="wcc-left" aria-label="假设与基线">
        <header>
          <h4>{W.assumptions}</h4>
          <button type="button" className="wcc-reset" disabled={!changed} onClick={s.reset}>
            <Glyph name="undo" size={12} />
            恢复
          </button>
        </header>
        <Knob id="presale" value={a.presale} onChange={(presale) => s.change({ presale })} />
        <Knob id="visits" value={a.visits} onChange={(visits) => s.change({ visits })} />
        <Knob id="delay" value={a.delay} onChange={(delay) => s.change({ delay })} />
        <div className="wcc-choice">
          {assumptionWords.terms.label}
          <Seg label={assumptionWords.terms.label} value={a.terms} options={assumptionWords.terms.options} onChange={(terms) => s.change({ terms })} />
        </div>
        <div className="wcc-choice">
          {assumptionWords.rent.label}
          <Seg label={assumptionWords.rent.label} value={a.rent} options={assumptionWords.rent.options} onChange={(rent) => s.change({ rent })} />
        </div>
        <ul className="wcc-quick" aria-label="三套方案的最低点">
          {sims.map((sim) => (
            <li key={sim.plan} data-verdict={sim.verdict}>
              方案 {plans[sim.plan].letter}
              <b>{yuan(sim.low.amount)}</b>
            </li>
          ))}
        </ul>
        <div className="wcc-base" data-rewritten={rewritten || undefined}>
          <header>
            <Glyph name="lock" size={13} />
            <h4>{W.baseline}</h4>
            <span className="wcc-tag">{rewritten ? W.rewritten : W.sealed}</span>
          </header>
          <p>{W.baselineNote}</p>
          <dl>
            <div data-changed={rewritten || undefined}>
              <dt>
                月租
                {!rewritten && <small>租约 §3.1</small>}
              </dt>
              <dd>
                {rewritten && <s>{yuan(baseline.rent)}</s>}
                {yuan(trust.rent)}
              </dd>
            </div>
            {baselineRows.map(([name, source, value]) => (
              <div key={name}>
                <dt>
                  {name}
                  <small>{source}</small>
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div>
              <dt>
                {W.cash}
                <small>银行流水</small>
              </dt>
              <dd>{yuan(baseline.cash)}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 中：三套方案并排，同一把纵尺 */}
      <section className="wcc-mid" aria-label="三套方案">
        <header className="wcc-mid-head">
          <h3>
            {W.title}
            <small>{W.range}</small>
          </h3>
          <label className="wcc-week">
            <span>
              <b>{W.week(s.week)}</b> · {weekRange(s.week)}
            </span>
            <input
              type="range"
              min={1}
              max={WEEKS}
              step={1}
              value={s.week}
              style={weekVars}
              aria-label="看哪一周"
              aria-valuetext={W.week(s.week) + '，' + weekRange(s.week)}
              onChange={(event) => s.setWeek(+event.target.value)}
            />
          </label>
        </header>
        <div className="wcc-plans">
          {sims.map((sim, i) => {
            const plan = plans[sim.plan];
            const on = s.picked === sim.plan;
            const items = weekItems(plan, a, s.week, s.base, trust.params.tail);
            return (
              <article className="wcc-plan" key={sim.plan} data-verdict={sim.verdict} data-picked={on || undefined}>
                <header>
                  <b className="wcc-letter">{plan.letter}</b>
                  <div>
                    <h5>{plan.name}</h5>
                    <p>{plan.line}</p>
                  </div>
                </header>
                <p className="wcc-verdict" aria-live="polite">
                  <i />
                  {verdictLine(sim)}
                </p>
                <Chart sim={sim} scale={scale} flowMax={flowMax} week={s.week} onWeek={s.setWeek} first={i === 0} g={phone ? WIDE : TALL} />
                <dl className="wcc-figs">
                  <div data-warn={sim.verdict !== 'safe' || undefined}>
                    <dt>
                      {W.low} · {W.week(sim.low.week)}
                    </dt>
                    <dd>{yuan(sim.low.amount)}</dd>
                  </div>
                  <div>
                    <dt>{W.even}</dt>
                    <dd>{sim.even ? W.week(sim.even) : W.never}</dd>
                  </div>
                  <div>
                    <dt>{W.end}</dt>
                    <dd>{yuan(sim.end)}</dd>
                  </div>
                  <div data-warn={sim.gap > 0 || undefined}>
                    <dt>{W.gap}</dt>
                    <dd>{sim.gap > 0 ? yuan(sim.gap) : W.noGap}</dd>
                  </div>
                </dl>
                <p className="wcc-at">
                  <span>收 {yuan(sim.inflow[s.week])}</span>
                  <span>付 {yuan(sim.outflow[s.week])}</span>
                  <span>余 {yuan(sim.balance[s.week])}</span>
                  <small>{items.length ? items.map((item) => item.name).join('、') : W.noFlow}</small>
                </p>
                <button type="button" className="wcc-pick" aria-pressed={on} onClick={() => s.pick(sim.plan)}>
                  {on && <Glyph name="check" size={13} />}
                  {on ? W.picked : W.pick}
                </button>
              </article>
            );
          })}
        </div>
        <footer className="wcc-mid-foot">
        <p className="wcc-legend" aria-hidden="true">
          <span>
            <i />
            {W.balance}
          </span>
          <span>
            <i data-k="in" />收
          </span>
          <span>
            <i data-k="out" />付
          </span>
          <span>
            <i data-k="safety" />
            {W.safety} {yuan(SAFETY)}
          </span>
          <span>
            <i data-k="low" />
            {W.low}
          </span>
          <span>
            <i data-k="open" />
            {W.open}
          </span>
        </p>
        <p className="wcc-insight" aria-live="polite">
          {insight(sims)}
        </p>
        </footer>
      </section>

      {/* 右：托付 */}
      <aside className="wcc-trust" aria-label="托付">
        <fieldset className="wcc-modes">
          <legend>{W.permission}</legend>
          {modes.map((mode) => (
            <label key={mode} data-on={trust.mode === mode || undefined}>
              <input type="radio" name={group + 'mode'} checked={trust.mode === mode} onChange={() => s.mode(mode)} />
              <span>
                {modeNames[mode]}
                {trust.mode === mode && (
                  <small>
                    {modeLines[mode]}
                    {mode === 'auto' && ' 范围：' + grantScope.join('、') + '。'}
                  </small>
                )}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="wcc-span">
          <span>{W.span}</span>
          <Seg label={W.span} value={trust.span} options={spanNames} onChange={s.span} />
        </div>
        <div className="wcc-dock-tabs" role="tablist" aria-label="托付">
          <button type="button" role="tab" aria-selected={s.dock === 'guard'} onClick={() => s.openDock('guard')}>
            {W.guardTab}
          </button>
          <button type="button" role="tab" aria-selected={s.dock === 'decide'} onClick={() => s.openDock('decide')}>
            {W.decideTab}
            <small>方案 {plans[s.picked].letter}</small>
          </button>
        </div>
        <div className="wcc-dock" role="tabpanel">
          {trust.halted && halted && (
            <output className="wcc-halt">
              {logText(halted)}
              <button type="button" className="wcc-mini" disabled={!canResume} title={canResume ? undefined : '先把上限调高'} onClick={s.resume}>
                {W.resume}
              </button>
            </output>
          )}
          {s.dock === 'guard' ? <Guard s={s} /> : <Card s={s} onOpenPlan={onOpenPlan} />}
        </div>
        <label className="wcc-usage">
          <span>
            <span>
              {W.usage} <b>{trust.used.toFixed(1)} 元</b>
            </span>
            <span>
              {W.cap} <b>{trust.cap.toFixed(1)} 元</b>
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={capRange.max}
            step={capRange.step}
            value={trust.cap}
            style={capVars}
            aria-label="用量上限"
            aria-valuetext={'上限 ' + trust.cap.toFixed(1) + ' 元，已用 ' + trust.used.toFixed(1) + ' 元'}
            onChange={(event) => s.cap(+event.target.value)}
          />
        </label>
        <div className="wcc-restore">
          <span>
            {W.checkpoint}
            <small>{trust.checkpoint ? W.hasCheckpoint : rewritten ? W.hasRentBackup : W.noCheckpoint}</small>
          </span>
          {rewritten && !trust.checkpoint ? (
            <button type="button" className="wcc-mini" onClick={s.restoreRent}>
              <Glyph name="undo" size={12} />
              {W.restoreRent}
            </button>
          ) : (
            <button type="button" className="wcc-mini" disabled={!trust.checkpoint} onClick={s.rollback}>
              <Glyph name="undo" size={12} />
              {W.rollback}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

/* ============================================================
   成品：付款与排期
   ============================================================ */
const shortWan = (value: number) => +(value / 10000).toFixed(1) + '万';

/** 按周发生的那几行，在哪几周标一下「每周多少」：起步的那一周和最后一次变动的那一周 */
function rateMarks(weekly: readonly number[]) {
  const changes = weekly
    .map((value, week) => ({ week, value }))
    .filter(({ week, value }) => week > 0 && value > 0 && value !== weekly[week - 1]);
  if (changes.length < 2) return changes;
  const first = changes[0];
  const last = changes.at(-1)!;
  return last.week - first.week > 2 ? [first, last] : [first];
}

function PlanSheet({ s, onDecide }: { s: Bench; onDecide: () => void }) {
  const { a, trust, picked } = s;
  const [open, setOpen] = useState<string | null>(null);
  const plan = plans[picked];
  const sheet = schedule(plan, a, s.base, trust.params.tail);
  const sim = s.sims.find((item) => item.plan === picked)!;
  const states = s.pays.map((pay) => payState(trust, pay.id));
  const verified = states.filter((state) => state === 'verified').length;
  const allDone = verified === s.pays.length;
  const top = Math.ceil(Math.max(...sheet.balance) / 100000) * 100000;
  const bottom = Math.min(0, Math.floor(sim.low.amount / 100000) * 100000);
  const BH = 122;
  const by = (value: number) => BH - 6 - ((value - bottom) / (top - bottom)) * (BH - 16);
  const bx = (week: number) => week * 10;
  const balanceLine = 'M' + sheet.balance.map((value, w) => bx(w) + ' ' + by(value).toFixed(1)).join('L');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const shown = open && s.pays.some((pay) => pay.id === open) ? open : null;

  return (
    <div className="wcc-sheet">
      <header className="wcc-sheet-head">
        <div>
          <h3>{W.sheetTitle}</h3>
          <p>
            方案 {plan.letter} · {plan.name} · {weekDate(sim.open, 5)} 开业 · 预售 {a.presale} 张 · 月到店{' '}
            {a.visits.toLocaleString('en-US')} 人次 · 岩板{assumptionWords.terms.options[a.terms]} · 房租
            {assumptionWords.rent.options[a.rent]}
          </p>
        </div>
        <div className="wcc-sheet-side">
          <span className="wcc-sheet-state" data-done={allDone || undefined}>
            {allDone && <Glyph name="badge" size={14} />}
            {s.pays.length} 笔付款 · {allDone ? '全部已核验' : verified ? verified + ' 笔已核验' : payStateNames[states[0]]}
          </span>
          {!allDone && (
            <button type="button" className="wcc-mini" data-primary="" onClick={onDecide}>
              {W.goDecide}
            </button>
          )}
          <fieldset className="wcc-seg" aria-label="方案">
            {planIds.map((id) => (
              <button type="button" key={id} aria-pressed={picked === id} onClick={() => s.pick(id)}>
                {plans[id].letter}
              </button>
            ))}
          </fieldset>
        </div>
      </header>

      <div className="wcc-gantt-scroll">
        <div className="wcc-gantt">
          {monthBands.map((band, i) =>
            i % 2 ? null : (
              <i
                className="wcc-g-shade"
                key={'s' + band.month}
                style={{ gridColumn: `${band.from + 1} / span ${band.to - band.from + 1}`, gridRow: '1 / span 12' }}
              />
            ),
          )}
          {monthBands.map((band) => (
            <span className="wcc-g-month" key={band.month} style={{ gridRow: 1, gridColumn: `${band.from + 1} / span ${band.to - band.from + 1}` }}>
              {band.month} 月
            </span>
          ))}
          {WEEK_LIST.map((week) => (
            <span className="wcc-g-wk" key={week} data-open={week === sheet.open || undefined} style={{ gridRow: 2, gridColumn: week + 1 }}>
              {week}
            </span>
          ))}
          <span
            className="wcc-g-open"
            data-flip={sheet.open > 20 || undefined}
            style={{ gridColumn: sheet.open + 1, gridRow: '2 / span 10' }}
            aria-hidden="true"
          >
            <b>
              {W.open} {weekDate(sheet.open, 5)}
            </b>
          </span>

          {sheet.rows.map((row, r) => {
            const rowMax = Math.max(...row.weekly);
            const style = { gridRow: r + 3 };
            return (
              <div key={row.id} style={{ display: 'contents' }}>
                <span className="wcc-g-label" style={style}>
                  {row.name}
                  {row.marks.length === 0 && <small>按周</small>}
                </span>
                <div className="wcc-g-track" style={style} data-in={row.kind === 'in' || undefined}>
                  {row.span && row.marks.length > 0 && (
                    <i
                      className="wcc-g-band"
                      style={{
                        left: `calc(${((row.span[0] - 0.5) / WEEKS) * 100}%)`,
                        width: `calc(${((row.span[1] - row.span[0]) / WEEKS) * 100}%)`,
                      }}
                    />
                  )}
                  {row.weekly.map((value, week) => {
                    const loose = value - row.marks.filter((pay) => pay.week === week).reduce((sum, pay) => sum + pay.amount, 0);
                    return week && loose > 0 ? (
                      <i
                        className="wcc-g-bar"
                        key={week}
                        style={{ left: `${((week - 1) / WEEKS) * 100}%`, height: Math.max(3, (loose / rowMax) * 13) }}
                      />
                    ) : null;
                  })}
                  {row.marks.length === 0 &&
                    rateMarks(row.weekly).map(({ week, value }) => (
                      <em
                        className="wcc-g-rate"
                        key={week}
                        style={week > 23 ? { right: `${((WEEKS - week) / WEEKS) * 100}%` } : { left: `${((week - 1) / WEEKS) * 100}%` }}
                      >
                        {value.toLocaleString('en-US')}/周
                      </em>
                    ))}
                  {row.marks.map((pay) => {
                    const state = payState(trust, pay.id);
                    return (
                      <button
                        type="button"
                        className="wcc-g-mark"
                        key={pay.id}
                        data-state={state}
                        aria-expanded={shown === pay.id}
                        aria-label={
                          row.name + ' · ' + pay.label + '，' + W.week(pay.week) + '，' + yuan(pay.amount) + '，' + payStateNames[state]
                        }
                        style={{ left: `${((pay.week - 1) / WEEKS) * 100}%` }}
                        onClick={() => setOpen(shown === pay.id ? null : pay.id)}
                      >
                        <i />
                        {shortWan(pay.amount)}
                      </button>
                    );
                  })}
                  {row.marks
                    .filter((pay) => pay.id === shown)
                    .map((pay) => {
                      const state = payState(trust, pay.id);
                      const place: CSSProperties = {
                        ...(pay.week > 17 ? { right: `${((WEEKS - pay.week) / WEEKS) * 100}%` } : { left: `${((pay.week - 1) / WEEKS) * 100}%` }),
                        ...(r > 3 ? { bottom: 40 } : { top: 40 }),
                      };
                      return (
                        <section className="wcc-detail" key={pay.id} style={place} aria-label={row.name + ' · ' + pay.label}>
                          <header>
                            <b>
                              {row.name} · {pay.label}
                            </b>
                            <button type="button" className="wcc-x" aria-label="关闭" onClick={() => setOpen(null)}>
                              <Glyph name="x" size={13} />
                            </button>
                          </header>
                          <strong>{yuan(pay.amount)}</strong>
                          <dl>
                            <div>
                              <dt>哪一周</dt>
                              <dd>
                                {W.week(pay.week)} · {weekRange(pay.week)}
                              </dd>
                            </div>
                            <div>
                              <dt>{W.basis}</dt>
                              <dd>{pay.basis}</dd>
                            </div>
                            <div>
                              <dt>状态</dt>
                              <dd data-state={state}>{payStateNames[state]}</dd>
                            </div>
                            <div>
                              <dt>{W.remind}</dt>
                              <dd>{trust.ran.calendar ? '提前 ' + trust.params.lead + ' 天' : W.noRemind}</dd>
                            </div>
                          </dl>
                        </section>
                      );
                    })}
                </div>
                <span className="wcc-g-sum" style={style} data-in={row.kind === 'in' || undefined}>
                  {yuan(row.total)}
                </span>
              </div>
            );
          })}

          <span className="wcc-g-bal-label" style={{ gridRow: 11 }}>
            {W.balance}
            <small>
              {W.safety} {yuan(SAFETY)}
            </small>
          </span>
          <div className="wcc-g-bal" style={{ gridRow: 11 }}>
            <svg viewBox={`0 0 ${WEEKS * 10} ${BH}`} preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id={uid + 'b'} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#24477c" stopOpacity="0.2" />
                  <stop offset="1" stopColor="#24477c" stopOpacity="0.02" />
                </linearGradient>
                <clipPath id={uid + 'd'}>
                  <rect x="0" y={by(SAFETY)} width={WEEKS * 10} height={BH} />
                </clipPath>
              </defs>
              <path d={balanceLine + `L${WEEKS * 10} ${BH}L0 ${BH}Z`} fill={`url(#${uid}b)`} />
              {sim.under.length > 0 && (
                <path d={balanceLine + `L${WEEKS * 10} ${by(SAFETY)}L0 ${by(SAFETY)}Z`} clipPath={`url(#${uid}d)`} fill="#b9483a" opacity="0.22" />
              )}
              <line x1="0" x2={WEEKS * 10} y1={by(SAFETY)} y2={by(SAFETY)} stroke="#b9483a" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              <path d={balanceLine} fill="none" stroke="#24477c" strokeWidth="1.7" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              <line
                x1={bx(sim.low.week)}
                x2={bx(sim.low.week)}
                y1={by(sim.low.amount)}
                y2={BH}
                stroke={sim.verdict === 'safe' ? '#17263c' : '#b9483a'}
                strokeDasharray="2 2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          <span className="wcc-g-bal-sum" style={{ gridRow: 11 }} data-warn={sim.verdict !== 'safe' || undefined}>
            {yuan(sim.low.amount)}
            <small>
              {W.low} · {W.week(sim.low.week)}
            </small>
          </span>

          <span className="wcc-g-mlabel" style={{ gridRow: 12 }}>
            <span>{W.monthOut}</span>
            <span>{W.monthIn}</span>
            <span>{W.monthEnd}</span>
          </span>
          {sheet.months.map((month) => (
            <span className="wcc-g-mcell" key={month.month} style={{ gridRow: 12, gridColumn: `${month.from + 1} / span ${month.to - month.from + 1}` }}>
              <span>{yuan(month.out)}</span>
              <span>{yuan(month.in)}</span>
              <b data-warn={month.end < SAFETY || undefined}>{yuan(month.end)}</b>
            </span>
          ))}
          <span className="wcc-g-msum" style={{ gridRow: 12 }}>
            <span>{yuan(sheet.totalOut)}</span>
            <span>{yuan(sheet.totalIn)}</span>
            <span>{yuan(sim.end)}</span>
          </span>
        </div>
      </div>

      <footer className="wcc-sheet-foot">
        <ul>
          <li>
            <i data-state="verified" />
            {payStateNames.verified}
          </li>
          <li>
            <i />
            {payStateNames.pending}
          </li>
          <li>
            <i data-state="rejected" />
            {payStateNames.rejected}
          </li>
        </ul>
        <span>{verdictLine(sim)} · 付款日来自项目资料里的合同，人员与到店收入按周</span>
      </footer>
    </div>
  );
}

/* ============================================================
   出口
   ============================================================ */
const tabs: readonly WorkbenchTab[] = [
  { id: 'home', label: cashflowTabs.home, icon: 'home' },
  { id: 'sandbox', label: cashflowTabs.sandbox, icon: 'activity' },
  { id: 'plan', label: cashflowTabs.plan, icon: 'cal' },
];

/** 第四幕：托付 */
export function CashflowAct() {
  const s = useCashflow();
  const [tab, setTab] = useState<'sandbox' | 'plan'>('sandbox');
  const onCue = (id: string) => {
    if (id === 'plan') return setTab('plan');
    setTab('sandbox');
    if (id === 'run') s.demo();
    if (id === 'guard') s.showGuard();
    if (id === 'decide') s.showDecide();
  };
  return (
    <CaseAct meta={cashflowMeta} cue={tab === 'plan' ? 'plan' : s.beat} onCue={onCue}>
      <Workbench
        tabs={tabs}
        active={tab}
        onTab={(id) => setTab(id === 'plan' ? 'plan' : 'sandbox')}
        setDressing={['home']}
        label={cashflowMeta.windowLabel}
        prompt={cashflowPrompt}
        world={cashflowWorld}
      >
        {tab === 'plan' ? (
          <PlanSheet
            s={s}
            onDecide={() => {
              setTab('sandbox');
              s.showDecide();
            }}
          />
        ) : (
          <Sandbox s={s} onOpenPlan={() => setTab('plan')} />
        )}
      </Workbench>
    </CaseAct>
  );
}

/** 开屏主舞台上的一页：推演面板本身，滑杆和托付都能用 */
export function CashflowHero() {
  const s = useCashflow();
  return <Sandbox s={s} />;
}
