// 几幕共用的手感：能随时改主意的弹簧、带速度的拖动、进视口启停的自动演示。
import { still } from '../../_site/matrix/spring';

/** 和样式里的窄屏是同一条线 */
export const roomy = () => !matchMedia('(max-width: 780px)').matches;
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x));

type Set = (x: number, v: number) => void;
/** 刚拖完，紧跟着的那次点按不算数。 */
function hush(el: Element) {
  const off = new AbortController();
  el.addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true, signal: off.signal },
  );
  setTimeout(() => off.abort(), 60);
}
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

/** 先把画解好码，免得第一次动的时候卡一下。 */
export function warm(images: HTMLImageElement[]) {
  for (const image of images) {
    image.loading = 'eager';
    image.decode().catch(() => {});
  }
}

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
  /** 从里面的按钮上也能起拖。拖过之后，松手那一下不算点。 */
  through?: boolean;
};

/** 一幕的脚本都挂在这里，离开页面时一起收掉。 */
export function live(root: HTMLElement) {
  const off = new AbortController();
  const { signal } = off;
  const ends: (() => void)[] = [];
  let touched = false;
  root.addEventListener('pointerdown', () => (touched = true), { signal });
  root.addEventListener('keydown', () => (touched = true), { signal });
  root.addEventListener('click', () => (touched = true), { signal });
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
    drag<T>(el: Element, { start, move, end, through }: Drag<T>) {
      el.addEventListener(
        'pointerdown',
        (event) => {
          const e = event as PointerEvent;
          const inner = (e.target as Element).closest('button,input,textarea');
          if (e.button || !e.isPrimary) return;
          if (inner && inner !== el && !through) return;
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
            if (on && through) hush(el);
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
    /** 进视口且标签页在前台时自动启动，离开视口或切后台时暂停。减少动态时不启动。 */
    watch(fn: (active: boolean) => void, threshold = 0.25) {
      if (still()) return;
      let inView = false;
      let active = false;
      const sync = () => {
        const next = inView && !document.hidden && !still();
        if (next === active) return;
        active = next;
        fn(active);
      };
      const seen = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          sync();
        },
        { threshold },
      );
      seen.observe(root);
      document.addEventListener('visibilitychange', sync, { signal });
      ends.push(() => {
        seen.disconnect();
        if (active) {
          active = false;
          fn(false);
        }
      });
    },
    /** 看得见且页面在前台时每帧都走。 */
    frame(fn: (now: number, dt: number) => void) {
      let id = 0;
      let last = 0;
      let inView = false;
      const step = (now: number) => {
        id = requestAnimationFrame(step);
        fn(now, last ? Math.min(60, now - last) / 1000 : 0);
        last = now;
      };
      const sync = () => {
        cancelAnimationFrame(id);
        id = 0;
        last = 0;
        if (inView && !document.hidden) id = requestAnimationFrame(step);
      };
      const seen = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      });
      seen.observe(root);
      document.addEventListener('visibilitychange', sync, { signal });
      ends.push(() => {
        seen.disconnect();
        cancelAnimationFrame(id);
      });
    },
    /** 快滚到这一幕时做一次，图都在这时候取。 */
    near(fn: () => void) {
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          seen.disconnect();
          fn();
        },
        { rootMargin: '70% 0px' },
      );
      seen.observe(root);
      ends.push(() => seen.disconnect());
    },
    size(el: Element, fn: () => void) {
      const box = new ResizeObserver(fn);
      box.observe(el);
      ends.push(() => box.disconnect());
      fn();
    },
    /** 舞台按 1300 宽摆，整块缩放；窄屏不缩，换一套摆法。 */
    stage(el: HTMLElement, fn: (k: number, wide: boolean) => void) {
      this.size(el, () => {
        const wide = roomy();
        const k = wide ? el.clientWidth / 1300 : 1;
        el.style.setProperty('--k', String(k));
        fn(k, wide);
      });
    },
    /** 舞台下面那排名字，和跟着走的一道线。 */
    rail(el: HTMLElement) {
      const all = Array.from(el.querySelectorAll('button'));
      const line = need('i', el);
      let marks: { x: number; w: number }[] = [];
      let now = 0;
      const at = (t: number) => {
        now = t;
        if (!marks.length) return;
        const i = clamp(Math.floor(t), 0, all.length - 2);
        const f = clamp(t - i, 0, 1);
        const lerp = (key: 'x' | 'w') =>
          marks[i][key] + (marks[i + 1][key] - marks[i][key]) * f;
        line.style.transform = `translateX(${lerp('x').toFixed(1)}px) scaleX(${(lerp('w') / 100).toFixed(3)})`;
        all.forEach((b, n) =>
          b.setAttribute('aria-pressed', String(n === Math.round(t))),
        );
      };
      this.size(el, () => {
        const left = el.getBoundingClientRect().left;
        marks = all.map((b) => {
          const box = b.getBoundingClientRect();
          return { x: box.left - left, w: box.width };
        });
        at(now);
      });
      return { all, at };
    },
    dispose() {
      off.abort();
      ends.forEach((fn) => fn());
    },
  };
}
export type Live = ReturnType<typeof live>;
