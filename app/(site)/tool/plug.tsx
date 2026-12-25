'use client';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { toolMark, toolPlug } from '../../../content/site/tool';
import type { Easel } from './easel';
import { enough } from './frame';
import { Glyph } from './glyph';
import { Painting } from './painting';
import { evaluate, toBeijing, toCm } from './sense';
import { useStore, write } from './store';

// 一个开关，三个软件。装上「计算与换算」：信里停上去、网页上按右键、便签里拖过去，
// 三处同一刻各多出一项，桌上的灯也亮了；答案跟着一个个落到原文后面。关掉，一起收走。
// 三个答案都是当场算的。开关是整页共用的（store.calc）。

const { mail, web, note, had } = toolPlug;
const answers = [
  toolPlug.beijing(toBeijing(mail.sum)),
  toCm(web.sum),
  String(evaluate(note.sum)),
];
/** 每处算过几次；再点一次，答案重新落一遍 */
const none = [0, 0, 0];

/** 多出来的那一项。没装时收成零，装上时一起长出来 */
function Extra({
  name,
  on,
  held,
  onUse,
}: {
  name: string;
  on: boolean;
  held: boolean;
  onUse: () => void;
}) {
  return (
    <span className="tl-extra" data-on={on || undefined}>
      <button
        type="button"
        tabIndex={on ? 0 : -1}
        data-held={held || undefined}
        onClick={onUse}
      >
        <Glyph name="calc" />
        {name}
      </button>
    </span>
  );
}

export function Plug({ children }: { children: ReactNode }) {
  const { calc } = useStore();
  const stage = useRef<HTMLDivElement>(null);
  const easel = useRef<Easel | null>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  /** 自己装过一次，或者人已经动过手 */
  const shown = useRef(false);
  const [solved, setSolved] = useState(none);
  /** 正按着的那一项 */
  const [held, setHeld] = useState(-1);
  const grab = useRef<[number, number] | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => easel.current?.lamp(calc), [calc]);

  const solve = useCallback(
    (i: number) =>
      setSolved((old) => old.map((was, n) => was + Number(n === i))),
    [],
  );
  const slide = useCallback((x: number, y: number) => {
    if (chip.current) chip.current.style.translate = `${x}px ${y}px`;
  }, []);
  const halt = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
    setHeld(-1);
    slide(0, 0);
  }, [slide]);
  /** 拨开关。装上以后三处各用一次，答案自己出来 */
  const turn = useCallback(
    (on: boolean) => {
      halt();
      write({ calc: on });
      setSolved(none);
      if (!on) return;
      const later = (run: () => void, at: number) =>
        timers.current.push(window.setTimeout(run, at));
      [0, 1].forEach((i) => {
        later(() => setHeld(i), 900 + i * 700);
        later(
          () => {
            setHeld(-1);
            solve(i);
          },
          1200 + i * 700,
        );
      });
      // 算式自己走进落点，松手，再回来
      later(() => {
        const from = chip.current?.getBoundingClientRect();
        const to = dock.current?.getBoundingClientRect();
        if (!from || !to) return;
        chip.current!.dataset.going = '';
        slide(
          to.left + to.width / 2 - from.left - from.width / 2,
          to.top + to.height / 2 - from.top - from.height / 2,
        );
        setHeld(2);
      }, 2200);
      later(() => {
        solve(2);
        setHeld(-1);
        slide(0, 0);
      }, 2950);
    },
    [halt, slide, solve],
  );

  useEffect(() => {
    const board = stage.current;
    if (!board) return;
    let first = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(first);
        if (!entry?.isIntersecting || shown.current) return;
        first = window.setTimeout(() => {
          shown.current = true;
          turn(true);
        }, 800);
      },
      { threshold: enough(board, 0.75) },
    );
    seen.observe(board);
    const running = timers;
    return () => {
      seen.disconnect();
      window.clearTimeout(first);
      for (const timer of running.current) window.clearTimeout(timer);
    };
  }, [turn]);

  const over = ({ clientX: x, clientY: y }: PointerEvent) => {
    const r = dock.current?.getBoundingClientRect();
    return (
      !!r &&
      x > r.left - 24 &&
      x < r.right + 24 &&
      y > r.top - 24 &&
      y < r.bottom + 24
    );
  };
  const drop = () => {
    grab.current = null;
    setHeld(-1);
    if (chip.current) chip.current.dataset.going = '';
    slide(0, 0);
  };
  const press = (i: number) => {
    halt();
    solve(i);
  };
  const result = (i: number) =>
    solved[i] ? <output key={solved[i]}>{answers[i]}</output> : null;

  return (
    <>
      <div className="tl-words">{children}</div>
      <div
        ref={stage}
        className="tl-stage"
        data-own
        data-calc={calc || undefined}
      >
        <div className="tl-clip">
          <Painting
            name="lamp"
            loose="lamp-off.webp"
            alt={toolPlug.painting}
            pan={1}
            narrow={0.42}
            onReady={(made) => {
              easel.current = made;
              if (calc) made?.lamp(true);
            }}
          />
          <article className="tl-win tl-app tl-app-mail">
            <header>{mail.app}</header>
            <small>{mail.from}</small>
            <p lang="en">
              {mail.before}
              <mark>{mail.sum}</mark>
              {mail.after}
            </p>
            {result(0)}
          </article>
          <article className="tl-win tl-app tl-app-web">
            <header>{web.app}</header>
            <h3 lang="en">{web.title}</h3>
            <p lang="en">
              {web.before}
              <mark>{web.sum}</mark>
            </p>
            {result(1)}
          </article>
          <article className="tl-win tl-app tl-app-note">
            <header>{note.app}</header>
            <p>
              {note.before}
              <mark>{note.sum}</mark>
              {note.after}
            </p>
            {result(2)}
          </article>
        </div>
        <label className="tl-switch">
          <span>
            <Glyph name="calc" />
            {toolPlug.name}
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-checked={calc}
            checked={calc}
            onChange={(event) => {
              shown.current = true;
              turn(event.target.checked);
            }}
          />
        </label>
        <div className="tl-bar tl-near">
          <span className="tl-still">
            <Glyph name="translate" />
            {had.bar}
          </span>
          <Extra
            name={mail.act}
            on={calc}
            held={held === 0}
            onUse={() => press(0)}
          />
        </div>
        <div className="tl-menu">
          {had.menu.map((name) => (
            <span key={name}>{name}</span>
          ))}
          <Extra
            name={web.act}
            on={calc}
            held={held === 1}
            onUse={() => press(1)}
          />
        </div>
        <div ref={dock} className="tl-dock">
          <Extra
            name={note.act}
            on={calc}
            held={held === 2}
            onUse={() => press(2)}
          />
        </div>
        <span
          ref={chip}
          className="tl-lift"
          aria-hidden="true"
          onPointerDown={(event) => {
            halt();
            delete event.currentTarget.dataset.going;
            event.currentTarget.setPointerCapture(event.pointerId);
            grab.current = [event.clientX, event.clientY];
          }}
          onPointerMove={(event) => {
            const from = grab.current;
            if (!from) return;
            slide(event.clientX - from[0], event.clientY - from[1]);
            setHeld(calc && over(event) ? 2 : -1);
          }}
          onPointerUp={(event) => {
            if (calc && grab.current && over(event)) solve(2);
            drop();
          }}
          onPointerCancel={drop}
        >
          {note.sum}
        </span>
        <span className="tl-note">{toolMark.sketch}</span>
      </div>
    </>
  );
}
