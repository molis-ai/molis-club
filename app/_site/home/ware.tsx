'use client';
import {
  useEffect,
  useRef,
  useState,
} from 'react';
import { useReducedMotion, useVisible } from '../motion';

// 首页末屏保留海边版的逐字升起与平滑换词。
// 第一行的前缀会换：词表是白盒子美术馆时定下的那一组（Warm、Human、Curious、Creative、Calm、Playful、
// Intelligent、Efficient），再加上 Aware（A + ware，懂你）。新词进来时，后面的 ware 跟着平滑地挪到位。
// 第二行 Beyond Software 整句斜体、居中；其中 Soft 换一种字体（Fraunces 柔边斜体）。
// 三个动作：美术馆是对焦（像光落定），公园是被风带起（像蒲公英），天空和海边是升起（像云、像水汽）。
// 鼠标停在那个词上、或点一下，轮换就停住；减少动态时停在第一个词上。

export type WareMotion = 'focus' | 'breeze' | 'rise';

export const wares = [
  'WarmHuman',
  'Warm',
  'Human',
  'Curious',
  'Creative',
  'Calm',
  'A',
  'Playful',
  'Intelligent',
  'Efficient',
];

const HOLD = 2400;
const OUT = 700;

function Letters({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((letter, index) => (
        <span
          key={index}
          className="m-ware-ch"
          style={{ '--i': index } as React.CSSProperties}
        >
          {letter}
        </span>
      ))}
    </>
  );
}

export function Ware() {
  const ref = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const visible = useVisible(ref, 0.4);
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [swap, setSwap] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [widths, setWidths] = useState<number[] | null>(null);
  const playing = visible && !reduced && !paused && !hover;

  // 量出每个词的宽度，换词时让 ware 平滑地挪过去；换字体、换屏宽都重新量
  useEffect(() => {
    const box = measure.current;
    if (!box) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      setWidths(
        Array.from(box.children).map(
          (child) => (child as HTMLElement).getBoundingClientRect().width,
        ),
      );
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    const observer = new ResizeObserver(request);
    observer.observe(box);
    void document.fonts?.ready.then(request);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setLeaving(index);
      setIndex((index + 1) % wares.length);
      setSwap((s) => s + 1);
    }, HOLD);
    return () => window.clearTimeout(timer);
  }, [playing, index]);

  // 旧词淡完就撤掉
  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => setLeaving(null), OUT + 200);
    return () => window.clearTimeout(timer);
  }, [leaving, swap]);

  const word = wares[index];

  return (
    <div className="m-ware" ref={ref} data-motion="rise">
      <div className="m-ware-inner">
        <h2 id="m-close-title" className="m-ware-line" lang="en">
          <span className="sr-only">We build WarmHumanware. Beyond Software.</span>
          <span className="m-ware-row" aria-hidden="true">
            <span className="m-ware-we">We build </span>
            <button
              type="button"
              className="m-ware-slot"
              tabIndex={-1}
              data-paused={paused || undefined}
              style={widths ? { width: widths[index] } : undefined}
              onClick={() => setPaused((value) => !value)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setHover(true);
              }}
              onPointerLeave={() => setHover(false)}
            >
              {leaving !== null ? (
                <span
                  key={`out-${swap}`}
                  className="m-ware-pre"
                  data-state="out"
                >
                  <Letters text={wares[leaving]} />
                </span>
              ) : null}
              <span
                key={`in-${swap}`}
                className="m-ware-pre"
                data-state={swap === 0 ? 'still' : 'in'}
              >
                <Letters text={word} />
              </span>
            </button>
            <span className="m-ware-tail">ware</span>
          </span>
          <span className="m-ware-row m-ware-row-2" aria-hidden="true">
            <span className="m-ware-indent">We build </span>
            <span className="m-ware-beyond">
              Beyond <span className="m-ware-soft">Soft</span>ware
            </span>
          </span>
          <span className="m-ware-measure" ref={measure} aria-hidden="true">
            {wares.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </span>
        </h2>
        {/* 键盘可以用的暂停：平时不显示，聚焦时才出现 */}
        <button
          type="button"
          className="m-ware-pause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? '继续轮换 ware 前面的词' : '暂停轮换 ware 前面的词'}
        </button>
      </div>
    </div>
  );
}
