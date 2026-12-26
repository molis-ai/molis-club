import { toolBar, toolGoods, toolHero } from '../../../content/site/tool';
import { easels, type Box, type Easel } from './easel';
import {
  expressionIn,
  isEnglish,
  length,
  sentenceAt,
  type Span,
} from './sense';

// 光标下面是什么：画里的一样东西，或者页面上的一句话。只在停下来以后问一次。

export type Target =
  | {
      kind: 'text';
      key: string;
      label: string;
      text: string;
      english: boolean;
      /** 整句落在一个文字节点里，才能放回原处 */
      node: Text | null;
      span: Span | null;
      /** 收到的信只读，页面自己的字可以放回 */
      own: boolean;
      /** 里面的一处算式；装了「计算」才用得上 */
      sum: string;
      /** 说产品进展的那句话，可以关注 */
      follow?: boolean;
      rect: () => Box;
    }
  | {
      kind: 'table';
      key: string;
      label: string;
      rect: () => Box;
    }
  | {
      kind: 'piece';
      key: string;
      label: string;
      name: string;
      id: number;
      /** 桌上能读出内容的几样：信、明信片、账本、录音、网页 */
      goods: boolean;
      canvas: Element;
      easel: Easel;
      /** 台面上的位置 */
      box: Box;
      rect: () => Box;
    };

const boxOf = (r: DOMRect, x = 5, y = 3): Box => [
  r.left - x,
  r.top - y,
  r.right + x,
  r.bottom + y,
];

/** 光标落在哪个文字节点的第几个字上 */
export function caretAt(x: number, y: number): [Text, number] | null {
  const near = caretFrom(x, y);
  if (!near) return null;
  // 停在行与行之间，浏览器会把光标算到行首；挪到最近那一行的正中再问一次
  const range = document.createRange();
  range.selectNodeContents(near[0]);
  let line: DOMRect | null = null;
  let least = 12;
  for (const r of range.getClientRects()) {
    if (x < r.left - 12 || x > r.right + 12) continue;
    const off = Math.max(r.top - y, y - r.bottom, 0);
    if (off < least) {
      least = off;
      line = r;
    }
  }
  if (!line) return null;
  if (y > line.top && y < line.bottom) return near;
  return caretFrom(x, line.top + line.height / 2);
}
function caretFrom(x: number, y: number): [Text, number] | null {
  const spot = document.caretPositionFromPoint?.(x, y);
  if (spot)
    return spot.offsetNode instanceof Text
      ? [spot.offsetNode, spot.offset]
      : null;
  // Safari 18 以前只有这一个
  const old = (
    document as unknown as {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
    }
  ).caretRangeFromPoint?.(x, y);
  return old?.startContainer instanceof Text
    ? [old.startContainer, old.startOffset]
    : null;
}

export const rangeOf = (node: Text, { start, end }: Span) => {
  const range = document.createRange();
  range.setStart(node, Math.min(start, node.length));
  range.setEnd(node, Math.min(end, node.length));
  return range;
};

export function pieceOf(canvas: Element, id: number): Target | null {
  const easel = easels.get(canvas);
  const inner = easel?.box[id];
  if (!easel || !inner) return null;
  const [w, h] = easel.size();
  const box: Box = [
    Math.max(6, inner[0] - 9),
    Math.max(6, inner[1] - 9),
    Math.min(w - 6, inner[2] + 9),
    Math.min(h - 6, inner[3] + 9),
  ];
  const name = toolHero.things[id] ?? '';
  const inside = id in toolGoods && toolGoods[id as keyof typeof toolGoods];
  return {
    kind: 'piece',
    key: `piece-${id}`,
    label: inside
      ? `${inside.kind} · ${inside.name}`
      : `${toolBar.piece} · ${name}`,
    name,
    id,
    goods: !!inside,
    canvas,
    easel,
    box,
    rect: () => {
      const o = canvas.getBoundingClientRect();
      const at: Box = [
        o.left + box[0],
        o.top + box[1],
        o.left + box[2],
        o.top + box[3],
      ];
      // 东西有一截压在窗口底下时，框只到窗口边上，不盖住窗口里的字
      const win = canvas
        .closest('.tl-stage')
        ?.querySelector('.tl-win')
        ?.getBoundingClientRect();
      if (win && win.left < at[2] && win.top < at[3])
        if (win.left > at[0] + 60) at[2] = win.left - 8;
        else if (win.top > at[1] + 60) at[3] = win.top - 8;
      return at;
    },
  };
}

export function textOf(node: Text, span: Span): Target {
  const text = node.data.slice(span.start, span.end);
  const english = isEnglish(text);
  return {
    kind: 'text',
    key: `text-${text}`,
    label: !english
      ? toolBar.sentence(length(text))
      : /\s/.test(text)
        ? toolBar.english
        : toolBar.word,
    text,
    english,
    node,
    span,
    own: !node.parentElement?.closest('[data-letter]'),
    sum: expressionIn(text),
    follow: !!node.parentElement?.closest('[data-follow]'),
    // 放回原处以后字变了，框跟着新的那一句走
    rect: () =>
      boxOf(
        rangeOf(
          node,
          node.data.slice(span.start, span.end) === text
            ? span
            : { start: 0, end: node.length },
        ).getBoundingClientRect(),
      ),
  };
}

/** 访客自己选中的一段：选到哪算哪 */
export function pickedOf(range: Range): Target | null {
  const text = range
    .toString()
    .replace(/[^\S\n]+/g, ' ')
    .trim();
  if (length(text) < 2) return null;
  const kept = range.cloneRange();
  return {
    kind: 'text',
    key: `picked-${text}`,
    label: `${toolBar.picked} · ${toolBar.chars(length(text))}`,
    text,
    english: isEnglish(text),
    node: null,
    span: null,
    own: false,
    sum: expressionIn(text),
    rect: () => boxOf(kept.getBoundingClientRect()),
  };
}

/** 停的地方是什么。没有东西可做，就什么都不出现 */
export function targetAt(x: number, y: number): Target | null {
  const hit = document.elementFromPoint(x, y);
  // 窗口的标题栏不是内容
  if (!hit || hit.closest('[data-own], .tl-win > header')) return null;
  if (hit instanceof HTMLCanvasElement) {
    const easel = easels.get(hit);
    if (!easel) return null;
    const r = hit.getBoundingClientRect();
    const id = easel.near(x - r.left, y - r.top);
    return id ? pieceOf(hit, id) : null;
  }
  // 停在数字上，指的是整张表
  const table = hit.closest('[data-letter] table');
  if (table)
    return {
      kind: 'table',
      key: 'table',
      label: toolBar.table,
      rect: () => boxOf(table.getBoundingClientRect(), 8, 4),
    };
  const host = hit.closest('[data-read], [data-letter]');
  const caret = host && caretAt(x, y);
  if (!caret || !host.contains(caret[0])) return null;
  const span = sentenceAt(caret[0].data, caret[1]);
  if (!span) return null;
  // 句子的空白处不算：得真的停在这几行字上
  const on = [...rangeOf(caret[0], span).getClientRects()].some(
    (r) =>
      x > r.left - 10 && x < r.right + 10 && y > r.top - 5 && y < r.bottom + 5,
  );
  return on ? textOf(caret[0], span) : null;
}
