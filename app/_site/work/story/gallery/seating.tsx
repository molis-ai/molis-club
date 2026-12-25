'use client';
import { useState, type CSSProperties } from 'react';
import {
  SEATS_PER_TABLE,
  seatBrief,
  seatGroups,
  seatGuest,
  seatInitial,
  seatNote,
  seatReport,
  seatSwap,
  type SeatTableReport,
} from '../../../../../content/site/work-story/home-gallery-seating';
import { AgentMark, Glyph } from '../kit';
import './seating.css';

// 画廊 · 晚宴排座台。拿起一位客人，再点一个座位就换过去：同组的弧、认识的线、挨着的冲突和落单都跟着重画。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const STEP = 360 / SEATS_PER_TABLE;
const angle = (seat: number) => -90 + seat * STEP;
const polar = (deg: number, r: number, c = 260) => {
  const a = (deg * Math.PI) / 180;
  return [c + Math.cos(a) * r, c + Math.sin(a) * r] as const;
};
const arc = (from: number, to: number, r: number, c = 260) => {
  const [x1, y1] = polar(from, r, c);
  const [x2, y2] = polar(to, r, c);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};

/** 一桌里同组连坐的几段：[起始座位, 连坐人数, 组] */
function runsOf(guests: readonly string[]) {
  const n = guests.length;
  const group = (i: number) => seatGuest(guests[(i + n) % n]).group;
  if (guests.every((id) => seatGuest(id).group === group(0))) return [[0, n, group(0)] as const];
  let start = 0;
  while (group(start) === group(start - 1)) start++;
  const runs: (readonly [number, number, ReturnType<typeof group>])[] = [];
  let i = start;
  while (i < start + n) {
    let len = 1;
    while (len < n && group(i + len) === group(i)) len++;
    runs.push([i % n, len, group(i)] as const);
    i += len;
  }
  return runs;
}

/** 桌面上的图形层：同组的弧、认识的线、挨着的冲突。坐标系 520×520，圆心 260 */
function TableArt({ report, detail }: { report: SeatTableReport; detail: boolean }) {
  const runs = runsOf(report.guests);
  return (
    <>
      <circle cx="260" cy="268" r="132" fill="rgb(60 40 20 / 0.08)" />
      <circle cx="260" cy="260" r="132" fill="#fffdf9" stroke="#eae3d6" strokeWidth="1.5" />
      <circle cx="260" cy="260" r="108" fill="none" stroke="#f1ebdf" strokeWidth="1" />
      {runs.map(([start, len, group]) =>
        len === SEATS_PER_TABLE ? (
          <circle
            key={`${group}-all`}
            className="m-wsg-seating-run"
            cx="260"
            cy="260"
            r="152"
            fill="none"
            stroke={seatGroups[group].tone}
            strokeWidth={detail ? 7 : 12}
            opacity="0.5"
          />
        ) : (
          <path
            key={`${group}-${start}-${len}`}
            className="m-wsg-seating-run"
            d={arc(angle(start) - 13, angle(start + len - 1) + 13, 152)}
            fill="none"
            stroke={seatGroups[group].tone}
            strokeWidth={detail ? 7 : 12}
            strokeLinecap="round"
            opacity="0.5"
          />
        ),
      )}
      {detail &&
        report.links.map(([a, b]) => {
          const [x1, y1] = polar(angle(a), 150);
          const [x2, y2] = polar(angle(b), 150);
          const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
          return (
            <path
              key={`l${a}-${b}`}
              className="m-wsg-seating-link"
              d={`M${x1.toFixed(1)} ${y1.toFixed(1)}Q${(260 + (mx - 260) * 0.35).toFixed(1)} ${(260 + (my - 260) * 0.35).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
              fill="none"
              stroke="var(--sage)"
              strokeWidth="1.6"
              strokeDasharray="1 5"
              strokeLinecap="round"
            />
          );
        })}
      {report.conflicts.map(([a, b]) => {
        const from = b - a === 1 ? angle(a) : angle(b);
        return (
          <path
            key={`c${a}-${b}`}
            className="m-wsg-seating-clash"
            d={arc(from + 9, from + STEP - 9, detail ? 236 : 200)}
            fill="none"
            stroke="var(--rose)"
            strokeWidth={detail ? 3 : 14}
            strokeLinecap="round"
          />
        );
      })}
    </>
  );
}

function MiniSeats({ guests, held }: { guests: readonly string[]; held: string | null }) {
  return (
    <>
      {guests.map((id, seat) => {
        const [x, y] = polar(angle(seat), 198);
        return (
          <circle
            key={seat}
            cx={x}
            cy={y}
            r={id === held ? 38 : 32}
            fill={seatGroups[seatGuest(id).group].tone}
            stroke={id === held ? 'var(--ink)' : '#fff'}
            strokeWidth={id === held ? 10 : 6}
          />
        );
      })}
    </>
  );
}

export function Thumb() {
  const report = seatReport(seatInitial);
  const table = report.tables[2];
  return (
    <div className="m-wsg-seating-thumb">
      <svg viewBox="0 0 520 520" className="m-wsg-seating-thumb-far" aria-hidden="true">
        <TableArt report={report.tables[0]} detail={false} />
        <MiniSeats guests={report.tables[0].guests} held={null} />
      </svg>
      <svg viewBox="0 0 520 520" className="m-wsg-seating-thumb-far" data-b aria-hidden="true">
        <TableArt report={report.tables[5]} detail={false} />
        <MiniSeats guests={report.tables[5].guests} held={null} />
      </svg>
      <div className="m-wsg-seating-thumb-main">
        <svg viewBox="0 0 520 520" aria-hidden="true">
          <TableArt report={table} detail />
          <text x="260" y="268" textAnchor="middle" fontSize="30" fill="var(--ink-2)">
            3 桌
          </text>
        </svg>
        {table.guests.map((id, seat) => {
          const guest = seatGuest(id);
          const [x, y] = polar(angle(seat), 198);
          const vars: Vars = { left: `${(x / 520) * 100}%`, top: `${(y / 520) * 100}%`, '--tone': seatGroups[guest.group].tone };
          return (
            <span key={id} className="m-wsg-seating-thumb-seat" style={vars}>
              <i>{guest.name.slice(0, 1)}</i>
            </span>
          );
        })}
      </div>
      <p className="m-wsg-seating-thumb-tag">
        <i />
        梁宽 · 贺南 最好别挨着
      </p>
    </div>
  );
}

export function Panel() {
  const [seats, setSeats] = useState<readonly string[]>(seatInitial);
  const [focus, setFocus] = useState(2);
  const [held, setHeld] = useState<string | null>(null);
  const report = seatReport(seats);
  const table = report.tables[focus];
  const changed = seats.some((id, i) => id !== seatInitial[i]);
  const heldGuest = held ? seatGuest(held) : null;

  const pick = (id: string) => {
    if (!held) return setHeld(id);
    if (held !== id) setSeats((s) => seatSwap(s, s.indexOf(held), s.indexOf(id)));
    setHeld(null);
  };
  /** AI 备好的那一步：把贺南换到同桌不挨着梁宽的位置 */
  const apart = () => {
    setSeats((s) => {
      const t = Math.floor(s.indexOf('e5') / SEATS_PER_TABLE);
      const mine = s.indexOf('e5') % SEATS_PER_TABLE;
      const other = s.indexOf('e4') % SEATS_PER_TABLE;
      const far = (other + SEATS_PER_TABLE / 2) % SEATS_PER_TABLE;
      const target = far === mine ? (far + 1) % SEATS_PER_TABLE : far;
      return seatSwap(s, t * SEATS_PER_TABLE + mine, t * SEATS_PER_TABLE + target);
    });
    setHeld(null);
  };
  const sameTableClash =
    report.conflicts > 0 &&
    Math.floor(seats.indexOf('e4') / SEATS_PER_TABLE) === Math.floor(seats.indexOf('e5') / SEATS_PER_TABLE);

  return (
    <div className="m-wsg-seating">
      <div className="m-wsg-seating-map">
        <p className="m-wsg-seating-title">
          {seatBrief.title}
          <small className="num">{seatBrief.receipts} 份回执</small>
        </p>
        <div className="m-wsg-seating-minis">
          {report.tables.map((t) => (
            <button
              key={t.table}
              type="button"
              aria-pressed={t.table === focus}
              aria-label={`${t.table + 1} 桌`}
              onClick={() => setFocus(t.table)}
            >
              <svg viewBox="0 0 520 520" aria-hidden="true">
                <TableArt report={t} detail={false} />
                <MiniSeats guests={t.guests} held={held} />
                <text x="260" y="286" textAnchor="middle" fontSize="76" fill="var(--ink-2)">
                  {t.table + 1}
                </text>
              </svg>
              {(t.conflicts.length > 0 || t.lonely.length > 0) && (
                <i data-kind={t.conflicts.length > 0 ? 'clash' : 'lonely'} />
              )}
            </button>
          ))}
        </div>
        <ul className="m-wsg-seating-legend">
          {(Object.keys(seatGroups) as (keyof typeof seatGroups)[]).map((id) => (
            <li key={id}>
              <i style={{ background: seatGroups[id].tone }} />
              {seatGroups[id].name}
            </li>
          ))}
        </ul>
      </div>

      <div className="m-wsg-seating-focus">
        <div className="m-wsg-seating-ring">
          <svg viewBox="0 0 520 520" aria-hidden="true">
            <TableArt report={table} detail />
            <text x="260" y="256" textAnchor="middle" fontSize="26" fill="var(--ink)" className="m-wsg-seating-halo">
              {focus + 1} 桌
            </text>
            <text x="260" y="282" textAnchor="middle" fontSize="13" fill="var(--mute)" className="m-wsg-seating-halo">
              {[...new Set(table.guests.map((id) => seatGuest(id).group))]
                .map((group) => seatGroups[group].name)
                .join(' · ')}
            </text>
          </svg>
          {table.guests.map((id, seat) => {
            const guest = seatGuest(id);
            const [x, y] = polar(angle(seat), 198);
            const vars: Vars = {
              left: `${(x / 520) * 100}%`,
              top: `${(y / 520) * 100}%`,
              '--tone': seatGroups[guest.group].tone,
            };
            const lonely = table.lonely.includes(id);
            const clash = table.conflicts.some(([a, b]) => a === seat || b === seat);
            return (
              <button
                key={id}
                type="button"
                className="m-wsg-seating-seat"
                style={vars}
                aria-pressed={held === id}
                data-lonely={lonely || undefined}
                data-clash={clash || undefined}
                aria-label={`${guest.name}，${seatGroups[guest.group].name}${guest.diet ? `，${guest.diet}` : ''}${lonely ? '，这桌没有认识的人' : ''}`}
                onClick={() => pick(id)}
              >
                <i>{guest.name.slice(0, 1)}</i>
                <b>{guest.name}</b>
                {guest.diet && <small>{guest.diet}</small>}
                {lonely && <small data-lonely>没有熟人</small>}
              </button>
            );
          })}
        </div>
        <p className="m-wsg-seating-held" data-on={heldGuest ? '' : undefined} aria-live="polite">
          {heldGuest && (
            <>
              <i style={{ background: seatGroups[heldGuest.group].tone }} />
              拿起了{heldGuest.name}
              <button type="button" aria-label="放回去" onClick={() => setHeld(null)}>
                <Glyph name="x" size={13} />
              </button>
            </>
          )}
        </p>
      </div>

      <div className="m-wsg-seating-side" aria-live="polite">
        <dl className="m-wsg-seating-stats">
          <div data-bad={report.conflicts > 0 || undefined}>
            <dt>挨着的冲突</dt>
            <dd className="num">{report.conflicts}</dd>
          </div>
          <div data-bad={report.lonely.length > 0 || undefined}>
            <dt>落单</dt>
            <dd className="num">{report.lonely.length}</dd>
          </div>
          <div>
            <dt>认识的线</dt>
            <dd className="num">{report.tables.reduce((sum, t) => sum + t.links.length, 0)}</dd>
          </div>
        </dl>
        <div className="m-wsg-seating-kitchen">
          <p>给后厨</p>
          <ul>
            {report.tables.map((t) => (
              <li key={t.table} data-on={t.table === focus || undefined}>
                <span className="num">{t.table + 1} 桌</span>
                <span key={t.diet.map((d) => d.label + d.count).join()}>
                  {t.diet.length > 0 ? t.diet.map((d) => `${d.label} ${d.count}`).join('，') : '没有忌口'}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="m-wsg-seating-note" data-bad={report.conflicts > 0 || report.lonely.length > 0 || undefined}>
          <AgentMark size={22} />
          <div>
            <p>{seatNote(seats)}</p>
            <div className="m-wsg-seating-acts">
              {sameTableClash && (
                <button type="button" className="m-ws-btn" onClick={apart}>
                  同桌隔开坐
                </button>
              )}
              {changed && (
                <button
                  type="button"
                  className="m-ws-btn"
                  data-ghost=""
                  onClick={() => {
                    setSeats(seatInitial);
                    setHeld(null);
                  }}
                >
                  回到最初的排法
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

