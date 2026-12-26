'use client';

import { clamp } from './coast';
import { fit } from './gl';
import { Plate, Stage, useScene } from './kit';
import { live, roomy, warm } from './motion';
import { clock, five, HALL, meet, VOICE, type Span } from './slots';

/** 灯在哪儿，两张纸摆在哪儿，光落在哪儿。单位是舞台像素。 */
const WIDE = {
  wide: true,
  lamp: { x: 1026, y: 221 },
  ours: { x: 372, w: 392 },
  theirs: { x: 478, w: 286 },
  top: 74,
  foot: 560,
  first: 132,
  hour: 74,
  /** 光从洞里出去，落到这条竖线上 */
  fall: 150,
};
type Layout = typeof WIDE;
/** 窄屏上灯在右上角，纸在它左下方，宽窄跟着屏幕 */
const narrow = (w: number): Layout => ({
  wide: false,
  lamp: { x: w - 58, y: 96 },
  ours: { x: 14, w: w - 108 },
  theirs: { x: 62, w: w - 156 },
  top: 150,
  foot: 480,
  first: 212,
  hour: 48,
  fall: -40,
});
const hours = [13, 14, 15, 16, 17, 18];
const papers = [
  { id: 'ours', who: '策划公司', what: '小厅空着', span: HALL, min: -0.9, max: 2.1 },
  { id: 'theirs', who: '同传公司', what: '译员能到场', span: VOICE, min: -1.9, max: 1.25 },
] as const;
const START = 1.25;

/** 两张排期各是一张不透光的纸，只在愿意承诺的时段开一个口。光穿得过去，就能定。 */
export function Light() {
  const root = useScene(shine);
  const now = meet(0, 0);
  return (
    <div className="co-light" ref={root}>
      <Stage mark="概念">
        <Plate name="light-blue" alt="入夜的灯塔，灯已经亮了" />
        <span className="co-halo" aria-hidden="true" />
        <svg className="co-fill" viewBox="0 0 1300 680" aria-hidden="true">
          <defs>
            <linearGradient id="co-ours" x2="1" y2="1">
              <stop stopColor="#605d76" />
              <stop offset="1" stopColor="#474560" />
            </linearGradient>
            <linearGradient id="co-theirs" x2="1" y2="1">
              <stop stopColor="#93868c" />
              <stop offset="1" stopColor="#6d6474" />
            </linearGradient>
          </defs>
          {papers.map((p) => (
            <path key={p.id} data-sheet={p.id} d={cut(WIDE, p.id, p.span)} fill={`url(#co-${p.id})`} fillRule="evenodd" />
          ))}
        </svg>
        <i className="co-hole" aria-hidden="true" style={{ left: 522, top: 261.5, width: 222, height: 92.5 }}>
          <span>两边都空着</span>
        </i>
        {papers.map((p) => (
          <div key={p.id} className="co-slip" data-slip={p.id}>
            <strong>{p.who}</strong>
            <small>
              {p.what}
              <span data-span>
                {clock(p.span[0])} – {clock(p.span[1])}
              </span>
            </small>
            {hours.map((h) => (
              <span key={h} data-hour={h} aria-hidden="true" style={{ top: WIDE.first + (h - 13) * WIDE.hour - WIDE.top }}>
                {h}
              </span>
            ))}
            {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 拖的是纸上的开口，range 的滑块贴不上去 */}
            <button type="button" role="slider" aria-label={`${p.who}，${p.what}`} aria-valuemin={Math.round((p.span[0] + p.min) * 60)} aria-valuemax={Math.round((p.span[0] + p.max) * 60)} aria-valuenow={p.span[0] * 60} aria-valuetext={clock(p.span[0])} style={{ left: 44, top: WIDE.first + (p.span[0] - 13) * WIDE.hour - WIDE.top, height: (p.span[1] - p.span[0]) * WIDE.hour }}>
              <i aria-hidden="true" />
            </button>
          </div>
        ))}
        <canvas className="co-fill" aria-hidden="true" />
        <output className="co-agenda" data-on>
          <small>明天，小会议厅</small>
          <strong>
            <b data-start>{clock(now.start ?? 0)}</b> 开讲
          </strong>
          <span data-why>{now.why}</span>
        </output>
      </Stage>
    </div>
  );
}

/** 一张纸，挖掉一段时间 */
function cut(l: Layout, id: 'ours' | 'theirs', span: Span) {
  const { x, w } = l[id];
  const y = (t: number) => (l.first + (t - 13) * l.hour).toFixed(1);
  const a = clamp(span[0], 12.4, 18.6);
  const b = clamp(span[1], 12.4, 18.6);
  const inset = l.wide ? 44 : 30;
  return `M${x} ${l.top}h${w}v${l.foot - l.top}h${-w}zM${x + inset} ${y(a)}V${y(b)}h${w - inset - 20}V${y(a)}z`;
}

function shine(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const canvas = act.need<HTMLCanvasElement>('canvas');
  const c = canvas.getContext('2d');
  const svg = act.need<SVGSVGElement>('svg.co-fill');
  const hole = act.need('.co-hole');
  const card = act.need('.co-agenda');
  const [start, why] = [act.need('[data-start]'), act.need('[data-why]')];
  let l: Layout = WIDE;
  let k = 1;
  /** 两家各把自己的开口挪了多少小时 */
  const by = { ours: 0, theirs: START };
  /** 光有多亮，跟着对上的宽窄慢慢变 */
  let lit = 0;
  let seen: Span = [14.75, 16];
  const y = (t: number) => l.first + (t - 13) * l.hour;

  type P = readonly [number, number];
  /** 一束边缘发虚的光：同一个形状由窄到宽叠几层 */
  function beam(shape: readonly [P, P, P, P], paint: CanvasGradient, power: number, soft: number) {
    if (!c || power < 0.01) return;
    const [a, b, d, e] = shape;
    c.fillStyle = paint;
    for (let i = 0; i < 18; i++) {
      const s = (i - 10) * soft * 0.1;
      c.globalAlpha = power / 18;
      c.beginPath();
      c.moveTo(a[0], a[1] - s * 0.35);
      c.lineTo(b[0], b[1] - s);
      c.lineTo(d[0], d[1] + s);
      c.lineTo(e[0], e[1] + s * 0.35);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  function draw() {
    const now = meet(by.ours, by.theirs);
    for (const p of papers) {
      const span: Span = [p.span[0] + by[p.id], p.span[1] + by[p.id]];
      act.need<SVGPathElement>(`[data-sheet=${p.id}]`).setAttribute('d', cut(l, p.id, span));
      const slip = act.need(`[data-slip=${p.id}]`);
      const button = act.need<HTMLButtonElement>('button', slip);
      const inset = l.wide ? 44 : 30;
      button.style.top = `${(y(span[0]) - l.top).toFixed(1)}px`;
      button.style.height = `${((span[1] - span[0]) * l.hour).toFixed(1)}px`;
      button.style.left = `${inset}px`;
      const words = `${clock(five(span[0]))} – ${clock(five(span[1]))}`;
      act.need('[data-span]', slip).textContent = words;
      button.setAttribute('aria-valuenow', String(Math.round(span[0] * 60)));
      button.setAttribute('aria-valuetext', words);
    }
    if (now.lit) seen = now.lit;
    const [y0, y1] = [y(seen[0]), y(seen[1])];
    const box = { x: l.theirs.x + (l.wide ? 44 : 30), r: l.theirs.x + l.theirs.w - 20 };
    hole.style.cssText = `left:${box.x}px;top:${y0.toFixed(1)}px;width:${box.r - box.x}px;height:${Math.max(0, y1 - y0).toFixed(1)}px;opacity:${lit.toFixed(3)}`;
    // 光穿过两个洞以后，照着灯的方向继续往外散
    const mid = (box.x + box.r) / 2;
    const ray = (at: number, x: number) => l.lamp.y + ((at - l.lamp.y) * (x - l.lamp.x)) / (mid - l.lamp.x);
    const [f0, f1] = [ray(y0, l.fall), ray(y1, l.fall)];
    if (c) {
      const ratio = fit(canvas, 2);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.globalCompositeOperation = 'lighter';
      const edge = l.theirs.x + l.theirs.w;
      const out = c.createLinearGradient(l.lamp.x, 0, edge, 0);
      out.addColorStop(0, 'rgb(255 240 200)');
      out.addColorStop(0.3, 'rgb(236 208 150 / .7)');
      out.addColorStop(1, 'rgb(214 180 120 / .5)');
      if (l.wide)
        beam([[l.lamp.x, l.lamp.y - 6], [edge, l.top + 52], [edge, l.foot - 60], [l.lamp.x, l.lamp.y + 8]], out, 0.92, 46);
      else
        beam([[l.lamp.x - 6, l.lamp.y], [l.theirs.x + 34, l.top], [edge, l.top + 150], [l.lamp.x + 6, l.lamp.y + 6]], out, 0.8, 26);
      const through = c.createLinearGradient(box.r, 0, l.fall, 0);
      through.addColorStop(0, 'rgb(255 236 190 / .8)');
      through.addColorStop(0.55, 'rgb(230 196 130 / .5)');
      through.addColorStop(1, 'rgb(220 184 120 / 0)');
      beam([[box.r, y0], [l.fall, f0], [l.fall, f1], [box.r, y1]], through, lit * 0.8, 30);
      c.globalCompositeOperation = 'source-over';
    }
    const ok = now.start !== null;
    card.toggleAttribute('data-on', ok);
    if (now.start !== null) start.textContent = clock(now.start);
    why.textContent = now.why;
    if (l.wide) card.style.transform = `translateY(${clamp((f0 + f1) / 2 - 70, 200, 500).toFixed(1)}px)`;
    else card.style.transform = '';
  }
  const glow = act.follow(() => lit, (v) => {
    lit = v;
    draw();
  }, { stiffness: 90, damping: 17, rest: 0.003 });
  const update = () => {
    const now = meet(by.ours, by.theirs);
    glow.to(now.lit ? clamp(0.4 + (now.lit[1] - now.lit[0]) * 0.8, 0, 1) : 0);
    draw();
  };
  for (const p of papers) {
    const button = act.need<HTMLButtonElement>(`[data-slip=${p.id}] button`);
    const set = (v: number) => {
      by[p.id] = v;
      update();
    };
    const slide = act.follow(() => by[p.id], set, { stiffness: 130, damping: 19, rest: 0.002 });
    act.drag(act.need(`[data-slip=${p.id}]`), {
      through: true,
      start: () => {
        slide.stop();
        return by[p.id];
      },
      move(_dx, dy, from) {
        const want = from + dy / k / l.hour;
        const kept = clamp(want, p.min, p.max);
        set(kept + (want - kept) * 0.15);
      },
      end(moved, _vx, vy) {
        if (!moved) return;
        const v = (vy * 1000) / k / l.hour;
        const at = five(clamp(by[p.id] + v * 0.09, p.min, p.max));
        // 离原来答应的时间很近，就吸回去。
        slide.to(Math.abs(at) < 0.2 ? 0 : at, v);
      },
    });
    act.keys(button, (d) => slide.to(five(clamp(by[p.id] - d / 4, p.min, p.max))));
    if (p.id === 'theirs')
      act.once(() => {
        slide.to(0.8);
        act.later(() => act.touched() || slide.to(START), 620);
      }, 1000);
  }
  act.stage(stage, (scale) => {
    k = scale;
    const w = roomy() ? 1300 : stage.clientWidth;
    l = roomy() ? WIDE : narrow(w);
    const h = l.wide ? 680 : stage.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    root.style.setProperty('--lx', `${l.lamp.x}px`);
    root.style.setProperty('--ly', `${l.lamp.y}px`);
    for (const p of papers) {
      const slip = act.need(`[data-slip=${p.id}]`);
      slip.style.cssText = `left:${l[p.id].x}px;top:${l.top}px;width:${p.id === 'ours' ? l.theirs.x - l.ours.x : l.theirs.w}px;height:${l.foot - l.top}px`;
      act.all('[data-hour]', slip).forEach((el) => (el.style.top = `${y(Number(el.dataset.hour)) - l.top}px`));
    }
    update();
  });
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
