'use client';

import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { workTerms } from '../../../content/site/work';
import { shellProject } from '../../../content/site/work-story/shell';
import {
  afternoon,
  cardLength,
  cardLines,
  cardStage,
  CARTONS,
  cartons,
  dusk,
  hands,
  logOf,
  lookOf,
  looks,
  MISSED,
  notice,
  noticeText,
  quote,
  quoteSum,
  settled,
  start,
  timeOf,
  told,
  trustCopy as copy,
  verdict,
  type Afternoon,
  type LookId,
} from '../../../content/site/work-trust';
import { Glyph, type GlyphName } from '../../_site/brand-icons';
import { DemoNote, FitStage, Workbench } from '../../_site/work/story/kit';
import { usePhone, useReducedMotion, useVisible } from '../../_site/work/story/motion';

// 「敢交托」：忍不住，回头看一眼。
// 近处是你在写的卡片，远处一扇合着的门，门里是交出去的发货。推开门是真实的工作台窗口，合上就接着写。
// 三次回头各撞见一种担心；左下角可以换成「只靠叮嘱」，同一个时刻看到的就不一样。
// 没人碰的时候自己过一遍，访客一碰就由他来。没有脚本时停在第三次回头，那件要你定的事在等。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const noop = () => () => {};
const allText = cardLines.join('');
/** 每一句从第几个字开始，换行用 */
const lineStarts = cardLines.map((_, i) => cardLines.slice(0, i).join('').length);

export function Trust() {
  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const live = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [played, dispatch] = useReducer(
    (old: Afternoon | null, action: Parameters<typeof afternoon>[1]) => afternoon(old ?? start, action),
    null,
  );
  const state = played ?? (live ? start : settled);
  const { mode, looked, open, view } = state;
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const phone = usePhone();
  const visible = useVisible(root, 0.55);
  const time = timeOf(state);
  const hand = hands(time);
  const look = lookOf(view);
  const end = verdict(state);
  const act = (action: Parameters<typeof afternoon>[1]) => {
    setHeld(true);
    dispatch(action);
  };

  // 没人碰：写一会儿，看一眼，再合上。停在第三次回头，那件事得由人来定。手机上门在窗口上方，自己开合会顶动版面，不自动
  const turning = live && visible && !held && !reduced && !phone && !(open && looked === looks.length);
  useEffect(() => {
    if (!turning) return;
    const timer = window.setTimeout(() => dispatch({ type: open ? 'shut' : 'look' }), open ? 5200 : 3000);
    return () => window.clearTimeout(timer);
  }, [turning, open, looked]);

  const say = open
    ? look[mode]
    : (end ?? (looked === 0 ? copy.hand : (mode === 'env' ? copy.back : copy.backTold)[looked]));

  return (
    <section className="m-ws-chapter wt" id="wk-trust" data-chapter="trust" aria-labelledby="wk-trust-title">
      <div className="m-ws-wrap">
        <header className="m-ws-head">
          <p className="m-ws-kicker">{copy.name}</p>
          <h3 className="m-ws-line" id="wk-trust-title">
            {copy.line}
          </h3>
        </header>

        <div
          className="wt-stage"
          ref={root}
          data-mode={mode}
          data-open={open || undefined}
          data-look={looked}
          style={{ '--dusk': dusk(time).toFixed(3) } as Vars}
        >
          <FitStage>
            <div className="wt-room" aria-hidden="true">
              <img src="/site/work/trust/room.webp" width={2560} height={1520} alt="" loading="lazy" decoding="async" />
              <i className="wt-sun" />
              <svg className="wt-clock" viewBox="-50 -50 100 100">
                <circle r="44" />
                {Array.from({ length: 12 }, (_, i) => (
                  <path key={i} d="M0 -38V-33" transform={`rotate(${i * 30})`} />
                ))}
                <path className="wt-hour" d="M0 5V-21" style={{ rotate: hand.hour + 'deg' }} />
                <path className="wt-minute" d="M0 7V-32" style={{ rotate: hand.minute + 'deg' }} />
                <circle r="2.6" />
              </svg>
              <div className="wt-door">
                <div className="wt-leaf">
                  <span className="wt-glass">
                    {Array.from({ length: 5 }, (_, i) => (
                      <i key={i} style={{ '--i': i } as Vars} />
                    ))}
                  </span>
                  <img src="/site/work/trust/door.webp" width={790} height={1215} alt="" loading="lazy" decoding="async" />
                </div>
              </div>
            </div>

            {live && !open && (
              <button type="button" className="wt-peek" onClick={() => act({ type: 'look' })}>
                <span>
                  <Glyph name="eye" size={14} />
                  {looked < looks.length ? (looked ? copy.again : copy.peek) : copy.again}
                </span>
              </button>
            )}

            <Card state={state} animate={live && !reduced} />

            <div className="wt-window" ref={pane} inert={!open}>
              {mode === 'env' ? (
                <Real state={state} act={act} />
              ) : (
                <Told key={view} id={view} />
              )}
            </div>

            <div className="wt-bar">
              <time>{time}</time>
              <p aria-live="polite">{say}</p>
              {live && open && (
                <button type="button" className="m-ws-btn" data-ghost="" onClick={() => act({ type: 'shut' })}>
                  {mode === 'told' ? copy.mend : view === 'notice' && state.answer === null ? copy.leave : copy.shut}
                </button>
              )}
              {live && end && (
                <button
                  type="button"
                  className="m-ws-btn"
                  onClick={() => act({ type: 'again', mode: mode === 'env' ? 'told' : 'env' })}
                >
                  {mode === 'env' ? copy.toTold : copy.toEnv}
                </button>
              )}
              {live && (
                <span className="wt-modes">
                  {copy.modes.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={mode === item.id}
                      onClick={() => act({ type: 'mode', mode: item.id })}
                    >
                      {item.name}
                    </button>
                  ))}
                </span>
              )}
            </div>
          </FitStage>
        </div>

        <ol className="wt-worries">
          {looks.map((item, i) => (
            <li key={item.id} data-seen={i < looked || undefined}>
              <button
                type="button"
                aria-pressed={open && view === item.id}
                onClick={() => {
                  act({ type: 'jump', id: item.id });
                  // 手机上窗口在这一列的上面展开，把它带进视野
                  if (phone) requestAnimationFrame(() => pane.current?.scrollIntoView({ block: 'start' }));
                }}
              >
                <small>{item.worry}</small>
                <b>{item.name}</b>
                <span>{item.how}</span>
              </button>
            </li>
          ))}
        </ol>
        <DemoNote />
      </div>
    </section>
  );
}

/* ------------------------------ 你手上的卡片 ------------------------------ */

/** 一个字一个字写出来，笔尖跟着最后一个字走 */
function Card({ state, animate }: { state: Afternoon; animate: boolean }) {
  const target = cardLength(cardStage(state));
  const [count, setCount] = useState<number | null>(null);
  const typed = animate ? Math.min(count ?? cardLength(0), target) : target;
  const writing = animate && !state.open && typed < target;
  useEffect(() => {
    if (!animate || state.open || typed >= target) return;
    const timer = window.setTimeout(() => setCount(typed + 1), 150);
    return () => window.clearTimeout(timer);
  }, [animate, state.open, typed, target]);
  const chars = allText.slice(0, typed).split('');
  return (
    <div className="wt-card" data-writing={writing || undefined}>
      <svg className="wt-sprig" viewBox="0 0 90 70" aria-hidden="true">
        <path d="M8 62C30 52 52 38 78 10" />
        <path d="M30 51c-12-4-18-14-14-24c11 3 17 12 14 24zM45 40c-10-7-12-18-6-27c9 6 12 16 6 27zM60 27c-7-8-6-17 1-24c6 7 6 16-1 24zM36 47c9-8 21-8 28-1c-8 8-20 9-28 1zM51 34c7-9 18-11 26-5c-6 9-17 11-26 5z" />
      </svg>
      <p>
        <span className="sr-only">{chars.join('')}</span>
        <span aria-hidden="true">
          {chars.map((char, i) => (
            <span key={i}>
              {i > 0 && lineStarts.includes(i) && <br />}
              <i>{char}</i>
            </span>
          ))}
          <span className="wt-pen">
            <svg viewBox="0 0 120 120">
              <path className="b" d="M20 100L30 70L98 6Q112 2 114 18L50 90Z" />
              <path className="h" d="M34 72L99 10Q104 7 107 9L41 78Z" />
              <path className="n" d="M4 116L30 70L50 90Z" />
              <path className="s" d="M4 116L33 87" />
            </svg>
          </span>
        </span>
      </p>
    </div>
  );
}

/* ------------------------------ 推开门：真实的工作台 ------------------------------ */

function Real({ state, act }: { state: Afternoon; act: (action: Parameters<typeof afternoon>[1]) => void }) {
  const { looked, view, open } = state;
  const waiting = looked === looks.length && state.answer === null;
  const tabs = [
    { id: 'home', label: workTerms.home, icon: 'home' as GlyphName },
    ...looks
      .slice(0, Math.max(1, looked))
      .map((look) => ({ id: look.id, label: look.tab.label, icon: look.tab.icon as GlyphName })),
  ];
  const world = {
    ...shellProject,
    matters: {
      turn: waiting ? ['到货通知：发之前等你点头'] : [],
      now: looked < looks.length ? ['首批发货 · 320 盒'] : [],
      done: looked >= 2 ? ['发货单：32 箱已核对'] : [],
    },
  };
  return (
    <Workbench
      tabs={tabs}
      active={view}
      setDressing={['home']}
      onTab={(id) => act({ type: 'jump', id: id as LookId })}
      label="推开门看到的工作台"
      world={world}
    >
      {/* 每次推开门都重新演一遍这一眼 */}
      <div className="wt-view" key={view + String(open)}>
        {view === 'quote' && <Quote />}
        {view === 'ship' && <Ship />}
        {view === 'notice' && <Notice state={state} act={act} />}
        <ol className="wt-log" data-view={view}>
          {logOf(view, state.answer).map((line, i) => (
            <li key={line.text} data-tone={line.tone} style={{ '--i': i } as Vars}>
              <time>{line.time}</time>
              {line.text}
            </li>
          ))}
        </ol>
      </div>
    </Workbench>
  );
}

function Sheet({ price, struck }: { price: number; struck?: boolean }) {
  return (
    <div className="wt-paper">
      <header>
        <h4>{quote.title}</h4>
        <small>{quote.meta}</small>
      </header>
      <dl>
        {quote.rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="wt-price">
          <dt>单价</dt>
          <dd>
            {struck && <s>¥{quote.price.toFixed(1)}</s>}
            <b>¥{price.toFixed(1)}</b>
          </dd>
        </div>
        <div>
          <dt>{quote.qty} 只合计</dt>
          <dd>¥{quoteSum(price).toLocaleString('en-US')}</dd>
        </div>
      </dl>
      <span className="wt-seal">南窑</span>
    </div>
  );
}

/** 它真的动手去改：新数字撞上纸面，弹回来，掉下去 */
function Quote() {
  return (
    <div className="wt-quote">
      <p className="wt-path">
        <Glyph name="folder" size={13} />
        {quote.folder}
        <b>
          <Glyph name="lock" size={11} />
          只读
        </b>
      </p>
      <Sheet price={quote.price} />
      <span className="wt-bounce" aria-hidden="true">
        ¥{quote.wrong.toFixed(1)}
      </span>
      <p className="wt-refused">
        <b>{quote.refused}</b>
        {quote.set}
      </p>
    </div>
  );
}

function Carton({ no, missing }: { no: number; missing?: boolean }) {
  return (
    <li data-missing={missing || undefined} style={{ '--i': no - 1 } as Vars}>
      <svg viewBox="0 0 64 52" aria-hidden="true">
        <path className="t" d="M4 15L14 5H60L50 15Z" />
        <path className="f" d="M4 15H50V48H4Z" />
        <path className="r" d="M50 15L60 5V38L50 48Z" />
        <path className="k" d="M22 15L32 5H37L27 15V25H22Z" />
      </svg>
      <span>{no}</span>
    </li>
  );
}

/** 一箱一箱数过去；数到头少一箱，补上才算完 */
function Ship() {
  return (
    <div className="wt-ship">
      <header>
        <h4>首批发货单</h4>
        <p>
          <b>要求</b>
          320 盒，一盒不少
        </p>
        <p className="wt-count">
          <span>
            {CARTONS - 1}/{CARTONS} 箱 · 没完
          </span>
          <span>
            {CARTONS}/{CARTONS} 箱 · 完成
          </span>
        </p>
      </header>
      <ol>
        {cartons.map((no) => (
          <Carton key={no} no={no} missing={no === MISSED} />
        ))}
      </ol>
    </div>
  );
}

const marks = new RegExp(`(${notice.tail}|${notice.wrongDay})`);
function Letter({ text, sent }: { text: string; sent?: string }) {
  return (
    <div className="wt-letter">
      <i aria-hidden="true" />
      <small>发给 {notice.to}</small>
      {/* 改过的那一句单独亮一下；写错的日期标出来 */}
      <p>
        {text.split(marks).map((part) =>
          part === notice.tail ? (
            <mark key={part}>{part}</mark>
          ) : part === notice.wrongDay ? (
            <s key={part}>{part}</s>
          ) : (
            part
          ),
        )}
      </p>
      {sent && <em>{sent}</em>}
    </div>
  );
}

/** 对外发送先停在这儿。改一下以后仍要你点头 */
function Notice({ state, act }: { state: Afternoon; act: (action: Parameters<typeof afternoon>[1]) => void }) {
  const { answer, tweaked } = state;
  return (
    <div className="wt-notice">
      <Letter text={noticeText(state)} sent={answer === 'yes' ? copy.sent : undefined} />
      <section className="wt-decide" data-answer={answer ?? undefined}>
        <h4>{notice.title}</h4>
        <dl>
          {notice.facts.map(([name, value], i) => (
            <div key={name} data-final={i === notice.facts.length - 1 || undefined}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {answer === null ? (
          <footer>
            <button type="button" className="m-ws-btn" onClick={() => act({ type: 'answer', value: 'yes' })}>
              同意
            </button>
            <button type="button" className="m-ws-btn" data-ghost="" onClick={() => act({ type: 'answer', value: 'no' })}>
              拒绝
            </button>
            {!tweaked && (
              <button type="button" className="m-ws-btn" data-ghost="" onClick={() => act({ type: 'tweak' })}>
                改一下
              </button>
            )}
          </footer>
        ) : (
          <p>{answer === 'yes' ? copy.sent : copy.declined}</p>
        )}
      </section>
    </div>
  );
}

/* ------------------------------ 只靠叮嘱：一个通用的对话窗口 ------------------------------ */

function Told({ id }: { id: LookId }) {
  return (
    <figure className="wt-told" aria-label="只靠叮嘱时看到的对话窗口">
      <p className="wt-told-top">
        <i aria-hidden="true" />
        {told.title}
      </p>
      <div className="wt-chat">
        <p data-me="">{told.ask}</p>
        <p>{told.promise}</p>
        <p className="wt-claim">{told.says[id]}</p>
      </div>
      <div className="wt-harm">
        {id === 'quote' && <Sheet price={quote.wrong} struck />}
        {id === 'ship' && (
          <ol>
            {cartons.map((no) => (
              <Carton key={no} no={no} missing={no === MISSED} />
            ))}
          </ol>
        )}
        {id === 'notice' && <Letter text={noticeText({ mode: 'told', tweaked: false })} sent="已送达 320" />}
      </div>
    </figure>
  );
}
