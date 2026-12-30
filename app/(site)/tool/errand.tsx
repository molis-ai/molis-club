'use client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { letter, toolErrand, toolMark } from '../../../content/site/tool';
import type { Easel } from './easel';
import { enough, setCorners, useReducedMotion } from './frame';
import { Glyph, type GlyphName } from './glyph';
import { Letter } from './letter';
import { Painting } from './painting';
import { sheet } from './sense';

// 第三幕：一封信，从读到写好回信。
// 去掉 sticky 滚屏和 6 步手点：单屏高度，进视口自动演完 4 步接力
// （提取文档表格 → 合计表格数值 → 起草英文回信 → 放进回复并安静收起），原信一个字不动。

type CardStep = 'table' | 'sum' | 'reply';
const cardOrder: readonly CardStep[] = ['table', 'sum', 'reply'];
const nextStep = ['table', 'sum', 'reply', 'put'] as const;
const icons: Record<(typeof nextStep)[number], GlyphName> = {
  table: 'table',
  sum: 'sum',
  reply: 'reply',
  put: 'put',
};

const { steps } = toolErrand;
const book = sheet(letter.rows);
const replyLines = toolErrand.reply(book.pots, book.sum);

// phase 0: 起手 → 1: 表格卡 → 2: 合计卡 → 3: 回信卡 → 4: 放进回复 → 5: 退场定格
const PHASE_MS = [750, 1700, 1800, 2000, 1100] as const;

export function Errand() {
  const stageRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const easelRef = useRef<Easel | null>(null);
  const beforeRef = useRef<Map<string, DOMRect>>(new Map());
  const startedRef = useRef(false);

  const [rawPhase, setPhase] = useState(0);
  const reduced = useReducedMotion();
  const phase = reduced ? 5 : rawPhase;

  const visibleCount = Math.min(phase, cardOrder.length);
  const visible = cardOrder.slice(0, visibleCount);
  const at = visible.length - 1;
  const sent = phase >= 4;
  const away = phase >= 5;
  const next = phase >= 1 && phase <= 3 ? nextStep[phase] : undefined;

  const mark = useCallback(() => {
    beforeRef.current = new Map(
      [...(deckRef.current?.children ?? [])].map((node) => [
        (node as HTMLElement).dataset.step ?? '',
        node.getBoundingClientRect(),
      ]),
    );
  }, []);

  // 铜角框贴紧整封信
  useEffect(() => {
    const stage = stageRef.current;
    const corners = frameRef.current;
    const win = stage?.querySelector<HTMLElement>('[data-letter]');
    if (!stage || !corners || !win) return;
    const fit = () => {
      const l = win.offsetLeft;
      const t = win.offsetTop;
      setCorners(corners, [
        l - 10,
        t - 10,
        l + win.offsetWidth + 10,
        Math.min(t + win.offsetHeight + 10, stage.clientHeight - 10),
      ]);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(stage);
    watch.observe(win);
    return () => watch.disconnect();
  }, []);

  // FLIP 动画：新卡片从底部滑出，旧卡片丝滑往左上叠开
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = [...(deckRef.current?.children ?? [])] as HTMLElement[];
    for (const card of cards) {
      for (const animation of card.getAnimations()) animation.cancel();
    }
    const places = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      const from = beforeRef.current.get(card.dataset.step ?? '');
      const to = places[i]!;
      if (!from) {
        card.animate(
          [
            { opacity: 0, transform: 'translateY(26px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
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
        { duration: 480, easing: 'cubic-bezier(.2,.9,.25,1.04)' },
      );
    });
  }, [phase]);

  // 随着每步推进，窗外花园油画多画开一块
  const paintFor = useCallback((p: number) => {
    const parts = [0, 0.3, 0.6, 0.88, 1.2, 1.2] as const;
    easelRef.current?.part(parts[p] ?? 1.2);
  }, []);

  useEffect(() => {
    paintFor(phase);
  }, [phase, paintFor]);

  // 进视口后自动一气呵成演完 4 步
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reduced) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        setPlaying(true);
      },
      { threshold: enough(stage, 0.45) },
    );
    watch.observe(stage);
    return () => watch.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (!playing || reduced || phase >= 5) return;
    const timer = window.setTimeout(() => {
      mark();
      setPhase((prev) => prev + 1);
    }, PHASE_MS[phase]);
    return () => window.clearTimeout(timer);
  }, [playing, reduced, phase, mark]);

  const onReady = useCallback(
    (made: Easel | null) => {
      easelRef.current = made;
      if (made) paintFor(phase);
    },
    [paintFor, phase],
  );

  const replay = () => {
    beforeRef.current = new Map();
    setPhase(0);
    setPlaying(true);
  };

  const renderBody = (step: CardStep) => {
    if (step === 'reply') {
      return replyLines.map((line) => <p key={line}>{line}</p>);
    }
    const showSum = step === 'sum';
    return (
      <table className="tl-sheet">
        <thead>
          <tr>
            {toolErrand.columns.slice(0, showSum ? 4 : 3).map((name) => (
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
              {showSum ? <td>{line.sum}</td> : null}
            </tr>
          ))}
          {showSum ? (
            <tr className="tl-total">
              <th scope="row">{toolErrand.total}</th>
              <td>{book.pots}</td>
              <td colSpan={2}>{book.sum}</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    );
  };

  return (
    <section className="tl-act tl-errand" aria-labelledby="tl-errand">
      <div className="tl-in">
        <h2 id="tl-errand" aria-live="polite">
          {sent ? toolErrand.doneTitle : toolErrand.title}
          <span>{toolErrand.more}</span>
        </h2>
        <section
          ref={stageRef}
          className="tl-stage"
          data-sent={sent || undefined}
          data-away={away || undefined}
          aria-label={toolErrand.label}
        >
          <div className="tl-clip">
            <Painting name="garden" onReady={onReady} />
            <Letter>
              <div className="tl-answer" aria-hidden={!sent}>
                <p className="tl-from">
                  <span lang="zh-CN">{toolErrand.replyTo}</span>
                  <time lang="zh-CN">{toolErrand.sent}</time>
                </p>
                {replyLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </Letter>
            <div ref={deckRef} className="tl-deck">
              {visible.map((step, i) => (
                <article
                  key={step}
                  className="tl-card"
                  data-step={step}
                  data-now={i === at || undefined}
                  data-back={i < at ? at - i : undefined}
                >
                  <header>
                    <div>
                      <b>{steps[step].title}</b>
                      <span className="tl-path">
                        {toolErrand.whole}
                        {visible.slice(0, i + 1).map((name) => (
                          <span key={name}> › {steps[name].title}</span>
                        ))}
                      </span>
                    </div>
                    <small>
                      {step === 'sum' ? toolMark.local : toolMark.sketch}
                    </small>
                  </header>
                  <div className="tl-body">{renderBody(step)}</div>
                </article>
              ))}
            </div>
            <div className="tl-foot" aria-hidden={away || undefined}>
              {next ? (
                <div className="tl-then">
                  <span>{toolErrand.next}</span>
                  <span className="tl-next" data-rec>
                    <Glyph name={icons[next]} />
                    {steps[next].act}
                  </span>
                </div>
              ) : null}
              <div className="tl-bar">
                <span className="tl-chip">
                  <Glyph name="frame" />
                  {toolErrand.whole}
                </span>
                <span className="tl-acts">
                  <span
                    className="tl-act-item"
                    data-rec={phase === 0 || undefined}
                  >
                    <Glyph name="table" />
                    {steps.table.act}
                  </span>
                </span>
              </div>
            </div>
          </div>
          <div ref={frameRef} className="tl-frame" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          {away && !reduced ? (
            <button type="button" className="tl-replay" onClick={replay}>
              <Glyph name="replay" />
              {toolErrand.replay}
            </button>
          ) : null}
          <span className="tl-note">{toolMark.sketch}</span>
        </section>
      </div>
    </section>
  );
}
