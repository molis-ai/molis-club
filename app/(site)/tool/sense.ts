// 看懂光标停的地方是什么：一个词、一句话，以及本机文字统计与表格合计。全是纯函数，测试在 tests/tool.test.mjs。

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

/** 统计文字：字符、非空白字符、词、行 */
export function tally(text: string): [number, number, number, number] {
  return [
    length(text),
    length(text.replace(/\s/g, '')),
    cut(text, 'word').filter((part) => part.isWordLike).length,
    text.split('\n').length,
  ];
}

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

export const fileSize = (bytes: number) =>
  bytes >= 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1e3))} KB`;
