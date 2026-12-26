import { clamp, run, Spring, still, stop, type Frame } from './loop';

type Spot = { x: number; y: number };
export type Parts = {
  stage: HTMLElement;
  /** 面板里那一行结果，从这里拎起来 */
  row: HTMLElement;
  /** 手里的拖动签 */
  hand: HTMLElement;
  /** 没人碰时替访客走一趟的那只手 */
  guide: HTMLElement;
  mail: HTMLElement;
  /** 邮件里空着的附件位 */
  slot: HTMLElement;
};
type Say = { over: (on: boolean) => void; land: () => void };

/** 签挂在手指右下方，和产品的拖动签一样。 */
const HANG = { x: 8, y: 6 };

/** 把结果从面板里拎起来，放进邮件。放在别处，它就自己回到那一行。 */
export function carry(parts: Parts, say: Say) {
  const { stage, row, hand, guide, mail, slot } = parts;
  const body = { x: 0, y: 0, vx: 0, vy: 0 };
  const lift = new Spring(0, { m: 1, k: 300, c: 26 });
  const sway = new Spring(0, { m: 1, k: 130, c: 11 });
  let mode: 'off' | 'hold' | 'fly' = 'off';
  let aim = { x: 0, y: 0, k: 0, c: 0 };
  let landed: (() => void) | null = null;
  let time = 0;
  let over = false;

  const local = (x: number, y: number): Spot => {
    const box = stage.getBoundingClientRect();
    return { x: x - box.x, y: y - box.y };
  };
  const place = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    return { ...local(box.x, box.y), width: box.width, height: box.height };
  };
  function inMail({ x, y }: Spot) {
    const box = place(mail);
    return (
      x > box.x - 12 &&
      x < box.x + box.width + 12 &&
      y > box.y - 12 &&
      y < box.y + box.height + 12
    );
  }
  function hover(on: boolean) {
    if (over === on) return;
    over = on;
    hand.dataset.over = String(on);
    say.over(on);
  }

  const frame: Frame = (dt, steps) => {
    if (mode === 'off') return false;
    for (let i = 0; i < steps; i++) {
      lift.step(dt);
      if (mode === 'fly') {
        body.vx += (aim.k * (aim.x - body.x) - aim.c * body.vx) * dt;
        body.vy += (aim.k * (aim.y - body.y) - aim.c * body.vy) * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
      }
      sway.to = clamp(body.vx * 0.008, -9, 9);
      sway.step(dt);
    }
    if (mode === 'hold' && performance.now() - time > 45) {
      body.vx *= 0.86;
      body.vy *= 0.86;
    }
    hand.style.setProperty('--lift', clamp(lift.x, 0, 1.05).toFixed(3));
    hand.style.transform = `translate3d(${body.x.toFixed(1)}px,${body.y.toFixed(1)}px,0) rotate(${still() ? 0 : sway.x.toFixed(2)}deg)`;
    if (mode === 'fly') {
      const near = Math.hypot(aim.x - body.x, aim.y - body.y) < 2;
      if (still() || (near && Math.hypot(body.vx, body.vy) < 60)) {
        const done = landed;
        hide();
        done?.();
        return false;
      }
    }
    return true;
  };
  function hide() {
    mode = 'off';
    landed = null;
    hand.dataset.on = 'false';
    stage.dataset.held = 'false';
    hover(false);
  }
  function fly(to: Spot, k: number, c: number, done: () => void) {
    mode = 'fly';
    aim = { ...to, k, c };
    landed = done;
    run(frame);
  }
  function pick(spot: Spot) {
    Object.assign(body, { ...spot, vx: 0, vy: 0 });
    lift.set(still() ? 1 : 0);
    lift.to = 1;
    sway.set(0);
    hand.dataset.on = 'true';
    // 一拎起来，邮件里那个空位就先亮出来。
    stage.dataset.held = 'true';
    landed = null;
  }
  function begin(spot: Spot, now: number) {
    pick(spot);
    mode = 'hold';
    time = now;
    run(frame);
  }
  function follow(spot: Spot, now: number) {
    const dt = Math.max(4, now - time) / 1000;
    body.vx = body.vx * 0.55 + ((spot.x - body.x) / dt) * 0.45;
    body.vy = body.vy * 0.55 + ((spot.y - body.y) / dt) * 0.45;
    Object.assign(body, spot);
    time = now;
    hover(inMail(spot));
  }
  /** 松手在邮件上：签自己滑进附件位。 */
  function settle(k: number, c: number) {
    const box = place(slot);
    fly({ x: box.x - HANG.x, y: box.y - HANG.y }, k, c, () => say.land());
  }
  /** 没人收：回到那一行。 */
  function home() {
    const box = place(row);
    stage.dataset.held = 'false';
    hover(false);
    lift.to = 0;
    fly(
      { x: box.x + box.width * 0.2, y: box.y + box.height * 0.3 },
      190,
      19,
      () => {},
    );
  }

  /* ---------- 没人碰时，一只手替访客走一趟 ---------- */
  let tour: Frame | null = null;
  const glide = (t: number) => {
    const p = clamp(t, 0, 1);
    return p * p * p * (10 - 15 * p + 6 * p * p);
  };
  function rehearse() {
    const from = place(row);
    const to = place(slot);
    const start = {
      x: from.x + from.width * 0.45,
      y: from.y + from.height * 0.55,
    };
    const end = { x: to.x + to.width * 0.3, y: to.y + to.height * 0.3 };
    const rest = { x: start.x + 58, y: start.y + 84 };
    // 拎着走的时候往上拱一点，像真的提起来。
    const arch = Math.min(64, Math.hypot(end.x - start.x, end.y - start.y) / 8);
    const [reach, pinch, there, drop] = [0.55, 0.75, 1.65, 1.95];
    return new Promise<void>((done) => {
      let t = 0;
      let step: 'reach' | 'hold' | 'drop' = 'reach';
      let palm: Spot = rest;
      const go: Frame = (dt, steps) => {
        t += dt * steps;
        const now = performance.now();
        if (t < reach) {
          const g = glide(t / reach);
          palm = {
            x: rest.x + (start.x - rest.x) * g,
            y: rest.y + (start.y - rest.y) * g,
          };
        } else if (step === 'reach') {
          step = 'hold';
          palm = start;
          guide.dataset.down = 'true';
          begin(start, now);
        } else if (step === 'hold') {
          const g = glide((t - pinch) / (there - pinch));
          palm = {
            x: start.x + (end.x - start.x) * g,
            y: start.y + (end.y - start.y) * g - arch * 4 * g * (1 - g),
          };
          follow(palm, now);
          if (t > drop) {
            step = 'drop';
            guide.dataset.down = 'false';
            settle(260, 28);
          }
        }
        guide.style.transform = `translate3d(${palm.x.toFixed(1)}px,${palm.y.toFixed(1)}px,0)`;
        guide.dataset.on = String(t < drop + 0.5);
        if (t < drop + 0.8) return true;
        tour = null;
        done();
        return false;
      };
      tour = go;
      run(go);
    });
  }

  return {
    local,
    begin,
    rehearse,
    /** 访客自己上手了，那只手马上让开。 */
    interrupt() {
      if (tour) {
        stop(tour);
        tour = null;
        hide();
      }
      guide.dataset.on = 'false';
      guide.dataset.down = 'false';
    },
    move(spot: Spot, now: number) {
      if (mode === 'hold') follow(spot, now);
    },
    release(cancelled = false) {
      if (mode !== 'hold') return;
      if (!cancelled && inMail(body)) settle(260, 28);
      else home();
    },
    /** 点按和键盘：从那一行直接飞进附件位。 */
    send() {
      const box = place(row);
      pick({ x: box.x + box.width * 0.3, y: box.y + box.height * 0.4 });
      settle(110, 19);
    },
    dispose() {
      hide();
      if (tour) stop(tour);
      stop(frame);
    },
  };
}
export type Carry = ReturnType<typeof carry>;
