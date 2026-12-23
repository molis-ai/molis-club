import { accounts } from '../../../content/site/work-desktop';

// 简报缩略图、创作台曲线和生成时的付款标记共用同一套坐标。
const history = [
  0, 4, 5, 8, 15, 16, 17, 23, 24, 24, 32, 34, 39, 46, 49, 50, 52, 59, 60, 68,
];
export const x = (day: number) => 44 + (day - 1) * 20;
export const y = (amount: number) => 284 - amount * 2.17;
export const pivot = x(history.length);
export const end = x(30);
export const start = y(accounts.received);
export const recorded = history
  .map((value, i) => {
    if (!i) return 'M' + x(1) + ' ' + y(0);
    const mid = x(i) + 10;
    return (
      'C' +
      mid +
      ' ' +
      y(history[i - 1]) +
      ' ' +
      mid +
      ' ' +
      y(value) +
      ' ' +
      x(i + 1) +
      ' ' +
      y(value)
    );
  })
  .join('');

const forecastPoints = (total: number) => [
  [pivot, start],
  [pivot + 84, start - Math.min(8, (start - y(total)) / 2)],
  [end - 88, y(total)],
  [end, y(total)],
];

export function trend(total: number) {
  const [a, b, c, d] = forecastPoints(total);
  return (
    'M' +
    a.join(' ') +
    ' C' +
    b.join(' ') +
    ' ' +
    c.join(' ') +
    ' ' +
    d.join(' ')
  );
}

export function confirmedPoint(index: number) {
  const t = (index + 1) / accounts.confirmed;
  const u = 1 - t;
  const [a, b, c, d] = forecastPoints(accounts.received + accounts.confirmed);
  return [0, 1].map(
    (axis) =>
      u ** 3 * a[axis] +
      3 * t * u ** 2 * b[axis] +
      3 * t ** 2 * u * c[axis] +
      t ** 3 * d[axis],
  );
}
