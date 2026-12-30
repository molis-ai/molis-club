'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Shield, SquareStack } from 'lucide-react';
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

/** 第二屏：进视口后自动轮播四件日常麻烦，也可以随时点某一条细看。 */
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
  const edge = useRef<Spring | null>(null);
  const paint = useRef<Frame | null>(null);
  const timer = useRef(0);
  const manual = useRef(false);
  const inView = useRef(false);
  const started = useRef(false);
  const indexRef = useRef(0);
  const doneRef = useRef(true);
  const wish = wishes[pick];

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduced = still();
    const spring = new Spring(reduced ? 1 : 0, { m: 1, k: 46, c: 13 });
    edge.current = spring;
    el.style.setProperty('--p', reduced ? '1' : '0');

    const scheduleNext = () => {
      clearTimeout(timer.current);
      if (manual.current || !inView.current || document.hidden || still())
        return;
      timer.current = window.setTimeout(() => {
        if (manual.current || !inView.current || document.hidden || still())
          return;
        const next = (indexRef.current + 1) % wishes.length;
        indexRef.current = next;
        setPick(next);
        reveal(1.0);
      }, 2400);
    };

    const frame: Frame = (dt, steps) => {
      for (let i = 0; i < steps; i++) spring.step(dt);
      const p = clamp(spring.x, 0, 1);
      el.style.setProperty('--p', p.toFixed(4));
      const isDone = p > 0.5;
      if (isDone !== doneRef.current) {
        doneRef.current = isDone;
        setDone(isDone);
      }
      if (!spring.rest) return true;
      if (spring.to === 1 && !manual.current) scheduleNext();
      return false;
    };
    paint.current = frame;

    const reveal = (delay: number) => {
      clearTimeout(timer.current);
      if (still()) {
        spring.set(1);
        el.style.setProperty('--p', '1');
        if (!doneRef.current) {
          doneRef.current = true;
          setDone(true);
        }
        return;
      }
      spring.set(0);
      spring.wait = delay;
      spring.to = 1;
      el.style.setProperty('--p', '0');
      if (doneRef.current) {
        doneRef.current = false;
        setDone(false);
      }
      run(frame);
    };

    const pause = () => {
      clearTimeout(timer.current);
      stop(frame);
    };

    const resume = () => {
      if (!inView.current || document.hidden || still()) return;
      if (!spring.rest) {
        run(frame);
        return;
      }
      if (manual.current) return;
      if (!started.current) {
        started.current = true;
        reveal(0.95);
      } else if (spring.to === 1) {
        scheduleNext();
      }
    };

    if (!reduced) run(frame);

    const seen = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        if (entry.isIntersecting) resume();
        else pause();
      },
      { threshold: 0.45 },
    );
    const onVisibility = () => {
      if (document.hidden) pause();
      else resume();
    };
    seen.observe(el);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timer.current);
      seen.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      stop(frame);
    };
  }, []);

  function choose(index: number) {
    const spring = edge.current;
    const frame = paint.current;
    const el = stage.current;
    manual.current = true;
    started.current = true;
    clearTimeout(timer.current);
    indexRef.current = index;
    setPick(index);
    if (!spring || !frame || !el) return;
    if (still()) {
      spring.set(1);
      el.style.setProperty('--p', '1');
      if (!doneRef.current) {
        doneRef.current = true;
        setDone(true);
      }
      return;
    }
    spring.set(0);
    spring.wait = 0.62;
    spring.to = 1;
    el.style.setProperty('--p', '0');
    if (doneRef.current) {
      doneRef.current = false;
      setDone(false);
    }
    run(frame);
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
            <div className="dp-lay" ref={stage}>
              <div className="dp-old" key={wish.id} data-kind={wish.id}>
                <Material id={wish.id} cover={cover} coast={coast} />
              </div>
              <div className="dp-new" key={wish.makes}>
                <Made wish={wish} />
              </div>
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
