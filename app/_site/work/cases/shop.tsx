'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  DAYS,
  RESTOCK_MAX,
  STOP_MAX,
  amountText,
  arrivals,
  batchesLeft,
  boardSlots,
  breadIds,
  breads,
  channelName,
  customers,
  dayAtStop,
  dayInfo,
  itemsText,
  moduleName,
  moduleSince,
  moments,
  orderNo,
  ordersOn,
  receiptsOn,
  reconcileShop,
  restockAsks,
  restockPlan,
  sceneAt,
  shopFiles,
  shopMeta,
  shopName,
  shopPrompts,
  shopTabs,
  shopWorld,
  shortages,
  slotOf,
  stockIds,
  stockItems,
  stockOn,
  uses,
  visitsInMonth,
  yuan,
  type Channel,
  type ModuleId,
  type MomentId,
  type Order,
  type ReconRow,
  type ReportSource,
  type ShopState,
  type ShopTab,
  type StockId,
} from '../../../../content/site/work-cases/shop';
import { AgentMark, Avatar, Glyph, Workbench } from '../story/kit';
import { CaseAct } from './frame';
import { Board, Builder, byTime, isPreorder, stateWord } from './shop-board';
import { Bread, WheatMark } from './shop-bread';
import { Report } from './shop-report';
import { useShop, type Focus, type ShopDispatch } from './shop-state';
import './shop.css';

// /work 案例之三幕「生长」：面包店「麦子与盐」的经营系统。
// 经营台是主画面：订单、库存、对账、客户和预订看板连在一起，点哪一样，牵连到的都亮起来；
// 底下一条时间，从第 1 天的一句话拖到第 90 天，看这张桌子是怎么一样一样长出来的。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const channelTone: Record<Channel, string | undefined> = { wechat: 'ok', alipay: 'blue', cash: undefined };

/** 时间条上每个时刻带来的东西 */
function Tokens({ id }: { id: MomentId }) {
  const token = (name: Parameters<typeof Glyph>[0]['name']) => (
    <i className="wcs-token">
      <Glyph name={name} size={12} />
    </i>
  );
  switch (id) {
    case 'say':
      return (
        <>
          <AgentMark size={22} />
          {token('chat')}
        </>
      );
    case 'files':
      return (
        <>
          {token('table')}
          {token('doc')}
          {token('receipt')}
        </>
      );
    case 'agent':
      return (
        <>
          <AgentMark size={22} />
          {token('scale')}
        </>
      );
    case 'mate':
      return <Avatar id="su" size={22} />;
    case 'plugin':
      return token('grid');
    case 'rules':
      return (
        <>
          {token('stamp')}
          {token('stamp')}
        </>
      );
    case 'today':
      return token('store');
  }
}

/** 一行：今天的可以点（连带亮起牵连到的），回看的只是看 */
function Row({
  live,
  className,
  pressed,
  onClick,
  children,
  ...rest
}: {
  live: boolean;
  className: string;
  pressed?: boolean;
  onClick?: () => void;
  children: ReactNode;
} & Record<`data-${string}`, string | undefined>) {
  return live ? (
    <button type="button" className={className} aria-pressed={pressed} onClick={onClick} {...rest}>
      {children}
    </button>
  ) : (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}

/** 待确认：补货。同意、拒绝，或者先改一下数量 */
function Ask({ state, dispatch, short }: { state: ShopState; dispatch: ShopDispatch; short: ReturnType<typeof shortages> }) {
  const asks = restockAsks(state);
  const [edit, setEdit] = useState<{ id: StockId; packs: number } | null>(null);
  const id = asks[0];
  if (!id) return null;
  const item = stockItems[id];
  const packs = edit?.id === id ? edit.packs : 1;
  const plan = restockPlan(id, packs);
  const waiting = state.orders.find((order) => short[order.key]?.some((lack) => lack.id === id));
  const decide = (agreed: boolean) => {
    dispatch({ type: 'restock', id, agreed, packs });
    setEdit(null);
  };
  return (
    <section className="wcs-ask" aria-label="待确认：补货">
      <p>
        <small>
          待确认 · 补货{asks.length > 1 ? ' · 后面还有 ' + (asks.length - 1) + ' 件' : ''}
        </small>
        {item.name}只剩 {amountText(id, state.stock[id])}
        {waiting ? '，撑不到 ' + waiting.at + ' ' + waiting.who + '那单' : '，低于补货线'}。补 {amountText(id, plan.qty)}（{yuan(plan.cost)}），
        {item.arrives}？
      </p>
      {edit?.id === id ? (
        <div>
          <span className="wcs-step">
            <button type="button" aria-label="少一包" disabled={packs <= 1} onClick={() => setEdit({ id, packs: packs - 1 })}>
              <Glyph name="minus" size={12} />
            </button>
            <b className="num">{amountText(id, plan.qty)}</b>
            <button type="button" aria-label="多一包" disabled={packs >= RESTOCK_MAX} onClick={() => setEdit({ id, packs: packs + 1 })}>
              <Glyph name="plus" size={12} />
            </button>
          </span>
          <button type="button" className="wcs-btn" onClick={() => decide(true)}>
            同意
          </button>
        </div>
      ) : (
        <div>
          <button type="button" className="wcs-btn" onClick={() => decide(true)}>
            同意
          </button>
          <button type="button" className="wcs-btn" data-ghost="" onClick={() => decide(false)}>
            拒绝
          </button>
          <button type="button" className="wcs-btn" data-ghost="" onClick={() => setEdit({ id, packs: 1 })}>
            改一下
          </button>
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------------------
   经营台
   --------------------------------------------------------------------------- */
function Desk({
  state,
  dispatch,
  focus,
  onFocus,
  play = false,
  onOpenBoard,
}: {
  state: ShopState;
  dispatch: ShopDispatch;
  focus: Focus;
  onFocus: (focus: Focus) => void;
  /** 一打开就从第 1 天放到今天（这一幕点了「聚拢」）；减少动态时不放，停在今天 */
  play?: boolean;
  /** 给了才画「打开」：把预订看板开成一页 */
  onOpenBoard?: () => void;
}) {
  const [playing, setPlaying] = useState(() => play && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [stop, setStop] = useState<number>(() => (play && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : STOP_MAX));
  const at = useRef(stop);
  const day = dayAtStop(stop);
  const live = day === DAYS;
  const info = dayInfo(day);
  const move = (value: number) => {
    at.current = value;
    setStop(value);
  };

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      const next = Math.min(STOP_MAX, at.current + (dt * STOP_MAX) / 13000);
      at.current = next;
      setStop(next);
      if (next >= STOP_MAX) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // 那一天桌上有什么：今天看活的状态，过去的日子看那天的账
  const view = useMemo(() => {
    const orders = (live ? [...state.orders] : ordersOn(day)).sort(byTime);
    const stock = live ? state.stock : stockOn(day);
    return {
      scene: sceneAt(day),
      orders,
      stock,
      recon: reconcileShop(orders, live ? state.receipts : receiptsOn(day), live ? state.solved : {}),
      short: live ? shortages(orders, stock) : {},
    };
  }, [day, live, state]);
  const { scene, orders, stock, recon, short } = view;
  const has = (id: ModuleId) => scene.modules.includes(id);

  // 连带：从点中的那一样，找出牵连到的单、收款、客人和原料
  const hot = useMemo(() => {
    const none = { orders: new Set<string>(), receipts: new Set<string>(), customers: new Set<string>(), stock: new Set<string>(), need: null as Order | null };
    if (!live || !focus) return none;
    const rowOf = (receipt: string) => recon.rows.find((row) => row.receipt.id === receipt);
    const linked =
      focus.kind === 'order'
        ? orders.filter((order) => order.key === focus.id)
        : focus.kind === 'customer'
          ? orders.filter((order) => order.customer === focus.id)
          : focus.kind === 'stock'
            ? orders.filter((order) => order.status === 'todo' && uses(order.items)[focus.id as StockId] > 0)
            : orders.filter((order) => order.key === rowOf(focus.id)?.order?.key);
    const keys = new Set(linked.map((order) => order.key));
    const single = focus.kind !== 'stock' && focus.kind !== 'customer' && linked.length === 1 ? linked[0] : null;
    return {
      orders: keys,
      receipts: new Set([
        ...recon.rows.filter((row) => row.order && keys.has(row.order.key)).map((row) => row.receipt.id),
        ...(focus.kind === 'receipt' ? [focus.id] : []),
      ]),
      customers: new Set([...linked.map((order) => order.customer ?? ''), ...(focus.kind === 'customer' ? [focus.id] : [])]),
      stock: new Set<string>(focus.kind === 'stock' ? [focus.id] : single ? stockIds.filter((id) => uses(single.items)[id] > 0) : []),
      need: single,
    };
  }, [live, focus, orders, recon]);
  const pick = (next: NonNullable<Focus>) => onFocus(focus?.kind === next.kind && focus.id === next.id ? null : next);
  const mark = (on: boolean) => (on ? '' : undefined);

  const sum = orders.reduce((total, order) => total + order.amount, 0);
  const count = (status: Order['status']) => orders.filter((order) => order.status === status).length;
  const need = hot.need ? uses(hot.need.items) : null;
  const ghost = (id: ModuleId) => (
    <div className="wcs-ghost" key={id}>
      {moduleName[id]} · 第 {moduleSince[id]} 天才有
    </div>
  );

  // 预订看板长出来之前，它的位置上讲这一阵来了什么：一句话、资料、对账 Agent、苏禾
  const came = scene.moment.id in arrivals ? (scene.moment.id as keyof typeof arrivals) : null;
  const arrival = came && (
    <section className="wcs-came" key={came} aria-label={scene.moment.name}>
      <div>
        {came === 'say' && <Avatar id="me" size={30} />}
        {came === 'mate' && <Avatar id="su" size={30} />}
        {came === 'agent' && <AgentMark size={30} />}
        {came === 'files' && (
          <span className="wcs-files">
            {shopFiles.map((name) => (
              <i key={name}>
                <Glyph name={name.endsWith('pdf') ? 'doc' : name.endsWith('csv') ? 'receipt' : 'table'} size={13} />
                {name}
              </i>
            ))}
          </span>
        )}
        <h5>{came === 'say' ? '「' + arrivals[came].title + '」' : arrivals[came].title}</h5>
      </div>
      <p>
        <AgentMark size={20} />
        {arrivals[came].line}
      </p>
      <small>预订看板 · 第 {moduleSince.board} 天才有</small>
    </section>
  );

  const ordersModule = (
    <section className="wcs-mod" aria-label="订单">
      <header>
        <Glyph name="receipt" size={15} />
        <b>订单</b>
        <small className="num">
          {live ? '今天' : '那天'} {orders.length} 单{orders.length ? ' · ' + yuan(sum) : ''}
        </small>
      </header>
      <ul className="wcs-orders">
        {orders.map((order) => {
          const lack = order.status === 'todo' && short[order.key];
          return (
            <li className="wcs-order" key={order.key} data-hot={mark(hot.orders.has(order.key))} data-done={mark(order.status === 'picked')}>
              <Row live={live} className="wcs-pick" pressed={focus?.kind === 'order' && focus.id === order.key} onClick={() => pick({ kind: 'order', id: order.key })}>
                <Bread id={order.items[0].id} size={40} />
                <span>
                  <b>
                    <i>{orderNo(order.no)}</i>
                    {order.who}
                    {order.note && (
                      <span className="wcs-tag" data-tone="plain">
                        {order.note}
                      </span>
                    )}
                  </b>
                  <small>
                    {itemsText(order.items)} · {order.at} 取
                  </small>
                </span>
              </Row>
              <div className="wcs-order-end">
                <b className="num">{yuan(order.amount)}</b>
                {!live || order.status === 'picked' ? (
                  <span className="wcs-tag" data-tone="plain">
                    <Glyph name="check" size={11} />
                    已取
                  </span>
                ) : lack ? (
                  <span className="wcs-tag" data-tone="bad">
                    {stateWord(order, short)}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="wcs-btn"
                    data-ghost={order.status === 'ready' ? '' : undefined}
                    onClick={() => dispatch({ type: 'advance', key: order.key, actor: 'me' })}
                  >
                    {order.status === 'todo' ? '做好了' : '确认取货'}
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {!orders.length && <li className="wcs-unpaid">店休，这天不接单。</li>}
      </ul>
    </section>
  );

  const boardModule = (
    <section className="wcs-mod" aria-label="预订看板">
      <header>
        <Glyph name="grid" size={15} />
        <b>预订看板</b>
        <span className="wcs-tag">在创作台做的</span>
        <small>按取货时间排，缺料的标出来</small>
        {onOpenBoard && (
          <button type="button" className="wcs-btn" data-ghost="" onClick={onOpenBoard}>
            打开
          </button>
        )}
      </header>
      <div className="wcs-slots">
        {boardSlots.map((slot) => {
          const cards = orders.filter((order) => isPreorder(order) && slotOf(order.at) === slot.id);
          return (
            <div className="wcs-slot" key={slot.id}>
              <h5>
                {slot.name}
                <span className="num">{cards.length} 单</span>
              </h5>
              {cards.map((order) => (
                <Row
                  key={order.key}
                  live={live}
                  className="wcs-chip"
                  pressed={focus?.kind === 'order' && focus.id === order.key}
                  onClick={() => pick({ kind: 'order', id: order.key })}
                  data-st={order.status}
                  data-short={mark(order.status === 'todo' && Boolean(short[order.key]))}
                  data-hot={mark(hot.orders.has(order.key))}
                >
                  <Bread id={order.items[0].id} size={30} />
                  <span>
                    <b>{order.who}</b>
                    <small className="num">
                      {order.at} · {order.status === 'todo' && short[order.key] ? '缺料' : stateWord(order, short)}
                    </small>
                  </span>
                </Row>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );

  const fix = (row: ReconRow) =>
    live && row.state === 'diff' && row.order ? (
      <div className="wcs-fix">
        <span>
          {orderNo(row.order.no)} 记了 {yuan(row.order.amount)}，实收少 {yuan(-row.diff)}
        </span>
        <button type="button" className="wcs-btn" onClick={() => dispatch({ type: 'resolve', id: row.receipt.id, how: 'group' })}>
          按团购价改单
        </button>
        <button type="button" className="wcs-btn" data-ghost="" onClick={() => dispatch({ type: 'resolve', id: row.receipt.id, how: 'owe' })}>
          记为待补
        </button>
      </div>
    ) : live && row.state === 'orphan' ? (
      <div className="wcs-fix">
        <span>这笔钱找不到对应的订单</span>
        <button type="button" className="wcs-btn" onClick={() => dispatch({ type: 'resolve', id: row.receipt.id, how: 'record' })}>
          补记一单
        </button>
      </div>
    ) : null;
  const reconModule = (
    <section className="wcs-mod" aria-label="对账">
      <header>
        <Glyph name="scale" size={15} />
        <b>对账</b>
        <AgentMark size={17} />
        <span>对账 Agent</span>
        <small className="num">
          对上 {recon.ok}
          {live && (
            <>
              {' · '}
              <i data-tone={recon.diff ? 'bad' : undefined}>差额 {recon.diff}</i>
              {recon.owed ? ' · 待补 ' + recon.owed : ''}
              {' · '}
              <i data-tone={recon.orphan ? 'bad' : undefined}>无单 {recon.orphan}</i>
              {' · 未收 ' + recon.unpaid.length}
            </>
          )}
        </small>
      </header>
      <ul className="wcs-recs">
        {recon.rows.map((row) => (
          <li key={row.receipt.id}>
            <Row
              live={live}
              className="wcs-rec"
              pressed={focus?.kind === 'receipt' && focus.id === row.receipt.id}
              onClick={() => pick({ kind: 'receipt', id: row.receipt.id })}
              data-state={row.state}
              data-hot={mark(hot.receipts.has(row.receipt.id))}
            >
              <span className="wcs-tag" data-tone={channelTone[row.receipt.channel]}>
                {channelName[row.receipt.channel]}
              </span>
              <time className="num">{row.receipt.at}</time>
              <span>{row.receipt.payer ?? '没留名字'}</span>
              <b className="num">{yuan(row.receipt.amount)}</b>
              <em className="num">
                {row.state === 'ok' && row.order && (
                  <>
                    <Glyph name="check" size={12} />
                    {orderNo(row.order.no)}
                  </>
                )}
                {row.state === 'diff' && '差 ' + yuan(-row.diff)}
                {row.state === 'owed' && '待补 ' + yuan(-row.diff)}
                {row.state === 'orphan' && '无单'}
              </em>
            </Row>
            {fix(row)}
          </li>
        ))}
        {!recon.rows.length && <li className="wcs-unpaid">店休，没有收款。</li>}
      </ul>
      {live && recon.unpaid.length > 0 && (
        <p className="wcs-unpaid num">
          未收 {recon.unpaid.length} 笔：{recon.unpaid.map((order) => order.who + ' ' + yuan(order.amount)).join('、')}，到店付
        </p>
      )}
    </section>
  );

  const decided = stockIds.filter((id) => state.restock[id]);
  const stockModule = (
    <section className="wcs-mod" aria-label="库存">
      <header>
        <Glyph name="boxes" size={15} />
        <b>库存</b>
        <small>做好一单，照配方扣一次</small>
      </header>
      <ul className="wcs-stock">
        {stockIds.map((id) => {
          const item = stockItems[id];
          const low = stock[id] < item.low;
          const order = live ? state.restock[id] : undefined;
          const coming = order?.agreed && !item.today ? order.qty : 0;
          const vars: Vars = {
            '--v': Math.min(1, stock[id] / item.full),
            '--low': item.low / item.full,
            '--more': Math.min(1 - Math.min(1, stock[id] / item.full), coming / item.full),
          };
          return (
            <li key={id} data-hot={mark(hot.stock.has(id))}>
              <Row
                live={live}
                className="wcs-stock-row"
                pressed={focus?.kind === 'stock' && focus.id === id}
                onClick={() => pick({ kind: 'stock', id })}
                data-low={mark(low)}
              >
                <span>{item.name}</span>
                <span className="wcs-level" data-low={mark(low)} style={vars}>
                  <i />
                  {coming > 0 && <u />}
                </span>
                <b className="num">{amountText(id, stock[id])}</b>
                <em className="num">
                  {need && need[id] > 0
                    ? (hot.need?.status === 'todo' ? '要用 ' : '用了 ') + amountText(id, need[id])
                    : coming
                      ? '在路上'
                      : ''}
                </em>
              </Row>
            </li>
          );
        })}
      </ul>
      <div className="wcs-batches" aria-label="现在的原料还能做几炉">
        {breadIds.map((id) => {
          const left = batchesLeft(stock, id);
          return (
            <span key={id} data-none={mark(left === 0)} title={breads[id].name}>
              <Bread id={id} size={34} />
              <b className="num">{left} 炉</b>
            </span>
          );
        })}
      </div>
      {live && restockAsks(state).length > 0 ? (
        <Ask state={state} dispatch={dispatch} short={short} />
      ) : (
        live &&
        decided.length > 0 && (
          <ul className="wcs-decided">
            {decided.map((id) => {
              const done = state.restock[id]!;
              return (
                <li key={id}>
                  <Glyph name={done.agreed ? 'check' : 'x'} size={12} />
                  {done.agreed
                    ? stockItems[id].name + ' ' + amountText(id, done.qty) + '，' + (stockItems[id].today ? '已经送到' : stockItems[id].arrives)
                    : stockItems[id].name + '这次先不补'}
                </li>
              );
            })}
          </ul>
        )
      )}
    </section>
  );

  const crmModule = (
    <section className="wcs-mod" aria-label="客户">
      <header>
        <Glyph name="users" size={15} />
        <b>客户</b>
        <Avatar id="su" size={17} />
        <span>苏禾记的</span>
        <small>常客 {scene.customers.length} 位</small>
      </header>
      <ul className="wcs-crm">
        {scene.customers.map((id) => {
          const c = customers[id];
          const learned = live && state.learned.some((line) => line.startsWith(c.name));
          return (
            <li key={id} data-hot={mark(hot.customers.has(id))}>
              <Row live={live} className="wcs-person" pressed={focus?.kind === 'customer' && focus.id === id} onClick={() => pick({ kind: 'customer', id })}>
                <i>{c.name[0]}</i>
                <b>{c.name}</b>
                <span>{learned ? '可颂按 ¥14.5 结，' + c.habit : c.habit}</span>
                <em className="num">本月 {visitsInMonth(id, day)} 次</em>
              </Row>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="wcs wcs-desk">
      <div className="wcs-top">
        <h4>
          <WheatMark size={19} />
          {shopName}
        </h4>
        <time>
          {info.label} {info.week}
        </time>
        <p className="num">
          {live ? (
            <>
              预订和团购 <b>{orders.length}</b> 单，<b>{yuan(sum)}</b>　做好 {count('ready')} · 已取 {count('picked')}
            </>
          ) : (
            <>回看：那天桌上有 {scene.modules.length} 样工具、{scene.files.length} 份资料</>
          )}
        </p>
      </div>

      <div className="wcs-grid">
        {ordersModule}
        <div className="wcs-col" data-col="mid">
          {has('board') ? boardModule : arrival}
          {has('recon') ? reconModule : ghost('recon')}
        </div>
        <div className="wcs-col" data-col="side">
          {has('stock') ? stockModule : ghost('stock')}
          {has('crm') ? crmModule : ghost('crm')}
        </div>
      </div>

      <div className="wcs-time">
        <button
          type="button"
          className="wcs-play"
          aria-label={playing ? '暂停' : '从第 1 天放一遍'}
          title={playing ? '暂停' : '从第 1 天放一遍'}
          onClick={() => {
            if (!playing && stop >= STOP_MAX) move(0);
            setPlaying(!playing);
          }}
        >
          <Glyph name={playing ? 'pause' : 'play'} size={14} />
        </button>
        <div className="wcs-when">
          <b className="num">
            第 {day} 天
            {!live && (
              <button
                type="button"
                className="wcs-btn"
                data-ghost=""
                onClick={() => {
                  setPlaying(false);
                  move(STOP_MAX);
                }}
              >
                回到今天
              </button>
            )}
          </b>
          <span>{scene.moment.line}</span>
        </div>
        <div className="wcs-track" style={{ '--p': stop / STOP_MAX } as Vars}>
          {moments.map((moment, i) => (
            <button
              type="button"
              className="wcs-stop"
              key={moment.id}
              style={{ '--at': i / (moments.length - 1) } as Vars}
              data-on={mark(moment.day <= day)}
              data-now={mark(scene.moment.id === moment.id)}
              aria-label={'第 ' + moment.day + ' 天：' + moment.name}
              onClick={() => {
                setPlaying(false);
                move(i * 100);
              }}
            >
              <span>
                <Tokens id={moment.id} />
              </span>
              <u>{moment.name}</u>
            </button>
          ))}
          <input
            type="range"
            min={0}
            max={STOP_MAX}
            value={Math.round(stop)}
            aria-label="时间：从第 1 天到第 90 天"
            aria-valuetext={'第 ' + day + ' 天'}
            onPointerDown={() => setPlaying(false)}
            onChange={(event) => {
              setPlaying(false);
              move(Number(event.target.value));
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   这一幕，和开屏主舞台上的那一页
   --------------------------------------------------------------------------- */
const cueOf: Record<ShopTab, string> = { desk: 'gather', builder: 'studio', board: 'use', report: 'report' };

export function ShopAct() {
  const [state, dispatch] = useShop();
  const [tab, setTab] = useState<ShopTab>('desk');
  const [focus, setFocus] = useState<Focus>(null);
  /** 这一幕的几拍点下去要自己演一遍的那一页；round 每次加一，让那一页从头来过 */
  const [auto, setAuto] = useState<{ tab: ShopTab | null; round: number }>({ tab: null, round: 0 });
  const go = (next: ShopTab) => {
    setAuto((old) => ({ ...old, tab: null }));
    setTab(next);
  };

  // 手机上各页高矮差得多：换页后窗口顶边要是滚出去了，带回眼前
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!matchMedia('(max-width: 860px)').matches) return;
    const win = document.querySelector('#wc-shop .m-ws-win');
    if (win && win.getBoundingClientRect().top < 0) win.scrollIntoView({ block: 'start' });
  }, [tab]);

  const onCue = (id: string) => {
    const next = (Object.keys(cueOf) as ShopTab[]).find((key) => cueOf[key] === id) ?? 'desk';
    if (next === 'desk') setFocus(null);
    setAuto((old) => ({ tab: next === 'desk' || next === 'builder' ? next : null, round: old.round + 1 }));
    setTab(next);
  };
  const onSource = (source: ReportSource) => {
    setFocus(source);
    go('desk');
  };

  return (
    <CaseAct meta={shopMeta} cue={cueOf[tab]} onCue={onCue}>
      <Workbench world={shopWorld} tabs={shopTabs} active={tab} onTab={(id) => go(id as ShopTab)} label={shopMeta.windowLabel} prompt={shopPrompts[tab]}>
        {tab === 'desk' && (
          <Desk
            key={auto.round}
            state={state}
            dispatch={dispatch}
            focus={focus}
            onFocus={setFocus}
            play={auto.tab === 'desk'}
            onOpenBoard={() => go('board')}
          />
        )}
        {tab === 'builder' && <Builder key={auto.round} state={state} grow={auto.tab === 'builder'} onInstall={() => go('board')} />}
        {tab === 'board' && <Board state={state} dispatch={dispatch} />}
        {tab === 'report' && <Report onSource={onSource} />}
      </Workbench>
    </CaseAct>
  );
}

/** 开屏主舞台上的一页：第 90 天的经营台，照样能点 */
export function ShopHero() {
  const [state, dispatch] = useShop();
  const [focus, setFocus] = useState<Focus>(null);
  return <Desk state={state} dispatch={dispatch} focus={focus} onFocus={setFocus} />;
}
