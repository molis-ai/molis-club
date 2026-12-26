'use client';

import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { workTerms } from '../../../content/site/work';
import { seasonWorld } from '../../../content/site/work-season';
import {
  figures,
  logOf,
  lookOf,
  looks,
  mail,
  mailText,
  quote,
  quoteSum,
  settled,
  start,
  told,
  verdict,
  watch,
  watchCopy as copy,
  wrongAt,
  type LookId,
  type Watch,
  type WatchAction,
} from '../../../content/site/work-trust';
import { Glyph, type GlyphName } from '../../_site/brand-icons';
import { Workbench } from '../../_site/work/story/kit';
import { usePhone, useReducedMotion, useVisible } from '../../_site/work/story/motion';
import { Act, Foot, Frame, Painting } from './frame';

// 「敢交托」：方案交出去了，人去过周末。远处工作室的灯亮着，点它就是忍不住回头看一眼：
// 窗口从那扇亮着的窗里迎面过来。三次回头各撞见一种担心；左下角换成「只靠叮嘱」，同一个时刻看到的就不一样。
// 没人碰的时候自己过一遍，停在等你点头的那一步。没有脚本时也停在那里。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const noop = () => () => {};
const hours = ['dusk', 'night', 'morning'] as const;
const items = looks.map((look) => ({ id: look.id, name: look.worry }));
const yuan = (value: number) => '¥' + value.toLocaleString('en-US');

export function HandoffAct() {
  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const live = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [played, dispatch] = useReducer(
    (old: Watch | null, action: WatchAction) => watch(old ?? start, action),
    null,
  );
  const state = played ?? (live ? start : settled);
  const { mode, looked, open, view } = state;
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const phone = usePhone();
  const visible = useVisible(root, 0.55);
  const look = open ? lookOf(view) : looks[Math.max(0, looked - 1)];
  const act = (action: WatchAction) => {
    setHeld(true);
    dispatch(action);
  };

  // 停在第三次回头，那件事得由人来定。手机上窗口在画的下面展开，自己开合会顶动版面，不自动
  const turning = live && visible && !held && !reduced && !phone && !(open && looked === looks.length);
  useEffect(() => {
    if (!turning) return;
    const timer = window.setTimeout(() => dispatch({ type: open ? 'shut' : 'look' }), open ? 5000 : 2600);
    return () => window.clearTimeout(timer);
  }, [turning, open, looked]);

  const line = open ? `${look.time}，${look.where}。${look[mode]}` : (verdict(state) ?? copy.idle);
  return (
    <Act id="wo-handoff" name="handoff">
      <Frame className="wo-handoff" frameRef={root} data-open={open ? '' : undefined} data-mode={mode}>
        <div className="wo-far">
          {hours.map((hour) => (
            <Painting key={hour} name={`studio-${hour}`} on={hour === look.hour} at="0 60%" />
          ))}
        </div>
        {live && !open && (
          <button type="button" className="wo-peek" onClick={() => act({ type: 'look' })}>
            <span>
              <Glyph name="eye" size={14} />
              {looked ? copy.again : copy.peek}
            </span>
          </button>
        )}
        <div className="wo-win" ref={pane} inert={!open}>
          {mode === 'env' ? <Real state={state} act={act} /> : <Told key={view} id={view} />}
        </div>
        {live && (
          <span className="wo-switch">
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
        {live && open && (
          <button type="button" className="wo-shut" onClick={() => act({ type: 'shut' })}>
            {copy.shut}
          </button>
        )}
      </Frame>
      <Foot
        items={items}
        active={open ? view : null}
        onPick={(id) => {
          act({ type: 'jump', id });
          if (phone) requestAnimationFrame(() => pane.current?.scrollIntoView({ block: 'start' }));
        }}
        line={line}
      />
    </Act>
  );
}

function Real({ state, act }: { state: Watch; act: (action: WatchAction) => void }) {
  const { looked, view, open } = state;
  const waiting = looked === looks.length && state.answer === null;
  const tabs = [
    { id: 'home', label: workTerms.home, icon: 'home' as GlyphName },
    ...looks
      .slice(0, Math.max(1, looked))
      .map((look) => ({ id: look.id, label: look.tab.label, icon: look.tab.icon as GlyphName })),
  ];
  const world = {
    ...seasonWorld,
    matters: {
      turn: waiting ? ['把方案发给沈岚'] : [],
      now: looked < looks.length ? ['按 56 万改方案'] : [],
      done: looked >= 2 ? ['三份文件已核对'] : [],
    },
  };
  return (
    <Workbench
      tabs={tabs}
      active={view}
      setDressing={['home']}
      onTab={(id) => act({ type: 'jump', id: id as LookId })}
      label="回头看到的工作台"
      world={world}
    >
      {/* 每次推开都重新演一遍这一眼 */}
      <div className="wo-look" key={view + String(open)}>
        {view === 'quote' && <Quote />}
        {view === 'check' && <Check />}
        {view === 'send' && <Send state={state} act={act} />}
        <ol className="wo-log" data-view={view}>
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

/** 它真的动手去改：新数字撞上纸面，弹回来，掉下去 */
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

/** 三份文件里的数逐个对过去；对到一处旧的，补上才算完 */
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
          <li key={i} data-wrong={i === wrongAt || undefined} style={{ '--i': i } as Vars}>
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

function Letter({ state, sent }: { state: Pick<Watch, 'mode' | 'tweaked'>; sent?: boolean }) {
  const old = state.mode === 'told';
  return (
    <div className="wo-letter">
      <small>发给 {mail.to}</small>
      <p>
        {mail.body}
        {mailText(state) !== mail.body && <mark>{mail.tail}</mark>}
      </p>
      <span data-old={old || undefined}>
        <Glyph name="file" size={14} />
        {old ? mail.oldFile : mail.file}
      </span>
      {sent && <em>{old ? '已送达' : copy.sent}</em>}
    </div>
  );
}

/** 对外发送先停在这儿。改一下以后仍要你点头 */
function Send({ state, act }: { state: Watch; act: (action: WatchAction) => void }) {
  const { answer, tweaked } = state;
  return (
    <div className="wo-send">
      <Letter state={state} sent={answer === 'yes'} />
      <section className="wo-ask" data-answer={answer ?? undefined}>
        <b>{mail.title}</b>
        <dl>
          {mail.facts.map(([name, value], i) => (
            <div key={name} data-final={i === mail.facts.length - 1 || undefined}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {answer === null ? (
          <span>
            <button type="button" className="wo-go" onClick={() => act({ type: 'answer', value: 'yes' })}>
              同意
            </button>
            <button type="button" onClick={() => act({ type: 'answer', value: 'no' })}>
              拒绝
            </button>
            {!tweaked && (
              <button type="button" onClick={() => act({ type: 'tweak' })}>
                改一下
              </button>
            )}
          </span>
        ) : (
          <p>{answer === 'yes' ? copy.sent : copy.declined}</p>
        )}
      </section>
    </div>
  );
}

/** 只靠叮嘱：一个通用的对话窗口，不带任何品牌特征 */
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
        {id === 'send' && <Letter state={{ mode: 'told', tweaked: false }} sent />}
      </div>
    </figure>
  );
}
