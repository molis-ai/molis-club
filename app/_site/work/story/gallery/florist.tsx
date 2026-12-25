'use client';
import { useState, type CSSProperties } from 'react';
import {
  floristBrief,
  floristDefault,
  floristExtras,
  floristMains,
  floristNote,
  floristQuote,
  floristSetCount,
  floristStems,
  floristSwapMain,
  type FloristRecipe,
  type FloristStemId,
} from '../../../../../content/site/work-story/home-gallery-florist';
import { yuan } from '../../../../../content/site/work-story/home-work';
import { AgentMark, Glyph } from '../kit';
import './florist.css';

// 画廊 · 花艺配单台。花束按配方实时重新构图：枝数多了更满，换主花整体的轮廓和色调跟着变。

/* ---------- 每种花材的画法：以自身中心为原点 ---------- */
const ring = (n: number, radius: number, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i / n) * 360 + turn) * (Math.PI / 180);
    return [Math.cos(a) * radius, Math.sin(a) * radius] as const;
  });

const HEX: readonly (readonly [number, number])[] = [
  [0, 0],
  ...ring(6, 17, 10),
  ...ring(12, 33, 0),
];

function Bloom({ id }: { id: FloristStemId }) {
  switch (id) {
    case 'peony':
      return (
        <>
          <circle r="33" fill="#f6d9d4" />
          {ring(8, 21, 12).map(([x, y], i) => (
            <circle key={`o${i}`} cx={x} cy={y} r="14" fill="#f2c8c3" stroke="#dba39f" strokeWidth="0.6" />
          ))}
          {ring(6, 11, 40).map(([x, y], i) => (
            <circle key={`i${i}`} cx={x} cy={y} r="11" fill="#ecb5b1" stroke="#d6958f" strokeWidth="0.6" />
          ))}
          <circle r="7.5" fill="#e09c98" />
          <circle r="3" fill="#c97f7c" />
        </>
      );
    case 'rose':
      return (
        <>
          <circle r="20" fill="#f6e6d2" stroke="#e3c9a8" strokeWidth="0.7" />
          <path d="M-13 4a14 14 0 0 1 24-11M13 -2a13 13 0 0 1-22 11" fill="none" stroke="#dcbb94" strokeWidth="1.1" strokeLinecap="round" />
          <circle r="11" fill="#f0d6b6" stroke="#d9b68c" strokeWidth="0.7" />
          <path d="M-6 2a7 7 0 0 1 11-6M6 0a6 6 0 0 1-10 5" fill="none" stroke="#cfa77a" strokeWidth="1" strokeLinecap="round" />
          <circle r="3.4" fill="#dcb688" />
        </>
      );
    case 'hydrangea':
      return (
        <>
          <circle r="47" fill="#d5dcee" />
          {HEX.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${(i * 37) % 90})`}>
              <path
                d="M0-9Q6-6 2.4-2.4Q6-6 9 0Q6 6 2.4 2.4Q6 6 0 9Q-6 6-2.4 2.4Q-6 6-9 0Q-6-6-2.4-2.4Q-6-6 0-9Z"
                fill={i % 3 === 0 ? '#c3cde8' : i % 3 === 1 ? '#b3c0e0' : '#dfe4f2'}
                stroke="#9daad2"
                strokeWidth="0.5"
              />
              <circle r="1.5" fill="#8e9bc6" />
            </g>
          ))}
        </>
      );
    case 'lisianthus':
      return (
        <>
          {ring(5, 8, -90).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="9.5" fill="#fbf8ec" stroke="#dcdcbc" strokeWidth="0.6" />
          ))}
          <circle r="5" fill="#e3e9c6" />
          <circle r="2" fill="#c3cf98" />
        </>
      );
    case 'delphinium':
      return (
        <>
          <path d="M0 16V-18" stroke="#9fb09c" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="0" cy="-17" r="5" fill="#c9cfee" />
          <circle cx="-5.5" cy="-8" r="6" fill="#b6bfe6" />
          <circle cx="5.5" cy="-2" r="6.5" fill="#a9b3df" />
          <circle cx="-4" cy="7" r="7" fill="#bcc5e8" />
          <circle cx="-5.5" cy="-8" r="1.4" fill="#7f8bc4" />
          <circle cx="5.5" cy="-2" r="1.4" fill="#7f8bc4" />
          <circle cx="-4" cy="7" r="1.5" fill="#7f8bc4" />
        </>
      );
    case 'daisy':
      return (
        <>
          {Array.from({ length: 10 }, (_, i) => (
            <ellipse key={i} rx="2.8" ry="7" cy="-7" fill="#fffdf6" stroke="#e6dfcc" strokeWidth="0.5" transform={`rotate(${i * 36})`} />
          ))}
          <circle r="3.8" fill="#e8c56c" />
        </>
      );
    case 'eucalyptus':
      return (
        <>
          <path d="M0 6C2-14-2-38 3-64" fill="none" stroke="#8fa58c" strokeWidth="1.4" strokeLinecap="round" />
          {[-8, -22, -36, -50].map((y, i) => (
            <g key={i}>
              <ellipse cx={-8 + i} cy={y} rx={8.5 - i} ry={6.5 - i * 0.6} fill="#b3c5b0" stroke="#93aa90" strokeWidth="0.5" transform={`rotate(-24 ${-8 + i} ${y})`} />
              <ellipse cx={9 - i * 0.6} cy={y - 6} rx={8 - i} ry={6 - i * 0.6} fill="#a4b9a1" stroke="#8aa287" strokeWidth="0.5" transform={`rotate(22 ${9 - i * 0.6} ${y - 6})`} />
            </g>
          ))}
          <ellipse cx="3" cy="-66" rx="4.5" ry="3.6" fill="#b3c5b0" />
        </>
      );
    case 'dusty':
      return (
        <path
          d="M0 8C-2-2-10-2-12-8C-6-9-5-13-9-19C-3-18-2-23-4-30C0-27 3-30 2-38C7-32 9-26 6-20C11-20 13-15 8-11C13-8 10-2 4-2C3 2 1 5 0 8Z"
          fill="#d6ddd6"
          stroke="#b2beb4"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      );
  }
}

/* ---------- 构图：主花居中成簇，配花绕两圈，叶材从外沿探出 ---------- */
const HEAD: Record<FloristStemId, number> = {
  peony: 34,
  rose: 20,
  hydrangea: 48,
  lisianthus: 17,
  delphinium: 14,
  daisy: 10,
  eucalyptus: 0,
  dusty: 0,
};
const wobble = (seed: number) => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};

interface Placed {
  key: string;
  id: FloristStemId;
  x: number;
  y: number;
  turn: number;
  scale: number;
}

function arrangeBouquet(recipe: FloristRecipe): Placed[] {
  const fills: FloristStemId[] = [];
  const leaves: FloristStemId[] = [];
  const left = { ...recipe.extras };
  for (let round = 0; round < 8; round++) {
    for (const id of floristExtras) {
      if (left[id] <= 0) continue;
      left[id] -= 1;
      (floristStems[id].kind === 'leaf' ? leaves : fills).push(id);
    }
  }
  const total = recipe.mainCount + fills.length + leaves.length;
  const R = 78 + 11 * Math.sqrt(total);
  const head = HEAD[recipe.main];
  const core = head * (0.2 + 0.8 * Math.sqrt(recipe.mainCount));
  const cx = 200;
  const cy = 172;
  const squash = 0.86;
  const out: Placed[] = [];
  const seen: Record<string, number> = {};
  const push = (id: FloristStemId, r: number, deg: number, turn: number, scale = 1) => {
    const a = (deg * Math.PI) / 180;
    const n = (seen[id] = (seen[id] ?? 0) + 1);
    out.push({
      key: `${id}-${n}`,
      id,
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * squash,
      turn,
      scale,
    });
  };
  // 叶材：最先画，压在最底下，从两侧和上方探出去，不往花器那边长
  leaves.forEach((id, i) => {
    const deg = -206 + (232 / leaves.length) * (i + 0.5) + wobble(i + 3) * 10;
    push(id, R * 0.8, deg, deg + 90, 1.12);
  });
  // 配花：内外两圈交错，同样留出下方给花器
  fills.forEach((id, i) => {
    const deg = -218 + (256 / fills.length) * (i + 0.5) + wobble(i + 11) * 8;
    const outer = i % 2 === 0;
    const r = outer ? R * 0.9 : Math.max(core + head * 0.35, R * 0.68);
    push(id, r, deg, id === 'delphinium' ? deg + 90 : wobble(i) * 40, outer ? 1.08 : 1.16);
  });
  // 主花：向日葵式的螺旋，中心最高
  const mains: Placed[] = [];
  for (let i = 0; i < recipe.mainCount; i++) {
    const r = recipe.mainCount === 1 ? 0 : core * Math.sqrt((i + 0.35) / recipe.mainCount);
    const deg = -90 + i * 137.5;
    const a = (deg * Math.PI) / 180;
    mains.push({
      key: `${recipe.main}-${i + 1}`,
      id: recipe.main,
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * squash,
      turn: wobble(i + 7) * 50,
      scale: 1.08 + wobble(i + 19) * 0.1,
    });
  }
  // 靠外的先画，中心的压在最上面
  return [...out, ...mains.reverse()];
}

function Bouquet({ recipe, animate = false }: { recipe: FloristRecipe; animate?: boolean }) {
  const placed = arrangeBouquet(recipe);
  return (
    <svg
      className="m-wsg-florist-bouquet"
      viewBox="0 0 400 400"
      data-animate={animate || undefined}
      aria-hidden="true"
    >
      <ellipse cx="200" cy="364" rx="104" ry="10" fill="rgb(60 40 20 / 0.1)" />
      <path d="M146 262h108l-11 88a11 11 0 0 1-11 10h-64a11 11 0 0 1-11-10z" fill="#ece5d8" />
      <path d="M146 262h108l-2.6 21H148.6z" fill="#e2d9c9" />
      <path d="M160 268l7 80" stroke="#f6f1e7" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
      {placed.map((p) => (
        <g
          key={p.key}
          className="m-wsg-florist-stem"
          style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)` }}
        >
          <g className="m-wsg-florist-pop">
            <g transform={`rotate(${p.turn.toFixed(1)}) scale(${p.scale.toFixed(3)})`}>
              <Bloom id={p.id} />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

function Swatch({ id }: { id: FloristStemId }) {
  const leaf = floristStems[id].kind === 'leaf';
  const size = HEAD[id] || 30;
  return (
    <svg className="m-wsg-florist-swatch" viewBox={leaf ? '-22 -70 44 80' : `${-size - 2} ${-size - 2} ${size * 2 + 4} ${size * 2 + 4}`} aria-hidden="true">
      <Bloom id={id} />
    </svg>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <span className="m-wsg-florist-step">
      <button type="button" aria-label={`${label}减一`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Glyph name="minus" size={13} />
      </button>
      <b className="num">{value}</b>
      <button type="button" aria-label={`${label}加一`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Glyph name="plus" size={13} />
      </button>
    </span>
  );
}

export function Thumb() {
  const quote = floristQuote(floristDefault, floristBrief.groups);
  return (
    <div className="m-wsg-florist-thumb">
      <Bouquet recipe={floristDefault} />
      <div className="m-wsg-florist-slip">
        {quote.rows.slice(0, 3).map((row) => (
          <p key={row.id}>
            <span>{row.name}</span>
            <span className="num">{row.perGroup} 枝</span>
          </p>
        ))}
        <p className="m-wsg-florist-slip-sum">
          <span>每组</span>
          <b className="num">{yuan(quote.perGroup)}</b>
        </p>
      </div>
    </div>
  );
}

export function Panel() {
  const [recipe, setRecipe] = useState<FloristRecipe>(floristDefault);
  const [groups, setGroups] = useState<number>(floristBrief.groups);
  const quote = floristQuote(recipe, groups);
  const short = quote.shortage;
  const main = floristStems[recipe.main];
  const marginVars = { '--v': Math.max(0, Math.min(1, quote.margin)) } as CSSProperties;

  const countRow = (id: FloristStemId) => {
    const stem = floristStems[id];
    const value = id === recipe.main ? recipe.mainCount : stem.kind === 'main' ? 0 : recipe.extras[id as keyof FloristRecipe['extras']];
    const row = quote.rows.find((r) => r.id === id);
    return (
      <li key={id} data-on={value > 0 || undefined} data-short={row && row.short > 0 ? '' : undefined}>
        <Swatch id={id} />
        <span className="m-wsg-florist-name">
          {stem.name}
          <small className="num">
            {yuan(stem.price)} · 到货 {stem.stock}
          </small>
        </span>
        <Stepper
          label={stem.name}
          value={value}
          min={stem.kind === 'main' ? 1 : 0}
          max={stem.max}
          onChange={(next) => setRecipe((r) => floristSetCount(r, id, next))}
        />
      </li>
    );
  };

  return (
    <div className="m-wsg-florist">
      <div className="m-wsg-florist-recipe">
        <p className="m-wsg-florist-title">
          {floristBrief.title}
          <small>{floristBrief.source}</small>
        </p>
        <div className="m-wsg-florist-mains">
          {floristMains.map((id) => {
            const stem = floristStems[id];
            return (
              <button
                key={id}
                type="button"
                aria-pressed={recipe.main === id}
                onClick={() => setRecipe((r) => (r.main === id ? r : floristSwapMain(r, id)))}
              >
                <Swatch id={id} />
                <b>{stem.name}</b>
                <small className="num">{yuan(stem.price)} / 枝</small>
              </button>
            );
          })}
        </div>
        <ul className="m-wsg-florist-counts">
          {countRow(recipe.main)}
          {floristExtras.map((id) => countRow(id))}
        </ul>
      </div>

      <div className="m-wsg-florist-stage">
        <Bouquet recipe={recipe} animate />
        <div className="m-wsg-florist-groups">
          <span>婚礼桌数</span>
          <Stepper
            label="组数"
            value={groups}
            min={floristBrief.minGroups}
            max={floristBrief.maxGroups}
            onChange={setGroups}
          />
          <span className="num">每组 {quote.stems} 枝</span>
        </div>
      </div>

      <div className="m-wsg-florist-order" aria-live="polite">
        <ul className="m-wsg-florist-rows">
          {quote.rows.map((row) => (
            <li key={row.id} data-short={row.short > 0 ? '' : undefined}>
              <span>{row.name}</span>
              <span className="num">
                {row.perGroup} 枝 × {groups}
              </span>
              <span className="num">{row.short > 0 ? `缺 ${row.short} 枝` : yuan(row.subtotal)}</span>
            </li>
          ))}
          <li>
            <span>包装与手工</span>
            <span />
            <span className="num">{yuan(floristBrief.labor)}</span>
          </li>
        </ul>
        <div className="m-wsg-florist-total">
          <span>每组报价</span>
          <b className="num" key={quote.perGroup}>
            {yuan(quote.perGroup)}
          </b>
        </div>
        <dl className="m-wsg-florist-sums">
          <div>
            <dt>{groups} 组合计</dt>
            <dd className="num">{yuan(quote.total)}</dd>
          </div>
          <div>
            <dt>这一单毛利</dt>
            <dd className="num">{yuan(quote.profit)}</dd>
          </div>
        </dl>
        <div className="m-wsg-florist-margin" style={marginVars}>
          <span>毛利率</span>
          <i />
          <b className="num">{(quote.margin * 100).toFixed(1)}%</b>
        </div>
        <div className="m-wsg-florist-note" data-short={short ? '' : undefined}>
          <AgentMark size={22} />
          <div>
            <p>{floristNote(recipe, groups)}</p>
            {short && short.canPerGroup >= 1 && (
              <button
                type="button"
                className="m-ws-btn"
                onClick={() => setRecipe((r) => floristSetCount(r, short.id, short.canPerGroup))}
              >
                每组减到 {short.canPerGroup} 枝
              </button>
            )}
            {short && short.canPerGroup < 1 && short.id === recipe.main && (
              <button
                type="button"
                className="m-ws-btn"
                onClick={() => setRecipe((r) => floristSwapMain(r, main.id === 'peony' ? 'rose' : 'peony'))}
              >
                换成{main.id === 'peony' ? floristStems.rose.name : floristStems.peony.name}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
