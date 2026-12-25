'use client';
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import {
  clock,
  meetupAdvice,
  meetupFriends,
  meetupLabels,
  meetupMap,
  meetupNodes,
  meetupRoads,
  meetupSpots,
  nearestSpot,
  planFor,
  recommendedSpot,
  span,
  type FriendId,
  type MeetPlan,
  type Point,
  type RoadKind,
  type SpotId,
} from '../../../../../content/site/work-story/home-gallery-meetup';
import { AgentMark } from '../kit';
import './meetup.css';

// 画廊 · 海边汇合图。地图是 800×520 的 SVG；集合点可以拖，松手落到最近的候选地点。

const TINT: Record<FriendId, string> = {
  ning: 'var(--rose)',
  man: 'var(--blue)',
  zhou: 'var(--sage)',
};
/** 三条路线走同一段路时错开一点，免得叠成一条 */
const SHIFT: Record<FriendId, readonly [number, number]> = {
  ning: [-2.4, -2.4],
  man: [0, 0],
  zhou: [2.4, 2.4],
};
const ROAD_CLASS: Record<RoadKind, string> = {
  rail: 'm-wsg-meetup-rail',
  main: 'm-wsg-meetup-main',
  street: 'm-wsg-meetup-street',
  coast: 'm-wsg-meetup-path',
};
const COAST =
  'M236 640C250 590 268 548 286 520C320 492 352 474 404 458C440 446 464 416 484 398C512 372 540 352 566 336C600 314 632 292 654 268C690 232 716 208 746 184C766 168 784 158 800 150C840 132 880 118 920 108';
const WAVES: readonly (readonly [number, number])[] = [
  [520, 470],
  [610, 420],
  [700, 350],
  [650, 480],
  [742, 430],
  [760, 290],
  [470, 492],
  [580, 500],
];
/** 地名写在标记的哪一侧 */
const LABEL: Record<SpotId, readonly [number, number, 'start' | 'end']> = {
  fish: [10, 24, 'start'],
  pier: [14, 20, 'start'],
  bridge: [16, 18, 'start'],
  reef: [16, 16, 'start'],
  light: [-12, -14, 'end'],
};

/** 出发点的名字写在哪一侧，避开自己要走的那条路 */
const FROM: Record<FriendId, readonly [number, number, 'start' | 'end']> = {
  ning: [-20, 4.5, 'end'],
  man: [-12, -22, 'start'],
  zhou: [-20, 4.5, 'end'],
};

const trace = (path: readonly string[]) =>
  path.map((key, i) => `${i ? 'L' : 'M'}${meetupNodes[key].x} ${meetupNodes[key].y}`).join('');

function MapArt({
  plan,
  pin,
  best,
  mini = false,
  onPick,
  children,
  dragging = false,
}: {
  plan: MeetPlan;
  pin: Point;
  best: SpotId;
  mini?: boolean;
  onPick?: (id: SpotId) => void;
  children?: ReactNode;
  dragging?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  return (
    <>
      <defs>
        <filter id={`${uid}h`} filterUnits="userSpaceOnUse" x="-120" y="-120" width="1040" height="760">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="1" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x="-120" y="-120" width="1040" height="760" className="m-wsg-meetup-land" />
      <g filter={`url(#${uid}h)`}>
        <path d="M70 120C120 96 190 108 214 150C232 186 176 214 122 206C76 198 40 150 70 120Z" className="m-wsg-meetup-green" />
        <path d="M408 168C448 150 498 164 502 196C504 224 452 236 420 222C392 210 384 180 408 168Z" className="m-wsg-meetup-green" />
        <path d="M236 330C268 318 300 334 296 360C292 384 246 386 230 366C220 352 222 336 236 330Z" className="m-wsg-meetup-green" />
        <path d={`${COAST}L920 640Z`} className="m-wsg-meetup-sea" />
        <path d={COAST} className="m-wsg-meetup-sand" />
        <path d={COAST} className="m-wsg-meetup-shore" />
        {WAVES.map(([x, y]) => (
          <path key={`${x}${y}`} d={`M${x} ${y}q7 -6 14 0t14 0`} className="m-wsg-meetup-wave" />
        ))}
        {meetupRoads.map(([u, v, kind]) => (
          <path key={`${u}${v}${kind}`} d={trace([u, v])} className={ROAD_CLASS[kind]} />
        ))}
      </g>
      {meetupFriends.map((f) => (
        <path
          key={`${f.id}-${plan.spot.id}`}
          d={trace(plan.legs[f.id].path)}
          transform={`translate(${SHIFT[f.id][0]} ${SHIFT[f.id][1]})`}
          stroke={TINT[f.id]}
          pathLength={1}
          className="m-wsg-meetup-route"
        />
      ))}

      {meetupSpots.map((s) => {
        const p = meetupNodes[s.id];
        const [dx, dy, anchor] = LABEL[s.id];
        const on = s.id === plan.spot.id;
        return (
          <g
            key={s.id}
            className="m-wsg-meetup-spot"
            data-on={on || undefined}
            onClick={onPick ? () => onPick(s.id) : undefined}
          >
            <circle cx={p.x} cy={p.y} r="17" fill="transparent" />
            <circle cx={p.x} cy={p.y} r="5.5" className="m-wsg-meetup-dot" />
            {!mini && (
              <text x={p.x + dx} y={p.y + dy} textAnchor={anchor}>
                {s.name}
                {s.id === best && (
                  <tspan dx="6" className="m-wsg-meetup-rec">
                    {meetupLabels.recommended}
                  </tspan>
                )}
              </text>
            )}
          </g>
        );
      })}

      {meetupFriends.map((f) => {
        const p = meetupNodes[f.origin];
        const [dx, dy, anchor] = FROM[f.id];
        return (
          <g key={f.id} className="m-wsg-meetup-from">
            <circle cx={p.x} cy={p.y} r="13" fill="#fff" stroke={TINT[f.id]} strokeWidth="2.2" />
            <text x={p.x} y={p.y + 4.2} textAnchor="middle" fill={TINT[f.id]}>
              {f.name.slice(-1)}
            </text>
            {!mini && (
              <text x={p.x + dx} y={p.y + dy} textAnchor={anchor} className="m-wsg-meetup-fromname">
                {f.from}
                <tspan className="m-wsg-meetup-when"> · {clock(f.depart)}</tspan>
              </text>
            )}
          </g>
        );
      })}

      {!mini && (
        <g className="m-wsg-meetup-scale">
          <path d="M40 484h45.5M40 480v8M85.5 480v8" />
          <text x="62.75" y="474" textAnchor="middle">
            1 公里
          </text>
        </g>
      )}

      <g
        className="m-wsg-meetup-pin"
        data-dragging={dragging || undefined}
        style={{ transform: `translate(${pin.x}px, ${pin.y}px)` }}
      >
        <ellipse cx="0" cy="2" rx="9" ry="3.2" fill="rgb(60 40 20 / 0.22)" />
        <path d="M0 0C-5 -11 -14 -17 -14 -28A14 14 0 0 1 14 -28C14 -17 5 -11 0 0Z" />
        <circle cx="0" cy="-28" r="5" fill="#fff" />
        {children}
      </g>
    </>
  );
}

export function Thumb() {
  const best = recommendedSpot();
  return (
    <svg className="m-wsg-meetup-thumb" viewBox="26 30 760 486" aria-hidden="true">
      <MapArt plan={planFor(best)} pin={meetupNodes[best]} best={best} mini />
    </svg>
  );
}

export function Panel() {
  const svg = useRef<SVGSVGElement>(null);
  const grab = useRef<SVGCircleElement>(null);
  const best = recommendedSpot();
  const [spot, setSpot] = useState<SpotId>(best);
  const [drag, setDrag] = useState<Point | null>(null);

  // 手指按在标记上时不让页面跟着滚（SVG 里的元素不认 touch-action，只能拦 touchstart）
  useEffect(() => {
    const el = grab.current;
    if (!el) return;
    const hold = (e: TouchEvent) => e.preventDefault();
    el.addEventListener('touchstart', hold, { passive: false });
    return () => el.removeEventListener('touchstart', hold);
  }, []);

  const shown = drag ? nearestSpot(drag.x, drag.y) : spot;
  const plan = planFor(shown);
  const advice = meetupAdvice(shown);
  const worst = Math.max(...meetupSpots.map((s) => planFor(s.id).wait));

  /** 指针位置换算成地图坐标（窗口被等比缩放、地图留边时也准） */
  const locate = (e: PointerEvent<SVGElement>): Point | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return {
      x: Math.min(meetupMap.width, Math.max(0, at.x)),
      y: Math.min(meetupMap.height, Math.max(0, at.y)),
    };
  };
  const drop = () => {
    if (drag) setSpot(nearestSpot(drag.x, drag.y));
    setDrag(null);
  };

  return (
    <div className="m-wsg-meetup">
      <div className="m-wsg-meetup-map" data-dragging={drag ? '' : undefined}>
        <svg ref={svg} viewBox={`0 0 ${meetupMap.width} ${meetupMap.height}`}>
          <title>{`海岸地图：在${plan.spot.name}碰头，${clock(plan.meet)} 到齐`}</title>
          <MapArt plan={plan} pin={drag ?? meetupNodes[spot]} best={best} onPick={setSpot} dragging={!!drag}>
            <circle
              ref={grab}
              cx="0"
              cy="-20"
              r="30"
              className="m-wsg-meetup-grab"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDrag(locate(e));
              }}
              onPointerMove={(e) => {
                if (drag) setDrag(locate(e));
              }}
              onPointerUp={drop}
              onPointerCancel={drop}
            />
          </MapArt>
        </svg>
      </div>

      <aside className="m-wsg-meetup-side">
        <header>
          <h4>
            {plan.spot.name}
            {plan.spot.id === best && <em>{meetupLabels.recommended}</em>}
          </h4>
          <p>{plan.spot.note}</p>
        </header>

        <ul className="m-wsg-meetup-people">
          {meetupFriends.map((f) => {
            const leg = plan.legs[f.id];
            return (
              <li key={f.id}>
                <i style={{ background: TINT[f.id] }} />
                <div>
                  <b>{f.name}</b>
                  <span>
                    {f.from}，{f.modeName}，{clock(f.depart)} 出发
                  </span>
                </div>
                <p className="num">
                  <b>{clock(leg.arrive)}</b>
                  <span>
                    {f.id === plan.first ? meetupLabels.first : f.id === plan.last ? meetupLabels.last : `${leg.minutes} 分钟`}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>

        <dl className="m-wsg-meetup-sum num" aria-live="polite">
          <div>
            <dt>{meetupLabels.meet}</dt>
            <dd>{clock(plan.meet)}</dd>
          </div>
          <div>
            <dt>{meetupLabels.wait}</dt>
            <dd>{span(plan.wait)}</dd>
          </div>
          <div>
            <dt>{meetupLabels.light}</dt>
            <dd>{span(plan.daylight)}</dd>
          </div>
        </dl>

        <div className="m-wsg-meetup-say">
          <AgentMark size={22} />
          <div>
            <p>{advice.text}</p>
            {advice.back && !drag && (
              <button type="button" className="m-ws-btn" onClick={() => setSpot(advice.back ?? best)}>
                {meetupLabels.back(planFor(advice.back).spot.name)}
              </button>
            )}
          </div>
        </div>

        <fieldset className="m-wsg-meetup-picks">
          <legend>集合点</legend>
          {meetupSpots.map((s) => {
            const wait = planFor(s.id).wait;
            return (
              <label key={s.id} data-on={s.id === shown || undefined}>
                <input
                  type="radio"
                  name="m-wsg-meetup-spot"
                  checked={s.id === shown}
                  onChange={() => setSpot(s.id)}
                />
                <span>{s.name}</span>
                <i>
                  <b style={{ width: `${(wait / worst) * 100}%` }} />
                </i>
                <small className="num">等 {wait} 分</small>
              </label>
            );
          })}
        </fieldset>
      </aside>
    </div>
  );
}
