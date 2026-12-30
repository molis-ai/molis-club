'use client';

import Link from 'next/link';
import { useEffect, useRef, type CSSProperties } from 'react';
import { homeFilm } from '../../../content/site/home-film';
import './film-home.css';

type SceneKey =
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'dark'
  | 'golden'
  | 'lamp'
  | 'house';

type Rgb = readonly [number, number, number];

type SceneState = {
  span?: number;
  paper: Rgb;
  ink: Rgb;
  ink2: Rgb;
  mute: Rgb;
  shadeC: Rgb;
  so: number;
  soft: number;
  amp: number;
  rot: number;
  tx: number;
  ty: number;
  sy: number;
  sun: number;
  sx: number;
  sy2: number;
  beam: number;
  shaft: number;
  lamp: number;
  house: number;
};

type TreePath = { d: string; sw: number };
type TreeEllipse = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  transform?: string;
};

type TreeGeometry = {
  far: TreeEllipse[];
  wood: TreePath[];
  a: TreeEllipse[];
  b: TreeEllipse[];
};

const SCENES: Record<SceneKey, SceneState> = {
  morning: {
    paper: [250, 249, 246],
    ink: [27, 26, 24],
    ink2: [68, 66, 62],
    mute: [115, 112, 106],
    shadeC: [54, 60, 68],
    so: 0.96,
    soft: 0,
    amp: 1,
    rot: 0,
    tx: 0,
    ty: 0,
    sy: 1,
    sun: 1,
    sx: 86,
    sy2: 2,
    beam: 0,
    shaft: 0,
    lamp: 0,
    house: 0,
  },
  noon: {
    paper: [249, 248, 243],
    ink: [27, 26, 24],
    ink2: [66, 64, 59],
    mute: [112, 109, 103],
    shadeC: [56, 56, 54],
    so: 0.88,
    soft: 0.1,
    amp: 2.3,
    rot: 3,
    tx: 1,
    ty: -2,
    sy: 0.95,
    sun: 1.04,
    sx: 74,
    sy2: 0,
    beam: 0,
    shaft: 0,
    lamp: 0,
    house: 0,
  },
  afternoon: {
    paper: [247, 243, 234],
    ink: [29, 27, 24],
    ink2: [70, 66, 60],
    mute: [116, 110, 101],
    shadeC: [70, 62, 52],
    so: 0.78,
    soft: 0.36,
    amp: 1.05,
    rot: -8,
    tx: -4,
    ty: 3,
    sy: 1.16,
    sun: 0.96,
    sx: 90,
    sy2: 14,
    beam: 0,
    shaft: 0,
    lamp: 0,
    house: 0,
  },
  dark: {
    span: 0.34,
    paper: [14, 13, 12],
    ink: [244, 239, 230],
    ink2: [160, 154, 144],
    mute: [138, 132, 123],
    shadeC: [52, 50, 46],
    so: 0,
    soft: 0.5,
    amp: 0.6,
    rot: -12,
    tx: -8,
    ty: 5,
    sy: 1.25,
    sun: 0,
    sx: 90,
    sy2: 20,
    beam: 1,
    shaft: 0,
    lamp: 0,
    house: 0,
  },
  golden: {
    paper: [243, 235, 222],
    ink: [31, 28, 24],
    ink2: [74, 68, 60],
    mute: [118, 110, 99],
    shadeC: [84, 70, 52],
    so: 0.46,
    soft: 0.38,
    amp: 0.75,
    rot: -11,
    tx: -1,
    ty: 4,
    sy: 1.2,
    sun: 0.64,
    sx: 96,
    sy2: 28,
    beam: 0,
    shaft: 1,
    lamp: 0,
    house: 0,
  },
  lamp: {
    paper: [222, 212, 196],
    ink: [30, 25, 20],
    ink2: [74, 66, 56],
    mute: [112, 102, 90],
    shadeC: [68, 56, 42],
    so: 0,
    soft: 1,
    amp: 0.5,
    rot: -20,
    tx: -12,
    ty: 8,
    sy: 1.5,
    sun: 0,
    sx: 96,
    sy2: 40,
    beam: 0,
    shaft: 0,
    lamp: 1,
    house: 0,
  },
  house: {
    paper: [251, 250, 247],
    ink: [27, 26, 24],
    ink2: [62, 60, 56],
    mute: [105, 102, 95],
    shadeC: [54, 54, 52],
    so: 0,
    soft: 1,
    amp: 0.4,
    rot: -20,
    tx: -12,
    ty: 8,
    sy: 1.5,
    sun: 0,
    sx: 86,
    sy2: 2,
    beam: 0,
    shaft: 0,
    lamp: 0,
    house: 1,
  },
};

function clamp(v: number, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function mixScene(a: SceneState, b: SceneState, t: number): SceneState {
  return {
    paper: mixRgb(a.paper, b.paper, t),
    ink: mixRgb(a.ink, b.ink, t),
    ink2: mixRgb(a.ink2, b.ink2, t),
    mute: mixRgb(a.mute, b.mute, t),
    shadeC: mixRgb(a.shadeC, b.shadeC, t),
    so: a.so + (b.so - a.so) * t,
    soft: a.soft + (b.soft - a.soft) * t,
    amp: a.amp + (b.amp - a.amp) * t,
    rot: a.rot + (b.rot - a.rot) * t,
    tx: a.tx + (b.tx - a.tx) * t,
    ty: a.ty + (b.ty - a.ty) * t,
    sy: a.sy + (b.sy - a.sy) * t,
    sun: a.sun + (b.sun - a.sun) * t,
    sx: a.sx + (b.sx - a.sx) * t,
    sy2: a.sy2 + (b.sy2 - a.sy2) * t,
    beam: a.beam + (b.beam - a.beam) * t,
    shaft: a.shaft + (b.shaft - a.shaft) * t,
    lamp: a.lamp + (b.lamp - a.lamp) * t,
    house: a.house + (b.house - a.house) * t,
  };
}

function rgbStr(c: Rgb) {
  return `${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])}`;
}

/** 固定随机种子生成窗外树冠枝叶投影（服务端与浏览器渲染结果完全一致） */
function buildTree(): TreeGeometry {
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const far: TreeEllipse[] = [];
  const wood: TreePath[] = [];
  const a: TreeEllipse[] = [];
  const b: TreeEllipse[] = [];

  const leaf = (x: number, y: number, ang: number, s: number): TreeEllipse => {
    const rx = round1(s * (0.8 + rand() * 0.5));
    const ry = round1(rx * (0.34 + rand() * 0.2));
    const rot = round1(ang * 57.2958 + (rand() - 0.5) * 100);
    const cx = round1(x);
    const cy = round1(y);
    return {
      cx,
      cy,
      rx,
      ry,
      transform: `rotate(${rot} ${cx} ${cy})`,
    };
  };

  const cluster = (x: number, y: number, ang: number, n: number) => {
    const s = 9 + rand() * 6;
    for (let i = 0; i < n; i++) {
      const e = leaf(
        x + (rand() - 0.5) * s * 3.4,
        y + (rand() - 0.5) * s * 2.6,
        ang + (rand() - 0.5) * 1.4,
        s,
      );
      if (rand() < 0.55) a.push(e);
      else b.push(e);
    }
    if (rand() < 0.5) {
      far.push({
        cx: round1(x),
        cy: round1(y),
        rx: round1(s * 2.6),
        ry: round1(s * 1.7),
      });
    }
  };

  const branch = (
    x: number,
    y: number,
    ang: number,
    len: number,
    w: number,
    d: number,
    max: number,
  ) => {
    const bend = (rand() - 0.5) * 0.7;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const cx = x + Math.cos(ang + bend) * len * 0.55;
    const cy = y + Math.sin(ang + bend) * len * 0.55;
    wood.push({
      d: `M${round1(x)} ${round1(y)}Q${round1(cx)} ${round1(cy)} ${round1(x2)} ${round1(y2)}`,
      sw: round1(Math.max(w, 1.1)),
    });
    if (d >= 3) {
      const nc = d >= max ? 2 : 1;
      for (let c = 0; c < nc; c++) {
        const t = 0.5 + rand() * 0.5;
        const it = 1 - t;
        cluster(
          it * it * x + 2 * it * t * cx + t * t * x2,
          it * it * y + 2 * it * t * cy + t * t * y2,
          ang,
          6 + Math.floor(rand() * 6),
        );
      }
    }
    if (d < max) {
      const kids = d < 1 ? 3 : 2;
      for (let k = 0; k < kids; k++) {
        const spread =
          (k - (kids - 1) / 2) * (0.55 + rand() * 0.4) + (rand() - 0.5) * 0.35;
        branch(
          x2,
          y2,
          ang + spread,
          len * (0.62 + rand() * 0.16),
          w * 0.58,
          d + 1,
          max,
        );
      }
    }
  };

  branch(1060, -60, 2.28, 270, 18, 0, 4);
  branch(1080, 160, 2.85, 220, 11, 1, 4);
  branch(940, -80, 1.95, 190, 9, 1, 4);
  return { far, wood, a, b };
}

const TREE = buildTree();

function delayStyle(seconds: number): CSSProperties {
  return { '--dl': `${seconds.toFixed(2)}s` } as CSSProperties;
}

function PortalArrow() {
  return (
    <span className="hf-ar" aria-hidden="true">
      <svg
        className="hf-ar-a"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 9 9 3M4.2 3H9v4.8" />
      </svg>
      <svg
        className="hf-ar-b"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 9 9 3M4.2 3H9v4.8" />
      </svg>
    </span>
  );
}

export function HomeFilm() {
  const rootRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const farRef = useRef<SVGSVGElement>(null);
  const naRef = useRef<SVGSVGElement>(null);
  const nbRef = useRef<SVGSVGElement>(null);
  const act3Ref = useRef<HTMLElement>(null);
  const act5Ref = useRef<HTMLElement>(null);
  const heroGroupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const shade = shadeRef.current;
    const svFar = farRef.current;
    const svA = naRef.current;
    const svB = nbRef.current;
    if (!root || !shade || !svFar || !svA || !svB) return;

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia(
      '(hover: hover) and (pointer: fine)',
    ).matches;
    const acts = Array.from(
      root.querySelectorAll<HTMLElement>('[data-film-scene]'),
    );
    const groups = Array.from(root.querySelectorAll<HTMLElement>('.hf-rg'));

    let state: SceneState = SCENES.morning;
    let ampNow = 1;
    let intro = reduce ? 1 : 0;
    let introStart = 0;
    let lampTx = 50;
    let lampTy = 46;
    let lampX = 50;
    let lampY = 46;
    let beamTx = 0;
    let beamTy = 0;
    let beamX = 0;
    let beamY = 0;
    let lastTone = 'light';
    let scrollTick = 0;
    let swayFrame = 0;
    let heroRaf1 = 0;
    let heroRaf2 = 0;

    const setShadeOpacity = () => {
      shade.style.opacity = (state.so * intro).toFixed(4);
    };

    const paint = () => {
      if (!acts.length) return;
      const vh = window.innerHeight || 1;
      const firstKey = acts[0].dataset.filmScene as SceneKey;
      let st = SCENES[firstKey] ?? SCENES.morning;

      for (let j = 1; j < acts.length; j++) {
        const top = acts[j].getBoundingClientRect().top;
        const prevKey = acts[j - 1].dataset.filmScene as SceneKey;
        const nextKey = acts[j].dataset.filmScene as SceneKey;
        const a = SCENES[prevKey] ?? SCENES.morning;
        const b = SCENES[nextKey] ?? SCENES.morning;
        const span = Math.min(a.span ?? 0.58, b.span ?? 0.58);
        const p = smooth(clamp(((0.51 + span / 2) * vh - top) / (span * vh)));
        if (p <= 0) break;
        st = mixScene(st, b, p);
      }

      state = st;
      const s = root.style;
      s.setProperty('--hf-paper', rgbStr(st.paper));
      s.setProperty('--hf-ink', rgbStr(st.ink));
      s.setProperty('--hf-ink2', rgbStr(st.ink2));
      s.setProperty('--hf-mute', rgbStr(st.mute));
      s.setProperty('--hf-shade-c', rgbStr(st.shadeC));
      s.setProperty('--hf-sun', st.sun.toFixed(3));
      s.setProperty('--hf-sx', `${st.sx.toFixed(1)}%`);
      s.setProperty('--hf-sy', `${st.sy2.toFixed(1)}%`);
      s.setProperty('--hf-beam', st.beam.toFixed(3));
      s.setProperty('--hf-shaft', st.shaft.toFixed(3));
      s.setProperty('--hf-lamp', st.lamp.toFixed(3));
      s.setProperty('--hf-house', st.house.toFixed(3));

      const nextTone =
        st.paper[0] < 95
          ? 'film'
          : st.so < 0.01 &&
              st.sun < 0.02 &&
              st.lamp < 0.02 &&
              st.paper[0] >= 250
            ? 'paper'
            : 'light';
      if (nextTone !== lastTone) {
        lastTone = nextTone;
        root.setAttribute('data-tone', nextTone);
        window.dispatchEvent(new Event('m-tone-refresh'));
      }

      shade.style.transform = `translate3d(${st.tx.toFixed(2)}vw,${st.ty.toFixed(2)}vh,0) rotate(${st.rot.toFixed(2)}deg) scale(1,${st.sy.toFixed(3)})`;
      const nearOpacity = (0.092 * (1 - 0.44 * st.soft)).toFixed(4);
      svA.style.opacity = nearOpacity;
      svB.style.opacity = nearOpacity;
      svFar.style.opacity = (0.036 * (1 + 0.45 * st.soft)).toFixed(4);
      setShadeOpacity();

      /* 第三幕错位大字的微幅光学视差（仅宽屏且非减弱动效） */
      const act3 = act3Ref.current;
      if (!reduce && window.innerWidth > 640 && act3) {
        const r3 = act3.getBoundingClientRect();
        const p3 = clamp((vh - r3.top) / (vh + r3.height));
        act3.style.setProperty('--px', `${((p3 - 0.5) * 26).toFixed(1)}px`);
      }

      /* 第五幕斜阳窗光随滚动微移 */
      const act5 = act5Ref.current;
      if (!reduce && act5) {
        const r5 = act5.getBoundingClientRect();
        const p5 = clamp((vh - r5.top) / (vh + r5.height));
        s.setProperty('--hf-shx', `${((0.5 - p5) * 7).toFixed(2)}vw`);
      }
    };

    const sway = (now: number) => {
      if (!introStart) introStart = now;
      if (intro < 1) {
        intro = smooth(clamp((now - introStart) / 2400));
        setShadeOpacity();
      }
      ampNow += (state.amp - ampNow) * 0.02;
      const t = now / 1000;
      const gust =
        1 + 0.45 * Math.pow(Math.max(0, Math.sin(t * 0.083 + 0.6)), 3);
      const a = ampNow * gust;

      svFar.style.transform = `rotate(${(a * (0.5 * Math.sin(t * 0.19) + 0.22 * Math.sin(t * 0.47 + 1.3))).toFixed(3)}deg) translate3d(${(a * 7 * Math.sin(t * 0.15 + 0.4)).toFixed(3)}px,${(a * 3 * Math.sin(t * 0.27)).toFixed(3)}px,0)`;
      svA.style.transform = `rotate(${(a * (0.62 * Math.sin(t * 0.26 + 0.8) + 0.26 * Math.sin(t * 0.77 + 2))).toFixed(3)}deg) translate3d(${(a * 3 * Math.sin(t * 0.9)).toFixed(3)}px,${(a * 2 * Math.sin(t * 0.61 + 1)).toFixed(3)}px,0)`;
      svB.style.transform = `rotate(${(a * (0.74 * Math.sin(t * 0.31 + 2.1) + 0.36 * Math.sin(t * 1.07 + 0.3))).toFixed(3)}deg) translate3d(${(a * 5 * Math.sin(t * 1.3 + 0.5)).toFixed(3)}px,${(a * 3 * Math.sin(t * 0.95)).toFixed(3)}px,0)`;

      if (state.beam > 0.005) {
        const bbr = 1 + 0.036 * Math.sin(t * 0.62 + 0.4);
        root.style.setProperty('--hf-bbr', bbr.toFixed(4));
        if (finePointer) {
          beamX += (beamTx - beamX) * 0.04;
          beamY += (beamTy - beamY) * 0.04;
          root.style.setProperty('--hf-bx', `${beamX.toFixed(2)}vw`);
          root.style.setProperty('--hf-by', `${beamY.toFixed(2)}vh`);
        }
      }

      if (state.lamp > 0.005) {
        const br = 1 + 0.028 * Math.sin(t * 0.75);
        root.style.setProperty('--hf-lbr', br.toFixed(4));
        if (finePointer) {
          lampX += (lampTx - lampX) * 0.045;
          lampY += (lampTy - lampY) * 0.045;
          root.style.setProperty('--hf-lx', `${lampX.toFixed(2)}%`);
          root.style.setProperty('--hf-ly', `${lampY.toFixed(2)}%`);
        }
      }

      swayFrame = requestAnimationFrame(sway);
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / (window.innerWidth || 1) - 0.5;
      const ny = e.clientY / (window.innerHeight || 1) - 0.5;
      if (state.beam > 0.005) {
        beamTx = nx * 7.5;
        beamTy = ny * 4.5;
      }
      if (state.lamp > 0.005) {
        lampTx = 50 + nx * 28;
        lampTy = 46 + ny * 24;
      }
    };
    const onPointerLeave = () => {
      lampTx = 50;
      lampTy = 46;
      beamTx = 0;
      beamTy = 0;
    };

    const onScroll = () => {
      if (scrollTick) return;
      scrollTick = requestAnimationFrame(() => {
        scrollTick = 0;
        paint();
      });
    };

    let io: IntersectionObserver | null = null;
    if (reduce) {
      groups.forEach((g) => g.classList.add('is-on'));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-on');
            io?.unobserve(entry.target);
          }
        },
        { rootMargin: '0px 0px -18% 0px', threshold: 0 },
      );
      const heroGroup = heroGroupRef.current;
      groups.forEach((g) => {
        if (g !== heroGroup) io?.observe(g);
      });
      heroRaf1 = requestAnimationFrame(() => {
        heroRaf2 = requestAnimationFrame(() => {
          heroGroup?.classList.add('is-on');
        });
      });
    }

    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    if (finePointer && !reduce) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onPointerLeave);
    }

    if (!reduce) {
      swayFrame = requestAnimationFrame(sway);
    } else {
      intro = 1;
      setShadeOpacity();
    }

    return () => {
      io?.disconnect();
      if (scrollTick) cancelAnimationFrame(scrollTick);
      if (swayFrame) cancelAnimationFrame(swayFrame);
      if (heroRaf1) cancelAnimationFrame(heroRaf1);
      if (heroRaf2) cancelAnimationFrame(heroRaf2);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener(
        'pointerleave',
        onPointerLeave,
      );
    };
  }, []);

  return (
    <div ref={rootRef} className="m-home m-home-film" data-tone="light">
      <div className="hf-stage" aria-hidden="true">
        <div className="hf-sun" />
        <div className="hf-shaft-wrap">
          <div className="hf-shaft" />
        </div>
        <div ref={shadeRef} className="hf-shade">
          <svg
            ref={farRef}
            className="hf-far"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
          >
            {TREE.far.map((e, i) => (
              <ellipse key={i} cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} />
            ))}
          </svg>
          <svg
            ref={nbRef}
            className="hf-nb"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
          >
            {TREE.b.map((e, i) => (
              <ellipse
                key={i}
                cx={e.cx}
                cy={e.cy}
                rx={e.rx}
                ry={e.ry}
                transform={e.transform}
              />
            ))}
          </svg>
          <svg
            ref={naRef}
            className="hf-na"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
          >
            {TREE.wood.map((p, i) => (
              <path key={`w${i}`} d={p.d} strokeWidth={p.sw} />
            ))}
            {TREE.a.map((e, i) => (
              <ellipse
                key={`a${i}`}
                cx={e.cx}
                cy={e.cy}
                rx={e.rx}
                ry={e.ry}
                transform={e.transform}
              />
            ))}
          </svg>
        </div>
        <div className="hf-beam" />
        <div className="hf-lamp" />
        <div className="hf-house-light" />
      </div>

      <div className="hf-acts">
        {/* 第一幕：清晨纸面与树影，大片天光留白 */}
        <section className="hf-act hf-hero" data-film-scene="morning">
          <div ref={heroGroupRef} className="hf-grid hf-rg">
            <h1 className="hf-display">
              <span className="hf-ln hf-rv" style={delayStyle(0.36)}>
                {homeFilm.hero.line1}
              </span>
              <span className="hf-ln hf-rv" style={delayStyle(0.72)}>
                {homeFilm.hero.line2.map((ph) => (
                  <span key={ph} className="hf-ph">
                    {ph}
                  </span>
                ))}
              </span>
            </h1>
          </div>
        </section>

        {/* 第二幕：对角铺垫与转折 */}
        <section className="hf-act hf-a2" data-film-scene="noon">
          <div className="hf-grid hf-rg">
            <p className="hf-body hf-pre hf-rv" style={delayStyle(0.06)}>
              {homeFilm.act2.pre.map((ph) => (
                <span key={ph} className="hf-ph">
                  {ph}
                </span>
              ))}
            </p>
            <div className="hf-turn">
              <h2 className="hf-display">
                <span
                  className="hf-ln hf-turn-soft hf-rv"
                  style={delayStyle(0.32)}
                >
                  {homeFilm.act2.turn[0]}
                </span>
                <span className="hf-ln hf-rv" style={delayStyle(0.48)}>
                  {homeFilm.act2.turn[1]}
                </span>
              </h2>
              <p className="hf-body hf-rv" style={delayStyle(0.68)}>
                {homeFilm.act2.body.map((ph) => (
                  <span key={ph} className="hf-ph">
                    {ph}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </section>

        {/* 第三幕：错位大字 + 双栏细线注记 */}
        <section
          ref={act3Ref}
          className="hf-act hf-a3"
          data-film-scene="afternoon"
        >
          <div className="hf-grid hf-rg">
            <div className="hf-lockup">
              <h2 className="hf-display">
                <span className="hf-st-a">
                  <span className="hf-rv" style={delayStyle(0.08)}>
                    {homeFilm.act3.line1}
                  </span>
                </span>
                <span className="hf-st-b">
                  <span className="hf-rv" style={delayStyle(0.32)}>
                    {homeFilm.act3.line2.map((ph) => (
                      <span key={ph} className="hf-ph">
                        {ph}
                      </span>
                    ))}
                  </span>
                </span>
              </h2>
            </div>
            <div className="hf-notes">
              {homeFilm.act3.notes.map((phrases, idx) => (
                <div key={idx} className="hf-note">
                  <p
                    className="hf-body hf-rv"
                    style={delayStyle(idx === 0 ? 0.52 : 0.68)}
                  >
                    {phrases.map((ph) => (
                      <span key={ph} className="hf-ph">
                        {ph}
                      </span>
                    ))}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 第四幕：整屏熄灯，暗厅银幕微光 */}
        <section className="hf-act hf-a4" data-film-scene="dark">
          <div className="hf-grid">
            <div className="hf-screen hf-rg">
              <h2 className="hf-display">
                <span
                  className="hf-ln hf-ln-lit hf-rv"
                  style={delayStyle(0.22)}
                >
                  {homeFilm.act4.line1.map((ph) => (
                    <span key={ph} className="hf-ph">
                      {ph}
                    </span>
                  ))}
                </span>
                <span
                  className="hf-ln hf-ln-dim hf-rv"
                  style={delayStyle(0.62)}
                >
                  {homeFilm.act4.line2.map((ph) => (
                    <span key={ph} className="hf-ph">
                      {ph}
                    </span>
                  ))}
                </span>
              </h2>
            </div>
            <div className="hf-pair hf-rg">
              {homeFilm.act4.pair.map((phrases, idx) => (
                <p
                  key={idx}
                  className="hf-body hf-rv"
                  style={delayStyle(idx === 0 ? 0.16 : 0.4)}
                >
                  {phrases.map((ph) => (
                    <span key={ph} className="hf-ph">
                      {ph}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* 第五幕：午后斜光穿过窗面，三段对角留白 */}
        <section
          ref={act5Ref}
          className="hf-act hf-a5"
          data-film-scene="golden"
        >
          <div className="hf-grid hf-rg">
            <p className="hf-body hf-lead hf-rv" style={delayStyle(0.06)}>
              {homeFilm.act5.lead.map((line) => (
                <span key={line} className="hf-ln">
                  {line}
                </span>
              ))}
            </p>
            <h2 className="hf-display hf-core">
              <span className="hf-ln hf-rv" style={delayStyle(0.28)}>
                {homeFilm.act5.coreLine1[0]}
                <span className="hf-sp" aria-hidden="true" />
                {homeFilm.act5.coreLine1[1]}
              </span>
              <span className="hf-ln hf-rv" style={delayStyle(0.52)}>
                {homeFilm.act5.coreLine2.map((ph) => (
                  <span key={ph} className="hf-ph">
                    {ph}
                  </span>
                ))}
              </span>
            </h2>
            <div className="hf-tail">
              <p className="hf-body hf-tail-amb hf-rv" style={delayStyle(0.74)}>
                {homeFilm.act5.tailPrimary.map((ph) => (
                  <span key={ph} className="hf-ph">
                    {ph}
                  </span>
                ))}
              </p>
              <p className="hf-body hf-tail-sub hf-rv" style={delayStyle(0.76)}>
                {homeFilm.act5.tailSecondary.map((ph) => (
                  <span key={ph} className="hf-ph">
                    {ph}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </section>

        {/* 第六幕：傍晚台灯光池，两拍开口说话 */}
        <section className="hf-act hf-a6" data-film-scene="lamp">
          <div className="hf-grid">
            <div className="hf-rg">
              <blockquote className="hf-quote">
                <span className="hf-ph hf-rv" style={delayStyle(0.08)}>
                  「{homeFilm.act6.quoteBeat1}
                </span>
                <span className="hf-ph hf-rv" style={delayStyle(0.46)}>
                  {homeFilm.act6.quoteBeat2}。」
                </span>
              </blockquote>
              <p className="hf-body hf-rv" style={delayStyle(0.88)}>
                {homeFilm.act6.body.map((ph) => (
                  <span key={ph} className="hf-ph">
                    {ph}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </section>

        {/* 片尾：散场亮灯，回归干净纸面与作品表（#products 承接旧地址重定向） */}
        <section
          className="hf-act hf-credits"
          id="products"
          data-film-scene="house"
        >
          <div className="hf-grid">
            <div className="hf-rg">
              <h2 className="hf-cr-h hf-rv" style={delayStyle(0)}>
                {homeFilm.credits.heading}
              </h2>
              <ul className="hf-cr">
                {homeFilm.credits.works.map((item, idx) => (
                  <li
                    key={item.id}
                    className="hf-rv"
                    data-inquiry={item.inquiry || undefined}
                    style={delayStyle(0.08 + idx * 0.08)}
                  >
                    <Link href={item.href}>
                      <span className="hf-cr-d">{item.description}</span>
                      <span className="hf-cr-n" lang="en">
                        {item.name}
                        <span className="hf-cr-arrow" aria-hidden="true">
                          {item.inquiry ? '↗' : '→'}
                        </span>
                        {item.inquiry ? (
                          <span className="hf-cr-hint" lang="zh-CN">
                            了解进展
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <nav className="hf-cr-more" aria-label="更多">
                {homeFilm.credits.more.map((entry, idx) => (
                  <span
                    key={entry.href}
                    className="hf-cr-more-i hf-rv"
                    style={delayStyle(0.5 + idx * 0.08)}
                  >
                    <Link href={entry.href}>
                      <span>{entry.label}</span>
                      <PortalArrow />
                    </Link>
                  </span>
                ))}
              </nav>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
