// 首屏以下几幕共用的手感：能随时改主意的弹簧、带速度的拖动、只演一次的示范。
import { still } from '../../_site/matrix/spring';

export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x));

type Set = (x: number, v: number) => void;
/** 目标随时能改，速度接着走。减少动态时直接到位。 */
export function follow(
  get: () => number,
  set: Set,
  { stiffness = 170, damping = 22, rest = 0.0008 } = {},
) {
  let v = 0;
  let to = get();
  let id = 0;
  let last = 0;
  const step = (now: number) => {
    let left = last ? Math.min(48, now - last) / 1000 : 1 / 60;
    last = now;
    let x = get();
    while (left > 0) {
      const dt = Math.min(left, 1 / 240);
      v += (stiffness * (to - x) - damping * v) * dt;
      x += v * dt;
      left -= dt;
    }
    if (Math.abs(to - x) < rest && Math.abs(v) < rest * 12) {
      id = 0;
      v = 0;
      set(to, 0);
      return;
    }
    set(x, v);
    id = requestAnimationFrame(step);
  };
  return {
    to(x: number, kick?: number) {
      to = x;
      if (kick !== undefined) v = kick;
      if (still()) {
        set(x, 0);
        return;
      }
      if (!id) {
        last = 0;
        id = requestAnimationFrame(step);
      }
    },
    stop() {
      cancelAnimationFrame(id);
      id = 0;
      v = 0;
    },
  };
}
export type Follow = ReturnType<typeof follow>;

type Drag<T> = {
  start: (this: void, e: PointerEvent) => T;
  move: (
    this: void,
    dx: number,
    dy: number,
    from: T,
    vx: number,
    vy: number,
  ) => void;
  end?: (this: void, moved: boolean, vx: number, vy: number) => void;
};

/** 一幕的脚本都挂在这里，离开页面时一起收掉。 */
export function live(root: HTMLElement) {
  const off = new AbortController();
  const { signal } = off;
  const ends: (() => void)[] = [];
  let touched = false;
  root.addEventListener('pointerdown', () => (touched = true), { signal });
  root.addEventListener('keydown', () => (touched = true), { signal });
  // 图片自带的拖拽会打断指针，整幕关掉。
  root.addEventListener('dragstart', (e) => e.preventDefault(), { signal });
  const need = <E extends Element = HTMLElement>(
    q: string,
    from: Element = root,
  ) => {
    const el = from.querySelector<E>(q);
    if (!el) throw new Error('缺少 ' + q);
    return el;
  };
  return {
    signal,
    need,
    all: <E extends Element = HTMLElement>(q: string, from: Element = root) =>
      Array.from(from.querySelectorAll<E>(q)),
    touched: () => touched,
    end: (fn: () => void) => void ends.push(fn),
    follow(...args: Parameters<typeof follow>) {
      const f = follow(...args);
      ends.push(() => f.stop());
      return f;
    },
    later(fn: () => void, ms: number) {
      const id = setTimeout(fn, ms);
      ends.push(() => clearTimeout(id));
      return id;
    },
    /** 过 4 像素才算拖，松手给出速度（像素每毫秒）。 */
    drag<T>(el: Element, { start, move, end }: Drag<T>) {
      el.addEventListener(
        'pointerdown',
        (event) => {
          const e = event as PointerEvent;
          const inner = (e.target as Element).closest('button,input,textarea');
          if (e.button || !e.isPrimary || (inner && inner !== el)) return;
          const mine = new AbortController();
          signal.addEventListener('abort', () => mine.abort());
          const from = start(e);
          let [x, y, t, vx, vy, on] = [
            e.clientX,
            e.clientY,
            e.timeStamp,
            0,
            0,
            false,
          ];
          const moving = (m: PointerEvent) => {
            const dx = m.clientX - e.clientX;
            const dy = m.clientY - e.clientY;
            if (!on && Math.hypot(dx, dy) < 4) return;
            on = true;
            const dt = Math.max(1, m.timeStamp - t);
            vx = 0.6 * vx + (0.4 * (m.clientX - x)) / dt;
            vy = 0.6 * vy + (0.4 * (m.clientY - y)) / dt;
            [x, y, t] = [m.clientX, m.clientY, m.timeStamp];
            move(dx, dy, from, vx, vy);
          };
          const up = (u: PointerEvent) => {
            mine.abort();
            const cold = u.timeStamp - t > 80;
            end?.(on, cold ? 0 : vx, cold ? 0 : vy);
          };
          addEventListener('pointermove', moving, { signal: mine.signal });
          addEventListener('pointerup', up, { signal: mine.signal });
          addEventListener('pointercancel', up, { signal: mine.signal });
        },
        { signal },
      );
    },
    /** 左右键，或上下键。 */
    keys(el: Element, fn: (d: number) => void) {
      el.addEventListener(
        'keydown',
        (event) => {
          const d = {
            ArrowLeft: -1,
            ArrowDown: -1,
            ArrowRight: 1,
            ArrowUp: 1,
          }[(event as KeyboardEvent).key];
          if (!d) return;
          event.preventDefault();
          fn(d);
        },
        { signal },
      );
    },
    click(el: Element, fn: () => void) {
      el.addEventListener('click', fn, { signal });
    },
    /** 第一次看见时自己演一下，碰过就不演。减少动态时不演。 */
    once(run: () => void, ms = 900, threshold = 0.55) {
      if (still()) return;
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          seen.disconnect();
          const id = setTimeout(() => touched || run(), ms);
          ends.push(() => clearTimeout(id));
        },
        { threshold },
      );
      seen.observe(root);
      ends.push(() => seen.disconnect());
    },
    /** 看得见时每帧都走。 */
    frame(fn: (now: number, dt: number) => void) {
      let id = 0;
      let last = 0;
      const step = (now: number) => {
        id = requestAnimationFrame(step);
        fn(now, last ? Math.min(60, now - last) / 1000 : 0);
        last = now;
      };
      const seen = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(id);
        last = 0;
        if (entry.isIntersecting) id = requestAnimationFrame(step);
      });
      seen.observe(root);
      ends.push(() => {
        seen.disconnect();
        cancelAnimationFrame(id);
      });
    },
    size(el: Element, fn: () => void) {
      const box = new ResizeObserver(fn);
      box.observe(el);
      ends.push(() => box.disconnect());
      fn();
    },
    dispose() {
      off.abort();
      ends.forEach((fn) => fn());
    },
  };
}
export type Live = ReturnType<typeof live>;
