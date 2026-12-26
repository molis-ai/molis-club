import type { Easel } from './easel';

// 整张桌面拍下来：画取自画布，信按页面上量到的位置重画一遍。不用任何截屏接口，也不碰页面以外的东西。

const px = (value: string) => parseFloat(value) || 0;

/** 一个文字节点按行拆开：同一行的字挨在一起画 */
function lines(node: Text) {
  const out: { text: string; rect: DOMRect }[] = [];
  const range = document.createRange();
  let from = 0;
  let top: number | null = null;
  const push = (to: number) => {
    range.setStart(node, from);
    range.setEnd(node, to);
    const text = node.data.slice(from, to).trimEnd();
    if (text) out.push({ text, rect: range.getBoundingClientRect() });
  };
  for (let i = 0; i < node.length; i++) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const r = range.getClientRects()[0];
    if (!r || !r.width) continue;
    if (top !== null && Math.abs(r.top - top) > 4) {
      push(i);
      from = i;
    }
    top = r.top;
  }
  push(node.length);
  return out;
}

export async function shootDesk(
  easel: Easel,
  letter: HTMLElement,
  type: 'image/png' | 'image/jpeg',
) {
  const [W, H] = easel.size();
  const { url, width, height } = await easel.take([0, 0, W, H]);
  const image = new Image();
  image.src = url;
  await image.decode();
  URL.revokeObjectURL(url);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const x = c.getContext('2d')!;
  x.drawImage(image, 0, 0);

  const o = letter.getBoundingClientRect();
  const scale = o.width / letter.offsetWidth;
  const k = width / W;
  x.setTransform(k, 0, 0, k, letter.offsetLeft * k, letter.offsetTop * k);
  const w = letter.offsetWidth;
  const h = letter.offsetHeight;
  x.save();
  x.shadowColor = 'rgb(40 32 20 / 0.35)';
  x.shadowBlur = 60 * k;
  x.shadowOffsetY = 24 * k;
  x.fillStyle = getComputedStyle(letter).backgroundColor;
  x.beginPath();
  x.roundRect(0, 0, w, h, 11);
  x.fill();
  x.restore();
  x.beginPath();
  x.roundRect(0, 0, w, h, 11);
  x.clip();
  x.fillStyle = '#ded9d0';
  for (const i of [0, 1, 2]) {
    x.beginPath();
    x.arc(19 + i * 17, 18, 5, 0, 7);
    x.fill();
  }
  // 细线和头像
  const place = (node: Element) => {
    const r = node.getBoundingClientRect();
    return [
      (r.left - o.left) / scale,
      (r.top - o.top) / scale,
      r.width / scale,
      r.height / scale,
    ] as const;
  };
  for (const node of letter.querySelectorAll('header, .tl-from')) {
    const [l, t, wide, high] = place(node);
    x.fillStyle = getComputedStyle(node).borderBottomColor;
    x.fillRect(l, t + high - 1, wide, 1);
  }
  for (const node of letter.querySelectorAll('.tl-from i')) {
    const [l, t, wide] = place(node);
    x.fillStyle = getComputedStyle(node).backgroundColor;
    x.beginPath();
    x.arc(l + wide / 2, t + wide / 2, wide / 2, 0, 7);
    x.fill();
  }
  x.textBaseline = 'alphabetic';
  const walk = document.createTreeWalker(letter, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    const style = getComputedStyle(node.parentElement!);
    x.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    x.letterSpacing = style.letterSpacing;
    x.fillStyle = style.color;
    const size = px(style.fontSize);
    for (const { text, rect } of lines(node))
      x.fillText(
        text,
        (rect.left - o.left) / scale,
        (rect.top + rect.height / 2 - o.top) / scale + size * 0.35,
      );
  }
  const blob = await new Promise<Blob>((done, fail) =>
    c.toBlob(
      (made) => (made ? done(made) : fail(new Error('没有拍下来'))),
      type,
      0.82,
    ),
  );
  return { blob, url: URL.createObjectURL(blob), width, height };
}
