'use client';
import { useEffect, useRef, type PointerEvent } from 'react';
import { knot } from '../../../content/site/about';
import { studio } from '../../../content/site/studio';
import { essayHref } from '../../_site/routes';
import { Btn, Note, Phrases } from '../../_site/ui';
import { Boughs, grow } from './boughs';
import {
  COAT,
  FEET,
  FOLDS,
  HAIR,
  LEFT_ARM,
  LEFT_HAND,
  rightArm,
  SHINE,
  TROUSERS,
} from './figure';
import { KnotStill } from './knot-still';
import {
  cardAt,
  clamp,
  curve,
  hooks,
  manAt,
  mix,
  plan,
  smooth,
  span,
  strandAt,
  strandCount,
  type Plan,
  type Point,
} from './knot-plan';
import './knot.css';

// 第二屏「为什么做」：五个 AI 各自垂下几根线，全缠在一个人身上，线上挂着那些没人看见的工作。
// 往下滚，或者扯住那根橙色的线头，结就松开：四件隐形的工作落进清单，其余的掉下去，窗光照进来，
// 人手里只剩一根线，线的另一头是正在做的那件事。
// 线画在一张画布上（每帧二十根，绕到身后的先画、人再画、身前的后画），小卡和纸签是真的元素，跟着线走。
// 松到哪（t）由滚动位置决定；扯线头时先由手带着，松开以后把页面直接放到「已经松开」的那个位置——
// 这一屏钉着，看不出跳，再往下滚也不会空走一段。
// 停稳了就不再画。减少动态：不钉住，直接是松开的样子。没有 JS：几段话照常排，配一张静态的画（knot-still.tsx）。

const INK = '59 55 47';
const leaves = grow(4, 'pane');

/** 滚到这一段的哪里开始松、哪里松完、四句话什么时候出来 */
const LOOSEN = [0.14, 0.58] as const;
const VOWS = [0.6, 0.72] as const;
/** 扯开之后页面停在哪 */
const REST = 0.76;

const ROPE = 15;

type Node = Point & { px: number; py: number };

export function Knot() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hand = useRef({
    /** 手指按着线头时的位置 */
    drag: null as Point | null,
    grab: { x: 0, y: 0 },
    /** 扯开的程度；0 是没扯 */
    pull: 0,
    /** 松手以后自己走完 */
    release: false,
    wake: () => {},
    moved: 0,
  });

  useEffect(() => {
    const section = root.current;
    const box = stage.current;
    const sheet = canvas.current;
    const paint = sheet?.getContext('2d');
    if (!section || !box || !sheet || !paint) return;
    const pick = <T extends HTMLElement>(name: string) =>
      Array.from(box.querySelectorAll<T>(name));
    const cards = pick<HTMLElement>('.kn-ai');
    const tags = pick<HTMLElement>('.kn-chore');
    const [list] = pick<HTMLElement>('.kn-list');
    const rows = pick<HTMLElement>('.kn-list li');
    const [paper] = pick<HTMLElement>('.kn-paper');
    const [ring] = pick<HTMLElement>('.kn-ring');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const state = hand.current;

    let scene: Plan = plan(1440, 900);
    let ratio = 1;
    let frame = 0;
    let last = 0;
    let clock = 0;
    /** 线还在颤的程度 */
    let stir = 1;
    let shown = false;
    let t = -1;
    let vows = 0;
    let tug = 0;
    let rope: Node[] = [];
    let widths: number[] = [];
    const figure = {
      hair: new Path2D(HAIR),
      coat: new Path2D(COAT),
      arm: new Path2D(LEFT_ARM),
      palm: new Path2D(LEFT_HAND),
      trousers: new Path2D(TROUSERS),
      feet: new Path2D(FEET),
      folds: new Path2D(FOLDS),
      shine: new Path2D(SHINE),
    };

    const progress = () => {
      if (still.matches) return 1;
      const rect = section.getBoundingClientRect();
      const room = rect.height - window.innerHeight;
      return room > 0 ? clamp(-rect.top / room) : 1;
    };

    const measure = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      scene = plan(w, h);
      ratio = Math.min(devicePixelRatio || 1, 2);
      sheet.width = Math.round(w * ratio);
      sheet.height = Math.round(h * ratio);
      box.style.setProperty('--k', scene.k.toFixed(4));
      box.style.setProperty('--cw', `${scene.card.w.toFixed(1)}px`);
      box.style.setProperty('--ch', `${scene.card.h.toFixed(1)}px`);
      box.style.setProperty('--floor', `${scene.floor.toFixed(1)}px`);
      for (const [node, size] of [
        [list, scene.sheet],
        [paper, scene.paper],
      ] as const) {
        node.style.left = `${size.x}px`;
        node.style.top = `${size.y}px`;
        node.style.width = `${size.w}px`;
        node.style.height = `${size.h}px`;
      }
      widths = tags.map((node) => node.offsetWidth);
      rope = [];
    };

    /** 线头：缠着时搁在地上，松开后系在那张画上；手里拽着就跟手 */
    const tail = (at: number): Point => {
      if (state.drag) return state.drag;
      const e = smooth(span(at, 0.3, 0.78));
      return {
        x: mix(scene.ring.x, scene.paper.x, e),
        y: mix(scene.ring.y, scene.paper.y + scene.paper.h * 0.79, e),
      };
    };

    /** 线自己有重量，会荡、会搭在地上；返回还在动的幅度 */
    const swing = (from: Point, to: Point, at: number): number => {
      // 减少动态时没有后面几帧，刚摆好就先让它荡停
      const settled = !rope.length && still.matches;
      if (!rope.length)
        rope = Array.from({ length: ROPE }, (_, i) => {
          const u = i / (ROPE - 1);
          const x = mix(from.x, to.x, u);
          const y = mix(from.y, to.y, u) + Math.sin(u * Math.PI) * 60 * scene.k;
          return { x, y, px: x, py: y };
        });
      const reach = Math.hypot(to.x - from.x, to.y - from.y);
      const slack = mix(1.24, 1.05, smooth(span(at, 0.3, 0.8)));
      const link = (reach * (state.drag ? 1.02 : slack)) / (ROPE - 1);
      const ground = scene.floor - 3;
      let motion = 0;
      for (const node of rope) {
        const vx = (node.x - node.px) * 0.93;
        const vy = (node.y - node.py) * 0.93;
        node.px = node.x;
        node.py = node.y;
        node.x += vx;
        node.y += vy + 0.62 * scene.k;
        motion = Math.max(motion, Math.abs(vx) + Math.abs(vy));
      }
      for (let pass = 0; pass < 14; pass += 1) {
        rope[0].x = from.x;
        rope[0].y = from.y;
        rope[ROPE - 1].x = to.x;
        rope[ROPE - 1].y = to.y;
        for (let i = 0; i < ROPE - 1; i += 1) {
          const a = rope[i];
          const b = rope[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const gap = Math.hypot(dx, dy) || 0.001;
          const push = (gap - link) / gap / 2;
          a.x += dx * push;
          a.y += dy * push;
          b.x -= dx * push;
          b.y -= dy * push;
        }
        for (const node of rope) if (node.y > ground) node.y = ground;
      }
      if (settled) for (let i = 0; i < 160; i += 1) swing(from, to, at);
      return motion;
    };

    const person = (at: number, light: number) => {
      const x = manAt(scene, at);
      const h = scene.man.h;
      const top = scene.floor - h;
      const hold = smooth(span(at, 0.34, 0.8));
      const arm = rightArm(hold);
      const u = h / 100;
      const sleeve = new Path2D(arm.sleeve);
      const palm = new Path2D(arm.hand);
      const line = (
        path: Path2D,
        fill: string | null,
        width: number,
        alpha = 1,
      ) => {
        if (fill) {
          paint.fillStyle = fill;
          paint.fill(path);
        }
        paint.globalAlpha = alpha;
        paint.lineWidth = width / u;
        paint.stroke(path);
        paint.globalAlpha = 1;
      };
      return {
        x,
        top,
        palm: { x: x + arm.palm.x * u, y: top + arm.palm.y * u } as Point,
        draw: () => {
          // 脚下的影子；窗光进来以后，再在地上拖出一道长影
          paint.save();
          paint.translate(x, scene.floor - 1);
          const base = paint.createRadialGradient(0, 0, 0, 0, 0, h * 0.2);
          base.addColorStop(0, 'rgb(70 52 24 / 0.26)');
          base.addColorStop(1, 'rgb(70 52 24 / 0)');
          paint.scale(1, 0.13);
          paint.fillStyle = base;
          paint.fillRect(-h, -h, h * 2, h * 2);
          paint.restore();
          if (light > 0.01) {
            // 借 shadowBlur 画一个虚的人影，本体画到画布外面去
            paint.save();
            const far = 4000;
            paint.shadowColor = `rgb(84 62 28 / ${(0.15 * light).toFixed(3)})`;
            paint.shadowBlur = 16 * ratio;
            paint.shadowOffsetX = far * ratio;
            paint.transform(1, 0, 0.34, 1, x - far - 0.34 * scene.floor, 0);
            paint.translate(0, top);
            paint.scale(u, u);
            paint.fillStyle = '#000';
            for (const path of [
              figure.hair,
              figure.coat,
              figure.trousers,
              figure.arm,
              sleeve,
            ])
              paint.fill(path);
            paint.restore();
          }
          paint.save();
          paint.translate(x, top);
          paint.scale(u, u);
          paint.lineJoin = 'round';
          paint.lineCap = 'round';
          paint.strokeStyle = '#1e1d1b';
          const w = clamp(1.35 * Math.sqrt(scene.k), 1, 1.7);
          line(figure.feet, '#fdf9f0', w);
          line(figure.trousers, '#efe7d8', w);
          line(figure.palm, '#fdf9f0', w);
          line(figure.arm, '#fdfaf3', w);
          line(palm, '#fdf9f0', w);
          line(sleeve, '#fdfaf3', w);
          line(figure.coat, '#fdfaf3', w);
          line(figure.folds, null, w * 0.62, 0.55);
          line(figure.hair, '#39322a', w);
          paint.strokeStyle = '#fdf9f0';
          line(figure.shine, null, w * 0.55, 0.3);
          paint.restore();
        },
      };
    };

    const render = () => {
      const { k } = scene;
      const at = clamp(t);
      const light = smooth(span(at, 0.42, 0.96));
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.clearRect(0, 0, box.clientWidth, box.clientHeight);

      // 地面
      paint.strokeStyle = `rgb(${INK} / 0.3)`;
      paint.lineWidth = 1;
      paint.beginPath();
      const wide = !scene.tall;
      const inset = wide ? scene.man.from - 1010 * k : 0;
      paint.moveTo(
        wide ? inset + mix(600, 72, smooth(at)) * k : 16,
        scene.floor + 0.5,
      );
      paint.lineTo(
        wide ? inset + 1400 * k : box.clientWidth - 16,
        scene.floor + 0.5,
      );
      paint.stroke();

      const beads = Array.from({ length: strandCount }, (_, i) =>
        strandAt(scene, i, at, { tug, time: clock, stir: stir * (1 - at) }),
      );
      const human = person(at, light);
      paint.lineCap = 'round';
      paint.lineJoin = 'round';
      const thread = (front: boolean) => {
        beads.forEach((points, i) => {
          const main = i % 4 === 0 || i % 4 === 2;
          const alpha =
            mix(main ? 0.78 : 0.5, 0.5, at) *
            (main ? 1 : 1 - span(at, 0.5, 0.92));
          if (alpha < 0.01) return;
          paint.strokeStyle = `rgb(${INK} / ${alpha.toFixed(3)})`;
          paint.lineWidth =
            (main ? 1.25 : 0.95) * clamp(Math.sqrt(k), 0.8, 1.2);
          let run: Point[] = [];
          const flush = () => {
            if (run.length > 1) paint.stroke(new Path2D(curve(run)));
            run = [];
          };
          points.forEach((bead, j) => {
            if (bead.z > 0 === front) {
              if (!run.length && j) run.push(points[j - 1]);
              run.push(bead);
            } else flush();
          });
          flush();
        });
      };
      thread(false);
      human.draw();
      thread(true);

      // 手里那根橙色的线
      const end = tail(at);
      const motion = swing(human.palm, end, at);
      paint.strokeStyle = '#ea9260';
      paint.lineWidth = clamp(2.4 * Math.sqrt(k), 1.8, 2.8);
      paint.stroke(new Path2D(curve(rope)));

      cards.forEach((node, i) => {
        const pose = cardAt(scene, i, at);
        node.style.transform = `translate(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px) translate(-50%, -50%) rotate(${pose.r.toFixed(2)}deg)`;
        node.style.setProperty(
          '--v',
          mix([0.68, 0.42, 0.81, 0.3, 0.12][i], 1, smooth(at)).toFixed(3),
        );
      });
      tags.forEach((node, i) => {
        const { strand, u, r } = hooks[i];
        const pin = beads[strand][Math.round(u * (beads[strand].length - 1))];
        const home = knot.chores[i].home;
        const f = span(at, 0.12 + i * 0.022, 0.58 + i * 0.022);
        let { x, y } = pin;
        let turn = r + Math.sin(clock * 5 + i) * 1.6 * stir * (1 - at);
        let seen = 1;
        if (home === undefined) {
          // 用不着再做的：从线上掉下去
          const e = f * f;
          y = mix(y, scene.floor - 16, e);
          turn += e * 46 * (i % 2 ? 1 : -1);
          seen = 1 - span(f, 0.62, 1);
        } else {
          const e = smooth(f);
          const slot = rows[home];
          x = mix(x, scene.sheet.x + 14 * k, e);
          y =
            mix(y, scene.sheet.y + slot.offsetTop + 15 * k, e) -
            Math.sin(e * Math.PI) * 46 * k;
          turn = mix(turn, 0, e);
          seen = 1 - span(f, 0.86, 1);
          slot.style.setProperty('--in', span(f, 0.8, 1).toFixed(3));
        }
        // 纸签不出屏
        x = Math.min(x, box.clientWidth - widths[i]);
        node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg)`;
        node.style.opacity = seen.toFixed(3);
        node.style.visibility = seen < 0.01 ? 'hidden' : '';
      });
      ring.style.transform = `translate(${rope[ROPE - 1].x.toFixed(1)}px, ${rope[ROPE - 1].y.toFixed(1)}px)`;
      const free = 1 - span(at, 0.4, 0.62);
      ring.style.opacity = free.toFixed(3);
      // 用键盘松开的：线头收起之前，把焦点交给「读」那个按钮
      if (free < 0.02 && document.activeElement === ring)
        box
          .querySelector<HTMLElement>('.kn-answer a')
          ?.focus({ preventScroll: true });
      ring.style.visibility = free < 0.02 ? 'hidden' : '';

      const vars: Record<string, number> = {
        '--ask': 1 - span(at, 0.1, 0.32),
        '--answer': span(at, 0.42, 0.7),
        '--light': light,
        '--sheet': span(at, 0.3, 0.6),
        '--draw': span(at, 0.62, 1),
        '--vows': vows,
      };
      for (const [name, value] of Object.entries(vars))
        box.style.setProperty(name, value.toFixed(3));
      box.dataset.loose = at > 0.38 ? '' : 'no';
      return motion;
    };

    const step = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(48, now - last) : 16.7;
      last = now;
      clock += dt / 1000;
      const p = progress();
      const scrolled = span(p, LOOSEN[0], LOOSEN[1]);

      if (state.drag) {
        const away = Math.hypot(
          state.drag.x - scene.ring.x,
          state.drag.y - scene.ring.y,
        );
        // 先绷紧，再一点点松
        tug = clamp(away / (120 * scene.k));
        state.pull = 0.62 * smooth(span(away, 70 * scene.k, 300 * scene.k));
        stir = 1;
      } else {
        tug *= 0.86;
        if (state.release) {
          state.pull = Math.min(1, state.pull + dt / 1100);
          if (state.pull >= 1 && t > 0.985) {
            // 已经全松开：把页面放到对应的位置，这一屏钉着，看不出跳
            state.release = false;
            state.pull = 0;
            const rect = section.getBoundingClientRect();
            window.scrollTo({
              top:
                window.scrollY +
                rect.top +
                (rect.height - window.innerHeight) * REST,
              behavior: 'instant',
            });
            t = 1;
          }
        } else state.pull *= 0.82;
      }

      const target = Math.max(scrolled, state.pull);
      const wish = span(p, VOWS[0], VOWS[1]);
      const jump = t < 0 || still.matches;
      const follow = jump ? 1 : 1 - Math.pow(1 - 0.13, dt / 16.7);
      t = jump ? target : t + (target - t) * follow;
      vows = jump ? wish : vows + (wish - vows) * follow;
      if (Math.abs(target - t) < 0.0006) t = target;
      if (Math.abs(wish - vows) < 0.002) vows = wish;
      stir = still.matches ? 0 : Math.max(0, stir - dt / 2600);
      const motion = render();
      if (
        shown &&
        (t !== target ||
          vows !== wish ||
          stir > 0 ||
          tug > 0.004 ||
          state.drag ||
          state.release ||
          (motion > 0.06 && !still.matches))
      )
        frame = requestAnimationFrame(step);
      else last = 0;
    };
    const wake = () => {
      if (shown && !frame) frame = requestAnimationFrame(step);
    };
    state.wake = wake;

    measure();
    step(performance.now());
    box.dataset.ready = '';

    const seen = new IntersectionObserver(
      ([entry]) => {
        shown = entry.isIntersecting;
        if (shown) {
          stir = 1;
          wake();
        }
      },
      { rootMargin: '12% 0px' },
    );
    seen.observe(section);
    const sized = new ResizeObserver(() => {
      measure();
      last = 0;
      const now = t;
      step(performance.now());
      if (now >= 0) t = now;
      wake();
    });
    sized.observe(box);
    // 鼠标从线里划过，线跟着颤一下
    const brush = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'mouse' && t < 0.5) {
        stir = Math.max(stir, 0.55);
        wake();
      }
    };
    box.addEventListener('pointermove', brush, { passive: true });
    window.addEventListener('scroll', wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      box.removeEventListener('pointermove', brush);
      window.removeEventListener('scroll', wake);
      state.wake = () => {};
    };
  }, []);

  const local = (event: PointerEvent): Point => {
    const rect = stage.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const grab = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button) return;
    const state = hand.current;
    event.currentTarget.setPointerCapture(event.pointerId);
    state.drag = local(event);
    state.grab = state.drag;
    state.moved = 0;
    state.release = false;
    state.wake();
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const state = hand.current;
    if (!state.drag) return;
    state.drag = local(event);
    state.moved = Math.max(
      state.moved,
      Math.hypot(state.drag.x - state.grab.x, state.drag.y - state.grab.y),
    );
    state.wake();
  };
  const drop = () => {
    const state = hand.current;
    if (!state.drag) return;
    state.drag = null;
    // 扯得够远就接着松到底；只扯一点，线头自己弹回去
    if (state.pull > 0.12) state.release = true;
    state.wake();
  };
  const click = () => {
    const state = hand.current;
    // 点一下、键盘按一下，也能松开；拖过了就不算点
    if (state.moved > 6) {
      state.moved = 0;
      return;
    }
    state.release = true;
    state.wake();
  };

  return (
    <section className="kn" id="why" ref={root} aria-labelledby="why-title">
      <div className="kn-stick" data-tone="paper" ref={stage}>
        <div className="kn-light" aria-hidden="true">
          <div className="kn-pane">
            <Boughs branches={leaves} />
          </div>
        </div>
        <canvas className="kn-canvas" ref={canvas} aria-hidden="true" />
        <noscript>
          <KnotStill />
        </noscript>

        <div className="kn-ask">
          <h2 className="kn-title" id="why-title">
            {knot.title.map((line) => (
              <span key={line} className="kn-line">
                {line}
              </span>
            ))}
          </h2>
          <p className="kn-lead">
            <Phrases text={knot.lead} />
          </p>
        </div>

        <ul className="kn-ais">
          {knot.ais.map((name) => (
            <li key={name} className="kn-ai">
              <small lang="en">AI</small>
              <span>{name}</span>
              <i aria-hidden="true" />
            </li>
          ))}
        </ul>
        <ol className="kn-list">
          {knot.homes.map((name) => (
            <li key={name}>
              <span>{name}</span>
              <i aria-hidden="true" />
              <i aria-hidden="true" />
            </li>
          ))}
        </ol>
        <div className="kn-paper" aria-hidden="true">
          <svg viewBox="0 0 134 180">
            <path
              pathLength={1}
              d="M0 142C18 148 40 150 57 148C66 147 67 138 66 124C65 112 63 104 58 95C40 99 24 88 29 72C16 65 21 45 38 46C40 29 62 22 74 34C90 25 109 37 104 54C119 60 118 82 102 86C98 99 82 103 72 95C70 106 70 118 72 130C73 141 75 149 86 149C100 150 112 148 122 145"
            />
          </svg>
        </div>
        <ul className="kn-chores">
          {knot.chores.map(({ text }) => (
            <li key={text} className="kn-chore">
              {text}
            </li>
          ))}
        </ul>
        <p className="kn-note">
          <Note>{knot.note}</Note>
        </p>
        <button
          type="button"
          className="kn-ring"
          aria-label={knot.pull}
          onPointerDown={grab}
          onPointerMove={move}
          onPointerUp={drop}
          onPointerCancel={drop}
          onClick={click}
        />

        <div className="kn-answer">
          <p className="kn-title">
            {knot.after.map((line) => (
              <span key={line} className="kn-line">
                {line}
              </span>
            ))}
          </p>
          <p className="kn-lead">
            <Phrases text={studio.freedom} />
          </p>
          <Btn href={essayHref('hidden-work')}>{knot.read}</Btn>
        </div>
        <ul className="kn-vows">
          {knot.vows.map((vow) => (
            <li key={vow}>
              <Phrases text={vow} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
