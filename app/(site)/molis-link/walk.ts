// 首屏的一天。五处地方，每处手上做一件 0.5.7 真能做的事。
export const places = [
  {
    name: '工作室',
    minute: 9 * 60 + 41,
    app: '备忘录',
    say: '手机盖在哪儿，哪儿就在手机里。点一下，桌上跟着变。',
  },
  {
    name: '镇上',
    minute: 11 * 60 + 20,
    app: '访达',
    say: '客户问起平面图，从 Mac 里取出来。',
  },
  {
    name: '路上',
    minute: 14 * 60 + 5,
    app: '终端',
    say: '终端停在一个问题上，远控过去答一句，它接着跑。',
  },
  {
    name: '作坊',
    minute: 16 * 60 + 30,
    app: '预览',
    say: '改过的图纸拍一张，存成 PDF，放回 Mac 桌上。',
  },
  {
    name: '海边',
    minute: 18 * 60 + 36,
    app: '备忘录',
    say: '最后一项也勾掉。回去看，桌上已经勾好了。',
  },
] as const;
export const LAST = places.length - 1;

/** 走到 w（0 到 1）时几点了 */
export function timeAt(w: number) {
  const x = Math.max(0, Math.min(LAST, w * LAST));
  const i = Math.min(LAST - 1, Math.floor(x));
  const m = Math.round(
    places[i].minute + (places[i + 1].minute - places[i].minute) * (x - i),
  );
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

export const chores = [
  { name: '投影对好焦', who: '阿禾', by: '9:00', done: true },
  { name: '音箱充满电', who: '小林', by: '9:30', done: true },
  { name: '放映单印二十份', who: '小林', by: '11:00', done: false },
  { name: '坐垫搬上车', who: '老周', by: '15:00', done: true },
  { name: '幕布送到草坡', who: '老周', by: '18:00', done: false },
] as const;

/** 桌上那扇窗，相对舞台左上角，单位是 1300 宽时的像素 */
export const WIN = { x: 500, y: 62, w: 722, h: 372 };
/** 清单在窗里的位置 */
export const ROW = { top: 122, h: 46, name: 30, who: 470, by: 560, tick: 668 };
/** 同一张清单贴合手机时的位置，相对屏幕玻璃 */
export const FIT = { top: 206, h: 52, name: 18, sub: 21, tick: 238, title: 150 };
/** 手机的高和起止位置（中心） */
export const HAND = { h: 590, from: 1060, to: 292, y: 316 };
/** 长卷按 700 高显示时的宽，和舞台里露出来的位置 */
export const SCROLL = { w: 4200, h: 700, y: -20 };
