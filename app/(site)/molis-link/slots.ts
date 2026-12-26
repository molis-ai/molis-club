// 两家公司只露出愿意承诺的那一格。数字出自《Link 工作场景》场景 06，测试逐条核对。
export type Span = readonly [number, number];
/** 小会议厅空着的时段，译员能到场的时段。 */
export const HALL: Span = [14, 16];
export const VOICE: Span = [14.75, 17];
/** 演讲 45 分钟 */
const TALK = 0.75;
export const five = (t: number) => Math.round(t * 12) / 12;
export const clock = (t: number) => {
  const m = Math.round(t * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
const move = (span: Span, by: number): Span => [span[0] + by, span[1] + by];

/** 光能穿过去的一段，和能不能定下来。嘉宾最晚在厅空出来一小时内开讲。 */
export function meet(hall: number, voice: number) {
  const a = move(HALL, hall);
  const b = move(VOICE, voice);
  const from = Math.max(a[0], b[0]);
  const to = Math.min(a[1], b[1]);
  if (to - from < 0.02) return { lit: null, start: null, why: '两边还没对上' };
  const lit: Span = [from, to];
  if (to - from < TALK - 0.005)
    return { lit, start: null, why: `只对上 ${Math.round((to - from) * 60)} 分钟，讲不完` };
  if (from > a[0] + 1.005)
    return { lit, start: null, why: `嘉宾最晚 ${clock(five(a[0]) + 1)} 开讲` };
  return { lit, start: five(from), why: `讲 45 分钟，到 ${clock(five(from) + TALK)}` };
}
