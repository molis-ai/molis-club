'use client';

import { useEffect, useState } from 'react';
import {
  DAYS,
  PREP_LINE,
  actorName,
  amountText,
  boardSlots,
  canAdvance,
  customers,
  dayInfo,
  decemberPlan,
  itemsText,
  nextFor,
  orderNo,
  shopRules,
  shortages,
  slotOf,
  stockItems,
  studioAsk,
  studioSpec,
  studioSteps,
  type Actor,
  type Order,
  type ShopState,
} from '../../../../content/site/work-cases/shop';
import { Note } from '../../ui';
import { AgentMark, Avatar, Glyph, PartTabs } from '../story/kit';
import { Bread } from './shop-bread';
import type { ShopDispatch } from './shop-state';

// 预订看板（装进项目之后的整页）和插件创作台（它是怎么长出来的）。两页用同一种卡。

type Short = ReturnType<typeof shortages>;

/** 预订：有名有姓、约了时间来取的单。柜台上现卖的不进看板 */
export const isPreorder = (order: Order) => order.who !== '现场';
export const byTime = (a: Order, b: Order) => a.at.localeCompare(b.at) || a.no - b.no;

export function stateWord(order: Order, short: Short) {
  if (order.status === 'picked') return '已取';
  if (order.status === 'ready') return '做好了，等取';
  const lack = short[order.key]?.[0];
  return lack ? '缺' + stockItems[lack.id].name + ' ' + amountText(lack.id, lack.short) : '待做';
}

export function Mark({ actor, size = 18 }: { actor: Actor; size?: number }) {
  return actor === 'me' || actor === 'su' ? <Avatar id={actor} size={size} /> : <AgentMark size={size} />;
}

/** 这张单最后是谁动的 */
function lastActor(state: ShopState, order: Order) {
  const no = orderNo(order.no);
  return state.log.find((entry) => entry.call?.includes(no))?.actor;
}

function Card({
  order,
  short,
  state,
  dispatch,
}: {
  order: Order;
  short: Short;
  /** 给了 state 和 dispatch 才是能操作的卡；预览里只看不点 */
  state?: ShopState;
  dispatch?: ShopDispatch;
}) {
  const lack = order.status === 'todo' && short[order.key];
  const actor = state && lastActor(state, order);
  const habit = order.customer && customers[order.customer].habit;
  return (
    <article className="wcs-card" data-st={order.status} data-short={lack ? '' : undefined}>
      <header>
        <time className="num">{order.at}</time>
        <i>{orderNo(order.no)}</i>
        {actor && <Mark actor={actor} />}
      </header>
      <Bread id={order.items[0].id} size={84} />
      <div>
        <h6>{order.who}</h6>
        <p>{itemsText(order.items)}</p>
        {habit && <p>{habit}</p>}
      </div>
      <footer>
        <span className="wcs-tag" data-tone={lack ? 'bad' : order.status === 'ready' ? 'ok' : order.status === 'picked' ? 'plain' : undefined}>
          {stateWord(order, short)}
        </span>
        {state && dispatch && canAdvance(state, order.key) && (
          <button
            type="button"
            className="wcs-btn"
            data-ghost={order.status === 'ready' ? '' : undefined}
            onClick={() => dispatch({ type: 'advance', key: order.key, actor: 'me' })}
          >
            {order.status === 'todo' ? '标记做好' : '确认取货'}
          </button>
        )}
      </footer>
    </article>
  );
}

function Lanes({
  orders,
  short,
  state,
  dispatch,
  bones = false,
  empty = false,
}: {
  orders: readonly Order[];
  short: Short;
  state?: ShopState;
  dispatch?: ShopDispatch;
  /** 还没接数据：每张卡只有骨架 */
  bones?: boolean;
  empty?: boolean;
}) {
  return (
    <div className="wcs-lanes">
      {boardSlots.map((slot) => {
        const cards = orders.filter((order) => slotOf(order.at) === slot.id);
        return (
          <section className="wcs-lane" key={slot.id} aria-label={slot.name}>
            <h5>
              {slot.name}
              <small>{cards.length} 单</small>
            </h5>
            {!empty &&
              cards.map((order) =>
                bones ? <div className="wcs-bone" key={order.key} /> : <Card key={order.key} order={order} short={short} state={state} dispatch={dispatch} />,
              )}
          </section>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   预订看板：你能点，助理能调，苏禾接着用；规矩下个月沿用
   --------------------------------------------------------------------------- */
export function Board({ state, dispatch }: { state: ShopState; dispatch: ShopDispatch }) {
  const [apply, setApply] = useState(true);
  const [part, setPart] = useState(0);
  const orders = state.orders.filter(isPreorder).sort(byTime);
  const short = shortages(state.orders, state.stock);
  const today = dayInfo(DAYS);
  const helper = nextFor(state, 'assistant');
  const mate = nextFor(state, 'su');
  const plan = decemberPlan(apply);
  const blocked = plan.reduce((sum, day) => sum + day.blocked, 0);
  const count = (status: Order['status']) => orders.filter((order) => order.status === status).length;
  const step = (order: Order) => (order.status === 'todo' ? '标记做好' : '确认取货');

  return (
    <div className="wcs wcs-board" data-part={part}>
      <PartTabs names={['看板', '接着用', '记录', '规矩']} at={part} onPick={setPart} />
      <div className="wcs-board-main" data-p="0">
        <header className="wcs-board-head">
          <h4>预订看板</h4>
          <span className="wcs-tag">在创作台做的</span>
          <p>
            {today.label} {today.week} · 预订 {orders.length} 单，做好 {count('ready')}，已取 {count('picked')}
          </p>
        </header>
        <Lanes orders={orders} short={short} state={state} dispatch={dispatch} />
      </div>

      <aside className="wcs-rail" data-p="1 2 3">
        <section data-p="1" aria-label="接着用">
          <h5>接着用</h5>
          <ul className="wcs-who">
            <li>
              <Avatar id="me" size={24} />
              <span>
                <b>你</b>
                <small>点卡上的按钮</small>
              </span>
            </li>
            <li>
              <AgentMark size={24} />
              <span>
                <b>个人助理</b>
                <small>{helper ? '调用动作：' + step(helper) + ' ' + orderNo(helper.no) : '能办的都办完了'}</small>
              </span>
              <button
                type="button"
                className="wcs-btn"
                data-ghost=""
                disabled={!helper}
                onClick={() => helper && dispatch({ type: 'advance', key: helper.key, actor: 'assistant' })}
              >
                交给它
              </button>
            </li>
            <li>
              <Avatar id="su" size={24} />
              <span>
                <b>苏禾</b>
                <small>{mate ? '下午班，从最晚的 ' + orderNo(mate.no) + ' 接手' : '下午班，没有要办的了'}</small>
              </span>
              <button
                type="button"
                className="wcs-btn"
                data-ghost=""
                disabled={!mate}
                onClick={() => mate && dispatch({ type: 'advance', key: mate.key, actor: 'su' })}
              >
                她来办
              </button>
            </li>
          </ul>
        </section>

        <section className="wcs-log" data-p="2" aria-label="记录">
          <h5>记录</h5>
          <ol aria-live="polite">
            {state.log.slice(0, 3).map((entry, i) => (
              <li key={state.log.length - i}>
                <Mark actor={entry.actor} size={20} />
                <span>
                  <p>
                    {actorName[entry.actor]}：{entry.text}
                  </p>
                  {entry.call && <code>{entry.call}</code>}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="wcs-rules" data-p="3" aria-label="规矩">
          <h5>规矩</h5>
          <ul>
            {shopRules.map((rule) => (
              <li key={rule}>
                <Glyph name="stamp" size={13} />
                {rule}
              </li>
            ))}
          </ul>
          <button type="button" role="switch" aria-checked={apply} className="wcs-switch" onClick={() => setApply(!apply)}>
            <i />
            下个月沿用
            <small>十二月的预订</small>
          </button>
          <div className="wcs-cal" aria-label="十二月的预订">
            {['日', '一', '二', '三', '四', '五', '六'].map((week) => (
              <i key={week}>{week}</i>
            ))}
            <b />
            <b />
            {plan.map((day) => (
              <span
                key={day.date}
                data-closed={day.closed ? '' : undefined}
                data-busy={day.booked >= PREP_LINE ? '' : undefined}
                data-prep={day.prep ? '' : undefined}
              >
                {day.date}
                <small>{day.closed ? '休' : day.booked}</small>
              </span>
            ))}
          </div>
          <p className="wcs-cal-note">
            {apply ? (
              <>
                <b />
                前一晚备料。五个周三店休，拦下 {blocked} 个预订。
              </>
            ) : (
              '不沿用：周三照常接单，满 20 个也没人提醒备料。'
            )}
          </p>
        </section>
      </aside>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   插件创作台（预览）：一句话 → 听懂 → 搭界面 → 接数据 → 试跑 → 装进项目
   --------------------------------------------------------------------------- */
const LAST = studioSteps.length - 1;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Builder({
  state,
  grow: autoGrow = false,
  onInstall,
}: {
  state: ShopState;
  /** 一打开就从一句话长一遍（这一幕点了「创作台」）；减少动态时直接停在长好的样子 */
  grow?: boolean;
  onInstall: () => void;
}) {
  const [running, setRunning] = useState(() => autoGrow && !still());
  const [step, setStep] = useState(() => (autoGrow && !still() ? 0 : LAST));
  /** 这一遍是不是刚长出来的：是的话，最后一步是「装进项目」 */
  const [fresh, setFresh] = useState(autoGrow);
  const [round, setRound] = useState(0);

  const grow = () => {
    setFresh(true);
    setRound((n) => n + 1);
    if (still()) {
      setStep(LAST);
      return;
    }
    setStep(0);
    setRunning(true);
  };
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setStep(step + 1);
      if (step + 1 >= LAST) setRunning(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [running, step]);

  const orders = state.orders.filter(isPreorder).sort(byTime);
  const short = step >= 3 ? shortages(state.orders, state.stock) : {};
  return (
    <div className="wcs wcs-studio">
      <div className="wcs-brief">
        <h4>
          <Glyph name="wand" size={16} />
          插件创作台
          <Note>预览</Note>
        </h4>
        <div className="wcs-said">
          <Avatar id="me" size={26} />
          <p>{studioAsk}</p>
        </div>
        <dl className="wcs-spec" key={round}>
          {studioSpec.map((group, i) => (
            <div key={group.name} style={{ animationDelay: i * 0.28 + 's' }}>
              <dt>{group.name}</dt>
              <dd>
                {group.items.map((item) => (
                  <code key={item}>{item}</code>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <ol className="wcs-steps">
          {studioSteps.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={i === step ? 'step' : undefined}
                data-done={i < step ? '' : undefined}
                onClick={() => {
                  setRunning(false);
                  setStep(i);
                }}
              >
                <i>{i < step ? <Glyph name="check" size={11} /> : i + 1}</i>
                <b>{item.name}</b>
                <span>{item.line}</span>
              </button>
            </li>
          ))}
        </ol>
        <footer>
          <button type="button" className="wcs-btn" disabled={step < LAST} onClick={onInstall}>
            {fresh ? '装进项目' : '打开预订看板'}
          </button>
          <button type="button" className="wcs-btn" data-ghost="" onClick={grow}>
            <Glyph name="replay" size={13} />
            从一句话再长一遍
          </button>
        </footer>
      </div>

      <div className="wcs-preview" data-step={step} aria-label="预订看板的预览">
        <header>
          <Glyph name="grid" size={14} />
          <b>预订看板</b>
          <span className="wcs-tag" data-tone="plain">
            预览
          </span>
          {step >= 3 && (
            <span className="wcs-tested">
              <Glyph name="check" size={12} />
              拿今天的预订试跑过
            </span>
          )}
          <small>{studioSteps[step].line}</small>
        </header>
        <Lanes orders={orders} short={short} bones={step === 1} empty={step === 0} />
      </div>
    </div>
  );
}
