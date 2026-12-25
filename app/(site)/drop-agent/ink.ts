// 一笔由许多点连成。位置和粗细都按纸宽归一，换尺寸时能原样重画。
type Dot = { x: number; y: number; w: number };
export type Stroke = Dot[];
type Spot = { x: number; y: number };
type Box = Spot & { width: number; height: number };

const INK = '#3f4a86';
const THICK = 0.0155;
const THIN = 0.0065;

/** 走得快就细，走得慢就粗。speed 是每秒走过几个纸宽。 */
export function widthAt(speed: number, before = THICK) {
  const aim = Math.max(THIN, Math.min(THICK, 0.0175 - speed * 0.0028));
  return before * 0.72 + aim * 0.28;
}

/** 从第 from 个点往后画。相邻两点取中点相连，折线就成了曲线。 */
export function paint(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  width: number,
  from = 0,
) {
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (from === 0) {
    const { x, y, w } = stroke[0];
    ctx.beginPath();
    ctx.arc(x * width, y * width, (w * width) / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  const middle = (a: Dot, b: Dot): Spot => ({
    x: ((a.x + b.x) / 2) * width,
    y: ((a.y + b.y) / 2) * width,
  });
  for (let i = Math.max(1, from); i < stroke.length; i++) {
    const [a, b] = [stroke[i - 1], stroke[i]];
    const start =
      i > 1 ? middle(stroke[i - 2], a) : { x: a.x * width, y: a.y * width };
    const end = middle(a, b);
    ctx.lineWidth = b.w * width;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(a.x * width, a.y * width, end.x, end.y);
    ctx.stroke();
  }
}

/** 副本现在的内容：原来的文件，加上画过的每一笔。一笔没画就和原件一字不差。 */
export function contents(file: Uint8Array, strokes: Stroke[]) {
  const ink = new Float32Array(
    strokes.flatMap((stroke) => stroke.flatMap(({ x, y, w }) => [x, y, w])),
  );
  const all = new Uint8Array(file.length + ink.byteLength);
  all.set(file);
  all.set(new Uint8Array(ink.buffer), file.length);
  return all;
}

/** Agent 自己会改的几笔：划掉标题，圈出时间，在正文下面画一道。 */
export function edits(title: Box, when: Box, body: Box): Spot[][] {
  const line = (count: number, at: (t: number) => Spot) =>
    Array.from({ length: count }, (_, i) => at(i / (count - 1)));
  const middle = title.y + title.height * 0.56;
  return [
    line(34, (t) => {
      // 去一趟，回一趟，第二趟低一点。
      const there = t < 0.5 ? t * 2 : 2 - t * 2;
      return {
        x: title.x - 0.012 + (title.width + 0.03) * there,
        y: middle + (t < 0.5 ? 0 : 0.022) + Math.sin(t * 15) * 0.007,
      };
    }),
    line(44, (t) => {
      const turn = -2.5 + t * Math.PI * 2.22;
      const grow = 1 + t * 0.05;
      return {
        x:
          when.x +
          when.width / 2 +
          Math.cos(turn) * (when.width / 2 + 0.035) * grow,
        y:
          when.y +
          when.height / 2 +
          Math.sin(turn) * (when.height / 2 + 0.022) * grow,
      };
    }),
    line(24, (t) => ({
      x: body.x + body.width * 0.94 * t,
      y: body.y + body.height + 0.014 + Math.sin(t * 9) * 0.006 - t * 0.008,
    })),
  ];
}
