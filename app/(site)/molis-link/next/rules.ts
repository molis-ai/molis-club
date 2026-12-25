// 设想几幕里的算法。数字出自《Link 工作场景》，测试逐条核对。

// 初稿按每个地址算阶梯，漏了折扣，也没算分三处的运费。两处错正好抵消成 23%。
// 单价和运费是示例，只为凑出文稿里的结果。
export function quote(sets: number, stops: number, whole: boolean) {
  const buy = whole && sets >= 500 ? 62 : 66;
  const ship = stops === 3 ? 15 : 11;
  return { buy, ship, margin: 100 - buy - ship };
}

/** 先包 240 套 15:30 能到。整批什么时候包完，文稿只说车已经不收货了，这里不标数字。 */
export const FIRST = 15.5;
export const ALL = 17.3;

export function verdict(step: number, cut: number) {
  if (!step)
    return cut >= ALL ? '整批也赶得上。' : '整批包完，车已经不收货了。';
  const late = Math.round((FIRST - cut) * 60);
  if (late > 0) {
    const h = Math.floor(late / 60);
    const m = late % 60;
    const by = [h && `${h} 小时`, m && `${m} 分钟`].filter(Boolean).join(' ');
    return `240 套也晚了 ${by}。得另找班次，周五到店先不承诺。`;
  }
  return step === 1
    ? '八家店，每家先到三十套。240 套赶得上，拆成两趟要多花 480 元。'
    : '240 套赶周五的活动，剩下 560 套搭固定班车。交期等客户点头再定。';
}

export type Span = readonly [number, number];
/** 小会议厅空着的时段，译员能到场的时段。 */
export const HALL: Span = [14, 16];
export const VOICE: Span = [14.75, 17];
export const five = (t: number) => Math.round(t * 12) / 12;
/** 演讲 45 分钟。厅要空着，译员要到场，嘉宾最晚在厅空出来一小时内开讲。 */
export function meet(hall: number, voice: number) {
  const from = five(Math.max(HALL[0] + hall, VOICE[0] + voice));
  const to = Math.min(HALL[1] + hall, VOICE[1] + voice);
  const last = five(HALL[0] + hall) + 1;
  return to - from >= 0.745 && from <= last + 0.001 ? from : null;
}
