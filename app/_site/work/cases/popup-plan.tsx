import {
  COLUMNS,
  ENTRANCE,
  PARTITION,
  POWER,
  ROOM,
  WINDOWS,
  islandInfo,
  materialIds,
  materials,
  type IslandId,
  type MaterialId,
  type Placed,
  type Point,
} from '../../../../content/site/work-cases/popup';

// 快闪展平面的画法：场地底图、十处展位的俯视图、材质的贴图与图纸用的线填充。
// 「平面」和「布展图」两页共用。单位：1 米 = 40。

export const U = 40;
/** 平面的取景框：四周留出墙厚和标尺的位置 */
export const VIEW = { x: -44, y: -40, w: 812, h: 492 } as const;
export const W = ROOM.w * U;
export const H = ROOM.h * U;
const WALL = 10;
const INK = '#23272e';

/** 材质小图（脚本生成，见共享笔记目录的 popup-art.mjs） */
export const tileOf = (id: MaterialId) => `/site/work/cases/popup-${id}.webp`;

/** 一个组件实例里的 id 前缀：同一页上有几张平面，互不串用 */
export const cleanId = (id: string) => 'wcp' + id.replace(/[^a-zA-Z0-9]/g, '');

export function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      {materialIds.map((id) => (
        <pattern key={id} id={`${uid}-${id}`} patternUnits="userSpaceOnUse" width="88" height="88">
          <rect width="88" height="88" fill={materials[id].tone} />
          <image href={tileOf(id)} width="88" height="88" preserveAspectRatio="none" />
        </pattern>
      ))}
      {/* 图纸上的线填充：一种材质一种画法 */}
      <pattern id={`${uid}-h-oak`} patternUnits="userSpaceOnUse" width="24" height="10">
        <path d="M0 3q6-3 12 0t12 0M0 8q6 3 12 0t12 0" fill="none" stroke={INK} strokeWidth="0.45" opacity="0.6" />
      </pattern>
      <pattern id={`${uid}-h-linen`} patternUnits="userSpaceOnUse" width="5" height="5">
        <path d="M0 0L5 5M5 0L0 5" stroke={INK} strokeWidth="0.3" opacity="0.5" />
      </pattern>
      <pattern id={`${uid}-h-terrazzo`} patternUnits="userSpaceOnUse" width="20" height="20">
        <path
          d="M3 4l3-2 1 3zM13 6l2 3-3 1zM7 13l3 1-2 2zM16 15l2-1 0 3zM10 8l1.5.5-1 1.5z"
          fill={INK}
          opacity="0.55"
        />
        <circle cx="16" cy="3" r="0.7" fill={INK} opacity="0.5" />
        <circle cx="3" cy="17" r="0.7" fill={INK} opacity="0.5" />
      </pattern>
      <pattern id={`${uid}-h-steel`} patternUnits="userSpaceOnUse" width="4" height="4">
        <path d="M-1 5L5-1M-1 1L1-1M3 5L5 3" stroke={INK} strokeWidth="0.7" opacity="0.75" />
      </pattern>
      <pattern id={`${uid}-h-felt`} patternUnits="userSpaceOnUse" width="6" height="6">
        <circle cx="1.5" cy="1.5" r="0.6" fill={INK} opacity="0.6" />
        <circle cx="4.5" cy="4.5" r="0.6" fill={INK} opacity="0.6" />
      </pattern>
      <pattern id={`${uid}-h-board`} patternUnits="userSpaceOnUse" width="10" height="7">
        <path d="M0 5l5-3 5 3" fill="none" stroke={INK} strokeWidth="0.45" opacity="0.65" />
      </pattern>
      <pattern id={`${uid}-warn`} patternUnits="userSpaceOnUse" width="6" height="6">
        <rect width="6" height="6" fill="rgb(197 80 63 / 0.1)" />
        <path d="M-1 7L7-1M-1 1L1-1M5 7L7 5" stroke="#c5503f" strokeWidth="0.8" opacity="0.55" />
      </pattern>
      <pattern id={`${uid}-solid`} patternUnits="userSpaceOnUse" width="4" height="4">
        <rect width="4" height="4" fill={INK} />
        <path d="M-1 5L5-1" stroke="#fff" strokeWidth="0.5" opacity="0.4" />
      </pattern>
      <radialGradient id={`${uid}-pool`}>
        <stop offset="0" stopColor="#ffe9b8" stopOpacity="0.95" />
        <stop offset="0.5" stopColor="#ffe2a2" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffe6b0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-day`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

/** 场地底图：地面、网格、墙、窗、入口、柱子、隔板、标尺 */
export function Room({ uid, partition, sheet = false }: { uid: string; partition: boolean; sheet?: boolean }) {
  const door = { x: ENTRANCE.x * U, w: ENTRANCE.w * U };
  const leaf = door.w / 2;
  const north = [-WALL, ...WINDOWS.flatMap((item) => [item.x * U, (item.x + item.w) * U]), W + WALL];
  return (
    <g>
      <rect width={W} height={H} fill={sheet ? '#fff' : '#fbfcfc'} />
      {!sheet && (
        <>
          <g className="wcp-daylight">
            {WINDOWS.map((item) => (
              <path
                key={item.x}
                d={`M${item.x * U} 0h${item.w * U}l34 150h${-item.w * U - 68}z`}
                fill={`url(#${uid}-day)`}
              />
            ))}
          </g>
          <g className="wcp-grid">
            {Array.from({ length: ROOM.w - 1 }, (_, i) => (
              <line key={'x' + i} x1={(i + 1) * U} x2={(i + 1) * U} y2={H} data-major={(i + 1) % 5 === 0 || undefined} />
            ))}
            {Array.from({ length: ROOM.h - 1 }, (_, i) => (
              <line key={'y' + i} y1={(i + 1) * U} y2={(i + 1) * U} x2={W} data-major={(i + 1) % 5 === 0 || undefined} />
            ))}
          </g>
        </>
      )}
      {/* 墙：北墙让出三扇窗，南墙让出入口 */}
      <g className="wcp-wall">
        {Array.from({ length: north.length / 2 }, (_, i) => (
          <rect key={i} x={north[i * 2]} y={-WALL} width={north[i * 2 + 1] - north[i * 2]} height={WALL} />
        ))}
        <rect x={-WALL} y={H} width={door.x + WALL} height={WALL} />
        <rect x={door.x + door.w} y={H} width={W - door.x - door.w + WALL} height={WALL} />
        <rect x={-WALL} y={0} width={WALL} height={H} />
        <rect x={W} y={0} width={WALL} height={H} />
      </g>
      {WINDOWS.map((item) => (
        <g key={item.x} className="wcp-thin">
          <rect x={item.x * U} y={-WALL} width={item.w * U} height={WALL} fill="#fff" />
          <path d={`M${item.x * U} ${-WALL / 2}h${item.w * U}M${(item.x + item.w / 2) * U} ${-WALL}v${WALL}`} />
        </g>
      ))}
      {/* 入口：对开的两扇门 */}
      <g className="wcp-thin">
        <path d={`M${door.x} ${H}v${-leaf}a${leaf} ${leaf} 0 0 1 ${leaf} ${leaf}`} />
        <path d={`M${door.x + door.w} ${H}v${-leaf}a${leaf} ${leaf} 0 0 0 ${-leaf} ${leaf}`} />
        <path d={`M${door.x} ${H + WALL}h${door.w}`} strokeDasharray="2 2" />
      </g>
      {COLUMNS.map((item) => (
        <g key={item.x}>
          <rect x={item.x * U} y={item.y * U} width={item.w * U} height={item.h * U} fill={`url(#${uid}-solid)`} />
          <rect className="wcp-thin" x={item.x * U} y={item.y * U} width={item.w * U} height={item.h * U} />
        </g>
      ))}
      <g className="wcp-partition" data-gone={!partition || undefined}>
        <rect
          x={PARTITION.x * U}
          y={PARTITION.y * U}
          width={PARTITION.w * U}
          height={PARTITION.h * U}
          fill={`url(#${uid}-solid)`}
        />
        <text className={sheet ? 'wcp-d-text' : 'wcp-tag wcp-halo'} x={PARTITION.x * U + 8} y={PARTITION.y * U - 5}>
          {partition ? '入口隔板' : '入口隔板 · 已拆'}
        </text>
      </g>
      {!sheet && (
        <>
          <text className="wcp-tag" x={door.x + door.w / 2} y={H + 27} textAnchor="middle">
            入口
          </text>
          {/* 上边和左边的标尺，每两米一个数 */}
          {Array.from({ length: ROOM.w / 2 + 1 }, (_, i) => (
            <text key={'rx' + i} className="wcp-tag num" x={i * 2 * U} y={-18} textAnchor="middle">
              {i * 2}
            </text>
          ))}
          {Array.from({ length: ROOM.h / 2 + 1 }, (_, i) => (
            <text key={'ry' + i} className="wcp-tag num" x={-18} y={i * 2 * U + 3} textAnchor="end">
              {i * 2}
            </text>
          ))}
          <ScaleBar x={W - 5 * U} y={H + 24} />
          <North x={W + 24} y={-14} />
        </>
      )}
    </g>
  );
}

export function ScaleBar({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0h${5 * U}M0 -3v6M${U} -3v6M${2 * U} -3v6M${5 * U} -3v6`} fill="none" stroke={INK} strokeWidth="0.8" />
      <rect x={0} y={-1.5} width={U} height={3} fill={INK} />
      <rect x={2 * U} y={-1.5} width={3 * U} height={3} fill={INK} opacity="0.35" />
      {[0, 1, 2, 5].map((m) => (
        <text key={m} className="wcp-tag num" x={m * U} y={13} textAnchor="middle">
          {m}
          {m === 5 ? ' m' : ''}
        </text>
      ))}
    </g>
  );
}

export function North({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="9" fill="none" stroke={INK} strokeWidth="0.7" />
      <path d="M0 -8L4 6L0 3L-4 6Z" fill={INK} />
      <text className="wcp-tag" y={-12} textAnchor="middle">
        北
      </text>
    </g>
  );
}

/**
 * 一处展位的俯视图，原点在它的左上角。fill 是主体的填充（材质贴图或线填充），
 * dark 表示主体是深色（黑钢），墨线改用浅色。
 */
export function IslandArt({
  id,
  fill,
  dark = false,
  plain = false,
}: {
  id: IslandId;
  fill: string;
  dark?: boolean;
  /** 图纸上的画法：摆件一律留白，不上釉色 */
  plain?: boolean;
}) {
  const k = dark ? '#eef1f4' : INK;
  const line = { fill: 'none', stroke: k, strokeWidth: 0.8 } as const;
  const body = { fill, stroke: dark ? '#14161a' : INK, strokeWidth: 0.9 } as const;
  const piece = { fill: '#fff', stroke: INK, strokeWidth: 0.8 } as const;
  // 台面上的器物：青瓷、米白、陶土、炭黑、芥黄几种釉色
  const glaze = (color: string) => ({ ...piece, fill: plain ? '#fff' : color });
  const celadon = glaze('#cfe0d4');
  const cream = glaze('#f4ecdc');
  const clay = glaze('#d7b69a');
  const coal = glaze('#4a4d52');
  const mustard = glaze('#e2c477');
  switch (id) {
    case 'sign':
      return (
        <>
          <rect x="1" y="1" width="18" height="38" rx="2" {...body} />
          <path d="M10 21V8M6 12l4-4 4 4" {...line} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'long':
      return (
        <>
          <rect x="1" y="3" width="158" height="34" rx="3" {...body} />
          <rect x="26" y="12" width="124" height="16" rx="2" fill="#fff" opacity="0.34" />
          <circle cx="40" cy="20" r="7" {...celadon} />
          <circle cx="40" cy="20" r="3.5" {...line} stroke={INK} />
          <circle cx="60" cy="20" r="4.5" {...clay} />
          <rect x="72" y="14" width="15" height="11" rx="1" {...piece} transform="rotate(-8 80 20)" />
          <circle cx="104" cy="20" r="6.5" {...cream} />
          <circle cx="104" cy="20" r="2.5" fill={INK} opacity="0.5" />
          <rect x="118" y="15" width="10" height="10" rx="2.5" {...mustard} />
          <circle cx="140" cy="20" r="5" {...coal} />
        </>
      );
    case 'workshop':
      return (
        <>
          {[26, 60, 94].flatMap((x) => [7, 53].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" {...piece} />))}
          <rect x="8" y="14" width="104" height="32" rx="3" {...body} />
          <rect x="34" y="20" width="30" height="20" rx="1" {...line} strokeDasharray="2 2" />
          <path d="M39 30h20M49 24v12" {...line} strokeWidth="0.5" />
          <circle cx="76" cy="30" r="5" {...clay} />
          <rect x="86" y="21" width="18" height="6" rx="1" {...cream} />
          <rect x="86" y="32" width="12" height="6" rx="1" {...celadon} />
        </>
      );
    case 'wallA':
      return (
        <>
          <rect x="6" y="1" width="4" height="18" fill={INK} opacity="0.55" />
          <rect x="150" y="1" width="4" height="18" fill={INK} opacity="0.55" />
          <rect x="0" y="5" width="160" height="9" {...body} />
          {[
            [28, 22],
            [56, 14],
            [76, 28],
            [110, 14],
            [130, 16],
          ].map(([x, w]) => (
            <rect key={x} x={x} y="14.5" width={w} height="3" fill={INK} />
          ))}
        </>
      );
    case 'wallB':
      return (
        <>
          <rect x="1" y="6" width="18" height="4" fill={INK} opacity="0.55" />
          <rect x="1" y="110" width="18" height="4" fill={INK} opacity="0.55" />
          <rect x="6" y="0" width="9" height="120" {...body} />
          {[
            [24, 20],
            [50, 14],
            [70, 26],
          ].map(([y, h]) => (
            <rect key={y} x="2.5" y={y} width="3" height={h} fill={INK} />
          ))}
        </>
      );
    case 'main':
      return (
        <>
          <rect x="1" y="1" width="158" height="78" rx="3" {...body} />
          <rect x="24" y="14" width="120" height="52" rx="2" fill="#fff" fillOpacity="0.3" stroke={INK} strokeWidth="0.6" />
          <circle cx="44" cy="40" r="10" {...celadon} />
          <circle cx="44" cy="40" r="5" {...line} stroke={INK} />
          <circle cx="70" cy="29" r="7" {...cream} />
          <circle cx="70" cy="29" r="2.5" fill={INK} opacity="0.45" />
          <rect x="60" y="44" width="26" height="12" rx="3" {...clay} />
          <path d="M66 50h14" {...line} stroke={INK} strokeWidth="0.5" />
          <circle cx="98" cy="27" r="4" {...coal} />
          <circle cx="107" cy="32" r="3" {...mustard} />
          <circle cx="100" cy="39" r="3.5" {...celadon} />
          <rect x="92" y="49" width="16" height="10" rx="1" {...piece} transform="rotate(7 100 54)" />
          <circle cx="126" cy="42" r="11" {...cream} />
          <circle cx="126" cy="42" r="7" {...line} stroke={INK} />
        </>
      );
    case 'lounge':
      return (
        <>
          <rect x="2" y="2" width="116" height="76" rx="6" {...body} strokeWidth="0.7" />
          <rect x="8" y="8" width="104" height="64" rx="3" {...line} strokeWidth="0.5" strokeDasharray="1.5 2.5" />
          {[10, 44].map((y) => (
            <g key={y}>
              <rect x="14" y={y} width="28" height="26" rx="7" {...piece} />
              <rect x="14" y={y} width="7" height="26" rx="3.5" fill={INK} opacity="0.28" />
            </g>
          ))}
          <circle cx="62" cy="34" r="10" {...piece} />
          <circle cx="60" cy="32" r="3" {...line} stroke={INK} />
          <rect x="88" y="14" width="18" height="52" rx="6" {...piece} />
          <path d="M97 22v36" {...line} stroke={INK} strokeWidth="0.5" />
        </>
      );
    case 'video':
      return (
        <>
          <rect x="1" y="1" width="118" height="98" rx="4" {...body} strokeWidth="0.7" />
          <path d="M26 50L107 15V85Z" fill="#fff" opacity="0.26" />
          <rect x="107" y="13" width="5" height="74" fill={INK} />
          <rect x="16" y="56" width="11" height="13" rx="2" fill={INK} />
          <rect x="50" y="24" width="14" height="52" rx="5" {...piece} />
          <circle cx="34" cy="26" r="7" {...mustard} />
          <circle cx="36" cy="84" r="7" {...cream} />
          <circle cx="80" cy="50" r="6" {...clay} />
        </>
      );
    case 'cashier':
      return (
        <>
          <rect x="1" y="1" width="78" height="24" rx="3" {...body} />
          <rect x="24" y="6" width="16" height="13" rx="2" {...piece} />
          <path d="M27 10h10M27 14h6" {...line} stroke={INK} strokeWidth="0.5" />
          <rect x="44" y="9" width="7" height="10" rx="1" {...piece} />
          <rect x="57" y="6" width="17" height="13" rx="1" {...piece} />
          <path d="M61 6v13M65 6v13M69 6v13" {...line} stroke={INK} strokeWidth="0.5" />
          <circle cx="40" cy="33" r="6" {...piece} />
        </>
      );
    case 'plant':
      return (
        <>
          <circle cx="20" cy="20" r="17" {...body} />
          <circle cx="20" cy="20" r="12" fill="#5b5245" opacity="0.6" />
          {Array.from({ length: 7 }, (_, i) => (
            <ellipse
              key={i}
              cx="20"
              cy="10.5"
              rx="4.4"
              ry="9.5"
              fill={i % 2 ? '#86a67f' : '#6c9068'}
              stroke="#4b6b49"
              strokeWidth="0.5"
              transform={`rotate(${i * 51.4 + 12} 20 20)`}
            />
          ))}
          <circle cx="20" cy="20" r="3" fill="#4b6b49" />
        </>
      );
  }
}

/** 编号的小圆落在每处展位的哪里 */
export const badgeAt: Record<IslandId, readonly [number, number]> = {
  sign: [10, 31],
  long: [13, 20],
  workshop: [21, 30],
  wallA: [80, 9.5],
  wallB: [10.5, 104],
  main: [12, 12],
  lounge: [62, 62],
  video: [13, 13],
  cashier: [12, 13],
  plant: [33, 33],
};

/** 名字写在展位的下方；靠南墙的写在上方，窄的写在旁边 */
export function labelAt(p: Placed): { x: number; y: number; anchor: 'start' | 'end' } {
  const info = islandInfo[p.id];
  if (info.w <= 1) {
    const right = p.x + info.w + 2.2 <= ROOM.w;
    return { x: right ? info.w * U + 5 : -5, y: info.h <= 1 ? (info.h * U) / 2 + 3 : 12, anchor: right ? 'start' : 'end' };
  }
  const below = p.y + info.h + 0.45 <= ROOM.h;
  return { x: 2, y: below ? info.h * U + 11 : -5, anchor: 'start' };
}

/** 折线画成拐角带一点圆弧的路径 */
export function roundPath(points: readonly Point[], radius = 7): string {
  if (points.length < 2) return '';
  const at = (p: Point) => [p.x * U, p.y * U] as const;
  let d = `M${at(points[0]).join(' ')}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = at(points[i - 1]);
    const [cx, cy] = at(points[i]);
    const [nx, ny] = at(points[i + 1]);
    const a = Math.hypot(cx - px, cy - py);
    const b = Math.hypot(nx - cx, ny - cy);
    const r = Math.min(radius, a / 2, b / 2);
    if (r < 0.5) {
      d += `L${cx} ${cy}`;
      continue;
    }
    d += `L${(cx - ((cx - px) / a) * r).toFixed(1)} ${(cy - ((cy - py) / a) * r).toFixed(1)}`;
    d += `Q${cx} ${cy} ${(cx + ((nx - cx) / b) * r).toFixed(1)} ${(cy + ((ny - cy) / b) * r).toFixed(1)}`;
  }
  const last = at(points[points.length - 1]);
  return d + `L${last[0]} ${last[1]}`;
}

/** 够长的每一段中间放一个箭头，标出走向 */
export function arrowsOf(points: readonly Point[]): { x: number; y: number; turn: number }[] {
  const out: { x: number; y: number; turn: number }[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 1.6) continue;
    out.push({
      x: ((a.x + b.x) / 2) * U,
      y: ((a.y + b.y) / 2) * U,
      turn: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    });
  }
  return out;
}

/** 东墙上的两个电源点 */
export function Sockets({ label = true }: { label?: boolean }) {
  return (
    <>
      {POWER.map((point, i) => (
        <g key={point.y} className="wcp-socket" transform={`translate(${point.x * U} ${point.y * U})`}>
          <rect x="-4" y="-7" width="8" height="14" rx="2" />
          <circle cx="0" cy="-2.6" r="1.1" />
          <circle cx="0" cy="2.6" r="1.1" />
          {label && (
            <text x="15" y="3">
              电源 {i + 1}
            </text>
          )}
        </g>
      ))}
    </>
  );
}

/** 电源线：电源点、拐角、展位边上三个点连成的折线；label 是标长度的位置（横着的那一段中间） */
export function cableArt(points: readonly Point[]) {
  const [from, corner, to] = points;
  const flat = from.y === corner.y ? [from, corner] : [corner, to];
  return {
    d: 'M' + points.map((p) => `${p.x * U} ${p.y * U}`).join('L'),
    label: { x: ((flat[0].x + flat[1].x) / 2) * U, y: flat[0].y * U - 5 },
  };
}
