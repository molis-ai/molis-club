'use client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import {
  letter,
  toolBar,
  toolErrand,
  toolMark,
  listZh,
} from '../../../content/site/tool';
import type { Easel } from './easel';
import { scrollBack, setCorners } from './frame';
import { Glyph, type GlyphName } from './glyph';
import { Letter } from './letter';
import { Painting } from './painting';
import { csv, sheet } from './sense';
import { remember } from './store';

// 一件事从头走到尾。上一步的结果就是下一步的材料，「接下来」一直在同一个位置，所以手几乎不用动。
// 从点下第一次开始量光标走了多远，做完把真的数写进标题。每一步都留着，点回去看不重跑，原来那封信不动。

type Step = keyof typeof toolErrand.steps;
const order: Step[] = ['translate', 'table', 'sum', 'reply', 'english', 'put'];
const icons: Record<Step, GlyphName> = {
  translate: 'translate',
  table: 'table',
  sum: 'sum',
  reply: 'reply',
  english: 'translate',
  put: 'put',
};
const { steps } = toolErrand;
/** 直接针对这封信的动作：从哪个开始都行 */
const starts: Step[] = ['translate', 'table'];
const book = sheet(letter.rows);
const draft = toolErrand.reply(book.pots, book.sum);

const chinese = [
  letter.hello[1],
  ...letter.paragraphs.map((lines) => lines.map(([, zh]) => zh).join('')),
  `${listZh}。`,
  letter.closing[1],
];

/** 存下一份真的 CSV，内容和卡片上看到的一样 */
function saveSheet(step: Step) {
  const all = step === 'sum';
  const rows = [
    toolErrand.columns.slice(0, all ? 4 : 3),
    ...book.lines.map((l) =>
      [l.name, l.pots, l.price, l.sum].slice(0, all ? 4 : 3),
    ),
    ...(all ? [[toolErrand.total, book.pots, '', book.sum]] : []),
  ];
  const url = URL.createObjectURL(
    new Blob(['﻿', csv(rows)], { type: 'text/csv' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = toolErrand.csvName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Errand() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const easel = useRef<Easel | null>(null);
  const before = useRef<Map<string, DOMRect>>(new Map());
  /** 人动手了，就不再跟着滑动走，离开这一幕再还回去 */
  const byHand = useRef(false);
  const trip = useRef({ on: false, px: 0, x: 0, y: 0, mouse: false, taps: 0 });
  /** 走过的几步，和正在看的那一步 */
  const [done, setDone] = useState<Step[]>([]);
  const [at, setAt] = useState(-1);
  const [hands, setHands] = useState(0);
  const [sent, setSent] = useState(false);
  const [away, setAway] = useState(false);
  const [title, setTitle] = useState(toolErrand.title);
  const [copied, setCopied] = useState(false);

  const now = done[at];
  const next = now && !sent ? order[order.indexOf(now) + 1] : undefined;

  // 光标真的走了多远
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const t = trip.current;
      if (event.pointerType !== 'mouse') return;
      if (t.on) t.px += Math.hypot(event.clientX - t.x, event.clientY - t.y);
      t.x = event.clientX;
      t.y = event.clientY;
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);

  // 框贴着整封信。信和舞台的大小变了才重摆
  useEffect(() => {
    const host = stage.current;
    const corners = frame.current;
    const win = host?.querySelector<HTMLElement>('[data-letter]');
    if (!host || !corners || !win) return;
    const fit = () => {
      const l = win.offsetLeft;
      const t = win.offsetTop;
      setCorners(corners, [
        l - 10,
        t - 10,
        l + win.offsetWidth + 10,
        Math.min(t + win.offsetHeight + 10, host.clientHeight - 10),
      ]);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(host);
    watch.observe(win);
    return () => watch.disconnect();
  }, []);

  /** 记下每张卡片此刻的位置，动到一半也算 */
  const mark = useCallback(() => {
    before.current = new Map(
      [...(deck.current?.children ?? [])].map((node) => [
        (node as HTMLElement).dataset.step ?? '',
        node.getBoundingClientRect(),
      ]),
    );
  }, []);
  // 新的一张从手底下长出来，旧的往左上叠开
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = [...(deck.current?.children ?? [])] as HTMLElement[];
    // 先一起停下、再一起量、最后一起动，不来回逼浏览器重排
    for (const card of cards)
      for (const animation of card.getAnimations()) animation.cancel();
    const places = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      const from = before.current.get(card.dataset.step ?? '');
      const to = places[i]!;
      if (!from) {
        card.animate(
          [
            { opacity: 0, transform: 'translateY(26px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
        return;
      }
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      card.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: 'translate(0, 0)' },
        ],
        { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1.04)' },
      );
    });
  }, [at, done]);

  const paint = useCallback((count: number) => {
    // 每做完一步，窗外就多画完一块
    easel.current?.part(count >= order.length ? 1.2 : count / 9);
  }, []);
  /** 记进「刚才做过的事」 */
  const note = useCallback(
    (step: Step) =>
      remember({
        key: 'errand',
        act: icons[step],
        title: steps[step].act,
        from: toolErrand.whole,
        back: () => scrollBack(stage.current),
      }),
    [],
  );
  const ready = useCallback(
    (e: Easel | null) => {
      easel.current = e;
      paint(Number(stage.current?.dataset.made ?? 0));
    },
    [paint],
  );

  // 跟着滑动一步一步做，往回滑就一步一步退；人一点按钮，就全听手的
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = section.current;
    const held = pin.current;
    const board = stage.current;
    if (!host || !held || !board) return;
    const most = order.length;
    let raf = 0;
    let was = 0;
    const size = { lead: 0, room: 0, tall: 0, top: 0 };
    const measure = () => {
      const pad = parseFloat(getComputedStyle(host).paddingTop) || 0;
      const top = parseFloat(getComputedStyle(held).top) || 0;
      size.lead = pad - top;
      size.room = host.offsetHeight - pad - held.offsetHeight;
      size.top =
        board.getBoundingClientRect().top - host.getBoundingClientRect().top;
      size.tall = board.offsetHeight;
    };
    const step = () => {
      raf = 0;
      const { top } = host.getBoundingClientRect();
      // 屏幕矮，钉不住的时候，按舞台滑过屏幕的多少算
      const p =
        size.room > 200
          ? -(top + size.lead) / size.room
          : (window.innerHeight * 0.55 - top - size.top) / (size.tall * 0.8);
      if (byHand.current) {
        if (p > -0.35 && p < 1.35) return;
        byHand.current = false;
        was = -1;
      }
      const count = Math.min(most, Math.max(0, Math.ceil((p - 0.07) * 6.6)));
      if (count === was) return;
      was = count;
      mark();
      const all = count === most;
      setSent(all);
      setTitle(all ? toolErrand.stayed : toolErrand.title);
      setDone(order.slice(0, Math.min(count, most - 1)));
      setAt(Math.min(count, most - 1) - 1);
      paint(count);
      if (count >= most - 1) note('english');
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const fit = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    fit.observe(host);
    fit.observe(held);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      fit.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [mark, paint, note]);

  /** 走一步。start：从那封信重新开始；否则接在正在看的那份结果后面 */
  const take = (
    step: Step,
    start: boolean,
    [x, y]: [number, number],
    mouse: boolean,
  ) => {
    const t = trip.current;
    if (start) {
      Object.assign(t, { on: true, px: 0, x, y, mouse: true, taps: 0 });
      setSent(false);
      setTitle(toolErrand.title);
    }
    t.taps++;
    t.mouse &&= mouse;
    mark();
    setCopied(false);
    paint(order.indexOf(step) + 1);
    note(step);
    byHand.current = true;
    if (step !== 'put') {
      const trail = start ? [step] : [...done.slice(0, at + 1), step];
      if (start) before.current = new Map();
      setDone(trail);
      setAt(trail.length - 1);
      return;
    }
    // 前面几步是滑过来的，没有从头量，就不报数
    const whole = t.on;
    t.on = false;
    const far = whole ? Math.round(t.px) : 1e4;
    setTitle(
      whole && (!t.mouse || !far)
        ? toolErrand.tapped(t.taps)
        : far > 900
          ? toolErrand.stayed
          : toolErrand.walked(far),
    );
    setSent(true);
    // 做完了就不用再钉着：下面还没滑到的那段路收掉，眼前的画面一点不动
    const host = section.current;
    const held = pin.current;
    if (host && held && getComputedStyle(held).position === 'sticky')
      host.style.height = `${
        held.getBoundingClientRect().bottom - host.getBoundingClientRect().top
      }px`;
  };
  const press = (step: Step, start: boolean, event: MouseEvent) => {
    // detail 为 0 是键盘按的
    const mouse =
      event.detail > 0 &&
      (event.nativeEvent as PointerEvent).pointerType !== 'touch';
    take(step, start, [event.clientX, event.clientY], mouse);
  };
  const view = (index: number) => {
    byHand.current = true;
    mark();
    setAt(index);
    setCopied(false);
  };

  // 用完就收走；手再停到信上，它才回来
  useEffect(() => {
    const host = stage.current;
    if (!sent || !host) return;
    const gone = window.setTimeout(() => setAway(true), 60);
    let dwell = 0;
    const onMove = (event: PointerEvent) => {
      window.clearTimeout(dwell);
      const over = event.target as Element;
      if (!over.closest('[data-letter]')) return;
      dwell = window.setTimeout(() => setAway(false), 900);
    };
    const wait = window.setTimeout(
      () => host.addEventListener('pointermove', onMove, { passive: true }),
      1600,
    );
    return () => {
      window.clearTimeout(gone);
      window.clearTimeout(wait);
      window.clearTimeout(dwell);
      host.removeEventListener('pointermove', onMove);
      setAway(false);
    };
  }, [sent]);

  const hand = toolErrand.hands[hands % toolErrand.hands.length]!;
  const body = (step: Step) => {
    if (step === 'translate')
      return chinese.map((line) => <p key={line}>{line}</p>);
    if (step === 'table' || step === 'sum')
      return (
        <table className="tl-sheet">
          <thead>
            <tr>
              {toolErrand.columns
                .slice(0, step === 'sum' ? 4 : 3)
                .map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {book.lines.map((line) => (
              <tr key={line.name}>
                <th scope="row">{line.name}</th>
                <td>{line.pots}</td>
                <td>{line.price}</td>
                {step === 'sum' ? <td>{line.sum}</td> : null}
              </tr>
            ))}
            {step === 'sum' ? (
              <tr className="tl-total">
                <th scope="row">{toolErrand.total}</th>
                <td>{book.pots}</td>
                <td colSpan={2}>{book.sum}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      );
    const lang = step === 'english' ? 'en' : 'zh';
    return (
      <>
        {draft[lang].map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p>
          <button
            type="button"
            className="tl-pick"
            title={toolErrand.pick}
            onClick={() => {
              byHand.current = true;
              setHands(hands + 1);
            }}
          >
            {hand[lang]}
          </button>
        </p>
      </>
    );
  };
  const plain = (step: Step) => {
    if (step === 'translate') return chinese.join('\n');
    const lang = step === 'english' ? 'en' : 'zh';
    return [...draft[lang], hand[lang]].join('\n');
  };

  return (
    <section
      ref={section}
      className="tl-act tl-errand"
      aria-labelledby="tl-errand"
    >
      <div ref={pin} className="tl-in tl-pin">
        <h2 id="tl-errand" data-read aria-live="polite">
          {title}
          <span>{toolErrand.more}</span>
        </h2>
        <section
          ref={stage}
          className="tl-stage"
          data-own
          data-made={now ? order.indexOf(now) + 1 : 0}
          data-sent={sent || undefined}
          data-away={away || undefined}
          aria-label={toolErrand.label}
        >
          <div className="tl-clip">
            <Painting name="garden" onReady={ready} />
            <Letter>
              <div className="tl-answer" aria-hidden={!sent}>
                <p className="tl-from">
                  <span lang="zh-CN">{toolErrand.replyTo}</span>
                  <time lang="zh-CN">{toolErrand.sent}</time>
                </p>
                {[...draft.en, hand.en].map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </Letter>
            <div ref={deck} className="tl-deck">
              {done.map((step, i) => (
                <article
                  key={step}
                  className="tl-card"
                  data-step={step}
                  data-now={i === at || undefined}
                  data-back={i < at ? at - i : undefined}
                  data-ahead={i > at || undefined}
                >
                  <header>
                    {i === at && done.length > 1 ? (
                      <span className="tl-nav">
                        <button
                          type="button"
                          aria-label={toolBar.back}
                          disabled={!at}
                          onClick={() => view(at - 1)}
                        >
                          <Glyph name="left" />
                        </button>
                        <button
                          type="button"
                          aria-label={toolBar.forward}
                          disabled={at === done.length - 1}
                          onClick={() => view(at + 1)}
                        >
                          <Glyph name="right" />
                        </button>
                      </span>
                    ) : null}
                    <div>
                      <b>{steps[step].title}</b>
                      <span className="tl-path">
                        {toolErrand.whole}
                        {done.slice(0, i + 1).map((name) => (
                          <span key={name}> › {steps[name].title}</span>
                        ))}
                      </span>
                    </div>
                    <small>
                      {step === 'sum' ? toolMark.local : toolMark.sketch}
                    </small>
                  </header>
                  <div className="tl-body">{body(step)}</div>
                  {i < at ? (
                    <button
                      type="button"
                      className="tl-return"
                      aria-label={`${toolBar.back}：${steps[step].title}`}
                      onClick={() => view(i)}
                    />
                  ) : null}
                </article>
              ))}
            </div>
            <div className="tl-foot">
              {now ? (
                <div className="tl-then">
                  <span>{toolErrand.next}</span>
                  {next ? (
                    <button
                      type="button"
                      className="tl-next"
                      data-rec
                      onClick={(event) => press(next, false, event)}
                    >
                      <Glyph name={icons[next]} />
                      {steps[next].act}
                    </button>
                  ) : null}
                  {now === 'sum' || now === 'table' ? (
                    <button
                      type="button"
                      className="tl-take"
                      onClick={() => saveSheet(now)}
                    >
                      {toolErrand.csv}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="tl-take"
                      onClick={() =>
                        void navigator.clipboard
                          .writeText(plain(now))
                          .then(() => setCopied(true))
                      }
                    >
                      {copied ? toolErrand.copied : toolErrand.copy}
                    </button>
                  )}
                </div>
              ) : null}
              <div
                className="tl-bar"
                role="toolbar"
                aria-label={toolBar.region}
              >
                <span className="tl-chip">
                  <Glyph name="frame" />
                  {toolErrand.whole}
                </span>
                <span className="tl-acts">
                  {starts.map((step, i) => (
                    <button
                      key={step}
                      type="button"
                      data-rec={!i || undefined}
                      aria-pressed={done[0] === step && !at}
                      onClick={(event) => press(step, true, event)}
                    >
                      <Glyph name={icons[step]} />
                      {steps[step].act}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          </div>
          <div ref={frame} className="tl-frame" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <span className="tl-note">{toolMark.sketch}</span>
        </section>
      </div>
    </section>
  );
}
