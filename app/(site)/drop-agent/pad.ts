import { contents, edits, paint, widthAt, type Stroke } from './ink';
import { clamp, run, Spring, still, stop, wait, type Frame } from './loop';
import { digest, original, sha } from './seal';

type Spot = { x: number; y: number };
export type Parts = {
  /** 原件。只读它的位置，从不改它 */
  source: HTMLElement;
  /** 副本落脚的地方，本身不动 */
  slot: HTMLElement;
  sheet: HTMLElement;
  canvas: HTMLCanvasElement;
  /** 新文件落脚的地方，和里面那张 */
  shelf: HTMLElement;
  made: HTMLElement;
  small: HTMLCanvasElement;
  pen: HTMLElement;
};
type Say = {
  seals: (original: string, copy: string) => void;
  /** 新文件出来了 */
  made: () => void;
};

const FLY = { m: 1, k: 130, c: 18 };
const GIVE = { m: 1, k: 300, c: 16 };

/**
 * 副本这张纸：从原件上揭下来，可以随便画，画完收成一份新文件。
 * 原件的印记每次都重新算，它从来不变。
 */
export function pad(parts: Parts, say: Say) {
  const { source, slot, sheet, canvas, shelf, made, small, pen } = parts;
  const strokes: Stroke[] = [];
  let current: Stroke | null = null;
  let last = { x: 0, y: 0, time: 0 };
  let width = 0;
  let gone = false;
  /** 每次换手就加一，前面没演完的自己停 */
  let turn = 0;

  /* ---------- 印记 ---------- */
  let first = '';
  let busy = false;
  let again = false;
  async function weigh() {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    const file = await original();
    if (file) {
      const all = current ? [...strokes, current] : strokes;
      const copy = await sha(contents(file, all));
      first ||= await digest();
      if (!gone) say.seals(first, copy);
      // 画的时候不必每个点都算，隔一会儿算一次，看得出在跳就够。
      await new Promise((next) => setTimeout(next, 70));
    }
    busy = false;
    if (again && !gone) {
      again = false;
      void weigh();
    }
  }

  /* ---------- 画 ---------- */
  function redraw() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    width = slot.clientWidth;
    const height = slot.clientHeight;
    const dense = Math.min(3, devicePixelRatio || 1);
    canvas.width = Math.round(width * dense);
    canvas.height = Math.round(height * dense);
    ctx.setTransform(dense, 0, 0, dense, 0, 0);
    for (const stroke of strokes) paint(ctx, stroke, width);
    if (current) paint(ctx, current, width);
  }
  function add(at: Spot, time: number) {
    if (!current) return;
    const seconds = Math.max(0.004, (time - last.time) / 1000);
    const far = Math.hypot(at.x - last.x, at.y - last.y);
    if (far < 0.003) return;
    current.push({ ...at, w: widthAt(far / seconds, current.at(-1)?.w) });
    last = { ...at, time };
    const ctx = canvas.getContext('2d');
    if (ctx) paint(ctx, current, width, current.length - 1);
    lean(at);
    void weigh();
  }
  function open(at: Spot, time: number) {
    clearTimeout(resting);
    current = [{ ...at, w: widthAt(0) }];
    last = { ...at, time };
    const ctx = canvas.getContext('2d');
    if (ctx) paint(ctx, current, width);
    lean(at);
  }
  function close() {
    if (!current) return;
    strokes.push(current);
    current = null;
    tilt.to = 0;
    dip.to = 0;
    run(frame);
    void weigh();
    clearTimeout(resting);
    resting = window.setTimeout(collect, 440);
  }

  /* ---------- 纸 ---------- */
  const x = new Spring(0, FLY);
  const y = new Spring(0, FLY);
  const size = new Spring(1, FLY);
  // 笔压在哪边，纸就往哪边沉一点。
  const tilt = new Spring(0, GIVE);
  const dip = new Spring(0, GIVE);
  function lean(at: Spot) {
    if (still()) return;
    tilt.to = (at.x - 0.5) * 1.1;
    dip.to = 1.5;
    run(frame);
  }
  const out = {
    x: new Spring(0, FLY),
    y: new Spring(0, FLY),
    size: new Spring(1, FLY),
  };
  const all = [x, y, size, tilt, dip, out.x, out.y, out.size];
  const frame: Frame = (dt, steps) => {
    for (let i = 0; i < steps; i++) for (const spring of all) spring.step(dt);
    const swing = clamp(x.v * 0.004, -7, 7);
    sheet.style.transform = `translate3d(${x.x.toFixed(1)}px,${(y.x + dip.x).toFixed(2)}px,0) rotate(${(tilt.x + swing).toFixed(3)}deg) scale(${size.x.toFixed(4)})`;
    made.style.transform = `translate3d(${out.x.x.toFixed(1)}px,${out.y.x.toFixed(1)}px,0) rotate(${clamp(out.x.v * 0.006, -8, 8).toFixed(2)}deg) scale(${out.size.x.toFixed(4)})`;
    return !all.every((spring) => spring.rest);
  };
  /** 从 b 的位置看，a 在哪、多大。 */
  function apart(a: HTMLElement, b: HTMLElement) {
    const from = a.getBoundingClientRect();
    const to = b.getBoundingClientRect();
    return {
      x: from.x + from.width / 2 - to.x - to.width / 2,
      y: from.y + from.height / 2 - to.y - to.height / 2,
      size: from.width / to.width,
    };
  }
  /** 先叠在原件底下，和原件一模一样。 */
  function tuck() {
    const at = apart(source, slot);
    x.set(at.x);
    y.set(at.y);
    size.set(at.size);
    run(frame);
  }
  /** 从原件上揭下一张，滑到自己的位置。 */
  function peel() {
    x.to = 0;
    y.to = 0;
    size.to = 1;
    if (still())
      for (const [s, v] of [
        [x, 0],
        [y, 0],
        [size, 1],
      ] as const)
        s.set(v);
    run(frame);
  }

  /* ---------- 收成新文件 ---------- */
  let resting = 0;
  let kept = false;
  function collect() {
    if (gone || !strokes.length) return;
    const ctx = small.getContext('2d');
    small.width = canvas.width;
    small.height = canvas.height;
    ctx?.drawImage(canvas, 0, 0);
    if (!kept) {
      kept = true;
      const at = apart(slot, shelf);
      out.x.set(at.x);
      out.y.set(at.y);
      out.size.set(at.size * 0.94);
      out.x.to = 0;
      out.y.to = 0;
    } else out.size.x = 0.95;
    out.size.to = 1;
    if (still()) for (const s of Object.values(out)) s.set(s.to);
    run(frame);
    say.made();
  }

  /* ---------- 没人画的时候，Agent 先改几笔 ---------- */
  function plan() {
    const base = slot.getBoundingClientRect();
    const at = (selector: string) => {
      const range = document.createRange();
      const el = sheet.querySelector(selector);
      if (el) range.selectNodeContents(el);
      const box = range.getBoundingClientRect();
      return {
        x: (box.x - base.x) / base.width,
        y: (box.y - base.y) / base.width,
        width: box.width / base.width,
        height: box.height / base.width,
      };
    };
    return edits(at('b'), at('strong'), at('.dp-paper > span'));
  }
  const hold = ({ x: px, y: py }: Spot) => {
    pen.style.transform = `translate3d(${(px * width).toFixed(1)}px,${(py * width).toFixed(1)}px,0)`;
  };
  let moving: Frame | null = null;
  /** 沿着一串点走一遍。draw 为真就边走边画。被打断时返回 false。 */
  function travel(points: Spot[], seconds: number, draw: boolean) {
    const mine = turn;
    return new Promise<boolean>((done) => {
      let time = 0;
      if (draw) open(points[0], 0);
      const step: Frame = (dt, steps) => {
        if (mine !== turn || gone) {
          done(false);
          return false;
        }
        time = Math.min(seconds, time + dt * steps);
        const t = time / seconds;
        const eased = t * t * (3 - 2 * t);
        const place = eased * (points.length - 1);
        const i = Math.min(points.length - 2, Math.floor(place));
        const part = place - i;
        const at = {
          x: points[i].x + (points[i + 1].x - points[i].x) * part,
          y: points[i].y + (points[i + 1].y - points[i].y) * part,
        };
        hold(at);
        if (draw) add(at, time * 1000);
        if (time < seconds) return true;
        if (draw) close();
        done(true);
        return false;
      };
      moving = step;
      run(step);
    });
  }
  async function write(paths: Spot[][]) {
    const mine = turn;
    if (still()) {
      for (const path of paths) {
        open(path[0], 0);
        path.forEach((at, i) => add(at, (i + 1) * 16));
        close();
      }
      clearTimeout(resting);
      collect();
      return;
    }
    let from = { x: 0.86, y: 0.5 };
    hold(from);
    pen.dataset.on = 'true';
    for (const path of paths) {
      if (!(await travel([from, path[0]], 0.2, false))) return;
      if (!(await travel(path, 0.26 + path.length * 0.009, true))) return;
      from = path[path.length - 1];
      await wait(70);
      if (mine !== turn) return;
    }
    pen.dataset.on = 'false';
  }
  function takeOver() {
    turn++;
    if (moving) stop(moving);
    moving = null;
    pen.dataset.on = 'false';
    if (current) close();
  }

  let next = 0;
  const watch = new ResizeObserver(redraw);
  watch.observe(slot);
  void weigh();

  return {
    tuck,
    /** 指针在纸上的位置，按纸宽归一。纸歪了多少就转回来多少。 */
    local(clientX: number, clientY: number): Spot {
      const box = slot.getBoundingClientRect();
      const angle = (-tilt.x * Math.PI) / 180;
      const dx = clientX - box.x - box.width / 2 - x.x;
      const dy = clientY - box.y - box.height / 2 - y.x - dip.x;
      return {
        x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / box.width + 0.5,
        y:
          (dx * Math.sin(angle) + dy * Math.cos(angle) + box.height / 2) /
          box.width,
      };
    },
    start(at: Spot, time: number) {
      takeOver();
      peel();
      open(at, time);
      void weigh();
    },
    move: add,
    end: close,
    get drawing() {
      return current !== null;
    },
    /** 第一次走到这一幕 */
    async enter() {
      const mine = ++turn;
      if (!still()) {
        tuck();
        peel();
        await wait(560);
      }
      if (mine === turn && !gone) await write(plan());
    },
    /** 键盘：替你画下一笔 */
    async one() {
      takeOver();
      peel();
      const paths = plan();
      await write([paths[next++ % paths.length]]);
    },
    /** 换一张干净的：再从原件上揭一张 */
    fresh() {
      takeOver();
      clearTimeout(resting);
      strokes.length = 0;
      redraw();
      if (!still()) tuck();
      peel();
      void weigh();
    },
    dispose() {
      gone = true;
      takeOver();
      clearTimeout(resting);
      watch.disconnect();
      stop(frame);
    },
  };
}
export type Pad = ReturnType<typeof pad>;
