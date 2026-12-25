'use client';
import { useState, type ReactNode } from 'react';
import {
  blockedFor,
  clock,
  cookPlan,
  dinnerAdvice,
  dinnerDefault,
  dinnerDiners,
  dinnerMeta,
  dinnerSlots,
  dishesOf,
  edibleCount,
  shoppingFor,
  type Dish,
  type Menu,
  type SlotId,
} from '../../../../../content/site/work-story/home-gallery-dinner';
import { AgentMark } from '../kit';
import './dinner.css';

// 画廊 · 家宴菜单。每道菜是一只 100×100 的俯视小盘，摆法由菜名算出来，换菜不会跳。

/** 由字符串得到一串固定的伪随机数 */
function dice(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function Food({ dish }: { dish: Dish }) {
  const next = dice(dish.id);
  const [a, b, c] = dish.colors;
  const tone = (i: number) => dish.colors[i % 3];
  const spot = (reach: number): [number, number] => {
    const ang = next() * Math.PI * 2;
    const r = Math.sqrt(next()) * reach;
    return [50 + Math.cos(ang) * r, 50 + Math.sin(ang) * r];
  };
  const bits: ReactNode[] = [];

  switch (dish.look) {
    case 'soup':
    case 'bowl': {
      bits.push(<circle key="l" cx="50" cy="50" r="33" fill={a} />);
      bits.push(<circle key="s" cx="43" cy="42" r="20" fill="#fff" opacity="0.16" />);
      for (let i = 0; i < 9; i++) {
        const [x, y] = spot(24);
        bits.push(
          <ellipse key={i} cx={x} cy={y} rx={4 + next() * 3.5} ry={3 + next() * 2.5} fill={i % 2 ? b : c} transform={`rotate(${next() * 180} ${x} ${y})`} />,
        );
      }
      break;
    }
    case 'rice': {
      bits.push(<circle key="l" cx="50" cy="50" r="33" fill={a} />);
      for (let i = 0; i < 26; i++) {
        const [x, y] = spot(28);
        bits.push(<ellipse key={`g${i}`} cx={x} cy={y} rx="2.6" ry="1.2" fill="#e6dfcf" transform={`rotate(${next() * 180} ${x} ${y})`} />);
      }
      for (let i = 0; i < 7; i++) {
        const [x, y] = spot(22);
        bits.push(<ellipse key={`t${i}`} cx={x} cy={y} rx="6" ry="2.6" fill={i % 2 ? b : c} transform={`rotate(${next() * 180} ${x} ${y})`} />);
      }
      break;
    }
    case 'noodle': {
      for (let i = 0; i < 9; i++) {
        const y = 30 + i * 5;
        const sway = 5 + next() * 6;
        bits.push(
          <path key={i} d={`M26 ${y}C38 ${y - sway} 46 ${y + sway} 58 ${y}S72 ${y - sway} 76 ${y + 2}`} stroke={i % 3 ? a : c} strokeWidth="3" strokeLinecap="round" fill="none" />,
        );
      }
      for (let i = 0; i < 8; i++) {
        const [x, y] = spot(20);
        bits.push(<circle key={`g${i}`} cx={x} cy={y} r="1.9" fill={b} />);
      }
      break;
    }
    case 'fish': {
      bits.push(<path key="t" d="M74 50L90 38L87 50L90 62Z" fill={a} />);
      bits.push(<ellipse key="f" cx="48" cy="50" rx="30" ry="13" fill={a} />);
      bits.push(<circle key="e" cx="24" cy="48" r="1.8" fill="#55524c" />);
      for (let i = 0; i < 7; i++) {
        const x = 32 + i * 6;
        bits.push(<path key={i} d={`M${x} ${44 + next() * 3}l${5 + next() * 4} ${6 + next() * 4}`} stroke={i % 2 ? b : c} strokeWidth="2.2" strokeLinecap="round" />);
      }
      break;
    }
    case 'slices': {
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 6; i++) {
          bits.push(<ellipse key={`${row}${i}`} cx={30 + i * 8 + row * 3} cy={42 + row * 15} rx="8" ry="5.4" fill={a} stroke={c} strokeWidth="0.8" transform={`rotate(-24 ${30 + i * 8} ${42 + row * 15})`} />);
        }
      }
      for (let i = 0; i < 7; i++) {
        const [x, y] = spot(22);
        bits.push(<circle key={`d${i}`} cx={x} cy={y} r={1.6 + next() * 1.6} fill={b} />);
      }
      break;
    }
    case 'rounds': {
      for (let i = 0; i < 7; i++) {
        const x = 50 + Math.cos((i / 7) * Math.PI * 2) * 18;
        const y = 50 + Math.sin((i / 7) * Math.PI * 2) * 18;
        bits.push(<circle key={i} cx={x} cy={y} r="10" fill={a} stroke={c} strokeWidth="1" />);
        bits.push(<circle key={`h${i}`} cx={x} cy={y} r="5.5" fill="none" stroke={b} strokeWidth="2.4" strokeDasharray="2.4 3.4" />);
      }
      bits.push(<circle key="m" cx="50" cy="50" r="9" fill={a} stroke={c} strokeWidth="1" />);
      break;
    }
    case 'cubes': {
      bits.push(<circle key="p" cx="50" cy="50" r="28" fill={a} opacity="0.5" />);
      for (let i = 0; i < 11; i++) {
        const [x, y] = spot(21);
        bits.push(<rect key={i} x={x - 5} y={y - 5} width="10" height="10" rx="2.4" fill={i % 4 === 3 ? c : b} stroke={a} strokeWidth="0.8" transform={`rotate(${next() * 90} ${x} ${y})`} />);
      }
      break;
    }
    case 'block': {
      bits.push(<rect key="b" x="28" y="34" width="44" height="32" rx="5" fill={a} stroke="#e2dccd" />);
      for (let i = 0; i < 6; i++) {
        bits.push(<path key={i} d={`M${33 + i * 6.5} ${40 + next() * 4}q4 6 ${-2 + next() * 6} ${12 + next() * 6}`} stroke={i % 2 ? c : b} strokeWidth="4" strokeLinecap="round" fill="none" />);
      }
      break;
    }
    case 'florets': {
      for (let i = 0; i < 9; i++) {
        const [x, y] = spot(22);
        for (let k = 0; k < 5; k++) {
          bits.push(<circle key={`${i}${k}`} cx={x + (next() - 0.5) * 9} cy={y + (next() - 0.5) * 9} r={3.4 + next() * 1.6} fill={k % 2 ? a : b} />);
        }
      }
      for (let i = 0; i < 6; i++) {
        const [x, y] = spot(24);
        bits.push(<circle key={`g${i}`} cx={x} cy={y} r="1.6" fill={c} />);
      }
      break;
    }
    case 'chunks': {
      for (let i = 0; i < 12; i++) {
        const [x, y] = spot(22);
        bits.push(<rect key={i} x={x - 6} y={y - 4} width="12" height="8" rx="3.6" fill={tone(i)} transform={`rotate(${next() * 180} ${x} ${y})`} />);
      }
      break;
    }
    default: {
      for (let i = 0; i < 20; i++) {
        const [x, y] = spot(23);
        bits.push(<ellipse key={i} cx={x} cy={y} rx={4 + next() * 4} ry={2.6 + next() * 2} fill={tone(i)} transform={`rotate(${next() * 180} ${x} ${y})`} />);
      }
    }
  }

  const deep = dish.look === 'soup' || dish.look === 'bowl' || dish.look === 'rice';
  return (
    <>
      {dish.look === 'fish' ? (
        <ellipse cx="50" cy="50" rx="46" ry="30" fill="#fbf8f1" stroke="#e2dccd" />
      ) : (
        <>
          <circle cx="50" cy="50" r="45" fill="#fbf8f1" stroke="#e2dccd" />
          <circle cx="50" cy="50" r={deep ? 37 : 34} fill="none" stroke="#ece6d8" strokeWidth={deep ? 4 : 1} />
        </>
      )}
      {bits}
    </>
  );
}

function Plate({ dish }: { dish: Dish }) {
  return (
    <svg viewBox="0 0 100 100" className="m-wsg-dinner-plate" aria-hidden="true">
      <Food dish={dish} />
    </svg>
  );
}

const THUMB: readonly (readonly [number, number, number])[] = [
  [-6, 6, 136],
  [126, -8, 150],
  [268, 14, 128],
  [10, 146, 144],
  [150, 150, 140],
  [284, 150, 126],
];

export function Thumb() {
  const picks = dishesOf(dinnerDefault).filter((_, i) => i !== 1 && i !== 6);
  return (
    <svg className="m-wsg-dinner-thumb" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill="#efe4d0" />
      <path d="M0 96h400M0 204h400" stroke="#e6d9c2" strokeWidth="1.5" />
      {THUMB.map(([x, y, size], i) => (
        <g key={picks[i].dish.id}>
          <ellipse cx={x + size / 2 + 3} cy={y + size / 2 + 6} rx={size * 0.46} ry={size * 0.44} fill="rgb(60 40 20 / 0.12)" />
          <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100">
            <Food dish={picks[i].dish} />
          </svg>
        </g>
      ))}
    </svg>
  );
}

export function Panel() {
  const [menu, setMenu] = useState<Menu>(dinnerDefault);
  const rows = dishesOf(menu);
  const shop = shoppingFor(menu);
  const plan = cookPlan(menu);
  const advice = dinnerAdvice(menu);
  const swap = (slot: SlotId, id: string) => setMenu((now) => ({ ...now, [slot]: id }));

  const from = Math.floor((plan.start - 4) / 30) * 30;
  const at = (t: number) => `${((t - from) / (plan.serve - from)) * 100}%`;
  const wide = (r: readonly [number, number]) => `${((r[1] - r[0]) / (plan.serve - from)) * 100}%`;
  const ticks: number[] = [];
  for (let t = from; t <= plan.serve; t += 30) ticks.push(t);

  return (
    <div className="m-wsg-dinner">
      <section className="m-wsg-dinner-table">
        <header>
          <h4>
            {dinnerMeta.title}
            <span className="num">
              {clock(dinnerMeta.serve)} {dinnerMeta.serveAt} · {dinnerMeta.people} 人
            </span>
          </h4>
          <ul aria-live="polite">
            {dinnerDiners.map((d) => {
              const count = edibleCount(menu, d.id);
              return (
                <li key={d.id} data-low={count < 5 || undefined}>
                  <b>{d.name}</b>
                  {d.rule}
                  <span className="num">能吃 {count} 道</span>
                </li>
              );
            })}
          </ul>
        </header>

        <ul className="m-wsg-dinner-dishes">
          {rows.map(({ slot, course, dish }) => {
            const blocked = blockedFor(dish);
            const others = dinnerSlots.find((s) => s.id === slot)?.dishes.filter((d) => d.id !== dish.id) ?? [];
            return (
              <li key={slot}>
                <div className="m-wsg-dinner-now" key={dish.id}>
                  <Plate dish={dish} />
                  <p>
                    <small>{course}</small>
                    <b>
                      {dish.name}
                      {dish.spicy && <i data-kind="spicy">辣</i>}
                      {dish.veg && <i data-kind="veg">素</i>}
                    </b>
                    {blocked.length > 0 && (
                      <em>{blocked.map((id) => dinnerDiners.find((d) => d.id === id)?.name).join('、')}吃不了</em>
                    )}
                  </p>
                </div>
                <div className="m-wsg-dinner-swap">
                  <span>{dinnerMeta.swap}</span>
                  {others.map((d) => (
                    <button key={d.id} type="button" onClick={() => swap(slot, d.id)} aria-label={`${dish.name}${dinnerMeta.swap}${d.name}`}>
                      {d.name}
                      {d.spicy && <i data-kind="spicy" />}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="m-wsg-dinner-side">
        <section>
          <h5>
            {dinnerMeta.shopping}
            <span className="num">
              {shop.delta !== 0 && (
                <em data-up={shop.delta > 0 || undefined}>
                  {shop.delta > 0 ? `多 ¥${shop.delta}` : `省 ¥${-shop.delta}`}
                </em>
              )}
              每人 ¥{shop.perHead}
              <b>¥{shop.total}</b>
            </span>
          </h5>
          <ul className="m-wsg-dinner-list num">
            {shop.lines.map((line) => (
              <li key={line.name} data-more={line.more || undefined}>
                <span>{line.name}</span>
                {line.more && <em>{dinnerMeta.more}</em>}
                <i>
                  {line.qty} {line.unit}
                </i>
              </li>
            ))}
          </ul>
          <p className="m-wsg-dinner-rest">
            <span>
              {dinnerMeta.have}：<s>{shop.have.join('、')}</s>
            </span>
            {shop.dropped.length > 0 && (
              <span>
                {dinnerMeta.dropped}：{shop.dropped.slice(0, 5).join('、')}
                {shop.dropped.length > 5 && ` 等 ${shop.dropped.length} 样`}
              </span>
            )}
          </p>
        </section>

        <section>
          <h5>
            {dinnerMeta.order}
            <span className="m-wsg-dinner-key" aria-hidden="true">
              {dinnerMeta.key.map((word, i) => (
                <i key={word} data-k={i}>
                  {word}
                </i>
              ))}
            </span>
            <span className="num">
              {clock(plan.start)} {dinnerMeta.prepStart}
            </span>
          </h5>
          <div className="m-wsg-dinner-clock">
            <div className="m-wsg-dinner-grid" aria-hidden="true">
              {ticks.map((t) => (
                <i key={t} style={{ left: at(t) }} />
              ))}
            </div>
            <ol>
              {plan.rows.map((row) => (
                <li key={row.slot}>
                  <span>{row.dish.name}</span>
                  <div>
                    <i className="m-wsg-dinner-prep" style={{ left: at(row.prep[0]), width: wide(row.prep) }} />
                    <i
                      className="m-wsg-dinner-cook"
                      data-tended={row.tended || undefined}
                      style={{ left: at(row.cook[0]), width: wide(row.cook) }}
                    >
                      {row.dish.verb}
                    </i>
                  </div>
                </li>
              ))}
            </ol>
            <p className="m-wsg-dinner-axis num" aria-hidden="true">
              {ticks.map((t) => (
                <span key={t} style={{ left: at(t) }}>
                  {clock(t)}
                </span>
              ))}
            </p>
          </div>
        </section>

        <div className="m-wsg-dinner-say">
          <AgentMark size={22} />
          <div>
            <p aria-live="polite">{advice.text}</p>
            {advice.swap && (
              <button
                type="button"
                className="m-ws-btn"
                onClick={() => advice.swap && swap(advice.swap.slot, advice.swap.to.id)}
              >
                {dinnerMeta.swap}
                {advice.swap.to.name}
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
