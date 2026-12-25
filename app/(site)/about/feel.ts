// 同一只开关的三稿。手感全由这组数决定：旋钮怎么走、提示什么时候出来、下面那条曲线怎么画，都从这里算，
// 所以画出来的曲线就是手上真实的那一下（tests/about-page.test.mjs 核对）。

export type Draft = {
  name: string;
  /** 一句话说清哪里不对，或者对在哪 */
  note: string;
  /** 旋钮走完全程多少毫秒；0 是没有行程，啪一下到位 */
  travel: number;
  /** 冲过头多少（占全程的比例），和回来要多少毫秒 */
  overshoot: number;
  recoil: number;
  /** 提示比旋钮落定晚多少毫秒；负数是抢先 */
  toast: number;
  /** 走法：匀速，或者全站那条「像东西落定」的曲线 */
  ease: 'linear' | 'settle';
  /** 手指按着能不能拖着走 */
  follows: boolean;
};

export const drafts: Draft[] = [
  {
    name: '第 1 稿',
    note: '没有行程，啪一下就过去了',
    travel: 0,
    overshoot: 0,
    recoil: 0,
    toast: 0,
    ease: 'linear',
    follows: false,
  },
  {
    name: '第 4 稿',
    note: '旋钮还在路上，提醒先到了',
    travel: 190,
    overshoot: 0.2,
    recoil: 80,
    toast: -170,
    ease: 'linear',
    follows: false,
  },
  {
    name: '定稿',
    note: '落定了才说话',
    travel: 520,
    overshoot: 0,
    recoil: 0,
    toast: 120,
    ease: 'settle',
    follows: true,
  },
];

/** 曲线图的横轴走多少毫秒 */
export const WINDOW = 760;

/** 全站那条缓动曲线 cubic-bezier(0.2, 0.7, 0.1, 1) */
export function settle(x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    if (at(0.2, 0.1, mid) < x) low = mid;
    else high = mid;
  }
  return at(0.7, 1, (low + high) / 2);
}

/** 拨下去 ms 毫秒时旋钮走到哪（0 起点，1 终点；超过 1 是冲过头） */
export function position(draft: Draft, ms: number) {
  if (ms < 0) return 0;
  if (ms < draft.travel) {
    const x = ms / draft.travel;
    return (draft.ease === 'settle' ? settle(x) : x) * (1 + draft.overshoot);
  }
  const back = ms - draft.travel;
  if (back < draft.recoil)
    return 1 + draft.overshoot * (1 - back / draft.recoil);
  return 1;
}

/** 旋钮落定、提示出来，各在第几毫秒 */
export const landing = (draft: Draft) => draft.travel + draft.recoil;
export const toastAt = (draft: Draft) => landing(draft) + draft.toast;

/** 曲线图：横轴时间、纵轴旋钮的位置；返回折线和提示出来的那一点 */
export function trace(draft: Draft, width: number, height: number) {
  const base = height - 3;
  const top = 9;
  const lead = 60;
  const px = (ms: number) => ((ms + lead) / (WINDOW + lead)) * width;
  const py = (value: number) => base - value * (base - top);
  const points: [number, number][] = [
    [0, base],
    [px(0), base],
  ];
  for (let ms = 0; ms <= WINDOW; ms += 10)
    points.push([px(ms), py(position(draft, ms))]);
  return {
    d: `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`,
    start: px(0) / width,
    dot: { x: px(toastAt(draft)), y: py(position(draft, toastAt(draft))) },
  };
}
