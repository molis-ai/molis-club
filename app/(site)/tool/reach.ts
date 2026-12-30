import { toolBar, toolHero } from '../../../content/site/tool';
import { easels, type Box, type Easel } from './easel';
import { isEnglish, sentenceAt, type Span } from './sense';

// 首屏舞台内目标识别：只认首屏画里的物体，以及右侧英文信里的句子与表格；绝不越界拦截页面标题和正文。

export type Target =
  | {
      kind: 'text';
      key: string;
      label: string;
      text: string;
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
      canvas: Element;
      easel: Easel;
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
  if (!name) return null;
  return {
    kind: 'piece',
    key: `piece-${id}`,
    label: `${toolBar.piece} · ${name}`,
    name,
    id,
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
      // 物体有一截压在信纸窗口底下时，框只收到窗口边上，不盖住信里的字
      const win = canvas
        .closest('.tl-stage')
        ?.querySelector('.tl-win')
        ?.getBoundingClientRect();
      if (win && win.left < at[2] && win.top < at[3]) {
        if (win.left > at[0] + 60) at[2] = win.left - 8;
        else if (win.top > at[1] + 60) at[3] = win.top - 8;
      }
      return at;
    },
  };
}

export function sentenceTarget(node: Text, span: Span): Target {
  const text = node.data.slice(span.start, span.end);
  const english = isEnglish(text);
  return {
    kind: 'text',
    key: `text-${text}`,
    label: english && /\s/.test(text) ? toolBar.english : toolBar.word,
    text,
    rect: () => boxOf(rangeOf(node, span).getBoundingClientRect()),
  };
}

/** 只在指定首屏舞台内探测目标；出了舞台或停在空白处，一律返回 null */
export function targetInStage(
  stage: HTMLElement,
  x: number,
  y: number,
): Target | null {
  const hit = document.elementFromPoint(x, y);
  if (!hit || !stage.contains(hit)) return null;
  if (hit.closest('.tl-stack, .tl-win > header')) return null;

  if (hit instanceof HTMLCanvasElement) {
    const easel = easels.get(hit);
    if (!easel) return null;
    const r = hit.getBoundingClientRect();
    const id = easel.near(x - r.left, y - r.top);
    return id ? pieceOf(hit, id) : null;
  }

  const table = hit.closest('[data-letter] table');
  if (table && stage.contains(table)) {
    return {
      kind: 'table',
      key: 'table',
      label: toolBar.table,
      rect: () => boxOf(table.getBoundingClientRect(), 8, 4),
    };
  }

  const host = hit.closest('[data-letter]');
  if (!host || !stage.contains(host)) return null;
  const caret = caretAt(x, y);
  if (!caret || !host.contains(caret[0])) return null;
  if (!caret[0].parentElement?.closest('p')) return null;
  const span = sentenceAt(caret[0].data, caret[1]);
  if (!span) return null;
  const on = [...rangeOf(caret[0], span).getClientRects()].some(
    (r) =>
      x > r.left - 10 && x < r.right + 10 && y > r.top - 5 && y < r.bottom + 5,
  );
  return on ? sentenceTarget(caret[0], span) : null;
}
