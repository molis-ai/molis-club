'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActHead } from '../../_site/matrix/title';
import { still } from './loop';
import { pad } from './pad';
import { Paper } from './paper';
import { brief, Mark } from './seal';

function Tag({ name, hex }: { name: string; hex: string }) {
  return (
    <div className="dp-tag">
      {hex && <Mark hex={hex} />}
      <p>
        {name}
        {hex && <code>{brief(hex)}</code>}
      </p>
    </div>
  );
}

/** 没有脚本时，直接摆出改过的样子。 */
function Written() {
  return (
    <noscript>
      <svg viewBox="0 0 100 118" preserveAspectRatio="none">
        <path d="M4 81q27-2 54 0M58 82.5q-27 2.5-54 1M69 93c0 3.2-16 5.5-35 5.5S1 96.5 1 93s15-5.5 34-5.5 34 2.3 34 5.5M5 113.5q36 2 76-1" />
      </svg>
    </noscript>
  );
}

/** 第三屏：原件挂在墙上的框里，副本在画架上由 Agent 自动修改。原件的印记一格都不动。 */
export function Scrawl({ cover }: { cover: ReactNode }) {
  const [seals, setSeals] = useState({ original: '', copy: '' });
  const [made, setMade] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const out = useRef<HTMLDivElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const pen = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (
      !stage.current ||
      !source.current ||
      !slot.current ||
      !sheet.current ||
      !canvas.current ||
      !shelf.current ||
      !out.current ||
      !small.current ||
      !pen.current
    )
      return;
    const p = pad(
      {
        source: source.current,
        slot: slot.current,
        sheet: sheet.current,
        canvas: canvas.current,
        shelf: shelf.current,
        made: out.current,
        small: small.current,
        pen: pen.current,
      },
      {
        seals: (original, copy) => setSeals({ original, copy }),
        made: () => setMade(true),
      },
    );
    // 还没走到这里时，副本叠在原件底下。走到了，再揭下来。
    if (!still()) p.tuck();
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        void p.enter();
      },
      { threshold: 0.55 },
    );
    seen.observe(source.current);
    stage.current.dataset.live = 'true';
    return () => {
      seen.disconnect();
      p.dispose();
    };
  }, []);

  const changed = seals.copy !== seals.original;
  return (
    <section className="dp-scrawl m-wrap">
      <ActHead title="改坏了也没关系，" rest="原件还在。" />
      <div className="dp-hold">
        <div className="dp-scene dp-trio" ref={stage}>
          <div className="dp-spot dp-one">
            <div className="dp-source" ref={source}>
              <Paper cover={cover} />
            </div>
            <Tag name="原件" hex={seals.original} />
          </div>
          <div className="dp-spot dp-two">
            <div className="dp-canvas-slot" ref={slot}>
              <span className="dp-sheet" ref={sheet}>
                <Paper cover={cover} />
                <canvas ref={canvas} />
                <Written />
              </span>
              <span className="dp-pen" ref={pen} aria-hidden="true">
                <svg viewBox="0 0 28 28">
                  <path d="M2 26l1.9-7.2L19.4 3.3a2.6 2.6 0 0 1 3.7 0l1.6 1.6a2.6 2.6 0 0 1 0 3.7L9.2 24.1Z" />
                  <path d="M2 26l1.9-7.2 5.3 5.3Z" />
                </svg>
                <i>Agent</i>
              </span>
            </div>
            <div className="dp-under">
              <Tag name="副本" hex={seals.copy} />
            </div>
          </div>
          <div className="dp-spot dp-three" data-on={made}>
            <div ref={shelf}>
              <div className="dp-sheet" ref={out}>
                <Paper cover={cover} />
                <canvas ref={small} />
                <Written />
              </div>
            </div>
            <Tag name="新文件" hex="" />
          </div>
          <span className="mx-sample">示意</span>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {seals.copy && changed ? '副本改过了，原件没有变' : ''}
      </span>
    </section>
  );
}
