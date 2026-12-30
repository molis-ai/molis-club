/**
 * 五屏是同一条河谷的五个机位，从清晨走到夜里。画面由 specs/cli-rebuild/painter 画出来，
 * 河道的走向在这里和画画的程序里必须一致，否则字会流到岸上。
 */
export type View = {
  /** 画面左下角在画布里的位置，和画面的高 */
  x0: number;
  y0: number;
  wh: number;
  /** 机位沿河往下走了多远，往旁边挪了多少 */
  zo: number;
  xo: number;
  night?: boolean;
};

export const views: View[] = [
  { x0: 1.41, y0: 0.02, wh: 0.8, zo: 0, xo: 0 },
  { x0: 1.67, y0: 0.02, wh: 0.8, zo: 2.4, xo: -0.6 },
  { x0: 1.67, y0: 0.02, wh: 0.8, zo: 5, xo: -0.2 },
  { x0: 1.55, y0: 0.02, wh: 0.8, zo: 9.2, xo: 0.01 },
  { x0: 1.67, y0: 0.02, wh: 0.8, zo: 13.4, xo: 0.2, night: true },
];

/** 底图的宽高比 */
export const ASPECT = 2656 / 1280;
/** 河面一行放几个字 */
export const COLS = 38;
