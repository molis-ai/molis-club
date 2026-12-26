import screens from '../../../content/site/handbooks/screens.json';
import type { Box, Screen, Stop } from '../../../content/site/handbooks/types';

export const sizeOf = (screen: Screen) =>
  screens[screen.image] as [width: number, height: number];
export const srcOf = (screen: Screen) =>
  '/site/handbooks/' + screen.image + '.webp';
/** 手机截图，窄到不用放大就能读。 */
export const isNarrow = (screen: Screen) => sizeOf(screen)[0] < 500;
/** 四周留了透明边的原生窗口截图，不再加白底和描边。 */
export const isWindow = (screen: Screen) => sizeOf(screen)[0] === 2320;

// 截图来自不同倍率的屏幕：同样一行界面文字，在图里有多少像素高。
const textHeight = (screen: Screen) =>
  screen.terminal
    ? 35
    : screen.image.startsWith('drop-')
      ? 24
      : screen.image.startsWith('link-')
        ? 14
        : 19;

/** 截图里露出来的那一块，单位是图的像素。 */
export type Region = { x: number; y: number; w: number; h: number };

export function around(boxes: readonly Box[], [W, H]: [number, number]) {
  const left = Math.min(...boxes.map(([x]) => x));
  const top = Math.min(...boxes.map(([, y]) => y));
  const right = Math.max(...boxes.map(([x, , w]) => x + w));
  const bottom = Math.max(...boxes.map(([, y, , h]) => y + h));
  return {
    x: (left / 100) * W,
    y: (top / 100) * H,
    w: ((right - left) / 100) * W,
    h: ((bottom - top) / 100) * H,
  };
}

const within = (value: number, max: number) =>
  Math.max(0, Math.min(value, max));

/** 缩略全图放在哪一角：挑和标记重叠最少的，一样时放右下。 */
function clearest(screen: Screen, stop: Stop, region: Region) {
  const size = sizeOf(screen);
  const w = 0.24 * region.w;
  const h = (w * size[1]) / size[0] + 0.03 * region.w;
  const cover = ([vertical, side]: string[]) => {
    const x = side === 'left' ? region.x : region.x + region.w - w;
    const y = vertical === 'top' ? region.y : region.y + region.h - h;
    return stop.boxes
      .map((box) => around([box], size))
      .reduce(
        (sum, mark) =>
          sum +
          Math.max(0, Math.min(x + w, mark.x + mark.w) - Math.max(x, mark.x)) *
            Math.max(0, Math.min(y + h, mark.y + mark.h) - Math.max(y, mark.y)),
        0,
      );
  };
  return ['bottom-right', 'top-right', 'bottom-left', 'top-left']
    .map((corner) => ({ corner, hidden: cover(corner.split('-')), room: h }))
    .reduce((best, next) => (next.hidden < best.hidden ? next : best));
}
export const clearCorner = (screen: Screen, stop: Stop, region: Region) =>
  clearest(screen, stop, region).corner;

/** 放大后取景框里装多少：先保证界面文字读得清，再把整处标记装进去。 */
function look(
  screen: Screen,
  stop: Stop,
  frame: {
    width: number;
    text: number;
    atLeast: number;
    wide: number;
    tall: number;
  },
): Region {
  const [W, H] = sizeOf(screen);
  const mark = around(stop.boxes, [W, H]);
  // 除以屏幕上的字高，就是取景框该装下的图宽。
  const unit = frame.width * textHeight(screen);
  const edge = (unit / frame.text) * 0.045;
  // 手机上字小到读不清时不再缩，宁可只露出一端。
  const most = Math.min(W, unit / frame.atLeast);
  let w = Math.min(most, Math.max(mark.w + 2 * edge, unit / frame.text));
  let h = Math.max(w / frame.wide, mark.h + 2 * edge);
  if (w / h < frame.tall) w = Math.min(W, h * frame.tall);
  h = Math.min(H, h, w / frame.tall);
  const fits = mark.w + edge <= w;
  const x = fits
    ? mark.x + mark.w / 2 - w / 2
    : stop.end
      ? mark.x + mark.w + edge - w
      : mark.x - edge;
  // 标记靠上放，下面空出来给角上的缩略全图。
  const y = mark.y - Math.min(edge * 1.5, Math.max(edge, (h - mark.h) / 2));
  const region = { x: within(x, W - w), y: within(y, H - h), w, h };
  // 标记占满取景框时往下多露一截，好放缩略全图。
  const { hidden, room } = clearest(screen, stop, region);
  if (hidden)
    region.h = Math.min(
      H - region.y,
      Math.max(h, mark.y + mark.h + room - region.y),
    );
  return region;
}

const desktop = { width: 626, text: 15, atLeast: 5, wide: 2.05, tall: 1.05 };
const phone = { width: 334, text: 11.5, atLeast: 7.6, wide: 1.5, tall: 0.86 };
export const lookOnDesktop = (screen: Screen, stop: Stop) =>
  look(screen, stop, desktop);
export const lookOnPhone = (screen: Screen, stop: Stop) =>
  look(screen, stop, phone);

/** 交给样式的几个数：放大倍数、位移和取景框比例。 */
export function placing(screen: Screen, region: Region, prefix = '') {
  const [W, H] = sizeOf(screen);
  const round = (value: number) => Number(value.toFixed(3));
  return {
    [`--${prefix}z`]: round(W / region.w),
    [`--${prefix}x`]: round((-100 * region.x) / W) + '%',
    [`--${prefix}y`]: round((-100 * region.y) / H) + '%',
    [`--${prefix}r`]: round(region.w / region.h),
  };
}

export const boxStyle = ([x, y, w, h]: Box) => ({
  left: x + '%',
  top: y + '%',
  width: w + '%',
  height: h + '%',
});
