'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  arrivalCal,
  arrivalCanvas,
  arrivalFragments,
  arrivalLight,
  arrivalMid,
  arrivalPhone,
  arrivalSheet,
  arrivalSlots,
  arrivalTimeline as T,
  type ArrivalFragment,
} from '../../../../content/site/work-story/home-arrival';
import { homeChapters, homeWorkMeta, story } from '../../../../content/site/work-story/home-work';
import { Avatar, DemoNote, Glyph } from './kit';
import {
  clamp,
  easeInOutCubic,
  lerp,
  seg,
  usePhone,
  useReducedMotion,
  useScrollProgress,
} from './motion';
import { ProjectHome } from './project-home';
import './arrival.css';

// 02 出场 ·「一方日光」。
// 一句念头落在纸上，一方斜进来的窗光把它照亮。散在暗处的人、资料、AI 和工具进了光就转正、摆齐，
// 再各自收进项目主页里它该在的位置；光的边缘收紧成窗框，就是项目主页（01）。
// 三种呈现共用一棵 DOM：
//   静态（服务端输出、无脚本、减少动态）：标题、那句话、落定的项目主页；
//   滚动（桌面）：很高的滚动段里一个粘性舞台，逐帧由滚动进度驱动，只读滚动位置；
//   手机：一块随进入视口展开的窗光，接文档流里的项目主页。

const WIN = arrivalCanvas.win;
const WCX = WIN.x + WIN.w / 2;
const WCY = WIN.y + WIN.h / 2;
const INTENT = story.intent;
/** 那句话在画布上的字号；收向封面标题时按标题字号缩 */
const INTENT_SIZE = 46;
const HEADER = 64;
const FOOT_LINE = homeChapters.find((c) => c.id === 'arrival')?.line ?? '';

function FragmentBody({ f }: { f: ArrivalFragment }) {
  switch (f.kind) {
    case 'sheet':
      return (
        <>
          <p className="m-wsa-ft">
            <i />
            {arrivalSheet.title}
          </p>
          <div className="m-wsa-grid">
            {arrivalSheet.rows.map((row) => row.map((cell) => <span key={row[0] + cell}>{cell}</span>))}
            <span>
              <b>{arrivalSheet.totalLabel}</b>
            </span>
            <span className="m-wsa-hl">{arrivalSheet.total}</span>
            <span />
          </div>
        </>
      );
    case 'ai':
      return (
        <>
          <p className="m-wsa-ft">
            <i />
            {f.title}
          </p>
          <p className="m-wsa-q">{f.text}</p>
          <p className="m-wsa-a">
            <i />
            <i />
          </p>
        </>
      );
    case 'photo':
      return (
        <>
          <div className="m-wsa-ph">
            <i />
            <i />
            <i />
          </div>
          <p>{f.text}</p>
        </>
      );
    case 'note':
      return <>{f.text}</>;
    case 'file':
      return (
        <>
          <Glyph name="file" size={22} />
          <p>
            <b>{f.title}</b>
            <br />
            {f.text}
          </p>
        </>
      );
    case 'chat':
      return (
        <>
          {f.who && <Avatar id={f.who} size={22} />}
          <div>
            <p className="m-wsa-ft">{f.title}</p>
            <p className="m-wsa-q">{f.text}</p>
          </div>
        </>
      );
    case 'cal':
      return (
        <>
          <p className="m-wsa-cal-m">{arrivalCal.month}</p>
          <p className="m-wsa-cal-d">{arrivalCal.day}</p>
          <p className="m-wsa-cal-e">{arrivalCal.note}</p>
        </>
      );
    case 'person':
      return (
        <>
          {f.who && <Avatar id={f.who} size={56} />}
          <span className="m-wsa-name">{f.text}</span>
        </>
      );
    case 'tool':
      return (
        <>
          {f.icon && <Glyph name={f.icon} size={16} />}
          {f.text}
        </>
      );
    case 'stray':
      return (
        <>
          <p className="m-wsa-ft">
            <i />
            {f.title}
          </p>
          {f.text && <p className="m-wsa-q">{f.text}</p>}
        </>
      );
  }
}

/** 窗棂影和树影：光里的两道暗条和几片慢慢晃的叶子 */
function Shadows({ className }: { className: string }) {
  return (
    <div className={className} aria-hidden="true">
      <i className="m-wsa-mull" data-axis="v" />
      <i className="m-wsa-mull" data-axis="h" />
      <span className="m-wsa-leaves">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

interface Light {
  t: number;
  cx: number;
  cy: number;
  rot: number;
  skew: number;
  sx: number;
  sy: number;
}

function lightAt(q: number): Light {
  const t = easeInOutCubic(seg(q, T.light[0], T.light[1]));
  return {
    t,
    cx: lerp(arrivalLight.cx, WCX, t),
    cy: lerp(arrivalLight.cy, WCY, t),
    rot: lerp(arrivalLight.rot, 0, t),
    skew: lerp(arrivalLight.skew, 0, t),
    sx: lerp(arrivalLight.sx, 1, t),
    sy: lerp(arrivalLight.sy, 1, t),
  };
}

/** 一个点离光的边缘有多远（正数在光里），单位是画布像素 */
function insideDist(x: number, y: number, L: Light) {
  const a = (-L.rot * Math.PI) / 180;
  const dx = x - L.cx;
  const dy = y - L.cy;
  let rx = dx * Math.cos(a) - dy * Math.sin(a);
  const ry = dx * Math.sin(a) + dy * Math.cos(a);
  rx -= Math.tan((L.skew * Math.PI) / 180) * ry;
  return Math.min((WIN.w / 2 - Math.abs(rx / L.sx)) * L.sx, (WIN.h / 2 - Math.abs(ry / L.sy)) * L.sy);
}

interface Piece {
  f: ArrivalFragment;
  el: HTMLElement;
  label: HTMLElement | null;
  w: number;
  h: number;
  hx: number;
  hy: number;
  hs: number;
  t0: number;
  phase: number;
  k: number;
}

export function Arrival() {
  const reduced = useReducedMotion();
  const phone = usePhone();
  const scroll = !reduced && !phone;
  // 出场还没走完时，项目主页不可操作
  const [settled, setSettled] = useState(true);

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const intentRef = useRef<HTMLParagraphElement>(null);
  const intentTextRef = useRef<HTMLSpanElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const fragRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frameRef = useRef<((progress: number) => void) | null>(null);

  // 模式一变，useScrollProgress 重新订阅，进度从当前滚动位置直接起步，不从旧值滑过来
  const onFrame = useCallback(
    (progress: number) => {
      if (scroll) frameRef.current?.(progress);
    },
    [scroll],
  );
  useScrollProgress(trackRef, onFrame, HEADER);

  useEffect(() => {
    if (!scroll) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const light = lightRef.current;
    const head = headRef.current;
    const intent = intentRef.current;
    const intentText = intentTextRef.current;
    const foot = footRef.current;
    if (!stage || !canvas || !wrap || !light || !head || !intent || !intentText || !foot) return;
    const glow = light.querySelector<HTMLElement>('.m-wsa-glow');
    const shadows = light.querySelector<HTMLElement>('.m-wsa-shadows');
    const caret = intent.querySelector<HTMLElement>('.m-wsa-caret');
    if (!glow || !shadows || !caret) return;

    const pieces: Piece[] = [];
    arrivalFragments.forEach((f, k) => {
      const el = fragRefs.current[k];
      if (!el) return;
      pieces.push({
        f,
        el,
        label: el.querySelector<HTMLElement>('.m-wsa-name'),
        w: 0,
        h: 0,
        hx: f.x,
        hy: f.y,
        hs: 0.5,
        t0: 0.2,
        phase: k * 1.7,
        k,
      });
    });

    /** 元素中心相对画布的坐标：沿 offsetParent 累加，不受 transform 影响。量不到就返回 null */
    const centerOf = (el: HTMLElement) => {
      if (!el.offsetWidth) return null;
      let x = el.offsetWidth / 2;
      let y = el.offsetHeight / 2;
      let node: HTMLElement | null = el;
      while (node && node !== canvas) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return node === canvas ? { x, y, w: el.offsetWidth } : null;
    };
    const slotOf = (name: string) => {
      const el = light.querySelector<HTMLElement>(`[data-slot="${name}"]`);
      return (el && centerOf(el)) || arrivalSlots[name] || null;
    };

    let intentWidth = 0;
    let intentHome = { x: arrivalSlots.title.x - arrivalSlots.title.w / 2, y: arrivalSlots.title.y };
    let intentScale = 26 / INTENT_SIZE;
    let titleEl: HTMLElement | null = null;

    const measureSizes = () => {
      for (const piece of pieces) {
        piece.w = piece.el.offsetWidth;
        piece.h = piece.el.offsetHeight;
        // 光什么时候照到它：扫一遍进度，找到第一次进光的时刻
        let hit = 0.34;
        for (let q = 0; q <= 0.5; q += 0.004) {
          if (insideDist(piece.f.x, piece.f.y, lightAt(q)) > -24) {
            hit = q;
            break;
          }
        }
        piece.t0 = clamp(hit + 0.01, 0.1, 0.34);
      }
      const shown = intentText.textContent;
      intentText.textContent = INTENT;
      intentWidth = intentText.offsetWidth;
      intentText.textContent = shown;
    };
    const measureSlots = () => {
      for (const piece of pieces) {
        if (!piece.f.slot) continue;
        const slot = slotOf(piece.f.slot);
        if (!slot) continue;
        piece.hx = slot.x + (piece.f.dx ?? 0);
        piece.hy = slot.y;
        const fit = slot.w / Math.max(1, piece.w);
        piece.hs = piece.f.cap ? Math.min(piece.f.cap, Math.max(fit, 0.16)) : clamp(fit, 0.16, 0.9);
      }
      titleEl = light.querySelector<HTMLElement>('[data-slot="title"]');
      const title = slotOf('title');
      if (title) intentHome = { x: title.x - title.w / 2, y: title.y };
      if (titleEl) {
        const size = parseFloat(getComputedStyle(titleEl).fontSize);
        if (size > 0) intentScale = size / INTENT_SIZE;
      }
    };

    let P = 0;
    let typed = 0;
    let typingStart = 0;
    let visible = false;
    let raf = 0;
    let pointer = [0, 0];
    let slotsStale = false;
    let settledNow: boolean | null = null;
    let alive = true;
    const mix = (a: number, b: number, t: number) => Math.round(lerp(a, b, t));
    const fade = (range: readonly [number, number], q: number) => seg(q, range[0], range[1]);

    const draw = (time: number) => {
      const q = clamp(P / T.sceneEnd);

      // 走到收拢之前重新量一遍落点（首页里的版面可能变过）
      if (q < 0.5) slotsStale = true;
      else if (slotsStale) {
        measureSlots();
        slotsStale = false;
      }

      const L = lightAt(q);
      light.style.transform = `translate(${(L.cx - WCX).toFixed(2)}px, ${(L.cy - WCY).toFixed(2)}px) rotate(${L.rot.toFixed(3)}deg) skewX(${L.skew.toFixed(3)}deg) scale(${L.sx.toFixed(4)}, ${L.sy.toFixed(4)})`;
      const blur = lerp(8, 0, fade(T.focus, q));
      wrap.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : 'none';

      const day = fade(T.day, q);
      stage.style.backgroundColor = `rgb(${mix(219, 251, day)} ${mix(211, 250, day)} ${mix(196, 247, day)})`;
      stage.style.setProperty('--m-wsa-shade', (1 - day).toFixed(3));
      // 退完场就整层收掉，叶影的循环动画也跟着停
      const warm = 1 - fade(T.glow, q);
      glow.style.opacity = warm.toFixed(3);
      glow.style.display = warm > 0 ? '' : 'none';
      const shade = 1 - fade(T.shadows, q);
      shadows.style.opacity = shade.toFixed(3);
      shadows.style.display = shade > 0 ? '' : 'none';
      light.style.boxShadow = `0 0 ${lerp(120, 0, day).toFixed(0)}px ${lerp(28, 0, day).toFixed(0)}px rgb(255 244 222 / ${(0.62 * (1 - day)).toFixed(3)})`;

      // 光的边缘收紧成窗框：外壳、正文、封面标题依次显现
      const chrome = fade(T.chrome, q).toFixed(3);
      light.style.setProperty('--hw-win-a', chrome);
      light.style.setProperty('--hw-chrome', chrome);
      light.style.setProperty('--hw-body-a', chrome);
      light.style.setProperty('--hw-ui', fade(T.ui, q).toFixed(3));
      light.style.setProperty('--hw-title', fade(T.title, q).toFixed(3));
      if (q < T.chrome[0]) light.dataset.ui = 'off';
      else delete light.dataset.ui;

      const hd = fade(T.head, q);
      head.style.opacity = (1 - hd).toFixed(3);
      head.style.transform = `translateY(${(-22 * hd).toFixed(1)}px)`;

      // 那句念头：进入视口时打出来；先跟着光停在中央，等东西摆齐，再滑到封面标题的位置
      if (typed < INTENT.length) {
        const count =
          q > 0.03 ? INTENT.length : typingStart ? Math.floor((time - typingStart) / 95) : 0;
        typed = clamp(count, 0, INTENT.length);
        intentText.textContent = INTENT.slice(0, typed);
      }
      const im = easeInOutCubic(fade(T.intentMove, q));
      const ix = lerp(lerp(arrivalLight.cx, arrivalMid.x, L.t) - intentWidth / 2, intentHome.x, im);
      const iy = lerp(lerp(arrivalLight.cy, arrivalMid.y, L.t), intentHome.y, im);
      intent.style.transform = `translate(${ix.toFixed(1)}px, ${iy.toFixed(1)}px) translateY(-50%) scale(${lerp(1, intentScale, im).toFixed(4)})`;
      intent.style.opacity = (1 - fade(T.intentFade, q)).toFixed(3);
      // 光标有闪烁动画，动画会盖过内联的 opacity，所以用 visibility 收掉
      caret.style.visibility = q > 0.16 ? 'hidden' : '';

      const tt = time * 0.001;
      for (const piece of pieces) {
        const { f, el } = piece;
        const fx = Math.sin(tt * 0.5 + piece.phase) * 5 + pointer[0] * (8 + 10 * f.z);
        const fy = Math.cos(tt * 0.42 + piece.phase * 1.3) * 4 + pointer[1] * (6 + 8 * f.z);
        if (f.mx === undefined || f.my === undefined) {
          // 留在光外的：往外漂一点，淡掉
          const out = seg(q, 0.16, 0.5);
          const x = f.x + (f.x - 720) * 0.05 * out + fx;
          const y = f.y + (f.y - 430) * 0.05 * out + fy;
          el.style.transform = `translate(${(x - piece.w / 2).toFixed(1)}px, ${(y - piece.h / 2).toFixed(1)}px) rotate(${f.r}deg) scale(${1 + 0.16 * f.z})`;
          el.style.opacity = (0.6 * (1 - out)).toFixed(3);
          el.style.filter = `blur(${(1.2 + 2 * f.z).toFixed(1)}px) saturate(.5)`;
          continue;
        }
        // 第一段：进了光，转正，摆到那句话四周；第二段：收进首页里它该在的位置
        const lag = piece.k * T.gatherStagger;
        const m1 = easeInOutCubic(seg(q, piece.t0, piece.t0 + 0.2));
        const m2 = easeInOutCubic(seg(q, T.gather[0] + lag, T.gather[1] + lag));
        const x = m2 > 0 ? lerp(f.mx, piece.hx, m2) : lerp(f.x + fx * (1 - m1), f.mx, m1);
        const y = m2 > 0 ? lerp(f.my, piece.hy, m2) : lerp(f.y + fy * (1 - m1), f.my, m1);
        const lit = Math.max(m1, clamp((insideDist(x, y, L) + 34) / 80));
        const scale = m2 > 0 ? lerp(0.96, piece.hs, m2) : lerp(1 + 0.16 * f.z, 0.96, m1);
        el.style.transform = `translate(${(x - piece.w / 2).toFixed(1)}px, ${(y - piece.h / 2).toFixed(1)}px) rotate(${lerp(f.r, 0, m1).toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = (
          lerp(0.8, 1, lit) *
          (1 - seg(q, T.handoff[0] + lag, T.handoff[1] + lag))
        ).toFixed(3);
        const soft = (1 - lit) * (0.5 + 1.5 * Math.abs(f.z));
        el.style.filter =
          lit > 0.98
            ? 'none'
            : `blur(${soft.toFixed(2)}px) saturate(${lerp(0.55, 1, lit).toFixed(2)}) brightness(${lerp(0.94, 1, lit).toFixed(3)})`;
        if (piece.label) piece.label.style.opacity = (1 - m2).toFixed(3);
        if (f.kind !== 'person') {
          const lift = lit * (1 - 0.6 * m1) * (1 - 0.6 * m2);
          el.style.boxShadow = `${(9 * lift).toFixed(1)}px ${(13 * lift + 1).toFixed(1)}px ${(8 + 22 * lift).toFixed(1)}px rgb(60 40 20 / ${(0.05 + 0.12 * lit).toFixed(3)})`;
        }
      }

      foot.style.opacity = fade(T.foot, q).toFixed(3);
      stage.dataset.ready = '';

      const next = settledNow ? q > 0.9 : q >= 0.985;
      if (next !== settledNow) {
        settledNow = next;
        setSettled(next);
      }
    };

    // 暗处的轻微漂浮和打字靠时间走；东西都摆齐之后只在滚动时重画
    const needsClock = () => P / T.sceneEnd < 0.62 || typed < INTENT.length;
    const tick = (time: number) => {
      raf = 0;
      draw(time);
      if (visible && needsClock()) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf && visible && needsClock()) raf = requestAnimationFrame(tick);
    };

    measureSizes();
    measureSlots();
    frameRef.current = (progress) => {
      P = progress;
      draw(performance.now());
      wake();
    };
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!alive) return;
        measureSizes();
        measureSlots();
        draw(performance.now());
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        stage.dataset.on = '';
        if (!typingStart) typingStart = performance.now() + 260;
        wake();
      } else delete stage.dataset.on;
    });
    observer.observe(stage);

    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointer = [
        ((event.clientX - rect.left) / rect.width - 0.5) * 2,
        ((event.clientY - rect.top) / rect.height - 0.5) * 2,
      ];
    };
    const onLeave = () => {
      pointer = [0, 0];
    };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);

    return () => {
      alive = false;
      frameRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      // 回到静态呈现：把逐帧写上去的内联样式全部撤掉
      for (const el of [stage, wrap, light, glow, shadows, head, intent, caret, foot]) {
        el.removeAttribute('style');
      }
      for (const piece of pieces) {
        piece.el.removeAttribute('style');
        piece.label?.removeAttribute('style');
      }
      delete stage.dataset.ready;
      delete stage.dataset.on;
      delete light.dataset.ui;
      intentText.textContent = '';
    };
  }, [scroll]);

  // 手机：窗光随进入视口展开一次
  useEffect(() => {
    const scene = phoneRef.current;
    if (!scene || !phone || reduced) return;
    scene.dataset.pre = '';
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        delete scene.dataset.pre;
        observer.disconnect();
      },
      { threshold: 0.45 },
    );
    observer.observe(scene);
    return () => {
      observer.disconnect();
      delete scene.dataset.pre;
    };
  }, [phone, reduced]);

  return (
    <section
      className="m-wsa"
      id="hw-arrival"
      data-chapter="arrival"
      data-mode={scroll ? 'scroll' : 'static'}
    >
      <div className="m-wsa-track" ref={trackRef}>
        <div className="m-wsa-stage" ref={stageRef}>
          <header className="m-wsa-head" ref={headRef}>
            <h2 id="m-ws-title" lang="en">
              {homeWorkMeta.heading}
            </h2>
            <p>{homeWorkMeta.statement}</p>
          </header>

          <p className="m-wsa-say">{INTENT}</p>

          <div className="m-wsa-phone" ref={phoneRef}>
            <Shadows className="m-wsa-plight" />
            <p className="m-wsa-psay">{INTENT}</p>
            {arrivalFragments
              .filter((f) => arrivalPhone.includes(f.id))
              .map((f) => (
                <div
                  key={f.id}
                  className={`m-wsa-f m-wsa-pf m-wsa-f-${f.kind}`}
                  data-pf={f.id}
                  aria-hidden="true"
                >
                  <FragmentBody f={f} />
                </div>
              ))}
          </div>

          <div className="m-wsa-fit">
            <div className="m-wsa-canvas" ref={canvasRef}>
              <div className="m-wsa-lightwrap" ref={wrapRef}>
                <div className="m-wsa-light" ref={lightRef}>
                  <div className="m-wsa-glow" aria-hidden="true" />
                  <Shadows className="m-wsa-shadows" />
                  <ProjectHome live={!scroll || settled} />
                </div>
              </div>

              {arrivalFragments.map((f, k) => (
                <div
                  key={f.id}
                  className={`m-wsa-f m-wsa-f-${f.kind}`}
                  ref={(el) => {
                    fragRefs.current[k] = el;
                  }}
                  aria-hidden="true"
                >
                  <FragmentBody f={f} />
                </div>
              ))}

              <p className="m-wsa-intent" ref={intentRef} aria-hidden="true">
                <span ref={intentTextRef} />
                <i className="m-wsa-caret" />
              </p>

              <div className="m-wsa-foot" ref={footRef}>
                <p className="m-wsa-foot-line">{FOOT_LINE}</p>
                <DemoNote />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
