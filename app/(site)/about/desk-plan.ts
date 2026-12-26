import { rand } from './rand';

// 54 张卡在桌上的摆法。位置写成 0–1（占可摆范围的比例），宽屏九列、手机十一列（横着划），歪斜和错落按名字算，
// 服务端和浏览器一样。筛选时，选中的那几张收拢成整齐的几排。

export type Spot = { x: number; y: number; r: number; z: number };

export const WIDE = 9;
export const NARROW = 11;

/** 随手摊开：大致成行，左右上下各错一点 */
export function scatter(names: string[], columns: number): Spot[] {
  const rows = Math.ceil(names.length / columns);
  return names.map((name, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const nudge = (salt: number) => rand(name, salt) - 0.5;
    const x = (column + nudge(1) * 0.32) / (columns - 1);
    const y =
      (row + nudge(2) * 0.24 + (column % 2 ? 0.07 : -0.03)) / (rows - 1);
    return {
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
      r: nudge(3) * 13,
      z: Math.round(rand(name, 4) * 50),
    };
  });
}

/** 收拢：选中的几张排整齐，靠中间放；单位是「一张卡加间距」 */
export function gather(count: number, columns: number) {
  const across = Math.min(columns, count);
  const down = Math.ceil(count / across);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / across);
    const inRow = row === down - 1 ? count - row * across : across;
    return {
      x: (index % across) - (inRow - 1) / 2,
      y: row - (down - 1) / 2,
    };
  });
}

/** 收拢时排几列：少的排得宽松，多的铺开 */
export const gatherColumns = (count: number, narrow: boolean) => {
  if (narrow) return count > 12 ? 8 : count > 6 ? 4 : Math.min(3, count);
  if (count > 20) return 8;
  return count > 6 ? 4 : count > 4 ? 3 : count;
};
