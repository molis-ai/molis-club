'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { spring, still } from '../../_site/matrix/spring';
import { day, holds, morning, SHOTS, type Desk } from './day';
import { createDevice, poseCss, type Pose } from './device';
import { loadImage } from './gl';
import { drawMac, MAC } from './mac';
import { PhoneUi, type Path } from './phone-ui';
import { createWorld, cuts, type Cut } from './world';

const files = ['studio', 'client', 'road', 'shop', 'sea'];
const src = (name: string, width: 1200 | 2400) =>
  `/site/link/${name}-${width}.webp`;
const LAST = day.length - 1;
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('stopped'));
    });
  });

/** 带着手机过一天。换地方靠拖，手上的事接着做，回到工作室 Mac 上都在。 */
export function Journey() {
  const [place, setPlace] = useState(0);
  const [path, setPath] = useState<Path>('near');
  const [desk, setDesk] = useState<Desk>(morning);
  const [fetched, setFetched] = useState(0);
  const [live, setLive] = useState(false);

  const root = useRef<HTMLElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const worldCanvas = useRef<HTMLCanvasElement>(null);
  const deviceCanvas = useRef<HTMLCanvasElement>(null);
  const paintMac = useRef((_: Desk) => {});
  // from、to 是这一段路的两头，p 是走到哪儿。停下时 from 等于 to。
  const route = useRef({ from: 0, to: 0, p: 0, v: 0 });
  const lean = useRef({ x: 0, y: 0, tx: 0, ty: 0, pull: 0, swing: 0 });
  const stops = useRef({ go: () => {}, pull: () => {}, tour: () => {} });
  const mode = useRef<Cut>('door');
  const relink = useRef(0);
  const work = useRef(0);
  const seen = useRef(0);
  const dragged = useRef(false);
  const grab = useRef<{
    id: number;
    x: number;
    y: number;
    last: number;
    at: number;
    speed: number;
    moved: boolean;
    off: AbortController;
  } | null>(null);

  /** 走过半程，手机里换成下一处的事。出门和回家那两次要重新接一下。 */
  function settle(next: number) {
    const before = seen.current;
    if (before === next) return;
    seen.current = next;
    setPlace(next);
    if (before === LAST) setDesk((d) => ({ ...d, resting: false }));
    if (before === 0 || next === 0) {
      setPath('resume');
      clearTimeout(relink.current);
      relink.current = window.setTimeout(
        () => setPath(seen.current === 0 ? 'near' : 'far'),
        950,
      );
    }
  }
  function step(p: number, v = 0) {
    const r = route.current;
    r.p = p;
    r.v = v * Math.sign(r.to - r.from);
    settle(p > 0.5 ? r.to : r.from);
    root.current?.style.setProperty(
      '--t',
      (r.from + (r.to - r.from) * p).toFixed(4),
    );
  }
  /** 一路走过去那种不分段，t 从 0 连续走到最后一处，停在哪儿都行。返回走过头的部分。 */
  function along(t: number, v = 0) {
    const r = route.current;
    const c = Math.max(0, Math.min(LAST, t));
    r.from = Math.min(LAST - 1, Math.floor(c));
    r.to = r.from + 1;
    step(c - r.from, v);
    return t - c;
  }
  function stroll(to: number, velocity = 0) {
    const r = route.current;
    const from = r.from + (r.to - r.from) * r.p;
    const far = Math.abs(to - from) > 1.5;
    stops.current.go();
    stops.current.go = spring(from, to, along, {
      stiffness: far ? 15 : 34,
      damping: far ? 7.6 : 11.6,
      velocity,
      rest: 0.0008,
    });
  }
  /** 拖着走 d 处，正数往后。到头了返回走不动的那一截。 */
  function shift(d: number, v = 0): number {
    const r = route.current;
    if (mode.current === 'walk')
      return along(r.from + (r.to - r.from) * r.p + d, v);
    if (r.from === r.to || r.p === 0) {
      const to = r.from + Math.sign(d);
      if (to < 0 || to > LAST) return d;
      r.to = to;
    }
    const p = r.p + d * Math.sign(r.to - r.from);
    if (p >= 1) {
      const rest = (p - 1) * Math.sign(r.to - r.from);
      step(1);
      r.from = r.to;
      r.p = 0;
      return rest ? shift(rest) : 0;
    }
    if (p <= 0) {
      const rest = p * Math.sign(r.to - r.from);
      step(0);
      r.to = r.from;
      return rest ? shift(rest) : 0;
    }
    step(p);
    return 0;
  }
  function release(target: 0 | 1, velocity = 0) {
    const r = route.current;
    stops.current.go();
    stops.current.go = spring(r.p, target, step, {
      stiffness: 34,
      damping: 11.4,
      velocity,
      rest: 0.0008,
      onRest: () => {
        if (target) r.from = r.to;
        else r.to = r.from;
        r.p = 0;
        r.v = 0;
      },
    });
  }
  function go(to: number) {
    const r = route.current;
    if (mode.current === 'walk') return stroll(to);
    if (to === r.to && r.p > 0) return release(1);
    if (to === r.from && r.p > 0) return release(0);
    if (r.p > 0) {
      // 半路改主意：就近落脚，再从那儿出发。
      r.from = r.p > 0.5 ? r.to : r.from;
      r.p = 0;
    }
    if (to === r.from) return;
    r.to = to;
    release(1);
  }

  const travel = () =>
    Math.max(230, Math.min(520, (root.current?.clientWidth ?? 900) * 0.42));
  const down = useEffectEvent((e: PointerEvent) => {
    stops.current.tour();
    dragged.current = false;
    if (!e.isPrimary || e.button !== 0 || grab.current) return;
    if ((e.target as Element).closest('.lk-stops')) return;
    stops.current.pull();
    grab.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      last: e.clientX,
      at: e.timeStamp,
      speed: 0,
      moved: false,
      off: new AbortController(),
    };
    const { signal } = grab.current.off;
    addEventListener('pointermove', move, { signal });
    addEventListener('pointerup', up, { signal });
    addEventListener('pointercancel', up, { signal });
  });
  function move(e: PointerEvent) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      if (Math.abs(e.clientX - g.x) < 6) return;
      stops.current.go();
      g.moved = true;
      g.last = g.x;
      dragged.current = true;
      if (root.current) root.current.dataset.drag = '';
    }
    const dx = e.clientX - g.last;
    const dt = Math.max(1, e.timeStamp - g.at);
    g.speed = 0.7 * g.speed + (0.3 * dx) / dt;
    g.last = e.clientX;
    g.at = e.timeStamp;
    // 一路走过去是抱着手机往右走，其余三种是把下一处拉过来。
    const way = mode.current === 'walk' ? 1 : -1;
    const left = shift(
      (way * dx) / travel(),
      (way * g.speed * 1000) / travel(),
    );
    const l = lean.current;
    // 手机跟着手走一点，到头了多让一截。
    l.pull = left ? l.pull + dx * 0.3 : l.pull * 0.96 + dx * 0.12;
    l.pull = Math.max(-90, Math.min(90, l.pull));
  }
  function up(e: PointerEvent) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    g.off.abort();
    grab.current = null;
    root.current?.removeAttribute('data-drag');
    if (!g.moved) return;
    // 只挡住松手时顺带触发的那一次点按。
    setTimeout(() => {
      dragged.current = false;
    });
    const l = lean.current;
    stops.current.pull = spring(l.pull, 0, (x) => void (l.pull = x), {
      stiffness: 150,
      damping: 17,
    });
    const r = route.current;
    const fling = e.timeStamp - g.at > 90 ? 0 : (g.speed * 1000) / travel();
    if (mode.current === 'walk') {
      const t = r.from + (r.to - r.from) * r.p + fling * 0.3;
      return stroll(Math.max(0, Math.min(LAST, t)), fling);
    }
    if (!r.p) return;
    const speed = -fling * Math.sign(r.to - r.from);
    release(r.p + speed * 0.22 > 0.5 ? 1 : 0, speed);
  }

  const act = {
    tick: (i: number) => {
      setDesk((d) => ({
        ...d,
        aim: i,
        done: d.done.map((on, at) => (at === i ? !on : on)),
      }));
    },
    fetch: () => {
      if (still()) {
        setFetched(1);
        setDesk((d) => ({ ...d, plan: true }));
        return;
      }
      const start = performance.now();
      const run = (now: number) => {
        const x = Math.min(1, (now - start) / 1300);
        setFetched(Math.max(0.01, x));
        if (x < 1) work.current = requestAnimationFrame(run);
        else setDesk((d) => ({ ...d, plan: true }));
      };
      work.current = requestAnimationFrame(run);
    },
    answer: (answer: 1 | 2) => {
      setDesk((d) => ({ ...d, answer }));
    },
    send: () => {
      setDesk((d) => ({ ...d, drawing: true }));
    },
    rest: (resting: boolean) => {
      setDesk((d) => ({ ...d, resting }));
      if (resting) return;
      setPath('resume');
      clearTimeout(relink.current);
      relink.current = window.setTimeout(() => setPath('far'), 950);
    },
  };
  /** 连着的时候才点得动，拖着走时松手不算点按。 */
  const guard =
    <A extends unknown[]>(run: (...args: A) => void) =>
    (...args: A) => {
      if (path !== 'resume' && !dragged.current) run(...args);
    };

  // 答完以后，剩下的十几张接着跑。
  const running = desk.answer > 0 && desk.shots < SHOTS;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () => setDesk((d) => ({ ...d, shots: Math.min(SHOTS, d.shots + 1) })),
      still() ? 0 : 85,
    );
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => paintMac.current(desk), [desk, live]);

  const tour = useEffectEvent(async (signal: AbortSignal) => {
    await wait(2400, signal);
    act.tick(2);
    await wait(1500, signal);
    go(1);
    await wait(2100, signal);
    act.fetch();
    await wait(2700, signal);
    go(2);
    await wait(2200, signal);
    act.answer(1);
    await wait(2800, signal);
    go(3);
    await wait(2200, signal);
    act.send();
    await wait(2000, signal);
    go(4);
    await wait(2800, signal);
    act.rest(true);
  });

  const frame = useEffectEvent(
    (
      now: number,
      world: NonNullable<ReturnType<typeof createWorld>>,
      device: NonNullable<ReturnType<typeof createDevice>>,
      cut: Cut,
      box: DOMRect,
      phone: { x: number; y: number; w: number; h: number },
      last: { key: string; at: number; sharp: number },
    ) => {
      const r = route.current;
      const l = lean.current;
      const calm = still();
      const follow = calm
        ? 0
        : 1 - Math.exp(-Math.min(80, now - last.at) / 190);
      last.at = now;
      l.x += (l.tx - l.x) * follow;
      l.y += (l.ty - l.y) * follow;
      // 走得快时机身顺着方向歪一点。
      const tilt = cut === 'walk' ? Math.max(-7, Math.min(7, r.v * 2.4)) : 0;
      l.swing += (tilt - l.swing) * follow * 2;
      r.v *= 0.9;
      const { from, to, p } = r;
      const bell = Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
      const e = p * p * (3 - 2 * p);
      const way = Math.sign(to - from) || 1;
      const swing = cut === 'whip' ? 46 * bell * way : 0;
      const mix = (key: keyof Pose) =>
        holds[from][key] + (holds[to][key] - holds[from][key]) * e;
      const drift = calm ? 0 : Math.sin(now / 2600);
      const pose = {
        yaw: mix('yaw') + l.x * 9 + swing + l.pull * 0.12 + drift * 0.9,
        pitch: mix('pitch') - l.y * 6 + drift * 0.5,
        roll: mix('roll') + l.pull * 0.035 + l.swing,
      };
      const grow = cut === 'door' ? 1 + 0.045 * bell : 1 - 0.03 * bell;
      const lift = drift * phone.h * 0.004;
      const key = [
        pose.yaw.toFixed(2),
        pose.pitch.toFixed(2),
        pose.roll.toFixed(2),
        from,
        to,
        p.toFixed(3),
        phone.w,
        last.sharp,
      ].join();
      // 减少动态时画面是静止的，没有变化就不重画。
      if (calm && key === last.key) return true;
      if (
        key !== last.key &&
        device.draw(pose, [phone.w, phone.h], from, to, e, last.sharp)
      )
        last.key = key;
      if (glass.current) glass.current.style.transform = poseCss(pose);
      if (hand.current)
        hand.current.style.transform = `translate3d(${l.pull.toFixed(2)}px, ${lift.toFixed(2)}px, 0) scale(${grow.toFixed(4)})`;
      return world.draw({
        from,
        to,
        p,
        cut,
        time: calm ? 0 : now / 1000,
        phone: [
          phone.x + l.pull,
          phone.y + lift,
          (phone.w / 2) * grow,
          (phone.h / 2) * grow,
        ],
        corner: phone.w * 0.196,
        anchor: phone.x / box.width,
        sharp: last.sharp,
      });
    },
  );

  useEffect(() => {
    const [section, a, b, palm] = [
      root.current,
      worldCanvas.current,
      deviceCanvas.current,
      hand.current,
    ];
    if (!section || !a || !b || !palm) return;
    const world = createWorld(a, [...day]);
    const device = createDevice(b, day.length);
    const asked = new URLSearchParams(location.search).get('cut');
    const cut = cuts.find((name) => name === asked) ?? 'door';
    mode.current = cut;
    const off = new AbortController();
    const held = stops.current;

    let trip: AbortController | null = null;
    const start = () => {
      if (still() || trip) return;
      trip = new AbortController();
      tour(trip.signal).catch(() => {});
    };
    held.tour = () => {
      trip ??= new AbortController();
      trip.abort();
    };

    section.addEventListener('pointerdown', (e) => down(e), {
      signal: off.signal,
    });
    section.addEventListener('keydown', () => held.tour(), {
      signal: off.signal,
    });

    /** 画不动或显卡丢了，就换回静态图，界面照常用。 */
    const settleDown = () => {
      over = true;
      cancelAnimationFrame(looping);
      if (glass.current) glass.current.style.transform = poseCss(holds[0]);
      palm.style.transform = '';
      setLive(false);
    };
    for (const canvas of [a, b])
      canvas.addEventListener('webglcontextlost', settleDown, {
        signal: off.signal,
      });

    let over = false;
    let slow = 0;
    let before = 0;
    let looping = 0;
    let shown = false;
    let on = false;
    let gone = false;
    let box = section.getBoundingClientRect();
    let phone = { x: 0, y: 0, w: 0, h: 0 };
    const last = { key: '', at: 0, sharp: 1 };
    const measure = () => {
      box = section.getBoundingClientRect();
      phone = {
        x: palm.offsetLeft + palm.offsetWidth / 2,
        y: palm.offsetTop + palm.offsetHeight / 2,
        w: palm.offsetWidth,
        h: palm.offsetHeight,
      };
      last.key = '';
    };
    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(section);
    sized.observe(palm);

    if (world && device) {
      const loop = (now: number) => {
        looping = requestAnimationFrame(loop);
        const gap = now - before;
        before = now;
        // 连着一阵都慢：先降清晰度，还慢就用静态图。
        if (shown && gap < 1000)
          slow = gap > 45 ? slow + 1 : Math.max(0, slow - 0.5);
        // 指定了切场方式就是在对比，不自动降级。
        if (slow > 24 && !asked) {
          slow = 0;
          if (last.sharp < 1) return settleDown();
          last.sharp = 0.55;
        }
        const ok = frame(now, world, device, cut, box, phone, last);
        if (ok && last.key && !shown) {
          shown = true;
          setLive(true);
        }
      };
      const near = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting === on) return;
        on = entry.isIntersecting;
        cancelAnimationFrame(looping);
        if (on && !over) looping = requestAnimationFrame(loop);
        else held.tour();
      });
      const bring = async (i: number) => {
        const layers = [loadImage(src(files[i], 2400))];
        if (i === 2) layers.unshift(loadImage(src('road-out', 2400)));
        const images = await Promise.all(layers);
        if (i === 0 && cut === 'walk')
          world.layers(
            ...(await Promise.all([
              loadImage(src('studio-room', 2400)),
              loadImage(src('studio-desk', 2400)),
            ])),
          );
        if (gone) return;
        if (i === 2) world.outside(images[0]);
        world.place(i, images[images.length - 1]);
        // 反光不用细节，一张小的就够。
        const small = document.createElement('canvas');
        small.width = 512;
        small.height = 320;
        const c = small.getContext('2d');
        images.forEach((image) => c?.drawImage(image, 0, 0, 512, 320));
        device.place(i, small);
      };
      const screen = document.createElement('canvas');
      screen.width = MAC.width;
      screen.height = MAC.height;
      const c = screen.getContext('2d');
      const family = getComputedStyle(section).fontFamily;
      let wallpaper: HTMLImageElement | null = null;
      let latest = morning;
      paintMac.current = (now) => {
        latest = now;
        if (!c || gone) return;
        drawMac(c, now, wallpaper, family);
        world.mac(screen);
        last.key = '';
      };
      const run = async () => {
        await Promise.all([
          bring(0),
          loadImage('/site/wall-noon-1200.webp').then(
            (image) => void (wallpaper = image),
            () => {},
          ),
        ]);
        paintMac.current(latest);
        near.observe(section);
        start();
        // 字体按用到的字分包，画布第一次画时可能还没到。
        void document.fonts
          .load(
            `400 30px ${family}`,
            '放映前的清单投影对好焦音箱充满电坐垫搬上车单印二十份备忘录文件编辑显示窗口周六已处理最后几张会糊怎么办宁可大一点保住清楚照压把海报椅子改扶手再低都好了',
          )
          .then(
            () => paintMac.current(latest),
            () => {},
          );
        for (const i of [1, 2, 3, 4]) {
          // 一帧只送一处，不和动画抢时间。
          await new Promise(requestAnimationFrame);
          await bring(i);
        }
      };
      run().catch(() => {});
      off.signal.addEventListener('abort', () => near.disconnect());
    } else start();

    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        const l = lean.current;
        l.tx = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1));
        l.ty = Math.max(-1, Math.min(1, (e.clientY / innerHeight) * 2 - 1));
      },
      { signal: off.signal, passive: true },
    );
    return () => {
      gone = true;
      off.abort();
      cancelAnimationFrame(looping);
      cancelAnimationFrame(work.current);
      clearTimeout(relink.current);
      sized.disconnect();
      held.tour();
      held.go();
      held.pull();
      grab.current?.off.abort();
      paintMac.current = () => {};
      world?.dispose();
      device?.dispose();
    };
  }, []);

  return (
    <section
      className="lk-journey"
      ref={root}
      data-live={live}
      data-path={path}
      data-place={place}
      aria-label="带着手机过一天，接着用工作室的 Mac"
    >
      <img
        className="lk-still"
        data-place={place}
        src={
          place === 0 || live ? '/site/link/open.webp' : src(files[place], 2400)
        }
        alt=""
        width={2400}
        height={1500}
        fetchPriority="high"
        draggable={false}
      />
      <canvas className="lk-world" ref={worldCanvas} aria-hidden="true" />
      <div className="lk-held" ref={hand}>
        <div className="lk-drop" aria-hidden="true" />
        <div
          className="lk-face"
          ref={glass}
          style={{ transform: poseCss(holds[0]) }}
        >
          <PhoneUi
            place={place}
            path={path}
            desk={desk}
            fetched={fetched}
            onTick={guard(act.tick)}
            onFetch={guard(act.fetch)}
            onAnswer={guard(act.answer)}
            onSend={guard(act.send)}
            onRest={guard(act.rest)}
          />
        </div>
        <img
          className="lk-body"
          src="/site/link/phone.webp"
          alt=""
          width={1200}
          height={1920}
          fetchPriority="high"
          draggable={false}
        />
        <canvas className="lk-body" ref={deviceCanvas} aria-hidden="true" />
      </div>
      <div className="lk-where">
        <p aria-live="polite">
          <span key={place}>{day[place].say}</span>
        </p>
        <fieldset
          className="lk-stops"
          aria-label="手机在哪里"
          style={{ '--n': day.length } as CSSProperties}
        >
          {day.map(({ name }, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={place === i}
              onClick={() => {
                stops.current.tour();
                go(i);
              }}
            >
              {name}
            </button>
          ))}
          <i aria-hidden="true" />
        </fieldset>
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}
