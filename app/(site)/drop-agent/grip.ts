import { clamp, PETAL, run, Spring, still, stop, wait } from './loop';
import { band, HOT, OUTER, petalAt, REVEAL, TAB_SAFE, turn } from './wheel';

type Spot = { x: number; y: number };
export type Parts = {
  desk: HTMLElement;
  paper: HTMLElement;
  hand: HTMLElement;
  /** 画架上那块画布，轮盘在它前面张开 */
  easel: HTMLElement;
  petals: HTMLElement[];
  chip: HTMLElement;
  row: HTMLElement;
  panel: HTMLElement;
  /** 构造线：跟着圆心走的一组，和指针那一条 */
  rings: SVGGElement;
  reach: SVGPathElement;
  read: SVGTextElement;
};
type Say = {
  /** 手里有没有东西 */
  hold: (holding: boolean) => void;
  /** 拖着文件走近面板，它就醒来 */
  near: () => void;
  hot: (index: number | null) => void;
};

// 手比这个慢，轮盘才开。快甩时刚开就会越界，等于没看见。
const SLOW = 420;
// 面板周围这么近就算走近，取自 DropAgent 的 PanelIdle.swift。
const HALO = 64;
const LEAVE = { m: 0.45, k: 900, c: 40 };
const EDGE = OUTER + 10;

/**
 * 首屏的手感都在这里：纸怎么垂、轮盘怎么开、怎么塞进去、怎么荡回来。
 * 只写样式，不碰 React 的状态。任何一刻都可以重新抓起，前一段立刻作废。
 */
export function grip(parts: Parts, say: Say) {
  const { desk, paper, hand, chip, row, panel } = parts;
  let job = 0;

  /* ---------- 轮盘 ---------- */
  const wheel = {
    open: false,
    /** 这一趟已经离开过，不再出现 */
    gone: false,
    /** 点按和键盘打开的，停在那里等人选 */
    parked: false,
    armed: true,
    x: 0,
    y: 0,
    from: { x: 0, y: 0 },
    hot: null as number | null,
  };
  const petals = parts.petals.map((el, index) => {
    const at = petalAt(index);
    const length = Math.hypot(at.x, at.y);
    return {
      el,
      at,
      out: { x: at.x / length, y: at.y / length },
      show: new Spring(0),
      slide: new Spring(-12),
      size: new Spring(0.94),
    };
  });
  const paintWheel = (dt: number, steps: number) => {
    let busy = false;
    for (const { el, at, out, show, slide, size } of petals) {
      for (let i = 0; i < steps; i++) {
        show.step(dt);
        slide.step(dt);
        size.step(dt);
      }
      const x = wheel.x + at.x + out.x * slide.x;
      const y = wheel.y + at.y + out.y * slide.x;
      el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${size.x.toFixed(4)})`;
      el.style.opacity = clamp(show.x, 0, 1).toFixed(3);
      busy ||= !(show.rest && slide.rest && size.rest);
    }
    if (!busy && !wheel.open)
      for (const { el } of petals) el.style.visibility = 'hidden';
    return busy;
  };
  function openWheel(spot: Spot, heading: number, parked = false) {
    const { clientWidth: width, clientHeight: height } = desk;
    const x = clamp(spot.x, EDGE, Math.max(EDGE, width - EDGE));
    const y = clamp(spot.y, EDGE, Math.max(EDGE, height - EDGE));
    // 圆心不在手底下时，手要先动一下才算指着谁。
    const from = trip?.at ?? spot;
    wheel.armed = Math.hypot(x - from.x, y - from.y) < 8;
    Object.assign(wheel, { open: true, parked, x, y, from, hot: null });
    petals.forEach(({ el, show, slide, size }, index) => {
      const late = still() ? 0 : turn(index, heading) * 0.014;
      const moves: [Spring, number, number][] = [
        [show, 0, 1],
        [slide, -12, 0],
        [size, 0.94, 1],
      ];
      for (const [spring, start, end] of moves) {
        spring.tune = PETAL;
        spring.set(still() ? end : start);
        spring.to = end;
        spring.wait = late;
      }
      el.style.visibility = 'visible';
    });
    parts.rings.setAttribute('transform', `translate(${x} ${y})`);
    run(paintWheel);
  }
  function heat(index: number | null) {
    if (wheel.hot === index) return;
    wheel.hot = index;
    petals.forEach(({ size }, i) => {
      size.to = i === index ? HOT : 1;
      if (still()) size.set(size.to);
    });
    run(paintWheel);
    say.hot(index);
  }
  function shutWheel(keep = -1) {
    wheel.open = false;
    wheel.parked = false;
    if (wheel.hot !== null) {
      wheel.hot = null;
      say.hot(null);
    }
    petals.forEach(({ show, slide, size }, index) => {
      if (index === keep) return;
      show.tune = LEAVE;
      for (const spring of [show, slide, size]) spring.wait = 0;
      show.to = 0;
      slide.to = -7;
      size.to = 0.97;
      if (still()) show.set(0);
    });
    parts.reach.removeAttribute('d');
    parts.read.textContent = '';
    run(paintWheel);
  }

  /* ---------- 手里的副本 ---------- */
  const sheet = {
    mode: 'off' as 'off' | 'hold' | 'fly',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    /** 捏在纸上的哪一点 */
    grab: { x: 0, y: 0 },
    width: 0,
    height: 0,
    angle: 0,
    spin: 0,
    size: new Spring(1, { m: 1, k: 300, c: 27 }),
    aim: { x: 0, y: 0, k: 210, c: 21 },
    landed: null as (() => void) | null,
  };
  const paintSheet = (dt: number, steps: number) => {
    if (sheet.mode === 'off') return false;
    const flying = sheet.mode === 'fly';
    // 重心相对捏住的那一点，决定纸往哪边歪。
    const across = sheet.width / 2 - sheet.grab.x;
    const below = Math.abs(sheet.height / 2 - sheet.grab.y);
    const hang = 0.5 * Math.atan2(across, below + sheet.height * 0.3);
    const lean = clamp(-sheet.vx * 0.00042, -0.42, 0.42);
    const pull = flying ? 15 : 11.5;
    const calm = flying ? 0.8 : 0.3;
    const level = flying ? 0 : hang + lean;
    for (let i = 0; i < steps; i++) {
      sheet.size.step(dt);
      if (flying) {
        const { x, y, k, c } = sheet.aim;
        sheet.vx += (k * (x - sheet.x) - c * sheet.vx) * dt;
        sheet.vy += (k * (y - sheet.y) - c * sheet.vy) * dt;
        sheet.x += sheet.vx * dt;
        sheet.y += sheet.vy * dt;
      }
      sheet.spin +=
        (-pull * pull * (sheet.angle - level) - 2 * calm * pull * sheet.spin) *
        dt;
      sheet.angle += sheet.spin * dt;
    }
    if (!flying) hovering();
    hand.style.transform = `translate3d(${(sheet.x - sheet.grab.x).toFixed(1)}px,${(sheet.y - sheet.grab.y).toFixed(1)}px,0) rotate(${still() ? 0 : sheet.angle.toFixed(4)}rad) scale(${sheet.size.x.toFixed(4)})`;
    const { x, y } = sheet.aim;
    if (
      flying &&
      (still() ||
        (Math.hypot(x - sheet.x, y - sheet.y) < 0.8 &&
          Math.hypot(sheet.vx, sheet.vy) < 12))
    ) {
      const { landed } = sheet;
      hideSheet();
      landed?.();
      return false;
    }
    return true;
  };
  function hideSheet() {
    sheet.mode = 'off';
    sheet.landed = null;
    hand.style.visibility = 'hidden';
  }
  function liftSheet(spot: Spot) {
    const box = place(paper);
    Object.assign(sheet, {
      mode: 'hold',
      ...spot,
      vx: 0,
      vy: 0,
      angle: 0,
      spin: 0,
      landed: null,
      width: box.width,
      height: box.height,
      grab: {
        x: clamp(spot.x - box.x, 0, box.width),
        y: clamp(spot.y - box.y, 0, box.height),
      },
    });
    sheet.size.set(1);
    hand.style.width = `${box.width}px`;
    hand.style.transformOrigin = `${sheet.grab.x}px ${sheet.grab.y}px`;
    hand.style.visibility = 'visible';
    run(paintSheet);
  }
  function fly(
    to: Spot,
    k: number,
    c: number,
    size: number,
    done?: () => void,
  ) {
    sheet.mode = 'fly';
    sheet.aim = { ...to, k, c };
    sheet.size.to = size;
    sheet.landed = done ?? null;
    if (still()) {
      Object.assign(sheet, to, { vx: 0, vy: 0 });
      sheet.size.set(size);
    }
    run(paintSheet);
  }

  /* ---------- 位置 ---------- */
  function place(el: HTMLElement) {
    const a = el.getBoundingClientRect();
    const b = desk.getBoundingClientRect();
    return { x: a.x - b.x, y: a.y - b.y, width: a.width, height: a.height };
  }
  const local = (x: number, y: number): Spot => {
    const box = desk.getBoundingClientRect();
    return { x: x - box.x, y: y - box.y };
  };

  /* ---------- 一趟拖动 ---------- */
  type Trip = {
    start: Spot;
    at: Spot;
    began: number;
    time: number;
    touch: boolean;
  };
  let trip: Trip | null = null;

  function begin(start: Spot, now: number, touch = false) {
    job++;
    if (wheel.open) shutWheel();
    trip = { start, at: start, began: now, time: now, touch };
    wheel.gone = false;
    chip.style.visibility = 'hidden';
    liftSheet(start);
    sheet.size.to = 0.4;
    if (still()) sheet.size.set(0.4);
    say.hold(true);
  }
  function moveTo(at: Spot, now: number) {
    if (!trip) return;
    const dt = Math.max(4, now - trip.time) / 1000;
    sheet.vx = sheet.vx * 0.55 + ((at.x - trip.at.x) / dt) * 0.45;
    sheet.vy = sheet.vy * 0.55 + ((at.y - trip.at.y) / dt) * 0.45;
    trip.at = at;
    trip.time = now;
    sheet.x = at.x;
    sheet.y = at.y;
    const box = place(panel);
    if (
      at.x > box.x - HALO &&
      at.y > box.y - HALO &&
      at.y < box.y + box.height + HALO
    )
      say.near();
    point(at);
  }
  /** 手停着的时候也要看：慢下来就开轮盘。 */
  function hovering() {
    if (!trip) return;
    const now = performance.now();
    if (now - trip.time > 45) {
      sheet.vx *= 0.86;
      sheet.vy *= 0.86;
    }
    if (wheel.open || wheel.gone || now - trip.began < (still() ? 0 : REVEAL))
      return;
    if (Math.hypot(sheet.vx, sheet.vy) > SLOW || trip.at.y < TAB_SAFE) return;
    const { at, start } = trip;
    // 手指会挡住下半边，圆心往上让一点。
    const center = trip.touch ? { x: at.x, y: at.y - 34 } : at;
    openWheel(
      center,
      (Math.atan2(at.y - start.y, at.x - start.x) * 180) / Math.PI,
    );
  }
  function point(at: Spot) {
    if (!wheel.open || wheel.parked) return;
    const dx = at.x - wheel.x;
    const dy = at.y - wheel.y;
    if (!wheel.armed) {
      const { from } = wheel;
      if (Math.hypot(at.x - from.x, at.y - from.y) < 12) return;
      wheel.armed = true;
    }
    const over = band(dx, dy);
    if (over === 'outside') {
      wheel.gone = true;
      shutWheel();
      return;
    }
    const index = typeof over === 'number' ? over : null;
    heat(index);
    sheet.size.to = index === null ? 0.4 : 0.33;
    parts.reach.setAttribute('d', `M${wheel.x} ${wheel.y}L${at.x} ${at.y}`);
    parts.read.setAttribute('x', String(at.x + 14));
    parts.read.setAttribute('y', String(at.y - 12));
    parts.read.textContent = Math.hypot(dx, dy).toFixed(0);
  }
  /** 松手。返回塞进了第几瓣；没选中就荡回原件上，返回 null。 */
  function release(cancelled = false) {
    if (!trip) return null;
    trip = null;
    const index = cancelled || !wheel.open ? null : wheel.hot;
    if (index === null) back();
    return index;
  }
  function back(done?: () => void) {
    job++;
    shutWheel();
    const box = place(paper);
    // 正好盖回原件。原件从头到尾没有动。
    fly(
      { x: box.x + sheet.grab.x, y: box.y + sheet.grab.y },
      210,
      21,
      1,
      () => {
        say.hold(false);
        done?.();
      },
    );
  }

  /** 从花瓣底下滑进去，瓣一沉，弹出一枚文件签，飞到自己那一行。 */
  async function swallow(index: number) {
    const mine = ++job;
    const live = () => mine === job;
    const petal = petals[index];
    const mouth = { x: wheel.x + petal.at.x, y: wheel.y + petal.at.y };
    shutWheel(index);
    fly(mouth, 900, 52, 0.1);
    petal.size.to = 0.92;
    run(paintWheel);
    await wait(80);
    petal.size.to = 1;
    petal.show.tune = LEAVE;
    petal.show.to = 0;
    if (still()) petal.show.set(0);
    run(paintWheel);
    if (!live()) return false;
    hideSheet();
    say.near();

    const end = place(row);
    const half = chip.offsetWidth / 2;
    const x = new Spring(mouth.x - half, { m: 1, k: 330, c: 33 });
    const y = new Spring(mouth.y - 17, { m: 1, k: 250, c: 28 });
    const size = new Spring(0.7);
    x.to = end.x + 12;
    y.to = end.y - 1;
    size.to = 1;
    chip.style.visibility = 'visible';
    const arrived = await new Promise<boolean>((done) => {
      if (still()) {
        done(live());
        return;
      }
      run((dt, steps) => {
        if (!live()) {
          done(false);
          return false;
        }
        for (let i = 0; i < steps; i++) {
          x.step(dt);
          y.step(dt);
          size.step(dt);
        }
        chip.style.transform = `translate3d(${x.x.toFixed(1)}px,${y.x.toFixed(1)}px,0) scale(${size.x.toFixed(3)}) rotate(${(x.v * 0.0032).toFixed(2)}deg)`;
        if (Math.hypot(x.to - x.x, y.to - y.x) > 3) return true;
        done(true);
        return false;
      });
    });
    if (live()) {
      chip.style.visibility = 'hidden';
      say.hold(false);
    }
    return arrived && live();
  }

  /** 画架跟前。键盘和演示都在这里开轮盘。 */
  function front(): Spot {
    const board = place(parts.easel);
    return {
      x: clamp(board.x + board.width / 2, EDGE, desk.clientWidth - EDGE),
      y: clamp(board.y + board.height * 0.6, EDGE, desk.clientHeight - EDGE),
    };
  }
  /** 点按和键盘：副本自己走到空地上，轮盘停在那里等人选。 */
  function park() {
    job++;
    trip = null;
    const box = place(paper);
    const start = { x: box.x + box.width * 0.7, y: box.y + box.height * 0.2 };
    const spot = front();
    liftSheet(start);
    say.hold(true);
    openWheel(spot, -20, true);
    // 飞到圆心就停在那里，不收起。
    const { x, y } = sheet.grab;
    fly(
      {
        x: spot.x + (x - box.width / 2) * 0.4,
        y: spot.y + (y - box.height / 2) * 0.4,
      },
      150,
      20,
      0.4,
      () => {
        hand.style.visibility = 'visible';
      },
    );
  }

  /* ---------- 没人碰时，自己走一趟 ---------- */
  let demo: ((dt: number, steps: number) => boolean) | null = null;
  function rehearse(index: number, cursor: HTMLElement) {
    const box = place(paper);
    const start = { x: box.x + box.width * 0.74, y: box.y + box.height * 0.22 };
    const middle = front();
    return new Promise<number | null>((done) => {
      let time = 0;
      let last = start;
      let end: Spot | null = null;
      const glide = (t: number) => t * t * t * (10 - 15 * t + 6 * t * t);
      const between = (a: Spot, b: Spot, t: number) => {
        const g = glide(clamp(t, 0, 1));
        return { x: a.x + (b.x - a.x) * g, y: a.y + (b.y - a.y) * g };
      };
      cursor.style.visibility = 'visible';
      begin(start, performance.now());
      // 起步也慢，先不让轮盘开，走到空地上再说。
      wheel.gone = true;
      demo = (dt, steps) => {
        time += dt * steps;
        if (time < 0.95) last = between(start, middle, time / 0.95);
        else if (!wheel.open) wheel.gone = false;
        else {
          const at = petalAt(index);
          end ??= { x: wheel.x + at.x, y: wheel.y + at.y };
          last = between(middle, end, (time - 1.4) / 0.42);
        }
        moveTo(last, performance.now());
        cursor.style.transform = `translate3d(${last.x.toFixed(1)}px,${last.y.toFixed(1)}px,0)`;
        if (time < 2.05) return true;
        cursor.style.visibility = 'hidden';
        demo = null;
        done(release());
        return false;
      };
      run(demo);
    });
  }
  function interrupt(cursor: HTMLElement) {
    if (demo) stop(demo);
    demo = null;
    cursor.style.visibility = 'hidden';
  }

  return {
    local,
    begin,
    moveTo,
    release,
    back,
    swallow,
    park,
    heat,
    rehearse,
    interrupt,
    get parked() {
      return wheel.open && wheel.parked;
    },
    dispose() {
      job++;
      trip = null;
      stop(paintWheel);
      stop(paintSheet);
      if (demo) stop(demo);
    },
  };
}
export type Grip = ReturnType<typeof grip>;
