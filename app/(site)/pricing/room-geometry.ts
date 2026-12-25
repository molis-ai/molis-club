import { pricing } from '../../../content/site/pricing.ts';

// 等轴测白模型的几何。纯函数：一份状态算出一组目标量（roomTarget），一组当前量算出要画的图形（roomScene）。
// 过渡时由 use-tween 把当前量逐帧推向目标量，这里不关心时间。
// 只读是窗（有窗台，只进光），写回是门（落地，可进可出），审批是门口多出来的一张台子。

export type Source = (typeof pricing.sources)[number]['id'];
export type RoomState = {
  people: number;
  source: Source;
  approval: boolean;
  /** 访客没填人数时不在尺寸线上写数字 */
  counted?: boolean;
};
export type Pose = Record<string, number>;

export type Shape = {
  k: 'poly' | 'path' | 'ellipse' | 'circle' | 'rect';
  pts?: string;
  d?: string;
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  r?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  fill?: string;
  stroke?: string;
  sw?: number;
  dash?: string;
  op?: number;
  fo?: number;
};
export type Label = {
  x: number;
  y: number;
  text: string;
  /** 第二行小字，窄屏不显示 */
  sub?: string;
  tone?: 'ink' | 'teal' | 'accent';
  align?: 'start' | 'middle' | 'end';
  dx?: number;
  dy?: number;
  /** 次要标注：窄屏只留图形 */
  minor?: boolean;
  turn?: number;
  op?: number;
};

export const VIEW = { w: 676, h: 624 };
export const SEATS = 15;

const C = 0.866;
const S = 55;
const OX = 322;
const OY = 196;
// 房间：宽、深、半高墙、墙厚；左墙开口的两端；桌子中线
const W = 6.2;
const D = 5;
const H = 1.25;
const T = 0.2;
const A = 1.9;
const B = 3.3;
const CY = 2.75;

const INK = '#1e1d1b';
const TEAL = '#2f5966';
const ORANGE = '#ea9260';
const RUST = '#a4552f';
const SHADE = 'rgb(40 30 20 / 0.1)';

type V = [number, number];
const P = (x: number, y: number, z = 0): V => [
  OX + (x - y) * C * S,
  OY + (x + y) * 0.5 * S - z * S,
];
const f = (v: number) => Math.round(v * 10) / 10;
const pts = (a: V[]) => a.map((p) => `${f(p[0])},${f(p[1])}`).join(' ');
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ez = (t: number) => t * t * (3 - 2 * t);
const mix = (a: string, b: string, t: number) => {
  const p = parseInt(a.slice(1), 16);
  const q = parseInt(b.slice(1), 16);
  return (
    '#' +
    [16, 8, 0]
      .map((s) =>
        Math.round(lerp((p >> s) & 255, (q >> s) & 255, t))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

/** 桌子的长、深，和两侧各坐几位。十五位以上桌子不再变长。 */
export function layout(people: number) {
  const shown = Math.min(Math.max(1, Math.floor(people)), SEATS);
  const near = Math.ceil(shown / 2);
  return {
    shown,
    near,
    far: shown - near,
    L: shown === 1 ? 1.5 : Math.min(4.1, 1.1 + near * 0.45),
    dep: shown === 1 ? 0.9 : 1.05,
  };
}

// 桌子让开左边的开口和出口的审批台。两头都放不下时先让出口。
function centre(L: number, source: Source, approval: boolean) {
  const left =
    source === 'files' ? 0.85 : source === 'write' && approval ? 1.95 : 1.45;
  const right = approval && source !== 'write' ? 4.95 : 6;
  let cx = source === 'files' ? (approval ? 2.95 : 3.3) : 3.95;
  if (cx - L / 2 < left) cx = left + L / 2;
  if (cx + L / 2 > right) cx = right - L / 2;
  return cx;
}

function seat(lo: ReturnType<typeof layout>, cx: number, j: number): V {
  const nearSide = j % 2 === 0;
  const i = Math.floor(j / 2);
  const count = Math.max(1, nearSide ? lo.near : lo.far);
  return [
    cx - lo.L / 2 + ((i + 0.5) * lo.L) / count,
    nearSide ? CY + lo.dep / 2 + 0.34 : CY - lo.dep / 2 - 0.34,
  ];
}

/** 一份选择对应的终态。键都是数，便于逐项补间。 */
export function roomTarget({ people, source, approval }: RoomState): Pose {
  const lo = layout(people);
  const cx = centre(lo.L, source, approval);
  const pose: Pose = {
    mid: source === 'files' ? H : source === 'read' ? 0.5 : 0,
    glass: +(source === 'read'),
    leaf: +(source === 'write'),
    sys: +(source !== 'files'),
    L: lo.L,
    dep: lo.dep,
    cx,
    shelf: +(people > 1),
    deskDoor: +(approval && source === 'write'),
    deskExit: +(approval && source !== 'write'),
    out: +(source !== 'write' && !approval),
    more: +(people > SEATS),
  };
  for (let j = 0; j < SEATS; j++) {
    pose[`t${j}`] = +(j < lo.shown);
    if (j < lo.shown) [pose[`x${j}`], pose[`y${j}`]] = seat(lo, cx, j);
  }
  return pose;
}

/** 初始量：没有入座的棋子也先给一个座位，之后走进来时才有去处。 */
export function roomPose(state: RoomState): Pose {
  const pose = roomTarget(state);
  const full = layout(SEATS);
  for (let j = 0; j < SEATS; j++) {
    if (pose[`x${j}`] !== undefined) continue;
    [pose[`x${j}`], pose[`y${j}`]] = seat(full, pose.cx, j);
  }
  return pose;
}

/** 给读屏的一句话，随状态生成。 */
export function describeRoom({ people, source, approval }: RoomState) {
  const who =
    people === 1
      ? '一个人，一张书桌'
      : people <= SEATS
        ? `${people} 个人围着一张桌子`
        : `${people} 个人，桌边坐满 ${SEATS} 位，其余分到别的工作间`;
  const data =
    source === 'files'
      ? '用自己导出的文件'
      : source === 'read'
        ? '墙上开了一扇窗，从业务系统只读取数据'
        : '墙上开了一扇门，结果可以写回业务系统';
  const sign = approval
    ? source === 'write'
      ? '门口有一张审批台，写回前先过各级审批人'
      : '出口有一张审批台，成果带走前先过各级审批人'
    : people > 1
      ? '各自复核'
      : '本人复核';
  return `${who}，${data}，${sign}。`;
}

const poly = (a: V[], fill: string, extra: Partial<Shape> = {}): Shape => ({
  k: 'poly',
  pts: pts(a),
  fill,
  stroke: INK,
  sw: 0.9,
  ...extra,
});
const flat = (a: V[], fill: string, extra: Partial<Shape> = {}): Shape => ({
  k: 'poly',
  pts: pts(a),
  fill,
  ...extra,
});
const line = (p: V, q: V, extra: Partial<Shape>): Shape => ({
  k: 'path',
  d: `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`,
  ...extra,
});
// 箭头：在终点画两道短线，不用 marker，缩小以后仍然清楚
const head = (from: V, to: V, extra: Partial<Shape>, size = 7): Shape => {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const wing = (s: number): V => [
    to[0] - size * Math.cos(a + s * 0.5),
    to[1] - size * Math.sin(a + s * 0.5),
  ];
  const [l, r] = [wing(1), wing(-1)];
  return {
    k: 'path',
    d: `M${f(l[0])} ${f(l[1])}L${f(to[0])} ${f(to[1])}L${f(r[0])} ${f(r[1])}`,
    ...extra,
    dash: undefined,
  };
};
const box = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  c: [string, string, string] = ['#fffefb', '#f1ede4', '#e6e1d6'],
  extra: Partial<Shape> = {},
): Shape[] => [
  poly(
    [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)],
    c[1],
    extra,
  ),
  poly(
    [P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0)],
    c[2],
    extra,
  ),
  poly(
    [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
    c[0],
    extra,
  ),
];
const shadow = (x0: number, y0: number, x1: number, y1: number, d = 0.16) =>
  flat(
    [
      P(x0 + d, y0 + d),
      P(x1 + d, y0 + d),
      P(x1 + d, y1 + d),
      P(x0 + d, y1 + d),
    ],
    SHADE,
  );
const fade = (shapes: Shape[], op: number): Shape[] =>
  op >= 0.999 ? shapes : shapes.map((s) => ({ ...s, op: (s.op ?? 1) * op }));

function pawn(
  x: number,
  y: number,
  kind: 'you' | 'ok' | '' = '',
  op = 1,
  lift = 0,
): Shape[] {
  const [gx, gy] = P(x, y);
  const [bx, by] = P(x, y, lift);
  const fill = kind === 'you' ? INK : kind === 'ok' ? '#fbe2d1' : '#fffefb';
  const stroke = kind === 'ok' ? RUST : INK;
  return fade(
    [
      {
        k: 'ellipse',
        cx: f(gx + 5),
        cy: f(gy + 4),
        rx: 11 - lift * 20,
        ry: 5.5 - lift * 10,
        fill: 'rgb(40 30 20 / 0.12)',
      },
      {
        k: 'path',
        d: `M${f(bx - 9)} ${f(by)}a9 4.5 0 0 0 18 0l-3.4 -21a5.6 5.6 0 0 0 -11.2 0z`,
        fill,
        stroke,
        sw: 0.9,
      },
      { k: 'circle', cx: f(bx), cy: f(by - 27), r: 6.8, fill, stroke, sw: 0.9 },
    ],
    op,
  );
}

type Walker = { x: number; y: number; t: number; you: boolean; lift: number };

// 一颗棋子此刻站在哪：t 从 0 到 1，从前沿走到座位；去远侧的要绕过桌子一头。
function walk(
  sx: number,
  sy: number,
  t: number,
  table: { x0: number; x1: number; cx: number },
  avoid: 'left' | 'right' | null,
): V {
  if (t >= 1) return [sx, sy];
  const e = ez(clamp(t));
  const start: V = [lerp(sx, 4.6, 0.5), D + 0.55];
  const bez = (a: V, c: V, b: V, u: number): V => [
    (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
    (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
  ];
  if (sy > CY) return bez(start, [sx, sy + 0.7], [sx, sy], e);
  const viaLeft = avoid === 'right' || (avoid !== 'left' && sx < table.cx);
  const end: V = viaLeft
    ? [Math.max(0.3, table.x0 - 0.5), CY]
    : [Math.min(W - 0.25, table.x1 + 0.5), CY];
  const first: V = [lerp(start[0], end[0], 0.5), D + 0.55];
  return e < 0.62
    ? bez(first, [end[0], CY + 1.6], end, e / 0.62)
    : bez(end, [end[0], sy], [sx, sy], (e - 0.62) / 0.38);
}

/** 把一组当前量画成图形和标注。labels 为假时只出图形（并排的小模型用）。 */
export function roomScene(
  q: Pose,
  state: RoomState,
  opts: { labels?: boolean; dim?: boolean } = {},
): { shapes: Shape[]; labels: Label[] } {
  const { room } = pricing;
  const g: Shape[] = [];
  const labels: Label[] = [];
  const note = (label: Label) => {
    if (opts.labels !== false && (label.op ?? 1) > 0.02) labels.push(label);
  };
  const at = (p: V, text: string, rest: Partial<Label> = {}) =>
    note({ x: p[0], y: p[1], text, ...rest });
  const { people } = state;
  const x0 = q.cx - q.L / 2;
  const x1 = q.cx + q.L / 2;
  const teal = { stroke: TEAL, sw: 1.7, dash: '5 5' };
  const orange = { stroke: ORANGE, sw: 2.1 };
  const rust = { stroke: RUST, sw: 1 };

  // 1 墙外：业务系统的柜子，和穿过开口的那一截路
  const cabinet: Shape[] = [
    shadow(-2.6, 1.7, -1.4, 3.5),
    ...box(
      -2.6,
      1.7,
      0,
      -1.4,
      3.5,
      1.9,
      [
        mix('#fbfaf6', '#f4f8f9', q.sys),
        mix('#f0ede6', '#dde7ea', q.sys),
        mix('#e8e4da', '#cfdbdf', q.sys),
      ],
      q.sys < 0.5 ? { dash: '3 3' } : {},
    ),
  ];
  for (let i = 0; i < 4; i++)
    cabinet.push(
      poly(
        [
          P(-1.4, 1.9, 1.62 - i * 0.42),
          P(-1.4, 3.3, 1.62 - i * 0.42),
          P(-1.4, 3.3, 1.34 - i * 0.42),
          P(-1.4, 1.9, 1.34 - i * 0.42),
        ],
        i === 0 ? TEAL : '#ffffff',
        { sw: 0.7, fo: i === 0 ? 0.32 * q.sys : 0.5 },
      ),
    );
  g.push(...fade(cabinet, lerp(0.45, 1, q.sys)));
  at(P(-2, 2.6, 1.9), room.system, {
    sub: q.sys > 0.5 ? room.sample : room.offline,
    tone: 'ink',
    dy: -8,
  });
  if (q.glass > 0.02)
    g.push(line(P(-1.3, 2.6, 0.9), P(0, 2.6, 0.9), { ...teal, op: q.glass }));
  if (q.leaf > 0.02) {
    g.push(line(P(-1.3, 2.3), P(0.2, 2.3), { ...teal, op: q.leaf }));
    const tip = P(lerp(0.2, -1.25, q.leaf), 2.95);
    g.push(line(P(0.2, 2.95), tip, orange));
    if (q.leaf > 0.3) g.push(head(P(0.2, 2.95), tip, orange));
  }

  // 2 底板与地面
  g.push(
    flat([P(-T, D, -0.14), P(W, D, -0.14), P(W, D, 0), P(-T, D, 0)], '#d9d4c8'),
    flat([P(W, -T, -0.14), P(W, D, -0.14), P(W, D, 0), P(W, -T, 0)], '#cdc7ba'),
    poly([P(0, 0), P(W, 0), P(W, D), P(0, D)], '#fbf8f1'),
  );
  const grid = { stroke: INK, sw: 0.5, op: 0.06 };
  for (let i = 1; i < 6; i++) g.push(line(P(i, 0), P(i, D), grid));
  for (let i = 1; i < 5; i++) g.push(line(P(0, i), P(W, i), grid));

  // 3 左墙：远段、中段（墙、窗台、没有）、近段；右墙
  const wall: [string, string, string] = ['#fffefb', '#eeeae1', '#f6f3ec'];
  g.push(...box(-T, -T, 0, 0, A, H, wall));
  if (q.mid > 0.02) g.push(...box(-T, A, 0, 0, B, q.mid, wall));
  if (q.glass > 0.02)
    g.push({
      k: 'poly',
      pts: pts([
        P(-T / 2, A, q.mid),
        P(-T / 2, B, q.mid),
        P(-T / 2, B, lerp(q.mid, H, clamp(q.glass * 1.4))),
        P(-T / 2, A, lerp(q.mid, H, clamp(q.glass * 1.4))),
      ]),
      fill: 'glass',
      stroke: TEAL,
      sw: 0.9,
      op: q.glass,
    });
  g.push(
    ...box(-T, B, 0, 0, D, H, wall),
    ...box(0, -T, 0, W, 0, H, ['#fffefb', '#f1ede4', '#e6e1d6']),
  );

  // 4 窗：一束光沿地面铺到桌边，只进不出
  if (q.glass > 0.02) {
    g.push(
      flat(
        [
          P(0, A),
          P(0, B),
          P(3 * q.glass, B + 0.9 * q.glass),
          P(3 * q.glass, A + 0.9 * q.glass),
        ],
        'beam',
        {
          op: q.glass,
        },
      ),
    );
    const from = P(0.15, 2.6);
    const to = P(lerp(0.15, Math.max(0.75, x0 - 0.5), q.glass), 2.75);
    g.push(line(from, to, { ...teal, op: q.glass }));
    if (q.glass > 0.5) g.push(head(from, to, { ...teal, op: q.glass }));
    at(P(0, 2.6, H), room.window, {
      tone: 'teal',
      dy: -8,
      op: clamp(q.glass * 2 - 1),
    });
  }
  // 5 门：门扇绕门轴向里推开，写回的线从桌边画过去
  if (q.leaf > 0.02) {
    const phi = (116 * q.leaf * Math.PI) / 180;
    const ex = 1.2 * Math.sin(phi);
    const ey = A + 1.2 * Math.cos(phi);
    g.push(
      poly([P(0, A, 0), P(ex, ey, 0), P(ex, ey, H), P(0, A, H)], '#fffefb', {
        op: clamp(q.leaf * 4),
      }),
    );
    const into = P(
      lerp(0.2, lerp(Math.max(1.3, x0 - 0.5), 1.1, q.deskDoor), q.leaf),
      2.3,
    );
    g.push(line(P(0.2, 2.3), into, { ...teal, op: q.leaf }));
    if (q.leaf > 0.5 && q.deskDoor < 0.5)
      g.push(head(P(0.2, 2.3), into, { ...teal, op: q.leaf }));
    const from = Math.max(1.9, x0 - 0.3);
    const stop = lerp(0.2, 1.78, q.deskDoor);
    const to = lerp(from, stop, q.leaf);
    g.push(line(P(from, 2.95), P(to, 2.95), orange));
    if (q.deskDoor > 0.5 && q.leaf > 0.9) {
      g.push(head(P(from, 2.95), P(to, 2.95), orange));
      g.push(line(P(0.85, 2.95), P(0.2, 2.95), { ...orange, op: q.deskDoor }));
    }
    at(P(0, 2.6, H), room.door, {
      tone: 'accent',
      dy: -8,
      op: clamp(q.leaf * 2 - 1),
    });
    if (q.leaf > 0.9) {
      const v = P(-0.75, 3.2);
      const op = clamp((q.leaf - 0.9) * 10);
      g.push({
        k: 'path',
        d: `M${f(v[0] + 10)} ${f(v[1] + 6)}c-14 16 12 26 22 8`,
        ...rust,
        op,
      });
      g.push(
        head(
          [v[0] + 26, v[1] + 20],
          [v[0] + 32, v[1] + 14],
          { ...rust, op },
          5,
        ),
      );
      at(v, room.undo, { tone: 'accent', dx: -14, dy: 40, minor: true, op });
    }
  }

  // 6 右墙上的一排架子：两个人起，团队模板从墙里滑出来
  if (q.shelf > 0.02) {
    const out = 0.32 * ez(q.shelf);
    const op = clamp(q.shelf * 2.5);
    const shelf = box(2.3, 0, 0.5, 5.5, out, 0.95, [
      '#fffefb',
      '#efe6d8',
      '#e4d9c8',
    ]);
    for (let i = 0; i < 12; i++)
      shelf.push(
        line(P(2.46 + i * 0.26, out, 0.9), P(2.46 + i * 0.26, out, 0.55), {
          stroke: INK,
          sw: 0.7,
          op: i % 3 ? 0.35 : 0.9,
        }),
      );
    g.push(...fade(shelf, op));
    at(P(3.9, 0, H), room.shelf, { dy: -8, minor: true, op });
  }

  // 7 审批台：写回时守在门口，否则守在出口
  const desk = (k: number, ax: number, ay: number): Shape[] => {
    const rise = ez(clamp(k * 1.5));
    const out: Shape[] = [];
    [0.2, 0.62, 1.04].forEach((d, i) => {
      const op = clamp((k - 0.3 - i * 0.18) / 0.25);
      if (op > 0.01)
        out.push(...pawn(ax - 0.34, ay + d, 'ok', op, (1 - ez(op)) * 0.22));
    });
    out.push(
      ...fade(
        [
          shadow(ax, ay, ax + 0.46, ay + 1.24),
          ...box(ax, ay, 0, ax + 0.46, ay + 1.24, 0.6 * rise, [
            '#fdf1e8',
            '#f6dcc9',
            '#efcdb5',
          ]),
        ],
        clamp(k * 3),
      ),
    );
    return out;
  };
  const exitDesk: Shape[] = [];
  if (q.deskDoor > 0.02) {
    const [ax, ay, k] = [1.25, 2.3, q.deskDoor];
    g.push(...desk(k, ax, ay));
    const op = clamp(k * 2 - 1);
    at(P(ax + 0.46, ay, 0.6), room.approvers, {
      tone: 'accent',
      align: 'start',
      dx: 18,
      dy: -10,
      op,
    });
    const v = P(ax + 0.23, ay + 1.24);
    const [a, b]: V[] = [
      [v[0] - 14, v[1] + 2],
      [v[0] - 40, v[1] + 32],
    ];
    g.push(
      line(a, b, { ...rust, dash: '3 3', op }),
      head(a, b, { ...rust, op }, 5),
    );
    at(v, room.exception, { tone: 'accent', dx: -46, dy: 52, minor: true, op });
  }
  if (q.deskExit > 0.02) {
    const [ax, ay, k] = [5.6, 3.66, q.deskExit];
    exitDesk.push(...desk(k, ax, ay));
    const op = clamp(k * 2 - 1);
    at(P(ax + 0.46, ay, 0.6), room.approvers, {
      tone: 'accent',
      align: 'start',
      dx: 14,
      dy: -8,
      op,
    });
    const gone = { stroke: INK, sw: 1.2, op: 0.7 * op };
    const [v, w] = [P(ax + 0.46, ay + 0.86, 0.3), P(ax + 1.12, ay + 0.86, 0.3)];
    exitDesk.push(line(v, w, gone), head(v, w, gone, 6));
    at(w, room.approved, { align: 'start', dx: 8, dy: 8, minor: true, op });
    const [a, b] = [P(ax + 0.46, ay + 0.3, 0.3), P(ax + 0.98, ay + 0.3, 0.3)];
    exitDesk.push(
      line(a, b, { ...rust, dash: '3 3', op }),
      head(a, b, { ...rust, op }, 5),
    );
    at(b, room.exception, {
      tone: 'accent',
      align: 'start',
      dx: 8,
      dy: 8,
      minor: true,
      op,
    });
  }

  // 8 桌子与人：远的先画
  const avoid = q.deskDoor > 0.5 ? 'left' : q.deskExit > 0.5 ? 'right' : null;
  const walkers: Walker[] = [];
  for (let j = 0; j < SEATS; j++) {
    const t = q[`t${j}`] ?? 0;
    if (t <= 0.001) continue;
    const [x, y] = walk(q[`x${j}`], q[`y${j}`], t, { x0, x1, cx: q.cx }, avoid);
    walkers.push({
      x,
      y,
      t,
      you: j === 0,
      // 走的时候一步一颠，落座时停稳
      lift:
        t < 1 ? Math.abs(Math.sin(ez(t) * Math.PI * 4)) * 0.05 * (1 - t) : 0,
    });
  }
  const draw = (w: Walker) =>
    pawn(w.x, w.y, w.you ? 'you' : '', clamp(w.t * 5), w.lift);
  for (const w of walkers) if (w.y < CY) g.push(...draw(w));
  g.push(shadow(x0, CY - q.dep / 2, x1, CY + q.dep / 2, 0.22));
  const leg: [string, string, string] = ['#e0cdb3', '#e0cdb3', '#d2bd9f'];
  const near = CY + q.dep / 2;
  const far = CY - q.dep / 2;
  g.push(
    ...box(x0 + 0.1, near - 0.18, 0, x0 + 0.18, near - 0.1, 0.58, leg),
    ...box(x1 - 0.18, near - 0.18, 0, x1 - 0.1, near - 0.1, 0.58, leg),
    ...box(x1 - 0.18, far + 0.1, 0, x1 - 0.1, far + 0.18, 0.58, leg),
    ...box(x0, far, 0.58, x1, near, 0.7, ['#fffefb', '#ead9c2', '#dfcbb0']),
    poly(
      [
        P(q.cx - 0.62, CY - 0.22, 0.7),
        P(q.cx - 0.2, CY - 0.22, 0.7),
        P(q.cx - 0.2, CY + 0.3, 0.7),
        P(q.cx - 0.62, CY + 0.3, 0.7),
      ],
      '#fffefb',
    ),
  );
  for (let i = 0; i < 3; i++)
    g.push(
      line(
        P(q.cx - 0.55, CY - 0.1 + i * 0.13, 0.7),
        P(q.cx - 0.28, CY - 0.1 + i * 0.13, 0.7),
        { stroke: INK, sw: 0.6, op: 0.7 },
      ),
    );
  // 桌上那枚菱形是 AI，取自 Logo 的形状
  const d0 = P(q.cx + 0.3, CY, 0.7);
  g.push(
    {
      k: 'ellipse',
      cx: f(d0[0] + 3),
      cy: f(d0[1] + 2),
      rx: 11,
      ry: 5,
      fill: 'rgb(40 30 20 / 0.12)',
    },
    {
      k: 'path',
      d: `M${f(d0[0])} ${f(d0[1] - 30)}l11 13l-11 13l-11 -13z`,
      fill: '#f6c3a3',
      stroke: RUST,
      sw: 1,
    },
    {
      k: 'path',
      d: `M${f(d0[0])} ${f(d0[1] - 30)}v26M${f(d0[0] - 11)} ${f(d0[1] - 17)}h22`,
      stroke: RUST,
      sw: 0.7,
      op: 0.6,
    },
  );
  // 「AI」写在桌面上，菱形跟前：不和远侧棋子的头相碰
  at(P(q.cx + 0.66, CY + q.dep / 2 - 0.19, 0.7), 'AI', {
    tone: 'accent',
    minor: true,
  });

  const front = walkers
    .filter((w) => w.y >= CY)
    .sort((a, b) => a.x + a.y - (b.x + b.y));
  const depth = 5.6 + 3.66;
  for (const w of front) if (w.x + w.y < depth) g.push(...draw(w));
  g.push(...exitDesk);
  for (const w of front) if (w.x + w.y >= depth) g.push(...draw(w));

  const you = walkers.find((w) => w.you);
  if (you && you.t >= 1)
    at(P(you.x, you.y), room.you, {
      tone: 'ink',
      align: 'end',
      dx: -16,
      dy: 4,
      minor: true,
    });
  if (q.more > 0.02 && people > SEATS)
    at(P(x1, far, 0.7), `+${people - SEATS}`, {
      tone: 'ink',
      align: 'start',
      dx: 16,
      dy: -4,
      op: q.more,
    });

  // 9 用现有文件：自己带进门
  if (q.sys < 0.98) {
    const op = 1 - q.sys;
    const file = P(1.9, D + 0.75);
    const to = P(x0 - 0.3, near + 1);
    const carried = { stroke: INK, sw: 1, op: 0.65 * op };
    g.push(
      {
        k: 'path',
        d: `M${f(file[0] + 6)} ${f(file[1] - 26)}Q${f(file[0] + 10)} ${f(to[1] + 40)} ${f(to[0])} ${f(to[1])}`,
        ...carried,
        dash: '2 5',
      },
      head([file[0] + 10, to[1] + 40], to, carried, 6),
      {
        k: 'rect',
        x: f(file[0] - 10),
        y: f(file[1] - 22),
        w: 21,
        h: 27,
        fill: '#fffefb',
        stroke: INK,
        sw: 0.9,
        op,
      },
      {
        k: 'path',
        d: `M${f(file[0] - 5)} ${f(file[1] - 13)}h11m-11 5h11m-11 5h7`,
        stroke: INK,
        sw: 0.7,
        op,
      },
    );
    at(file, room.carried[0], {
      sub: room.carried[1],
      align: 'end',
      dx: -18,
      dy: 2,
      minor: true,
      op,
    });
  }
  // 10 成果的去向：没有审批台、也不写回时，复核完由人带走
  if (q.out > 0.02) {
    const v = P(Math.min(x1 + 0.3, 5.7), near + 0.5);
    const r = P(W + 0.3, near + 0.95);
    const gone = { stroke: INK, sw: 1.2, op: 0.7 * q.out };
    // 起点一张小小的成果单，线从它底下引出去
    g.push(
      line([v[0] + 9, v[1] - 2], r, gone),
      head(v, r, gone, 6),
      {
        k: 'rect',
        x: f(v[0] - 8),
        y: f(v[1] - 16),
        w: 16,
        h: 21,
        fill: '#fffefb',
        stroke: INK,
        sw: 0.9,
        op: q.out,
      },
      {
        k: 'path',
        d: `M${f(v[0] - 4)} ${f(v[1] - 9)}h8m-8 4h8m-8 4h5`,
        stroke: INK,
        sw: 0.7,
        op: q.out,
      },
    );
    at(r, people > 1 ? room.handover : room.review, {
      align: 'start',
      dx: 8,
      dy: 8,
      minor: true,
      op: q.out,
    });
  }

  // 11 尺寸线：沿前沿
  if (opts.dim !== false) {
    const l = P(0, D, -0.14);
    const m = P(W, D, -0.14);
    g.push({
      k: 'path',
      d: `M${f(l[0])} ${f(l[1] + 22)}L${f(m[0])} ${f(m[1] + 22)}M${f(l[0])} ${f(l[1] + 15)}v14M${f(m[0])} ${f(m[1] + 15)}v14`,
      stroke: '#6d6961',
      sw: 0.8,
    });
    const count = state.counted === false ? '' : ` · ${people} 人`;
    at(
      [(l[0] + m[0]) / 2 - 40, (l[1] + m[1]) / 2 + 29],
      people === 1 && state.counted !== false
        ? room.desk
        : people <= SEATS
          ? room.studio + count
          : `${people} 人 · ${room.split}`,
      { tone: 'ink', turn: 30 },
    );
  }
  return { shapes: g, labels };
}
