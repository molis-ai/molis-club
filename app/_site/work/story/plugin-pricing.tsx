'use client';
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { story, yuan } from '../../../../content/site/work-story/home-work';
import {
  PRICE_MAX,
  PRICE_MIN,
  marginFloorPrice,
  peakProfit,
  percent,
  priceRemark,
  priceSpoken,
  priceView,
  pricingCopy,
  profitCurve,
  rivals,
} from '../../../../content/site/work-story/home-project';
import { AiLine, Crumb, HomeButton, RedoButton, Settled, Steps } from './plugin-parts';

// 插件一：定价。进来就是数据 Agent 备好的价格带：利润曲线、九款竞品、毛利线。
// 人只做一件事：拖那个把手。六项结果跟手变，低于毛利线时不让定。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** 价格带按 1150×390 的逻辑尺寸画，元素一律用百分比定位，手机上整条变窄也成立 */
const W = 1150;
const H = 390;
const PAD = 30;
/** 价格轴、竞品圆点所在的高度 */
const AXIS = 340;
const LANE = 316;
const TOP = 86;

const span = PRICE_MAX - PRICE_MIN;
const xOf = (price: number) => PAD + ((price - PRICE_MIN) / span) * (W - 2 * PAD);
const yOf = (profit: number) => 296 - ((profit - 20000) / 10000) * 190;
const px = (x: number) => `${((x / W) * 100).toFixed(3)}%`;
const py = (y: number) => `${((y / H) * 100).toFixed(3)}%`;

const curve = (() => {
  const pts: string[] = [];
  for (let p = PRICE_MIN; p <= PRICE_MAX; p++)
    pts.push(`${xOf(p).toFixed(1)} ${yOf(profitCurve(p)).toFixed(1)}`);
  const line = 'M' + pts.join('L');
  return { line, area: `${line}L${xOf(PRICE_MAX)} ${AXIS}L${xOf(PRICE_MIN)} ${AXIS}Z` };
})();
const ticks: number[] = [];
for (let p = PRICE_MIN; p <= PRICE_MAX; p += 10) ticks.push(p);
/** 毛利线落在两个整数价之间 */
const lowEdge = xOf(marginFloorPrice - 0.5);

export function PricingPlugin({
  price,
  decided,
  onChange,
  onDecide,
  onRedo,
  onHome,
}: {
  price: number;
  decided: boolean;
  onChange: (price: number) => void;
  onDecide: () => void;
  onRedo: () => void;
  onHome: () => void;
}) {
  const gradient = 'hwp-g' + useId().replace(/[^a-z0-9]/gi, '');
  const band = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const dragging = useRef(false);
  const [drag, setDrag] = useState(false);
  /** 这一次打开里刚定下的，接续动作才逐条播 */
  const [fresh, setFresh] = useState(false);

  const v = priceView(price);
  const x = xOf(price);
  const copy = pricingCopy;

  const set = (next: number) => {
    if (decided) return;
    const value = Math.min(PRICE_MAX, Math.max(PRICE_MIN, Math.round(next)));
    if (value !== price) onChange(value);
  };
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = band.current?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    const lx = ((e.clientX - rect.left) / rect.width) * W;
    set(PRICE_MIN + ((lx - PAD) / (W - 2 * PAD)) * span);
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (decided || e.button > 0) return;
    // 不让浏览器把焦点挪走：键盘焦点留在那只原生滑杆上
    e.preventDefault();
    dragging.current = true;
    setDrag(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    range.current?.focus({ preventScroll: true });
    fromPointer(e);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) fromPointer(e);
  };
  const onUp = () => {
    dragging.current = false;
    setDrag(false);
  };
  /** 方向键、Home、End 由原生滑杆处理；这里补上 Shift 加方向键走 5 元、翻页键走 10 元 */
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const big: Record<string, number> = { PageDown: -10, PageUp: 10 };
    const arrow: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 };
    const by = big[e.key] ?? (e.shiftKey ? arrow[e.key] : undefined);
    if (by === undefined) return;
    e.preventDefault();
    set(price + by);
  };

  const pinned = [v.below, v.above];
  const bandVars: Vars = { '--x': px(x), '--axis': py(AXIS) };

  return (
    <div className="m-wsp-plug m-wsp-pricing">
      <Crumb name={copy.name} source={copy.source} onHome={onHome} />

      <div
        ref={band}
        className="m-wsp-band"
        style={bandVars}
        data-low={v.low || undefined}
        data-locked={decided || undefined}
        data-drag={drag || undefined}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg
          className="m-wsp-chart"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="m-wsp-g0" />
              <stop offset="1" className="m-wsp-g1" />
            </linearGradient>
          </defs>
          <path d={curve.area} fill={`url(#${gradient})`} />
          <path className="m-wsp-curve" d={curve.line} />
          <line className="m-wsp-low-edge" x1={lowEdge} x2={lowEdge} y1={TOP} y2={AXIS} />
          <line
            className="m-wsp-sug"
            x1={xOf(story.suggestedPrice)}
            x2={xOf(story.suggestedPrice)}
            y1={yOf(profitCurve(story.suggestedPrice)) + 8}
            y2={AXIS}
          />
          <line className="m-wsp-axis" x1={PAD - 12} x2={W - PAD + 12} y1={AXIS} y2={AXIS} />
          {ticks.map((p) => (
            <line key={p} className="m-wsp-axis" x1={xOf(p)} x2={xOf(p)} y1={AXIS} y2={AXIS + 5} />
          ))}
        </svg>

        <span
          className="m-wsp-low"
          style={{ left: px(PAD - 12), width: px(lowEdge - PAD + 12), top: py(TOP), height: py(AXIS - TOP) }}
          aria-hidden="true"
        />
        <span className="m-wsp-low-t" style={{ top: py(TOP + 6) }}>
          {copy.lowZone}
        </span>
        <span className="m-wsp-curve-t" style={{ top: py(yOf(profitCurve(PRICE_MAX)) - 34) }}>
          {copy.curve}
        </span>

        {ticks.map((p) => (
          <span
            key={p}
            className="m-wsp-tick num"
            data-sug={p === story.suggestedPrice || undefined}
            data-minor={![PRICE_MIN, story.suggestedPrice, PRICE_MAX].includes(p) || undefined}
            style={{ left: px(xOf(p)) }}
          >
            {p === story.suggestedPrice ? `${copy.suggested} ${yuan(p)}` : yuan(p)}
          </span>
        ))}

        {rivals.map((r) => {
          const pin = pinned.indexOf(r);
          return (
            <span
              key={r.price}
              className="m-wsp-dot"
              data-below={r.price < price || undefined}
              data-pin={pin === 0 ? 'below' : pin === 1 ? 'above' : undefined}
              data-flip={(pin === 1 && xOf(r.price) > W * 0.9) || undefined}
              style={{ left: px(xOf(r.price)), top: py(LANE) }}
              aria-hidden="true"
            >
              <span className="m-wsp-dot-t num">
                {r.name} {yuan(r.price)}
              </span>
            </span>
          );
        })}

        <i className="m-wsp-hline" />
        <i className="m-wsp-cdot" style={{ top: py(yOf(profitCurve(price))) }} />
        <div className="m-wsp-price" aria-hidden="true">
          <span className="m-wsp-yen">¥</span>
          <span className="num">{price}</span>
        </div>
        {/* 真正的滑杆是这只看不见的原生控件，键盘和读屏都走它；看得见的把手只是画面 */}
        <input
          ref={range}
          className="m-wsp-range"
          type="range"
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={1}
          value={price}
          disabled={decided}
          aria-label={copy.slider}
          aria-valuetext={priceSpoken(price)}
          onChange={(e) => set(Number(e.target.value))}
          onKeyDown={onKey}
        />
        <i className="m-wsp-grip" />
      </div>

      {/* 手机上放不下浮在圆点上的名字，改成价格带下面的一行 */}
      <p className="m-wsp-near num" aria-hidden="true">
        <span>{v.below ? `${v.below.name} ${yuan(v.below.price)}` : ''}</span>
        <span>{v.above ? `${v.above.name} ${yuan(v.above.price)}` : ''}</span>
      </p>

      <div className="m-wsp-metrics">
        <Metric label={copy.metrics.net[0]} value={yuan(v.net, 1)} sub={copy.metrics.net[1]} />
        <Metric label={copy.metrics.margin[0]} value={percent(v.margin)} sub={copy.metrics.margin[1]} warn={v.low} />
        <Metric
          label={copy.metrics.units[0]}
          value={`${v.units}`}
          unit={copy.metrics.units[1]}
          sub={`${v.unitsLow}–${v.unitsHigh} 盒`}
        />
        <Metric
          label={copy.metrics.profit[0]}
          value={yuan(Math.round(v.profit))}
          sub={`${copy.metrics.profit[1]} ${yuan(Math.round(peakProfit))}`}
        />
        <Metric
          label={copy.metrics.breakEven[0]}
          value={`${v.breakEven}`}
          unit={copy.metrics.breakEven[1]}
          sub={copy.metrics.breakEven[2]}
        />
        <Metric
          label={copy.metrics.rivals[0]}
          value={`${v.cheaper}`}
          unit={copy.metrics.rivals[1]}
          sub={
            `${v.pricier} ${copy.metrics.rivals[2]}` +
            (v.same ? ` · ${v.same} ${copy.metrics.rivals[3]}` : '')
          }
        />
      </div>

      <div className="m-wsp-foot">
        {decided ? (
          <>
            <Settled>
              {copy.decide} <span className="num">{yuan(price)}</span>
            </Settled>
            <Steps items={copy.after} play={fresh} />
            <span className="m-wsp-gap" />
            <RedoButton
              onRedo={() => {
                setFresh(false);
                onRedo();
              }}
            />
            <HomeButton onHome={onHome} />
          </>
        ) : (
          <>
            <AiLine>{priceRemark(price)}</AiLine>
            {v.low && <span className="m-wsp-why">{copy.blocked}</span>}
            <button
              type="button"
              className="m-ws-btn"
              disabled={v.low}
              onClick={() => {
                setFresh(true);
                onDecide();
              }}
            >
              {copy.decide} <span className="num">{yuan(price)}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  unit,
  sub,
  warn,
}: {
  label: string;
  value: string;
  unit?: string;
  sub: string;
  warn?: boolean;
}) {
  return (
    <div className="m-wsp-m" data-warn={warn || undefined}>
      <span className="m-wsp-m-l">{label}</span>
      <span className="m-wsp-m-v">
        <span className="num">{value}</span>
        {unit && <i>{unit}</i>}
      </span>
      <span className="m-wsp-m-sub num">{sub}</span>
    </div>
  );
}
