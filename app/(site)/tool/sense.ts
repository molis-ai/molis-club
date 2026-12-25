// 看懂光标停的地方是什么：一个词、一句话、一段。全是纯函数，测试在 tests/tool.test.mjs。

export type Span = { start: number; end: number };

const cut = (text: string, granularity: 'word' | 'sentence') => [
  ...new Intl.Segmenter('zh', { granularity }).segment(text),
];

/** 几个字：一个汉字、一个字母都算一个 */
export const length = (text: string) => Array.from(text).length;

/** 去掉两头的空白 */
const trim = (text: string, start: number, end: number): Span | null => {
  while (start < end && /\s/.test(text[start]!)) start++;
  while (end > start && /\s/.test(text[end - 1]!)) end--;
  return end > start ? { start, end } : null;
};

/** 停在第几个字上，就取那个词；停在标点或空格上，取左边最近的词 */
export function wordAt(text: string, offset: number): Span | null {
  let near: Span | null = null;
  for (const part of cut(text, 'word')) {
    if (part.index > offset && near) break;
    if (part.isWordLike)
      near = { start: part.index, end: part.index + part.segment.length };
  }
  return near;
}

export function sentenceAt(text: string, offset: number): Span | null {
  const parts = cut(text, 'sentence');
  const part =
    parts.find((p) => offset < p.index + p.segment.length) ?? parts.at(-1);
  return part ? trim(text, part.index, part.index + part.segment.length) : null;
}

export const isEnglish = (text: string) =>
  (text.match(/[a-z]/gi) ?? []).length > text.replace(/\s/g, '').length / 2;

/** 统计文字：字符、非空白字符、词、行，和产品的「统计文字」同样四项 */
export function tally(text: string): [number, number, number, number] {
  return [
    length(text),
    length(text.replace(/\s/g, '')),
    cut(text, 'word').filter((part) => part.isWordLike).length,
    text.split('\n').length,
  ];
}

/** 整理空白：并掉多余的空格，去掉中文和标点两边的空格 */
export const tidy = (text: string) =>
  text
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?([，。、；：！？（）]) ?/g, '$1')
    .replace(/([㐀-鿿]) (?=[㐀-鿿])/g, '$1')
    .trim();

export type Row = { zh: string; pots: number; price: number };

/** 每行的小计，和总数。钱按分算，不留小数误差 */
export function sheet(rows: readonly Row[]) {
  const lines = rows.map(({ zh, pots, price }) => ({
    name: zh,
    pots,
    price: price.toFixed(2),
    sum: ((pots * Math.round(price * 100)) / 100).toFixed(2),
  }));
  return {
    lines,
    pots: rows.reduce((n, row) => n + row.pots, 0),
    sum: (
      rows.reduce((n, row) => n + row.pots * Math.round(row.price * 100), 0) /
      100
    ).toFixed(2),
  };
}

/** 账本里选中的几格：几格、合计、平均。按分算 */
export type Cell = [row: number, column: number];
export function tallyCells(
  rows: readonly (readonly (string | number)[])[],
  [[r1, c1], [r2, c2]]: [Cell, Cell],
) {
  const picked = rows
    .slice(Math.min(r1, r2), Math.max(r1, r2) + 1)
    .flatMap((row) => row.slice(Math.min(c1, c2), Math.max(c1, c2) + 1))
    .filter((value) => typeof value === 'number');
  const cents = picked.reduce((n, value) => n + Math.round(value * 100), 0);
  return {
    cells: picked.length,
    sum: cents / 100,
    average: picked.length ? cents / picked.length / 100 : 0,
  };
}
/** 一句话里的算式。和产品认算式的规则一样：加减除两边要有空格，免得把日期当成算式 */
const EXPRESSION =
  /(?<![\p{L}\d.,])\d+(?:\.\d+)?(?:(?:\s*[+×*÷]\s*|\s+[-/]\s+)\d+(?:\.\d+)?)+(?![\p{L}\d])/u;
export const expressionIn = (text: string) => EXPRESSION.exec(text)?.[0] ?? '';

/** 先乘除，后加减。结果最多留两位小数 */
export function evaluate(expression: string): number {
  const parts = expression.match(/\d+(?:\.\d+)?|[+\-×*÷/]/g) ?? [];
  const sums = [Number(parts[0])];
  for (let i = 1; i < parts.length; i += 2) {
    const n = Number(parts[i + 1]);
    const last = sums.length - 1;
    if (parts[i] === '+') sums.push(n);
    else if (parts[i] === '-') sums.push(-n);
    else if (parts[i] === '÷' || parts[i] === '/') sums[last]! /= n;
    else sums[last]! *= n;
  }
  return Number(sums.reduce((a, b) => a + b, 0).toFixed(2));
}

/** 伦敦的几点，是北京的几点。换苗会在五月，那时伦敦是夏令时，交给浏览器自带的时区表去算 */
export function toBeijing(text: string): string {
  const [, hour = '0', minute = '0'] = /(\d{1,2}):(\d{2})/.exec(text) ?? [];
  const clock = (at: Date, timeZone: string) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(at);
  // 2027 年 5 月 20 日，周四
  const at = new Date(Date.UTC(2027, 4, 20, Number(hour), Number(minute)));
  const there = Number(clock(at, 'Europe/London').slice(0, 2));
  at.setUTCHours(at.getUTCHours() - (there - Number(hour)));
  return clock(at, 'Asia/Shanghai');
}

/** 长度换算，换出来的数和产品的「换算单位」一样按英寸 2.54 厘米算 */
export const toCm = (text: string) =>
  `${Number((parseFloat(text) * 2.54).toFixed(2))} cm`;

export const money = (value: number) => value.toFixed(2);

export const csv = (rows: readonly (readonly (string | number)[])[]) =>
  rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell);
          return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
        })
        .join(','),
    )
    .join('\r\n');

export const fileSize = (bytes: number) =>
  bytes >= 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1e3))} KB`;
