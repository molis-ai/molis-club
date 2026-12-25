'use client';

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  ArrowRight,
  ChevronsLeftRight,
  Shield,
  SquareStack,
} from 'lucide-react';
import { ActHead } from '../../_site/matrix/title';
import { Glyph } from './glyphs';
import { clamp, run, Spring, still, stop, type Frame } from './loop';
import { Paper } from './paper';
import { minutes, signups, wishes, type Wish } from './wishes';

function Sign({ of }: { of: Wish['glyph'] }) {
  if (of === 'redact') return <Shield aria-hidden="true" />;
  if (of === 'brief') return <SquareStack aria-hidden="true" />;
  return <Glyph id={of} />;
}

/** 手边的那份材料，原来的样子。 */
function Material({
  id,
  cover,
  coast,
}: {
  id: Wish['id'];
  cover: ReactNode;
  coast: ReactNode;
}) {
  if (id === 'translate') return <Paper cover={cover} />;
  if (id === 'summary')
    return (
      <div className="dp-doc dp-long">
        <b>周会记录</b>
        {minutes.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>
    );
  if (id === 'redact')
    return (
      <div className="dp-doc dp-form">
        <b>志愿者报名</b>
        {signups.map(([name, phone, job]) => (
          <span key={name}>
            <em>{name}</em>　<em>{phone}</em>
            <br />
            {job}
          </span>
        ))}
      </div>
    );
  if (id === 'brief')
    return (
      <div className="dp-two-of">
        <Paper cover={cover} />
        <div className="dp-chat">
          <small>现场组　14:06</small>
          <p>海风太大，周六的放映从草坪改到灯塔二楼。</p>
          <p>时间不变，入口在北侧。</p>
        </div>
      </div>
    );
  return (
    <div className="dp-page">
      <p>
        <i />
        <i />
        <i />
      </p>
      <nav>
        <i />
        <i />
        <i />
        <i />
      </nav>
      <div>
        <div>
          {coast}
          <b>沿着海岸走到灯塔</b>
          <u />
          <u />
          <u />
          <u />
          <u />
        </div>
        <aside>
          <i>广告</i>
          <i>猜你喜欢</i>
          <i>下载 App</i>
        </aside>
      </div>
    </div>
  );
}

function Made({ wish }: { wish: Wish }) {
  const { title, lines } = wish.result;
  return (
    <div className="dp-doc">
      <i>MD</i>
      <b>{title}</b>
      {lines.map((line) => (
        <span key={line}>
          {line
            .split(/(\[REDACTED\]|\n)/)
            .map((part, i) =>
              part === '\n' ? (
                <br key={i} />
              ) : part === '[REDACTED]' ? (
                <mark key={i}>{part}</mark>
              ) : (
                part
              ),
            )}
        </span>
      ))}
    </div>
  );
}

/** 第二屏：挑一件手边的麻烦，画架上新的一张从左边盖上来。边可以来回拖，对着看。 */
export function Wishes({
  cover,
  coast,
}: {
  cover: ReactNode;
  coast: ReactNode;
}) {
  const [pick, setPick] = useState(0);
  const [done, setDone] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const edge = useRef<Spring | null>(null);
  const shown = useRef(false);
  const pull = useRef<{
    id: number;
    x: number;
    from: number;
    vx: number;
    last: number;
    time: number;
  } | null>(null);
  const paint = useRef<Frame | null>(null);
  const wish = wishes[pick];

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const spring = new Spring(still() ? 1 : 0, { m: 1, k: 46, c: 13 });
    edge.current = spring;
    const frame: Frame = (dt, steps) => {
      if (!pull.current) for (let i = 0; i < steps; i++) spring.step(dt);
      const p = clamp(spring.x, 0, 1);
      el.style.setProperty('--p', p.toFixed(4));
      if (range.current) range.current.value = String(Math.round(p * 100));
      setDone(p > 0.5);
      return !!pull.current || !spring.rest;
    };
    paint.current = frame;
    run(frame);
    // 走到这里，先看清材料，新的那张再盖上来。
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        shown.current = true;
        if (still() || pull.current) return;
        spring.wait = 0.9;
        spring.to = 1;
        run(frame);
      },
      { threshold: 0.6 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      stop(frame);
    };
  }, []);

  function go(to: number) {
    const spring = edge.current;
    if (!spring || !paint.current) return;
    spring.wait = 0;
    spring.to = to;
    if (still()) spring.set(to);
    run(paint.current);
  }
  function choose(index: number) {
    const spring = edge.current;
    if (!spring || !paint.current) return;
    shown.current = true;
    setPick(index);
    if (still()) return;
    spring.set(0);
    spring.wait = 0.62;
    spring.to = 1;
    run(paint.current);
  }
  function down(e: PointerEvent<HTMLElement>) {
    const spring = edge.current;
    if (!spring || !e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = clamp(spring.x, 0, 1);
    spring.set(from);
    pull.current = {
      id: e.pointerId,
      x: e.clientX,
      from,
      vx: 0,
      last: e.clientX,
      time: performance.now(),
    };
    if (paint.current) run(paint.current);
  }
  function move(e: PointerEvent) {
    const p = pull.current;
    const width = stage.current?.clientWidth;
    if (!p || !width || p.id !== e.pointerId || !edge.current) return;
    const now = performance.now();
    const dt = Math.max(4, now - p.time) / 1000;
    p.vx = p.vx * 0.5 + ((e.clientX - p.last) / width / dt) * 0.5;
    p.last = e.clientX;
    p.time = now;
    edge.current.x = clamp(p.from + (e.clientX - p.x) / width, 0, 1);
  }
  function up(e: PointerEvent) {
    const p = pull.current;
    const spring = edge.current;
    if (!p || !spring || p.id !== e.pointerId) return;
    pull.current = null;
    const tapped = Math.abs(e.clientX - p.x) < 4;
    // 点一下就翻到另一边。拖着松手，顺着手的方向走完。
    if (tapped) {
      go(spring.x > 0.5 ? 0 : 1);
      return;
    }
    const fast = performance.now() - p.time < 80 ? p.vx : 0;
    spring.v = clamp(fast, -4, 4);
    go(fast > 0.7 ? 1 : fast < -0.7 ? 0 : spring.x > 0.5 ? 1 : 0);
  }

  return (
    <section className="dp-wish m-wrap">
      <ActHead title="手边这份文件，" rest="想让它变成什么？" />
      <div className="dp-hold">
        <div className="dp-scene dp-turn">
          <ul className="dp-asks">
            {wishes.map(({ id, trouble, action, glyph, tone }, index) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={pick === index}
                  onClick={() => choose(index)}
                >
                  <span>{trouble}</span>
                  <span data-tone={tone}>
                    <Sign of={glyph} />
                    {action}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="dp-spot dp-turned">
            <div
              className="dp-lay"
              ref={stage}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <div className="dp-old" key={wish.id} data-kind={wish.id}>
                <Material id={wish.id} cover={cover} coast={coast} />
              </div>
              <div className="dp-new" key={wish.makes}>
                <Made wish={wish} />
              </div>
              <span className="dp-edge" aria-hidden="true">
                <ChevronsLeftRight />
              </span>
              <input
                ref={range}
                type="range"
                min="0"
                max="100"
                defaultValue="100"
                aria-label={`${wish.from}变成 ${wish.makes}，左右拖动对照`}
                onChange={(e) => {
                  edge.current?.set(Number(e.target.value) / 100);
                  if (paint.current) run(paint.current);
                }}
              />
            </div>
            <p data-done={done}>
              <span>{wish.from}</span>
              <ArrowRight aria-hidden="true" />
              <strong>{wish.makes}</strong>
            </p>
          </div>
          <span className="mx-sample">示意</span>
        </div>
      </div>
    </section>
  );
}
