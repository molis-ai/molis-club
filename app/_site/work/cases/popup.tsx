'use client';

import { Pin, Undo2 } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  AISLE,
  ROOM,
  SNAP,
  addMatter,
  assistantOf,
  bom,
  cableOf,
  cableRun,
  castVote,
  commit,
  finishArea,
  finishMatter,
  islandIds,
  islandInfo,
  materialIds,
  materials,
  metres,
  moveIsland,
  narrowAisles,
  placedOf,
  popupMeta,
  popupPeople,
  popupProject,
  popupStart,
  popupTalk,
  popupVote,
  popupWorld,
  rearrange,
  rectOf,
  routeOf,
  setMaterial,
  settle,
  tally,
  togglePin,
  turnOf,
  whos,
  yuan,
  type Choice,
  type IslandId,
  type MaterialId,
  type Placed,
  type PlanState,
  type Point,
  type TalkLine,
  type Who,
} from '../../../../content/site/work-cases/popup';
import { AgentMark, Avatar, Glyph, Workbench, type WorkbenchTab } from '../story/kit';
import { useReducedMotion } from '../story/motion';
import { CaseAct } from './frame';
import {
  Defs,
  IslandArt,
  Room,
  Sockets,
  U,
  VIEW,
  arrowsOf,
  badgeAt,
  cableArt,
  cleanId,
  labelAt,
  roundPath,
  tileOf,
} from './popup-plan';
import { SheetPanel } from './popup-sheet';
import './popup.css';

// 第二幕「协作」：三个人各带自己的助理，在同一张快闪展平面上编排。
// 平面是这个项目自己做的插件：展位能拖、能定下、能换材质；动线、通道和物料清单跟着图走。
// 会算数的部分都在 content/site/work-cases/popup.ts，这里只管画和接住操作。

/** 换了视角以后怎么称呼一个人：自己是「你」，那位策展的「我」在别人眼里按分工叫 */
const called = (who: Who, view: Who) => (who === view ? '你' : who === 'me' ? '策展人' : popupPeople[who].name);
const px = (value: number) => ((value - VIEW.x) / VIEW.w) * 100 + '%';
const py = (value: number) => ((value - VIEW.y) / VIEW.h) * 100 + '%';

/** 这张图的状态和所有能做的动作：平面和布展图两页共用一份 */
function useDesk() {
  const [plan, setPlan] = useState<PlanState>(popupStart);
  const [view, setView] = useState<Who>('me');
  const [picked, setPicked] = useState<IslandId | null>(null);
  const [said, setSaid] = useState<{ text: string; n: number } | null>(null);
  const [actor, setActor] = useState<{ who: Who; at: IslandId | null } | null>(null);
  const [stay, setStay] = useState<readonly IslandId[]>([]);
  const [spot, setSpot] = useState(0);
  const reduced = useReducedMotion();
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };
  const say = (text: string) => setSaid((old) => ({ text, n: (old?.n ?? 0) + 1 }));

  /** 让一个人的助理重排：结果一处一处落到图上，定下的原地不动 */
  const arrange = (who: Who, from: PlanState = plan) => {
    const result = rearrange(from);
    const tell = () => {
      say(`${assistantOf(who)}：${result.line}`);
      setStay(result.kept);
      later(() => setStay([]), 1700);
    };
    if (!result.moved.length || reduced) {
      setPlan((prev) => {
        const next = result.moved.reduce((state, id) => settle(state, id, placedOf(result.state, id)), prev);
        return result.moved.length ? commit(next) : next;
      });
      tell();
      return;
    }
    setActor({ who, at: null });
    result.moved.forEach((id, i) =>
      later(
        () => {
          setActor({ who, at: id });
          setPlan((prev) => settle(prev, id, placedOf(result.state, id)));
        },
        420 + i * 560,
      ),
    );
    later(
      () => {
        setActor(null);
        setPlan(commit);
        tell();
      },
      420 + result.moved.length * 560 + 620,
    );
  };

  const reset = (quiet = false) => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setPlan(popupStart);
    setActor(null);
    setStay([]);
    setPicked(null);
    if (quiet) setSaid(null);
    else say('回到了这张图最初的样子');
  };

  return {
    plan,
    view,
    picked,
    said,
    actor,
    stay,
    spot,
    reduced,
    busy: actor !== null,
    setView,
    say,
    later,
    arrange,
    reset,
    pick: setPicked,
    highlightVote: () => setSpot((n) => n + 1),
    drag: (id: IslandId, x: number, y: number) => setPlan((prev) => moveIsland(prev, id, x, y)),
    drop: (id: IslandId, from: Point) =>
      setPlan((prev) => {
        const now = placedOf(prev, id);
        return now.x === from.x && now.y === from.y ? prev : commit(prev);
      }),
    nudge: (id: IslandId, dx: number, dy: number) => {
      const now = placedOf(plan, id);
      const next = moveIsland(plan, id, now.x + dx, now.y + dy);
      if (next === plan) say(`${islandInfo[id].name}往这边挪不动了：前面有东西，或者到墙边了`);
      else setPlan(commit(next));
    },
    pin: (id: IslandId) => {
      const now = placedOf(plan, id);
      const name = islandInfo[id].name;
      setPlan(togglePin(plan, id, view));
      say(now.pinnedBy ? `${name}松开了，重排时可以动它` : `${name}定下了：别人和助理重排时不会动它`);
    },
    paint: (id: IslandId, material: MaterialId) => {
      const next = setMaterial(plan, id, material);
      if (next === plan) return;
      setPlan(next);
      say(`${islandInfo[id].name}换成${materials[material].name}，物料合计 ${yuan(bom(next).total)}`);
    },
    vote: (choice: Choice) => {
      const next = castVote(plan, view, choice);
      if (next === plan) return;
      setPlan(next);
      const result = tally(next.votes);
      say(
        result.passed
          ? `表决通过：隔板拆掉，动线从 ${metres(routeOf(plan).length)} 短到 ${metres(routeOf(next).length)}`
          : result.line,
      );
    },
    ask: (line: TalkLine) => {
      if (!line.matter) return;
      const title = line.matter.title;
      setPlan((prev) => addMatter(prev, line));
      say(`「${title}」成了一件事，交给${assistantOf(line.who)}`);
      const finish = () => {
        setPlan((prev) => finishMatter(prev, 'm-' + line.id));
        say(`${assistantOf(line.who)}把「${title}」交回来了`);
      };
      if (reduced) finish();
      else later(finish, 2600);
    },
  };
}
type Desk = ReturnType<typeof useDesk>;

function PlanPanel({ desk }: { desk: Desk }) {
  const uid = cleanId(useId());
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const grab = useRef<{ id: IslandId; dx: number; dy: number; x: number; y: number } | null>(null);
  const swipe = useRef<{ id: MaterialId; x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const [dragging, setDragging] = useState<IslandId | null>(null);
  const [nope, setNope] = useState<IslandId | null>(null);
  const [ghost, setGhost] = useState<{ id: MaterialId; x: number; y: number } | null>(null);
  const { plan, view, picked, actor, busy } = desk;

  const route = useMemo(() => routeOf(plan), [plan]);
  const narrow = useMemo(() => narrowAisles(plan), [plan]);
  const list = useMemo(() => bom(plan), [plan]);
  const shorter = useMemo(
    () => (plan.partition ? +(route.length - routeOf({ ...plan, partition: false }).length).toFixed(1) : 0),
    [plan, route],
  );
  const votes = tally(plan.votes);
  const wired = plan.islands.filter((p) => islandInfo[p.id].power);
  const lit = plan.islands.filter((p) => islandInfo[p.id].lights > 0);
  const chosen = picked ? placedOf(plan, picked) : null;
  const turn = turnOf(plan, view);

  /** 指针位置换算成图上的米数（窗口被等比缩放时也准） */
  const locate = (event: { clientX: number; clientY: number }): Point | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: at.x / U, y: at.y / U };
  };
  const refuse = (p: Placed) => {
    setNope(p.id);
    window.setTimeout(() => setNope(null), 380);
    const who = p.pinnedBy!;
    desk.say(
      who === view
        ? `${islandInfo[p.id].name}是你定下的，先松开图钉再挪`
        : `${islandInfo[p.id].name}是${called(who, view)}定下的，只有${called(who, view)}能松开`,
    );
  };
  const down = (event: PointerEvent<HTMLButtonElement>, p: Placed) => {
    if (event.button !== 0) return;
    desk.pick(p.id);
    if (busy) return;
    if (p.pinnedBy) return refuse(p);
    const at = locate(event);
    if (!at) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { id: p.id, dx: at.x - p.x, dy: at.y - p.y, x: p.x, y: p.y };
    setDragging(p.id);
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const held = grab.current;
    const at = held && locate(event);
    if (held && at) desk.drag(held.id, at.x - held.dx, at.y - held.dy);
  };
  const up = () => {
    const held = grab.current;
    if (!held) return;
    grab.current = null;
    setDragging(null);
    desk.drop(held.id, held);
  };
  const key = (event: KeyboardEvent<HTMLButtonElement>, p: Placed) => {
    const step = (
      { ArrowLeft: [-SNAP, 0], ArrowRight: [SNAP, 0], ArrowUp: [0, -SNAP], ArrowDown: [0, SNAP] } as Record<
        string,
        [number, number]
      >
    )[event.key];
    if (step) {
      event.preventDefault();
      desk.pick(p.id);
      if (busy) return;
      if (p.pinnedBy) refuse(p);
      else desk.nudge(p.id, step[0], step[1]);
    }
  };
  const pin = (p: Placed) => {
    if (p.pinnedBy && p.pinnedBy !== view) return refuse(p);
    desk.pin(p.id);
  };

  // 样张：点一下给选中的展位换材质，或者直接拖到一处展位上
  const swatchDown = (event: PointerEvent<HTMLButtonElement>, id: MaterialId) => {
    skipClick.current = false;
    swipe.current = { id, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const swatchMove = (event: PointerEvent<HTMLButtonElement>) => {
    const held = swipe.current;
    const box = root.current;
    if (!held || !box) return;
    if (!held.moved && Math.hypot(event.clientX - held.x, event.clientY - held.y) < 6) return;
    held.moved = true;
    const rect = box.getBoundingClientRect();
    const scale = rect.width / box.offsetWidth || 1;
    setGhost({ id: held.id, x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale });
  };
  const swatchUp = (event: PointerEvent<HTMLButtonElement>) => {
    const held = swipe.current;
    swipe.current = null;
    setGhost(null);
    if (!held?.moved) return;
    skipClick.current = true;
    const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-island]');
    const id = hit && root.current?.contains(hit) ? (hit.getAttribute('data-island') as IslandId) : null;
    if (id) {
      desk.pick(id);
      desk.paint(id, held.id);
    }
  };
  const swatchClick = (id: MaterialId) => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    if (picked) desk.paint(picked, id);
    else desk.say('先在图上选中一处展位，再点样张；也可以把样张直接拖到展位上');
  };

  const nextVoter = whos.find((who) => !plan.votes[who]);
  const label = (p: Placed) => {
    const info = islandInfo[p.id];
    if (view === 'lin') return `${info.name} · ${materials[p.material].name}`;
    if (view === 'zhou') return `${info.name} ${info.w.toFixed(1)}×${info.h.toFixed(1)}`;
    return info.name;
  };

  return (
    <div className="wcp" ref={root} data-view={view}>
      <aside className="wcp-left">
        <section>
          <h4>
            材质样张 <small>¥ / m²</small>
          </h4>
          <div className="wcp-swatches">
            {materialIds.map((id) => (
              <button
                key={id}
                type="button"
                className="wcp-swatch"
                aria-pressed={chosen?.material === id}
                aria-label={`${materials[id].name}，每平方米 ${materials[id].price} 元`}
                onPointerDown={(event) => swatchDown(event, id)}
                onPointerMove={swatchMove}
                onPointerUp={swatchUp}
                onPointerCancel={swatchUp}
                onClick={() => swatchClick(id)}
              >
                <i style={{ backgroundColor: materials[id].tone, backgroundImage: `url(${tileOf(id)})` }} />
                <span>{materials[id].name}</span>
                <span className="num" style={{ marginTop: -4, color: 'var(--p-mute)' }}>
                  {materials[id].price}
                </span>
              </button>
            ))}
          </div>
          <p className="wcp-pick" aria-live="polite">
            {chosen ? (
              <>
                <b>
                  {islandInfo[chosen.id].no} {islandInfo[chosen.id].name}
                </b>
                ：{materials[chosen.material].name}，饰面 <span className="num">{finishArea(chosen.id)} m²</span>
              </>
            ) : (
              '选中一处展位再点样张，或把样张拖到展位上。'
            )}
          </p>
        </section>
        <section style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <h4>
            展位 <small>编号就是展线顺序</small>
          </h4>
          <ol className="wcp-list">
            {islandIds.map((id) => {
              const p = placedOf(plan, id);
              const info = islandInfo[id];
              return (
                <li key={id} data-on={picked === id || undefined}>
                  <button
                    type="button"
                    className="wcp-list-name"
                    aria-pressed={picked === id}
                    onClick={() => desk.pick(picked === id ? null : id)}
                  >
                    <i className="num">{info.no}</i>
                    <span>{info.name}</span>
                  </button>
                  <button
                    type="button"
                    className="wcp-pin"
                    aria-pressed={Boolean(p.pinnedBy)}
                    aria-label={
                      p.pinnedBy
                        ? `${info.name}：${called(p.pinnedBy, view)}定下的${p.pinnedBy === view ? '，点一下松开' : ''}`
                        : `定下${info.name}`
                    }
                    title={p.pinnedBy ? `${called(p.pinnedBy, view)}定下的` : '定下'}
                    onClick={() => pin(p)}
                  >
                    {p.pinnedBy && <Avatar id={p.pinnedBy} size={18} />}
                    <Pin size={p.pinnedBy ? 11 : 14} strokeWidth={1.7} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </aside>

      <div className="wcp-center">
        <header className="wcp-bar">
          <b>平面</b>
          <span className="num">
            {popupProject.venue} · {popupProject.size} · {popupProject.scale}
          </span>
          <span className="wcp-layer">
            <Avatar id={view} size={20} />
            {popupPeople[view].layer}
          </span>
          <button type="button" className="wcp-tool" data-main="" disabled={busy} onClick={() => desk.arrange(view)}>
            <Glyph name="wand" size={14} />
            让助理重排
          </button>
          <button
            type="button"
            className="wcp-tool"
            disabled={plan === popupStart && !busy}
            onClick={() => desk.reset()}
          >
            <Undo2 size={14} strokeWidth={1.7} aria-hidden="true" />
            还原
          </button>
        </header>

        <div className="wcp-board-wrap">
          <div className="wcp-board">
            <svg
              ref={svg}
              className="wcp-plan"
              data-view={view}
              viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
              aria-hidden="true"
            >
              <Defs uid={uid} />
              <Room uid={uid} partition={plan.partition} />

              <g className="wcp-l" data-l="light">
                {/* 看灯光时把场地压暗一点，光池才读得出来 */}
                <rect width={ROOM.w * U} height={ROOM.h * U} fill="rgb(38 46 66 / 0.13)" />
                {lit.map((p) => {
                  const r = rectOf(p);
                  return (
                    <ellipse
                      key={p.id}
                      cx={(r.x + r.w / 2) * U}
                      cy={(r.y + r.h / 2) * U}
                      rx={(r.w / 2) * U + 34}
                      ry={(r.h / 2) * U + 34}
                      fill={`url(#${uid}-pool)`}
                    />
                  );
                })}
              </g>

              <g className="wcp-l" data-l="route">
                <path className="wcp-route-halo" d={roundPath(route.points)} />
                <path className="wcp-route" d={roundPath(route.points)} />
                {arrowsOf(route.points).map((arrow, i) => (
                  <path
                    key={i}
                    className="wcp-route-arrow"
                    d="M-5 -3.4L3.5 0L-5 3.4Z"
                    transform={`translate(${arrow.x} ${arrow.y}) rotate(${arrow.turn})`}
                  />
                ))}
              </g>

              {narrow.map((item) => (
                <g key={item.a + item.b} className="wcp-narrow">
                  <rect
                    x={item.strip.x * U}
                    y={item.strip.y * U}
                    width={item.strip.w * U}
                    height={item.strip.h * U}
                    fill={`url(#${uid}-warn)`}
                  />
                  <text
                    className="wcp-halo num"
                    x={(item.strip.x + item.strip.w / 2) * U}
                    y={(item.strip.y + item.strip.h / 2) * U + 3.5}
                  >
                    {item.gap.toFixed(1)} m
                  </text>
                </g>
              ))}

              <g className="wcp-l" data-l="power">
                {wired.map((p) => {
                  const cable = cableRun(plan, p.id);
                  const art = cableArt(cable.points);
                  return (
                    <g key={p.id}>
                      <path className="wcp-cable" d={art.d} />
                      <text className="wcp-cable-len wcp-halo num" x={art.label.x} y={art.label.y}>
                        {cable.length} m
                      </text>
                    </g>
                  );
                })}
              </g>

              {plan.islands.map((p) => {
                const info = islandInfo[p.id];
                const [bx, by] = badgeAt[p.id];
                const at = labelAt(p);
                return (
                  <g
                    key={p.id}
                    className="wcp-island"
                    data-drag={dragging === p.id || undefined}
                    data-nope={nope === p.id || undefined}
                    style={{ transform: `translate(${p.x * U}px, ${p.y * U}px)` }}
                  >
                    <g className="wcp-island-body">
                      <IslandArt id={p.id} fill={`url(#${uid}-${p.material})`} dark={p.material === 'steel'} />
                      <circle cx={bx} cy={by} r="7.5" fill="#fff" stroke="#23272e" strokeWidth="0.8" />
                      <text className="wcp-no num" x={bx} y={by + 3.4}>
                        {info.no}
                      </text>
                    </g>
                    <text className="wcp-name wcp-halo" x={at.x} y={at.y} textAnchor={at.anchor}>
                      {label(p)}
                    </text>
                  </g>
                );
              })}

              <g className="wcp-l" data-l="light">
                {lit.flatMap((p) => {
                  const r = rectOf(p);
                  const n = islandInfo[p.id].lights;
                  const wide = r.w >= r.h;
                  return Array.from({ length: n }, (_, i) => (
                    <circle
                      key={p.id + i}
                      className="wcp-spot"
                      r="2.6"
                      cx={(wide ? r.x + (r.w * (i + 0.5)) / n : r.x + r.w / 2) * U}
                      cy={(wide ? r.y + r.h / 2 : r.y + (r.h * (i + 0.5)) / n) * U}
                    />
                  ));
                })}
              </g>
              <g className="wcp-l" data-l="socket">
                <Sockets />
              </g>
              <g className="wcp-l" data-l="route">
                {route.stops.map((stop) => (
                  <circle key={stop.id} className="wcp-stop" cx={stop.at.x * U} cy={stop.at.y * U} r="2.8" />
                ))}
              </g>

              {chosen && (
                <g className="wcp-measure" pointerEvents="none">
                  {chosen.x > 0 && (
                    <>
                      <line x1={0} x2={chosen.x * U} y1={(chosen.y + islandInfo[chosen.id].h / 2) * U} y2={(chosen.y + islandInfo[chosen.id].h / 2) * U} />
                      <text className="wcp-halo num" x={(chosen.x * U) / 2} y={(chosen.y + islandInfo[chosen.id].h / 2) * U - 4}>
                        {chosen.x.toFixed(1)}
                      </text>
                    </>
                  )}
                  {chosen.y > 0 && (
                    <>
                      <line y1={0} y2={chosen.y * U} x1={(chosen.x + islandInfo[chosen.id].w / 2) * U} x2={(chosen.x + islandInfo[chosen.id].w / 2) * U} />
                      <text className="wcp-halo num" x={(chosen.x + islandInfo[chosen.id].w / 2) * U + 13} y={(chosen.y * U) / 2 + 3}>
                        {chosen.y.toFixed(1)}
                      </text>
                    </>
                  )}
                </g>
              )}
            </svg>

            {/* 每处展位上盖一只真正的按钮：拖动、方向键、选中都落在它身上 */}
            <div className="wcp-over">
              {plan.islands.map((p) => {
                const info = islandInfo[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="wcp-hit"
                    data-island={p.id}
                    data-on={picked === p.id || undefined}
                    data-drag={dragging === p.id || undefined}
                    data-locked={Boolean(p.pinnedBy) || busy || undefined}
                    data-stay={desk.stay.includes(p.id) || undefined}
                    style={{
                      left: px(p.x * U),
                      top: py(p.y * U),
                      width: (info.w * U * 100) / VIEW.w + '%',
                      height: (info.h * U * 100) / VIEW.h + '%',
                    }}
                    aria-pressed={picked === p.id}
                    aria-label={`${info.no} ${info.name}，${materials[p.material].name}${
                      p.pinnedBy ? `，${called(p.pinnedBy, view)}定下的` : '，可以拖动，也可以用方向键挪'
                    }`}
                    onPointerDown={(event) => down(event, p)}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                    onKeyDown={(event) => key(event, p)}
                    onClick={(event) => {
                      // 键盘的回车和空格走这里（指针的选中在按下时已经做了）
                      if (event.detail === 0) desk.pick(picked === p.id ? null : p.id);
                    }}
                  />
                );
              })}
              {plan.islands
                .filter((p) => p.pinnedBy)
                .map((p) => (
                  <span
                    key={p.id}
                    className="wcp-held"
                    aria-hidden="true"
                    data-stay={desk.stay.includes(p.id) || undefined}
                    style={{ left: px((p.x + islandInfo[p.id].w) * U), top: py(p.y * U) }}
                  >
                    <Avatar id={p.pinnedBy!} size={18} />
                    <Pin size={12} strokeWidth={2} />
                  </span>
                ))}
              {actor && (
                <span
                  className="wcp-actor"
                  aria-hidden="true"
                  style={
                    actor.at
                      ? {
                          left: px((placedOf(plan, actor.at).x + islandInfo[actor.at].w / 2) * U),
                          top: py((placedOf(plan, actor.at).y + islandInfo[actor.at].h / 2) * U),
                        }
                      : { left: '42%', top: '46%' }
                  }
                >
                  <AgentMark size={18} />
                  {assistantOf(actor.who)}在重排
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 展线：按编号一站一站走，站与站之间是要走的米数。点一站，图上那处展位被选中 */}
        <ol className="wcp-line" aria-label={`展线：从入口出发走 ${route.order.length} 站回到门口，全程 ${metres(route.length)}`}>
          <li className="wcp-line-end">入口</li>
          {route.stops.map((stop) => (
            <li key={stop.id} style={{ flexGrow: Math.max(1, stop.leg) }}>
              <span className="wcp-line-leg num">{stop.leg.toFixed(1)}</span>
              <button type="button" aria-pressed={picked === stop.id} onClick={() => desk.pick(picked === stop.id ? null : stop.id)}>
                <i className="num">{islandInfo[stop.id].no}</i>
                {islandInfo[stop.id].name}
              </button>
            </li>
          ))}
          <li className="wcp-line-end" style={{ flexGrow: Math.max(1, route.back) }}>
            <span className="wcp-line-leg num">{route.back.toFixed(1)}</span>
            出口
          </li>
        </ol>

        <footer className="wcp-status">
          {view === 'me' && (
            <>
              <span>
                <i />
                动线 <b className="num">{metres(route.length)}</b>
                <span className="num">· {route.order.length} 站</span>
              </span>
              <span data-kind={narrow.length ? 'warn' : 'ok'}>
                <i />
                {narrow.length ? (
                  <>
                    <b className="num">{narrow.length} 处</b>通道不到 {AISLE} m
                  </>
                ) : (
                  `通道都够 ${AISLE} m`
                )}
              </span>
            </>
          )}
          {view === 'lin' && (
            <>
              <span data-kind="light">
                <i />
                射灯 <b className="num">{lit.reduce((sum, p) => sum + islandInfo[p.id].lights, 0)} 盏</b>
              </span>
              <span className="num">
                饰面 <b>{plan.islands.reduce((sum, p) => sum + finishArea(p.id), 0).toFixed(1)} m²</b>·{' '}
                {new Set(plan.islands.map((p) => p.material)).size} 种材质
              </span>
            </>
          )}
          {view === 'zhou' && (
            <>
              <span data-kind="power">
                <i />
                电源线 <b className="num">{wired.reduce((sum, p) => sum + cableOf(rectOf(p)).length, 0)} m</b>
              </span>
              <span data-kind={list.left < 0 ? 'warn' : 'ok'}>
                <i />
                物料 <b className="num">{yuan(list.total)}</b>
                <span className="num">/ 预算 {yuan(list.budget)}</span>
              </span>
            </>
          )}
          <p className="wcp-said" key={desk.said?.n ?? 0} data-fresh={desk.said ? '' : undefined} aria-live="polite">
            {desk.said?.text ?? '拖一处展位试试：动线和通道跟着重算。'}
          </p>
        </footer>
      </div>

      <aside className="wcp-right">
        <section>
          <h4>
            在这张图上 <small>换个人的视角 · 演示</small>
          </h4>
          <div className="wcp-views">
            {whos.map((who) => (
              <button
                key={who}
                type="button"
                className="wcp-view"
                aria-pressed={view === who}
                onClick={() => desk.setView(who)}
              >
                <span>
                  <Avatar id={who} size={28} />
                  <AgentMark size={15} />
                </span>
                <b>{popupPeople[who].name}</b>
                <small>{popupPeople[who].role}</small>
              </button>
            ))}
          </div>
          <ul className="wcp-turn" aria-label="该你拿主意的事">
            {turn.length ? turn.map((line) => <li key={line}>{line}</li>) : <li data-none="">现在没有等你定的事</li>}
          </ul>
        </section>

        <section>
          <h4>
            讨论 <small>一句话，点一下变成一件事</small>
          </h4>
          <ul className="wcp-lines">
            {popupTalk.map((line) => {
              const matter = plan.matters.find((item) => item.from === line.id);
              return (
                <li key={line.id}>
                  <Avatar id={line.who} size={22} />
                  <p>
                    <b>{popupPeople[line.who].name}</b>
                    {line.text}
                  </p>
                  {line.vote ? (
                    <div className="wcp-vote" key={desk.spot} data-spot={desk.spot ? '' : undefined}>
                      <p className="wcp-vote-head num">
                        <Glyph name="users" size={12} />
                        表决 · 需要 {popupVote.minimum} 票
                      </p>
                      <p className="wcp-vote-title">{popupVote.title}</p>
                      <p className="wcp-vote-meta num">
                        搭建费 +{yuan(popupVote.cost)}
                        {shorter > 0 && ` · 拆掉后动线短 ${shorter} m`}
                      </p>
                      <div className="wcp-vote-row">
                        <ul className="wcp-ballots">
                          {whos.map((who) => (
                            <li
                              key={who}
                              data-vote={plan.votes[who]}
                              title={`${popupPeople[who].name}：${plan.votes[who] === 'yes' ? '同意' : plan.votes[who] === 'no' ? '拒绝' : '还没投'}`}
                            >
                              <Avatar id={who} size={20} />
                              <i>
                                {plan.votes[who] === 'yes' && <Glyph name="check" size={9} strokeWidth={2.6} />}
                                {plan.votes[who] === 'no' && <Glyph name="x" size={9} strokeWidth={2.6} />}
                              </i>
                            </li>
                          ))}
                        </ul>
                        <p
                          className="wcp-vote-line num"
                          data-state={votes.passed ? 'passed' : votes.rejected ? 'rejected' : undefined}
                          aria-live="polite"
                        >
                          {votes.line}
                        </p>
                      </div>
                      <div className="wcp-vote-go">
                        {!votes.open ? (
                          <span>{votes.passed ? '隔板已从图上拆掉，搭建费记进了物料清单。' : '隔板留着，图没有动。'}</span>
                        ) : plan.votes[view] ? (
                          <>
                            <span>你投了{plan.votes[view] === 'yes' ? '同意' : '拒绝'}，一人一票。</span>
                            {nextVoter && (
                              <button type="button" className="wcp-btn" data-ghost="" onClick={() => desk.setView(nextVoter)}>
                                换{popupPeople[nextVoter].name}来看
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <button type="button" className="wcp-btn" onClick={() => desk.vote('yes')}>
                              同意
                            </button>
                            <button type="button" className="wcp-btn" data-ghost="" onClick={() => desk.vote('no')}>
                              拒绝
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : matter ? (
                    <span className="wcp-chip">
                      <Glyph name="check" size={12} />
                      已经是一件事
                    </span>
                  ) : (
                    <button type="button" className="wcp-chip" onClick={() => desk.ask(line)}>
                      <Glyph name="arrow-right" size={12} />
                      变成一件事
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h4>
            事项 <small className="num">{plan.matters.length + 1} 件</small>
          </h4>
          <ul className="wcp-matters" aria-live="polite">
            {plan.matters.map((item) => (
              <li key={item.id} data-state={item.state}>
                <AgentMark size={20} />
                <div>
                  <b>{item.title}</b>
                  <small>{item.result}</small>
                  {item.state === 'run' && <i />}
                </div>
              </li>
            ))}
            <li data-state="run">
              <AgentMark size={20} />
              <div>
                <b>灯具租赁比价</b>
                <small>{assistantOf('zhou')}在办</small>
              </div>
            </li>
          </ul>
        </section>
      </aside>

      {ghost && (
        <span
          className="wcp-ghost"
          aria-hidden="true"
          style={{
            left: ghost.x,
            top: ghost.y,
            backgroundColor: materials[ghost.id].tone,
            backgroundImage: `url(${tileOf(ghost.id)})`,
          }}
        />
      )}
    </div>
  );
}

const tabs: readonly WorkbenchTab[] = [
  { id: 'home', label: '项目主页', icon: 'home' },
  { id: 'plan', label: '平面', icon: 'layers' },
  { id: 'drawing', label: '布展图', icon: 'scroll' },
];

export function PopupAct() {
  const desk = useDesk();
  const [cue, setCue] = useState('view');
  const [tab, setTab] = useState<'plan' | 'drawing'>('plan');
  /** 点一拍就让外壳回到这一章的页面（外壳自己接住的页签、面板一并收起） */
  const [round, setRound] = useState(0);

  const onCue = (id: string) => {
    setRound((n) => n + 1);
    setTab(id === 'sheet' ? 'drawing' : 'plan');
    if (id === 'view') {
      const order: Who[] = ['me', 'lin', 'zhou'];
      desk.setView(cue === 'view' ? order[(order.indexOf(desk.view) + 1) % order.length] : 'lin');
    }
    if (id === 'pin') {
      // 回到最初的摆法，再让林夏的助理重排一次：看哪几处动了，哪几处没动
      desk.reset(true);
      desk.setView('me');
      if (desk.reduced) desk.arrange('lin', popupStart);
      else desk.later(() => desk.arrange('lin', popupStart), 700);
    }
    if (id === 'vote') {
      if (!tally(desk.plan.votes).open) desk.reset(true);
      desk.setView('lin');
      desk.highlightVote();
    }
    setCue(id);
  };
  const onTab = useCallback((id: string) => {
    setTab(id === 'drawing' ? 'drawing' : 'plan');
    setCue((old) => (id === 'drawing' ? 'sheet' : old === 'sheet' ? 'view' : old));
  }, []);

  return (
    <CaseAct meta={popupMeta} cue={cue} onCue={onCue}>
      <Workbench
        key={round}
        world={popupWorld}
        tabs={tabs}
        active={tab}
        onTab={onTab}
        setDressing={['home']}
        label={popupMeta.windowLabel}
        prompt={tab === 'drawing' ? '把布展图和物料清单发给搭建队' : '@林夏 入口隔板的事，你那边投一票？'}
      >
        {tab === 'plan' ? <PlanPanel desk={desk} /> : <SheetPanel plan={desk.plan} />}
      </Workbench>
    </CaseAct>
  );
}

/** 开屏主舞台上的那一张：平面本身，完整可操作 */
export function PopupHero() {
  const desk = useDesk();
  return <PlanPanel desk={desk} />;
}
