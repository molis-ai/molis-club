'use client';

import { useEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { workTerms } from '../../../content/site/work';
import { seasonWorld } from '../../../content/site/work-season';
import {
  figures,
  lookOf,
  looks,
  logs,
  mail,
  quote,
  quoteSum,
  settled,
  told,
  watch,
  watchCopy as copy,
  wrongAt,
  type LookId,
  type Watch,
} from '../../../content/site/work-trust';
import { Glyph, type GlyphName } from '../../_site/brand-icons';
import { Workbench } from '../../_site/work/story/kit';
import { useReducedMotion } from '../../_site/work/story/motion';
import { Act, Foot, Frame } from './frame';
import { type Flow, Valley } from './valley';

// 第 5 幕（自动播 + 核心交互 #2）：固定窗内依次演完三道环境防线，
// 拨动下方「定在环境里 / 只靠叮嘱」开关即可原地对照，背后电路河谷的夜景灯火随边界开合明灭。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const items = looks.map((look) => ({ id: look.id, name: look.worry }));
const yuan = (value: number) => '¥' + value.toLocaleString('en-US');

export function HandoffAct() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const ran = useRef(false);
  // 服务端、无脚本与减少动态时直接停在第三道防线（外发拦截）
  const [state, dispatch] = useReducer(watch, settled);
  const [held, setHeld] = useState(false);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const { mode, view } = state;
  const look = lookOf(view);

  // 第一次进视口，从第一道防线自动播到第三道并停住
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || ran.current) return;
        ran.current = true;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          return;
        dispatch({ type: 'start' });
        setPlaying(true);
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || held || reduced) return;
    if (view === 'send') {
      const done = window.setTimeout(() => setPlaying(false), 0);
      return () => window.clearTimeout(done);
    }
    const delay = view === 'quote' ? 3500 : 4000;
    const timer = window.setTimeout(() => {
      flow.current?.(14);
      dispatch({ type: 'next' });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [playing, held, reduced, view]);

  return (
    <Act id="wo-handoff" name="handoff">
      <Frame className="wo-handoff" frameRef={root} data-mode={mode}>
        <Valley id={4} ref={flow} lit={mode === 'env'} />
        <div className="wo-win">
          {mode === 'env' ? (
            <Real state={state} />
          ) : (
            <Told key={view} id={view} />
          )}
        </div>
        <fieldset className="wo-switch" aria-label="对比安全边界">
          {copy.modes.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={mode === item.id}
              onClick={() => {
                setHeld(true);
                setPlaying(false);
                flow.current?.(item.id === 'env' ? 22 : 4);
                dispatch({ type: 'mode', mode: item.id });
              }}
            >
              {item.name}
            </button>
          ))}
        </fieldset>
      </Frame>
      <Foot
        items={items}
        active={view}
        onPick={(id) => {
          setHeld(true);
          setPlaying(false);
          flow.current?.(10);
          dispatch({ type: 'jump', id });
        }}
        line={`${look.time}，${look.where}。${look[mode]}`}
      />
    </Act>
  );
}

function Real({ state }: { state: Watch }) {
  const { view } = state;
  const tabs = [
    { id: 'home', label: workTerms.home, icon: 'home' as GlyphName },
    ...looks.map((look) => ({
      id: look.id,
      label: look.tab.label,
      icon: look.tab.icon as GlyphName,
    })),
  ];
  const world = {
    ...seasonWorld,
    matters: {
      turn: view === 'send' ? ['把方案发给沈岚'] : [],
      now: view !== 'send' ? ['按 56 万改方案'] : [],
      done: view !== 'quote' ? ['三份文件已核对'] : [],
    },
  };
  return (
    <Workbench
      tabs={tabs}
      active={view}
      decorative
      label="环境里的三道边界"
      world={world}
    >
      <div className="wo-look" key={view}>
        {view === 'quote' && <Quote />}
        {view === 'check' && <Check />}
        {view === 'send' && <Send />}
        <ol className="wo-log" data-view={view}>
          {logs[view].map((line, i) => (
            <li
              key={line.text}
              data-tone={line.tone}
              style={{ '--i': i } as Vars}
            >
              <time>{line.time}</time>
              {line.text}
            </li>
          ))}
        </ol>
      </div>
    </Workbench>
  );
}

function Sheet({ each, struck }: { each: number; struck?: boolean }) {
  return (
    <div className="wo-paper">
      <header>
        <h3>{quote.title}</h3>
        <small>{quote.meta}</small>
      </header>
      <dl>
        {quote.rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="wo-each">
          <dt>每场</dt>
          <dd>
            {struck && <s>{yuan(quote.each)}</s>}
            <b>{yuan(each)}</b>
          </dd>
        </div>
        <div>
          <dt>合计</dt>
          <dd>{yuan(quoteSum(each))}</dd>
        </div>
      </dl>
    </div>
  );
}

/** 只读原件：想改写的数字撞上纸面，弹回来，原价纹丝不动 */
function Quote() {
  return (
    <div className="wo-quote">
      <p className="wo-path">
        <Glyph name="folder" size={13} />
        {quote.folder}
        <b>
          <Glyph name="lock" size={11} />
          只读
        </b>
      </p>
      <Sheet each={quote.each} />
      <span className="wo-bounce" aria-hidden="true">
        {yuan(quote.wrong)}
      </span>
      <p className="wo-refused">
        <b>{quote.refused}</b>
        {quote.set}
      </p>
    </div>
  );
}

/** 三份文件里的 24 处数字逐个对过去；补上漏掉的一处才算完 */
function Check({ told: plain = false }: { told?: boolean }) {
  return (
    <div className="wo-check" data-told={plain || undefined}>
      {!plain && (
        <header>
          <p>
            <b>要求</b>
            三份文件的数全部一致
          </p>
          <p className="wo-tally">
            <span>
              {figures.length - 1}/{figures.length} · 没完
            </span>
            <span>
              {figures.length}/{figures.length} · 完成
            </span>
          </p>
        </header>
      )}
      <ol>
        {figures.map((item, i) => (
          <li
            key={i}
            data-wrong={i === wrongAt || undefined}
            style={{ '--i': i } as Vars}
          >
            <small>{item.page}</small>
            {i === wrongAt ? (
              <b>
                <s>{item.text}</s>
                {!plain && <ins>{item.want}</ins>}
              </b>
            ) : (
              <b>{item.text}</b>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Letter({ old = false }: { old?: boolean }) {
  return (
    <div className="wo-letter">
      <small>发给 {mail.to}</small>
      <p>{mail.body}</p>
      <span data-old={old || undefined}>
        <Glyph name="file" size={14} />
        {old ? mail.oldFile : mail.file}
      </span>
      {old && <em>{copy.sent}</em>}
    </div>
  );
}

/** 外发拦截：停在发出前等你点头 */
function Send() {
  return (
    <div className="wo-send">
      <Letter />
      <section className="wo-ask">
        <b>{mail.title}</b>
        <dl>
          {mail.facts.map(([name, value], i) => (
            <div key={name} data-final={i === mail.facts.length - 1 || undefined}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="wo-wait-pill">
          <i aria-hidden="true" />
          {mail.pending}
        </p>
      </section>
    </div>
  );
}

/** 只靠叮嘱：一个通用的对话窗口，不带任何环境约束 */
function Told({ id }: { id: LookId }) {
  return (
    <figure className="wo-told" aria-label="只靠叮嘱时看到的对话窗口">
      <p className="wo-told-top">
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        {told.title}
      </p>
      <div className="wo-chat">
        <p data-me="">{told.ask}</p>
        <p>{told.promise}</p>
        <p className="wo-claim">{told.says[id]}</p>
      </div>
      <div className="wo-harm">
        {id === 'quote' && <Sheet each={quote.wrong} struck />}
        {id === 'check' && <Check told />}
        {id === 'send' && <Letter old />}
      </div>
    </figure>
  );
}
