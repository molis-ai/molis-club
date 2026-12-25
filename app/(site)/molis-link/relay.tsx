'use client';

import { ActHead } from '../../_site/matrix/title';
import { Act } from './act';
import { Handset } from './handset';
import { clamp, type Live } from './motion';
import { Clock } from './phone-ui';

type Route = 'near' | 'far';
/** 手机走过这里，就出了工作室的 Wi-Fi。 */
const DOOR = 0.42;
const says = {
  near: '近控 · 4K',
  far: '远控 · 1080p',
  switch: '切换中',
  resume: '恢复中',
};

function setup(act: Live, root: HTMLElement) {
  const world = act.need('.lk-walk-world');
  const phone = act.need('.lk-walk-phone');
  const mac = act.need('.lk-walk-mac');
  const label = act.need('.lk-walk-say');
  const note = act.need('.lk-walk-note');
  const picks = act.all<HTMLButtonElement>('[data-route]');
  const hands = (el: Element) => ({
    h: act.need<SVGElement>('[data-h]', el),
    m: act.need<SVGElement>('[data-m]', el),
    s: act.need<SVGElement>('[data-s]', el),
  });
  const [far, near] = [hands(mac), hands(phone)];
  let path: Route = 'near';
  let state: keyof typeof says = 'near';
  let x = 0.1;
  let shown = 0;
  let ticket = 0;

  const ropes = {
    near: {
      el: act.need<SVGPathElement>('[data-rope=near]'),
      grow: 1,
      drop: 0,
      sag: 0.2,
    },
    far: {
      el: act.need<SVGPathElement>('[data-rope=far]'),
      grow: 0,
      drop: 0,
      sag: -0.34,
    },
  };
  type Rope = (typeof ropes)['near'];
  const motion = (['near', 'far'] as const).map((name) => {
    const rope = ropes[name];
    const rest = rope.sag;
    return {
      name,
      rest,
      grow: act.follow(
        () => rope.grow,
        (v) => (rope.grow = v),
        { stiffness: 60, damping: 13 },
      ),
      drop: act.follow(
        () => rope.drop,
        (v) => (rope.drop = v),
        { stiffness: 34, damping: 7 },
      ),
      sag: act.follow(
        () => rope.sag,
        (v) => (rope.sag = v),
        { stiffness: 120, damping: 6.5 },
      ),
    };
  });
  const of = (name: Route) => motion[name === 'near' ? 0 : 1];
  function attach(name: Route) {
    ropes[name].drop = 0;
    ropes[name].grow = 0;
    of(name).drop.stop();
    of(name).drop.to(0);
    of(name).grow.to(1);
  }
  function letGo(name: Route) {
    of(name).drop.to(1);
    of(name).sag.to(of(name).rest, 1.6);
  }
  function rope(r: Rope, box: DOMRect, a: DOMRect, b: DOMRect) {
    const from = {
      x: a.right - box.left - 6,
      y: a.top - box.top + a.height * 0.5,
    };
    const hand = {
      x: b.left - box.left + 4,
      y: b.top - box.top + b.height * 0.46,
    };
    // 松开的那一头往地上落。
    const to = {
      x: hand.x + (from.x + 70 - hand.x) * r.drop,
      y: hand.y + (box.height * 0.97 - hand.y) * r.drop,
    };
    const span = Math.hypot(to.x - from.x, to.y - from.y);
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2 + span * r.sag * (1 - r.drop * 0.6);
    r.el.setAttribute(
      'd',
      `M${from.x.toFixed(1)} ${from.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`,
    );
    r.el.style.strokeDashoffset = String(1 - clamp(r.grow, 0, 1));
    r.el.style.opacity = String(
      clamp(1.15 - r.drop, 0, 1) * (r.grow > 0.01 ? 1 : 0),
    );
  }
  function tell(next: keyof typeof says) {
    state = next;
    root.dataset.path = next;
    label.textContent = says[next];
    picks.forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.route === path)),
    );
  }
  /** 自己换：旧的一直用着，新的有了画面才放手。 */
  function change(to: Route) {
    if (state === 'switch' || state === 'resume' || to === path) return;
    note.textContent = '';
    const mine = ++ticket;
    tell('switch');
    if (to === 'near' && x > DOOR) {
      // 不在一个网络里，近控连不上，原来的不受影响。
      act.later(() => {
        if (mine !== ticket) return;
        note.textContent = '近控没连上，继续用远控。';
        tell(path);
      }, 1100);
      return;
    }
    attach(to);
    act.later(() => {
      if (mine !== ticket) return;
      const old = path;
      path = to;
      tell(to);
      act.later(() => letGo(old), 260);
    }, 1000);
  }
  /** 走出 Wi-Fi：上一幅画面留着，换一条路接回来。 */
  function lose() {
    note.textContent = '';
    const mine = ++ticket;
    letGo('near');
    tell('resume');
    act.later(() => {
      if (mine !== ticket) return;
      attach('far');
      act.later(() => {
        if (mine !== ticket) return;
        path = 'far';
        tell('far');
      }, 800);
    }, 420);
  }
  const slide = act.need<HTMLInputElement>('.lk-slide');
  const put = (to: number) => {
    x = clamp(to, 0, 1);
    phone.style.setProperty('--walk', x.toFixed(4));
    slide.value = String(Math.round(x * 100));
    if (path === 'near' && x > DOOR && state !== 'resume') lose();
  };
  const walk = act.follow(() => x, put, { stiffness: 46, damping: 11 });
  slide.addEventListener('input', () => walk.to(Number(slide.value) / 100), {
    signal: act.signal,
  });
  const reach = () => world.clientWidth * 0.33;
  act.drag(phone, {
    start: () => {
      walk.stop();
      return x;
    },
    move: (dx, _, from, vx) => {
      put(from + dx / reach());
      for (const m of motion) m.sag.to(m.rest, vx * 0.9);
      phone.style.setProperty(
        '--lean',
        clamp(vx * 4, -6, 6).toFixed(2) + 'deg',
      );
    },
    end: (_, vx) => {
      phone.style.setProperty('--lean', '0deg');
      walk.to(clamp(x + (vx * 150) / reach(), 0, 1), (vx * 1000) / reach());
    },
  });
  picks.forEach((b) => act.click(b, () => change(b.dataset.route as Route)));

  const point = (set: ReturnType<typeof hands>, t: number) => {
    const s = t % 60;
    const m = (t / 60) % 60;
    const h = (t / 3600) % 12;
    // 秒针一格一格走，到位时轻轻一弹。
    const beat = Math.floor(s) + Math.min(1, ((s % 1) * 1000) / 160) ** 0.5 - 1;
    set.s.setAttribute('transform', `rotate(${(beat * 6).toFixed(2)} 50 50)`);
    set.m.setAttribute('transform', `rotate(${(m * 6).toFixed(2)} 50 50)`);
    set.h.setAttribute('transform', `rotate(${(h * 30).toFixed(2)} 50 50)`);
  };
  const zone = new Date().getTimezoneOffset() * 60;
  act.frame(() => {
    const t = Date.now() / 1000 - zone;
    point(far, t);
    // 恢复中时手机停在上一幅画面，接上后追到现在。
    if (state !== 'resume')
      shown = shown && t - shown > 1.2 ? shown + (t - shown) * 0.22 : t;
    point(near, shown || t);
    const box = world.getBoundingClientRect();
    const [a, b] = [mac.getBoundingClientRect(), phone.getBoundingClientRect()];
    rope(ropes.near, box, a, b);
    rope(ropes.far, box, a, b);
  });
  tell('near');
  put(0.1);
  act.once(() => {
    change('far');
    act.later(() => act.touched() || change('near'), 3300);
    act.later(() => act.touched() || walk.to(0.82), 6600);
  }, 1400);
}

function Face() {
  return (
    <svg viewBox="0 0 100 100" className="lk-watch" aria-hidden="true">
      <circle cx="50" cy="50" r="48" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 6v6" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <path d="M50 54V27" data-h transform="rotate(305 50 50)" />
      <path d="M50 56V16" data-m transform="rotate(48 50 50)" />
      <path d="M50 60V12" data-s transform="rotate(180 50 50)" />
      <circle cx="50" cy="50" r="2.4" />
    </svg>
  );
}

/** 手动换路时旧连接留到最后；走出 Wi-Fi 时停一下上一幅画面，再从另一条路接回来。 */
export function Relay() {
  return (
    <Act className="lk-walk" setup={setup}>
      <div className="lk-walk-world">
        <img
          src="/site/link/walk-2400.webp"
          alt=""
          width={2400}
          height={1500}
          loading="lazy"
          decoding="async"
        />
        <div className="lk-walk-mac">
          <Face />
        </div>
        <svg className="lk-ropes" aria-hidden="true">
          <path data-rope="near" pathLength={1} />
          <path data-rope="far" pathLength={1} />
        </svg>
        <div className="lk-walk-phone">
          <input
            className="lk-slide"
            type="range"
            min={0}
            max={100}
            defaultValue={10}
            aria-label="手机离 Mac 多远"
          />
          <Handset>
            <Clock at="14:05" near={false} />
            <div className="lk-walk-bar">
              <i />
              <output className="lk-walk-say">近控 · 4K</output>
            </div>
            <div className="lk-walk-view">
              <Face />
            </div>
            <fieldset className="lk-walk-pick" aria-label="连接方式">
              <button type="button" data-route="near" aria-pressed="true">
                近控
              </button>
              <button type="button" data-route="far" aria-pressed="false">
                远控
              </button>
            </fieldset>
            <output className="lk-walk-note" />
          </Handset>
        </div>
      </div>
      <div className="m-wrap">
        <ActHead
          title="换一条路，手里不停。"
          rest="新的一边有了画面，旧的才放手。"
        />
      </div>
      <span className="mx-sample">示意</span>
    </Act>
  );
}
