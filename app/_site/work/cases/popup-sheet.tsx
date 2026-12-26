'use client';

import { Cable, Hammer, Lightbulb, Users } from 'lucide-react';
import { useId, useMemo, useState, type CSSProperties } from 'react';
import { PartTabs } from '../story/kit';
import {
  AISLE,
  ENTRANCE,
  ROOM,
  WINDOWS,
  bom,
  cableRun,
  islandIds,
  islandInfo,
  materials,
  metres,
  narrowAisles,
  placedOf,
  popupPeople,
  popupProject,
  rectOf,
  routeOf,
  yuan,
  type IslandId,
  type MaterialId,
  type PlanState,
} from '../../../../content/site/work-cases/popup';
import {
  Defs,
  H,
  IslandArt,
  North,
  Room,
  ScaleBar,
  Sockets,
  U,
  W,
  arrowsOf,
  badgeAt,
  cableArt,
  cleanId,
  roundPath,
  tileOf,
} from './popup-plan';

// 成品：一张能照着搭的布展图，和跟着它走的物料清单。两边互相指认：点清单的一行，图上的展位亮起来；点图上的展位，清单里用到它的行亮起来。

const SW = 828;
const SH = 636;
/** 图纸上 1 米 = 36，比平面略小，四周留给尺寸线 */
const K = 36 / U;
const X0 = 98;
const Y0 = 98;
const mm = (m: number) => (m * 1000).toLocaleString('en-US').replace(',', ' ');

type Layer = 'dims' | 'route' | 'power';
const layers: readonly { id: Layer; name: string }[] = [
  { id: 'dims', name: '尺寸' },
  { id: 'route', name: '动线' },
  { id: 'power', name: '电源' },
];
type Pick = { kind: 'island'; id: IslandId } | { kind: 'row'; key: string } | null;

/** 一条尺寸线：两端小斜杠，数字写在线的上方（竖线写在左侧） */
function Dim({
  x1,
  y1,
  x2,
  y2,
  text,
  hot = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  text: string;
  /** 选中的那处展位自己的尺寸，用强调色 */
  hot?: boolean;
}) {
  const upright = x1 === x2;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g className="wcp-d-dim" data-hot={hot || undefined}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <path d={`M${x1 - 2.5} ${y1 + 2.5}l5-5M${x2 - 2.5} ${y2 + 2.5}l5-5`} />
      <text x={mx} y={my} dy={-3} transform={upright ? `rotate(-90 ${mx} ${my})` : undefined}>
        {text}
      </text>
    </g>
  );
}

const rowIcon: Record<string, typeof Cable> = { light: Lightbulb, cable: Cable, crew: Users, partition: Hammer };

export function SheetPanel({ plan }: { plan: PlanState }) {
  const uid = cleanId(useId());
  const [on, setOn] = useState<Record<Layer, boolean>>({ dims: true, route: true, power: true });
  const [pick, setPick] = useState<Pick>(null);
  const [part, setPart] = useState(0);
  const route = useMemo(() => routeOf(plan), [plan]);
  const narrow = useMemo(() => narrowAisles(plan), [plan]);
  const list = useMemo(() => bom(plan), [plan]);
  const wired = plan.islands.filter((p) => islandInfo[p.id].power);

  const rowOn = (key: string) =>
    pick?.kind === 'row'
      ? pick.key === key
      : pick?.kind === 'island'
        ? Boolean(list.rows.find((row) => row.key === key)?.islands.includes(pick.id))
        : false;
  const islandOn = (id: IslandId) =>
    pick?.kind === 'island'
      ? pick.id === id
      : pick?.kind === 'row'
        ? Boolean(list.rows.find((row) => row.key === pick.key)?.islands.includes(id))
        : false;
  const pickIsland = (id: IslandId) => setPick(pick?.kind === 'island' && pick.id === id ? null : { kind: 'island', id });
  const pickRow = (key: string) => setPick(pick?.kind === 'row' && pick.key === key ? null : { kind: 'row', key });
  const focus = pick?.kind === 'island' ? placedOf(plan, pick.id) : null;
  const focusRect = focus && rectOf(focus);
  const over = list.left < 0;
  const budget = { '--v': Math.min(1, list.total / list.budget) } as CSSProperties;

  return (
    <div className="wcp-sheet" data-part={part}>
      <PartTabs names={['图纸', '物料清单']} at={part} onPick={setPart} />
      <div className="wcp-paper-wrap" data-p="0">
        <div className="wcp-paper">
          <svg viewBox={`0 0 ${SW} ${SH}`} aria-hidden="true">
            <Defs uid={uid} />
            <rect className="wcp-d-frame" x="8" y="8" width={SW - 16} height={SH - 16} strokeWidth="0.6" />
            <rect className="wcp-d-frame" x="16" y="16" width={SW - 32} height={SH - 32} strokeWidth="1.4" />

            <g transform={`translate(${X0} ${Y0}) scale(${K})`}>
              <Room uid={uid} partition={plan.partition} sheet />
              <g className="wcp-d-layer" data-off={!on.dims || undefined}>
                {narrow.map((item) => (
                  <g key={item.a + item.b}>
                    <rect
                      x={item.strip.x * U}
                      y={item.strip.y * U}
                      width={item.strip.w * U}
                      height={item.strip.h * U}
                      fill={`url(#${uid}-warn)`}
                    />
                  </g>
                ))}
              </g>
              <g className="wcp-d-layer" data-off={!on.power || undefined}>
                {wired.map((p) => (
                  <path key={p.id} className="wcp-d-cable" d={cableArt(cableRun(plan, p.id).points).d} />
                ))}
              </g>
              {plan.islands.map((p) => {
                const info = islandInfo[p.id];
                const [bx, by] = badgeAt[p.id];
                return (
                  <g key={p.id} className="wcp-d-island" transform={`translate(${p.x * U} ${p.y * U})`} data-on={islandOn(p.id) || undefined}>
                    {p.id === 'plant' ? (
                      <circle cx="20" cy="20" r="17" fill="#fff" />
                    ) : (
                      <rect width={info.w * U} height={info.h * U} fill="#fff" />
                    )}
                    <IslandArt id={p.id} fill={`url(#${uid}-h-${p.material})`} plain />
                    <rect className="wcp-d-wash" width={info.w * U} height={info.h * U} rx="3" />
                    <circle cx={bx} cy={by} r="7.5" fill="#fff" stroke="#23272e" strokeWidth="0.8" />
                    <text className="wcp-d-no" x={bx} y={by + 3}>
                      {info.no}
                    </text>
                  </g>
                );
              })}
              <g className="wcp-d-layer" data-off={!on.route || undefined}>
                <path className="wcp-d-route" d={roundPath(route.points)} />
                {arrowsOf(route.points).map((arrow, i) => (
                  <path
                    key={i}
                    d="M-5 -3.2L3 0L-5 3.2Z"
                    fill="#c2622f"
                    transform={`translate(${arrow.x} ${arrow.y}) rotate(${arrow.turn})`}
                  />
                ))}
              </g>
              <g className="wcp-d-layer" data-off={!on.power || undefined}>
                <Sockets />
                {wired.map((p) => {
                  const cable = cableRun(plan, p.id);
                  const at = cableArt(cable.points).label;
                  return (
                    <text key={p.id} className="wcp-cable-len num wcp-halo" style={{ stroke: '#fff' }} x={at.x} y={at.y + 1}>
                      {cable.length} m
                    </text>
                  );
                })}
              </g>
            </g>

            {/* 尺寸线：总长总宽、窗和入口的位置；点了哪处展位，再标它自己的尺寸和离墙的距离 */}
            <g className="wcp-d-layer" data-off={!on.dims || undefined}>
              <Dim x1={X0} y1={Y0 - 34} x2={X0 + W * K} y2={Y0 - 34} text={mm(ROOM.w)} />
              {[0, ...WINDOWS.flatMap((item) => [item.x, item.x + item.w]), ROOM.w].slice(0, -1).map((from, i, all) => {
                const to = all[i + 1] ?? ROOM.w;
                return <Dim key={from} x1={X0 + from * 36} y1={Y0 - 20} x2={X0 + to * 36} y2={Y0 - 20} text={mm(to - from)} />;
              })}
              <Dim x1={X0 - 28} y1={Y0 + H * K} x2={X0 - 28} y2={Y0} text={mm(ROOM.h)} />
              {[0, ENTRANCE.x, ENTRANCE.x + ENTRANCE.w].map((from, i, all) => {
                const to = all[i + 1] ?? ROOM.w;
                return (
                  <Dim
                    key={from}
                    x1={X0 + from * 36}
                    y1={Y0 + H * K + 26}
                    x2={X0 + to * 36}
                    y2={Y0 + H * K + 26}
                    text={i === 1 ? `入口 ${mm(to - from)}` : mm(to - from)}
                  />
                );
              })}
              {narrow.map((item) => (
                <text
                  key={item.a + item.b}
                  className="wcp-d-no"
                  style={{ fill: '#c5503f' }}
                  x={X0 + (item.strip.x + item.strip.w / 2) * 36}
                  y={Y0 + (item.strip.y + item.strip.h / 2) * 36 + 3}
                >
                  {mm(item.gap)}
                </text>
              ))}
              {focus && focusRect && (
                <g>
                  <Dim
                    hot
                    x1={X0 + focusRect.x * 36}
                    y1={Y0 + focusRect.y * 36 - 8}
                    x2={X0 + (focusRect.x + focusRect.w) * 36}
                    y2={Y0 + focusRect.y * 36 - 8}
                    text={mm(focusRect.w)}
                  />
                  <Dim
                    hot
                    x1={X0 + focusRect.x * 36 - 8}
                    y1={Y0 + (focusRect.y + focusRect.h) * 36}
                    x2={X0 + focusRect.x * 36 - 8}
                    y2={Y0 + focusRect.y * 36}
                    text={mm(focusRect.h)}
                  />
                  {focusRect.x > 0 && (
                    <Dim
                    hot
                      x1={X0}
                      y1={Y0 + (focusRect.y + focusRect.h / 2) * 36}
                      x2={X0 + focusRect.x * 36}
                      y2={Y0 + (focusRect.y + focusRect.h / 2) * 36}
                      text={mm(focusRect.x)}
                    />
                  )}
                  {focusRect.y > 0 && (
                    <Dim
                    hot
                      x1={X0 + (focusRect.x + focusRect.w / 2) * 36}
                      y1={Y0 + focusRect.y * 36}
                      x2={X0 + (focusRect.x + focusRect.w / 2) * 36}
                      y2={Y0}
                      text={mm(focusRect.y)}
                    />
                  )}
                </g>
              )}
            </g>

            <g transform={`translate(${SW - 46} 52)`}>
              <North x={0} y={0} />
            </g>

            {/* 图例：编号、名称、材质 */}
            {islandIds.map((id, i) => {
              const p = placedOf(plan, id);
              const x = 36 + (i % 5) * 119;
              const y = 505 + Math.floor(i / 5) * 21;
              return (
                <g key={id} transform={`translate(${x} ${y})`} opacity={pick && !islandOn(id) ? 0.4 : 1}>
                  <circle cx="7" cy="0" r="6.5" fill="#fff" stroke="#23272e" strokeWidth="0.7" />
                  <text className="wcp-d-no" x="7" y="3">
                    {islandInfo[id].no}
                  </text>
                  <text className="wcp-d-text" x="18" y="3">
                    {islandInfo[id].name}
                  </text>
                  <rect x="62" y="-5.5" width="16" height="11" fill={`url(#${uid}-h-${p.material})`} stroke="#23272e" strokeWidth="0.5" />
                  <text className="wcp-d-label" x="82" y="2.5" style={{ letterSpacing: '0.02em', fontSize: 7.5 }}>
                    {materials[p.material].name}
                  </text>
                </g>
              );
            })}
            <g transform="translate(640 500)">
              <text className="wcp-d-label" y="0">
                说明
              </text>
              <text className="wcp-d-text num" y="13">
                动线全长 {metres(route.length)}，按编号顺序
              </text>
              <text className="wcp-d-text num" y="25" style={narrow.length ? { fill: '#c5503f' } : undefined}>
                {narrow.length ? `通道净宽不足 ${AISLE} m：${narrow.length} 处` : `通道净宽均不小于 ${AISLE} m`}
              </text>
              <g transform={`translate(0 42) scale(${0.74})`}>
                <ScaleBar x={0} y={0} />
              </g>
            </g>

            {/* 图签 */}
            <g transform={`translate(16 ${SH - 16 - 54})`}>
              <path className="wcp-d-frame" d={`M0 0H${SW - 32}`} strokeWidth="1" />
              {(
                [
                  [0, 232, '项目', popupProject.name],
                  [232, 190, '图名', '平面布置图 · ' + popupProject.venue],
                  [422, 86, '比例', popupProject.scale],
                  [508, 96, '日期', popupProject.today],
                  [604, 74, '版次', `第 ${plan.rev} 版`],
                  [678, 118, '制图 · 审核', `${popupPeople.lin.name} · ${popupPeople.me.name}`],
                ] as const
              ).map(([x, , label, value]) => (
                <g key={label} transform={`translate(${x} 0)`}>
                  {x > 0 && <path className="wcp-d-frame" d="M0 0V54" strokeWidth="0.6" />}
                  <text className="wcp-d-label" x="10" y="17">
                    {label}
                  </text>
                  <text className="wcp-d-big num" x="10" y="38">
                    {value}
                  </text>
                </g>
              ))}
            </g>
          </svg>
          {plan.islands.map((p) => {
            const info = islandInfo[p.id];
            return (
              <button
                key={p.id}
                type="button"
                className="wcp-d-hit"
                data-on={islandOn(p.id) || undefined}
                style={{
                  left: ((X0 + p.x * 36) * 100) / SW + '%',
                  top: ((Y0 + p.y * 36) * 100) / SH + '%',
                  width: (info.w * 36 * 100) / SW + '%',
                  height: (info.h * 36 * 100) / SH + '%',
                }}
                aria-pressed={islandOn(p.id)}
                aria-label={`${info.no} ${info.name}，${materials[p.material].name}`}
                onClick={() => pickIsland(p.id)}
              />
            );
          })}
          <div className="wcp-layers">
            {layers.map((layer) => (
              <button
                key={layer.id}
                type="button"
                aria-pressed={on[layer.id]}
                onClick={() => setOn((old) => ({ ...old, [layer.id]: !old[layer.id] }))}
              >
                {layer.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="wcp-bom" data-p="1" aria-label="物料清单">
        <header>
          <b>物料清单</b>
          <small className="num">第 {plan.rev} 版 · 跟着平面走</small>
        </header>
        <div className="wcp-bom-head" aria-hidden="true">
          <span>物料</span>
          <span>数量</span>
          <span>单价</span>
          <span>小计</span>
        </div>
        <ul className="wcp-bom-rows">
          {list.rows.map((row) => {
            const Icon = rowIcon[row.key];
            const cells = (
              <>
                <span>
                  {Icon ? (
                    <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                      <image href={tileOf(row.key as MaterialId)} width="36" height="36" />
                      <rect width="18" height="18" rx="3" fill="none" stroke="rgb(20 22 26 / 0.25)" />
                    </svg>
                  )}
                  <b style={{ fontWeight: 500 }}>{row.name}</b>
                  <small>{row.note}</small>
                </span>
                <span className="num">
                  {row.qty} {row.unit}
                </span>
                <span className="num">{yuan(row.price)}</span>
                <span className="num">{yuan(row.cost)}</span>
              </>
            );
            return (
              <li key={row.key}>
                {row.islands.length ? (
                  <button type="button" className="wcp-bom-row" aria-pressed={rowOn(row.key)} onClick={() => pickRow(row.key)}>
                    {cells}
                  </button>
                ) : (
                  <div className="wcp-bom-row" data-new={row.key === 'partition' || undefined}>
                    {cells}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <footer aria-live="polite">
          <p className="wcp-bom-sum">
            <span>合计</span>
            <b className="num">{yuan(list.total)}</b>
          </p>
          <div className="wcp-budget" data-over={over || undefined} style={budget}>
            <i />
          </div>
          <p className="wcp-bom-left" data-over={over || undefined}>
            <span className="num">预算 {yuan(list.budget)}</span>
            <b className="num">{over ? `超出 ${yuan(-list.left)}` : `还剩 ${yuan(list.left)}`}</b>
          </p>
        </footer>
      </aside>
    </div>
  );
}
