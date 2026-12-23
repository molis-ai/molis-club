// 用固定区的实际行程定位。滚轮、键盘和三个章节入口共用同一条时间线。
// 读简报 → 核实 → 设计 → 生成 → 修改 → 保留 → 逐项确认。
const starts = [0, 0.16, 0.46, 0.73, 1.23, 1.72, 2.08, 2.39, 2.69] as const;
export const firstBeat = [0, 2, 6] as const;
export const boundaries = [...firstBeat.map((i) => starts[i]), 3];
export function chapterFor(beat: number) {
  return beat < firstBeat[1] ? 0 : beat < firstBeat[2] ? 1 : 2;
}

export function readProgress(offset: number, travel: number) {
  const progress =
    travel > 0 ? Math.min(3, Math.max(0, (-offset / travel) * 3)) : 0;
  return {
    progress,
    beat: starts.filter((start) => start <= progress).length - 1,
  };
}

export function stepPosition(beat: number) {
  // 留出取整误差，点击不会落在相邻画面的临界点。
  return starts[beat] + 0.055;
}
