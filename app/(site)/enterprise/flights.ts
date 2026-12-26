import type { PersonId } from '../../../content/site/enterprise-studio';
import { box, matrix, mix, type Quad } from './optics';
import { project, screenAt, type Shape, type V3, type ViewId } from './views';

// 屋里的动只有三样：一张纸条从一处走到另一处（fly），送到的那块屏亮一下、多一行（land），工作台从一块屏上展开（unfold）。
// 纸条走的是屋里真实的三维弧线，近大远小；都用 Web Animations 画，只动 transform、透明度和线的长度。
// 减少动态时不调用这里（见 room.tsx 的 useStage）。

/** 屏幕写成「人-第几块」，也可以给屋里任意一点 */
export type Place = `${PersonId}-${number}` | V3;
export type Slip = {
  text?: string;
  /** 谁递出来的：头像 */
  face?: PersonId;
  tone?: string;
  /** 跟在后面的几张 */
  tails?: readonly string[];
  ms?: number;
  lift?: number;
  /** 便签：整张用这个颜色 */
  note?: boolean;
  /** 走过的线留下来 */
  keep?: boolean;
  /** 到了那儿被挡回来；挡住的那一刻叫一声 */
  stop?: () => void;
};

/** 每个人衣服的颜色，画里和界面里是同一个 */
export const tones: Record<PersonId, string> = {
  me: '#d08445',
  lin: '#b5523f',
  zhou: '#44759c',
  su: '#8067a6',
  chen: '#4f8564',
};

const STEPS = 40;
export const shape = (): Shape =>
  matchMedia('(max-width: 700px)').matches ? 'tall' : 'wide';
/** 窗口叠在画上；否则排在画下面 */
export const roomy = () => matchMedia('(min-width: 1024px)').matches;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const spotOf = (place: Place): V3 => {
  if (typeof place !== 'string') return place;
  const [person, index] = place.split('-');
  return screenAt(person as PersonId, Number(index));
};
const toneOf = (place: Place) =>
  typeof place === 'string'
    ? tones[place.split('-')[0] as PersonId]
    : '#b98a5a';

/** 抬起来、朝我们鼓一点的弧线 */
function curve(a: V3, b: V3, lift: number) {
  const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const top: V3 = [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2 + (0.7 + far * 0.2) * lift,
    (a[2] + b[2]) / 2 - 0.35,
  ];
  return (t: number): V3 =>
    [0, 1, 2].map(
      (i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * top[i] + t * t * b[i],
    ) as unknown as V3;
}

/** 一块屏收到东西：亮一下，顶上多一行 */
export function land(set: HTMLElement, place: Place, tone = toneOf(place)) {
  if (typeof place !== 'string') return;
  for (const node of set.querySelectorAll<SVGGElement>(
    `[data-scr="${place}"]`,
  )) {
    const wash = node.querySelector('.en-wash');
    wash?.animate(
      [{ opacity: 0 }, { opacity: 0.62, offset: 0.16 }, { opacity: 0 }],
      1900,
    );
    const rows = node.querySelectorAll<SVGElement>('.en-row');
    const turn = Number(node.dataset.turn ?? 0);
    const row = rows[turn % rows.length];
    if (!row) continue;
    node.dataset.turn = String(turn + 1);
    row.style.fill = tone;
    row.animate(
      [
        { transform: 'scaleX(0)', opacity: 0 },
        { transform: 'scaleX(1)', opacity: 1 },
      ],
      { duration: 620, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'forwards' },
    );
  }
}

function paper(
  air: Element,
  slip: Slip,
  text: string | undefined,
  tail: boolean,
  tone: string,
) {
  const wrap = document.createElement('span');
  wrap.className = 'en-slip';
  const body = document.createElement('span');
  body.style.setProperty('--c', tone);
  if (!text) body.dataset.bare = '';
  else {
    if (tail) body.dataset.tail = '';
    if (slip.note) body.dataset.note = '';
    if (slip.face && !tail) {
      const face = document.createElement('img');
      face.src = `/site/home-avatar-${slip.face}-160.webp`;
      face.alt = '';
      body.appendChild(face);
    }
    body.append(text);
  }
  wrap.appendChild(body);
  air.appendChild(wrap);
  return wrap;
}

/** 走过的线，露出多长跟着纸条 */
function trail(
  set: HTMLElement,
  points: { x: number; y: number }[],
  tone: string,
) {
  const layer = set.querySelector('.en-trails g');
  if (!layer) return null;
  const reach = [0];
  for (let i = 1; i < points.length; i += 1)
    reach.push(
      reach[i - 1] +
        Math.hypot(
          points[i].x - points[i - 1].x,
          points[i].y - points[i - 1].y,
        ),
    );
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    'M' + points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L'),
  );
  path.style.stroke = tone;
  layer.appendChild(path);
  return { path, reach };
}

/** 一张纸条从一处走到另一处。走完才算完；signal 断了就地收走 */
export async function fly(
  set: HTMLElement,
  view: ViewId,
  from: Place,
  to: Place,
  slip: Slip = {},
  signal?: AbortSignal,
) {
  const air = set.querySelector('.en-air');
  const canvas = set.querySelector('.en-canvas');
  if (!air || !canvas || signal?.aborted) return;
  const { width, height } = canvas.getBoundingClientRect();
  const { ms = 2300, lift = 1, tails = [], stop, keep } = slip;
  const tone = slip.tone ?? toneOf(from);
  const path = curve(spotOf(from), spotOf(to), lift);
  const now = shape();
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const { x, y, depth } = project(view, path(ease(i / STEPS)), now);
    return { x: (x / 100) * width, y: (y / 100) * height, depth };
  });
  const line = slip.text ? trail(set, points, tone) : null;
  const side = points[STEPS].x > points[0].x ? 1 : -1;
  const frames = (keepEnd: boolean): Keyframe[] =>
    points.map(({ x, y, depth }, i) => {
      const t = i / STEPS;
      const out = keepEnd ? 1 : Math.min(1, (1 - t) / 0.15);
      const grow = Math.min(1, t / 0.15, out);
      const size =
        (0.24 + 0.76 * grow * grow * (3 - 2 * grow)) *
        Math.max(0.8, Math.min(1.1, 7.4 / depth));
      const tilt = side * 3.4 * Math.cos(Math.PI * ease(t));
      return {
        offset: t,
        opacity: t === 0 || (t === 1 && !keepEnd) ? 0 : 1,
        transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${tilt.toFixed(1)}deg) scale(${size.toFixed(3)})`,
      };
    });
  const nodes = [
    paper(air, slip, slip.text, false, tone),
    ...tails.map((text) => paper(air, slip, text, true, tone)),
  ];
  const moves: Animation[] = nodes.map((node, i) =>
    node.animate(frames(Boolean(stop)), {
      duration: ms,
      delay: i * ms * 0.135,
      fill: 'both',
    }),
  );
  if (line)
    moves.push(
      line.path.animate(
        line.reach.map((length, i) => ({
          offset: i / STEPS,
          strokeDasharray: `${length.toFixed(1)} 9999`,
        })),
        { duration: ms, fill: 'both' },
      ),
    );
  const clear = () => {
    for (const move of moves) move.cancel();
    for (const node of nodes) node.remove();
    line?.path.remove();
  };
  signal?.addEventListener('abort', clear, { once: true });
  try {
    await moves[0].finished;
    if (stop) {
      stop();
      await bounce(set, nodes[0], points[STEPS], frames(true));
    } else land(set, to, tone);
    await Promise.all(
      moves
        .slice(1, nodes.length)
        .map((move) => move.finished.then(() => land(set, to, tone))),
    );
  } catch {
    return;
  } finally {
    signal?.removeEventListener('abort', clear);
    for (const node of nodes) node.remove();
  }
  if (!line) return;
  if (keep) {
    line.path.dataset.keep = '';
    return;
  }
  line.path
    .animate({ opacity: 0 }, { duration: 900, fill: 'forwards' })
    .finished.then(
      () => line.path.remove(),
      () => line.path.remove(),
    );
}

/** 撞在一道看不见的门上：红一下、晃一晃，原路退回去 */
async function bounce(
  set: HTMLElement,
  node: HTMLElement,
  { x, y }: { x: number; y: number },
  frames: Keyframe[],
) {
  const door = document.createElement('i');
  door.className = 'en-door';
  door.style.left = `${x}px`;
  door.style.top = `${y}px`;
  set.querySelector('.en-air')!.appendChild(door);
  node.dataset.stop = '';
  const end = String(frames.at(-1)!.transform);
  try {
    await node.animate(
      [0, 5, -4, 3, -1.5, 0].map((turn) => ({
        transform: `${end} rotate(${turn}deg)`,
      })),
      { duration: 760, fill: 'both' },
    ).finished;
    await node.animate(
      frames
        .toReversed()
        .map((frame) => ({ ...frame, offset: 1 - Number(frame.offset) })),
      { duration: 1250, fill: 'both' },
    ).finished;
  } finally {
    door.remove();
  }
}

export const forgetTrails = (set: HTMLElement) => {
  for (const path of set.querySelectorAll('.en-trails path[data-keep]'))
    path.remove();
};

/** 画面上一个百分比四边形，换成相对某个元素左上角的像素 */
function onNode(set: HTMLElement, node: HTMLElement, quad: Quad): Quad {
  const canvas = set.querySelector('.en-canvas')!.getBoundingClientRect();
  const base = node.getBoundingClientRect();
  return quad.map(({ x, y }) => ({
    x: canvas.left + (x / 100) * canvas.width - base.left,
    y: canvas.top + (y / 100) * canvas.height - base.top,
  })) as unknown as Quad;
}

/** 工作台从一块屏上展开；back 时收回那块屏里 */
export function unfold(
  set: HTMLElement,
  node: HTMLElement,
  from: Quad,
  back = false,
) {
  for (const old of node.getAnimations()) if (old.id === 'unfold') old.cancel();
  const { width, height } = node.getBoundingClientRect();
  const start = onNode(set, node, from);
  const end = box(0, 0, width, height);
  const frames: Keyframe[] = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return {
      offset: t,
      transformOrigin: '0 0',
      transform: matrix(width, height, mix(start, end, 1 - (1 - t) ** 3.2)),
      opacity: Math.min(1, t * 5),
    };
  });
  return node.animate(
    back
      ? frames
          .toReversed()
          .map((frame) => ({ ...frame, offset: 1 - Number(frame.offset) }))
      : frames,
    {
      duration: back ? 460 : 720,
      fill: 'backwards',
      id: 'unfold',
      easing: 'linear',
    },
  );
}
