'use client';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import {
  along,
  alongGroups,
  alongUi,
  flowOf,
  flows,
  type AlongItem,
  type Flow,
} from '../../../content/site/along';
import { Phrases, type Vars } from '../../_site/ui';
import { gather, gatherColumns, NARROW, scatter, WIDE } from './desk-plan';
import { Glyph } from './glyphs';

// 第四屏「做出过什么」：54 件真实的尝试是 54 张卡片，摊在桌上。
// 点哪张，哪张从桌上拿起来、翻个面、放大到眼前，桌上留一块浅浅的印子；再点别的、按左右键，这张落回原处，那张拿起来；
// 点桌面、按 Esc 合上。鼠标可以把卡片在桌上推来推去。按去处筛选时，选中的几张收拢成几排，其余的压暗。
// 手机上桌面比屏幕宽，横着划。带 ?flow=tool 这样的地址进来，先收拢那一处的。
// 没有 JS：每张是普通的 <details>，点开就在原地展开。减少动态：不飞不翻，直接出现。

type Card = { item: AlongItem; flow: Flow; name: string; original?: string };

const hasCjk = (text: string) => /[一-鿿]/.test(text);
const cards: Card[] = alongGroups
  .flatMap((group) => group.items)
  .map((item) => ({
    item,
    flow: flowOf(item),
    name: item.en ?? item.name,
    original: [item.name, item.alias].find(
      (text) => text !== undefined && hasCjk(text) && text !== item.en,
    ),
  }));
const names = cards.map(({ item }) => item.name);
const wide = scatter(names, WIDE);
const narrow = scatter(names, NARROW);
const used = flows.filter((flow) => cards.some((card) => card.flow === flow));
const countOf = (flow: Flow) =>
  cards.filter((card) => card.flow === flow).length;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 卡片背面写的字：桌上的 <details> 和拿到眼前的那张共用 */
function Story({ card }: { card: Card }) {
  const { item, flow } = card;
  return (
    <>
      <p className="dk-plain">{item.plain}</p>
      <dl className="dk-facts">
        <div>
          <dt>{alongUi.ask}</dt>
          <dd>{item.ask}</dd>
        </div>
        {item.now.length ? (
          <div>
            <dt>{alongUi.now}</dt>
            {item.now.map((text) => (
              <dd key={text}>{text}</dd>
            ))}
          </div>
        ) : null}
      </dl>
      <p className="dk-where">
        <span className="dk-flow" data-flow={flow}>
          {alongUi.flow[flow]}
        </span>
        {item.where.includes('app') ? <span>{alongUi.app}</span> : null}
        {item.href ? (
          <a href={item.href} target="_blank" rel="noreferrer">
            {alongUi.repo}
            <ArrowUpRight size={13} aria-hidden="true" />
            <span className="sr-only">：{card.name}</span>
          </a>
        ) : null}
      </p>
    </>
  );
}

function Face({ card }: { card: Card }) {
  return (
    <>
      <Glyph name={card.item.name} />
      <span className="dk-name" lang="en">
        {card.name}
      </span>
      {card.item.aside ? (
        <span className="dk-here">{card.item.aside}</span>
      ) : null}
    </>
  );
}

export function Desk() {
  const root = useRef<HTMLElement>(null);
  const field = useRef<HTMLUListElement>(null);
  const reader = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [flow, setFlow] = useState<Flow | null>(null);
  const flight = useRef<Animation | null>(null);
  const slide = useRef({
    index: -1,
    id: 0,
    x: 0,
    y: 0,
    fromX: 0,
    fromY: 0,
    moved: false,
    tilt: 0,
    last: 0,
    top: 60,
  });

  const chosen = useMemo(
    () =>
      cards
        .map((card, index) => ({ card, index }))
        .filter(({ card }) => !flow || card.flow === flow)
        .map(({ index }) => index),
    [flow],
  );
  const tidy = useMemo(() => {
    if (!flow) return null;
    const count = chosen.length;
    return {
      wide: gather(count, gatherColumns(count, false)),
      narrow: gather(count, gatherColumns(count, true)),
      big: count <= 12,
      narrowColumns: Math.min(count, gatherColumns(count, true)),
    };
  }, [flow, chosen]);

  const slot = (index: number) =>
    field.current?.querySelector<HTMLElement>(`[data-card="${index}"]`);

  /** 从桌上那张卡的位置，到眼前这张纸的位置 */
  const path = useCallback((sheet: HTMLElement, card: HTMLElement) => {
    const to = sheet.getBoundingClientRect();
    // 量卡片摆正时的框：中心不变，宽高用布局尺寸
    const box = card.getBoundingClientRect();
    // 收拢时卡片放大过，乘回去
    const grow = Number.parseFloat(
      getComputedStyle(card.closest('ul')!).getPropertyValue('--grow') || '1',
    );
    const scale = card.closest('[data-in]') ? grow : 1;
    const w = card.offsetWidth * scale;
    const h = card.offsetHeight * scale;
    return {
      dx: box.left + box.width / 2 - (to.left + to.width / 2),
      dy: box.top + box.height / 2 - (to.top + to.height / 2),
      sx: w / sheet.offsetWidth,
      sy: h / sheet.offsetHeight,
      r: Number.parseFloat(
        getComputedStyle(card.closest('li')!).getPropertyValue('--turn') || '0',
      ),
      w: card.offsetWidth,
      h: card.offsetHeight,
      scale,
    };
  }, []);

  const frames = useCallback(
    (from: ReturnType<typeof path>, lift: number): Keyframe[] => {
      const at = (
        dx: number,
        dy: number,
        sx: number,
        sy: number,
        turn: number,
        flip: number,
      ) =>
        `perspective(1700px) translate3d(${dx}px, ${dy}px, 0) rotateZ(${turn}deg) rotateY(${flip}deg) scale(${sx}, ${sy})`;
      const mid = (a: number, b: number, t: number) => a + (b - a) * t;
      return [
        {
          transform: at(from.dx, from.dy, from.sx, from.sy, from.r, -180),
          offset: 0,
          easing: 'cubic-bezier(.35,0,.6,1)',
        },
        {
          // 先从桌上抬起来一点
          transform: at(
            from.dx * 0.94,
            from.dy * 0.94 - lift * 0.5,
            from.sx * 1.12,
            from.sy * 1.12,
            from.r * 0.5,
            -172,
          ),
          offset: 0.18,
          easing: 'cubic-bezier(.4,0,.35,1)',
        },
        {
          transform: at(
            from.dx * 0.38,
            from.dy * 0.38 - lift,
            mid(from.sx, 1, 0.62),
            mid(from.sy, 1, 0.62),
            -2.4,
            -78,
          ),
          offset: 0.52,
          easing: 'cubic-bezier(.2,.6,.2,1)',
        },
        { transform: at(0, 0, 1, 1, 1.2, 0), offset: 1 },
      ];
    },
    [],
  );

  // 拿起来：读完新内容的尺寸再飞
  useLayoutEffect(() => {
    const sheet = reader.current;
    if (open === null || !sheet) return;
    const card = field.current?.querySelector<HTMLElement>(
      `[data-card="${open}"] .dk-front`,
    );
    if (!card) return;
    const from = path(sheet, card);
    sheet.style.setProperty('--cw', `${from.w}px`);
    sheet.style.setProperty('--ch', `${from.h}px`);
    sheet.style.setProperty('--fx', String(from.scale / from.sx));
    sheet.style.setProperty('--fy', String(from.scale / from.sy));
    flight.current?.cancel();
    if (!calm())
      flight.current = sheet.animate(frames(from, 46), { duration: 760 });
    sheet.focus({ preventScroll: true });
    // 矮屏上这张纸可能有一截在屏外：把页面带过去一点
    const { top, bottom } = sheet.getBoundingClientRect();
    const roof = 76;
    const floor = window.innerHeight - 12;
    const shift =
      bottom > floor
        ? Math.min(bottom - floor, top - roof)
        : top < roof
          ? top - roof
          : 0;
    if (Math.abs(shift) > 4)
      window.scrollBy({ top: shift, behavior: calm() ? 'instant' : 'smooth' });
  }, [open, path, frames]);

  /** 落回去：留一张影子飞回原处，不耽误下一张拿起来 */
  const putBack = useCallback(
    (index: number) => {
      const sheet = reader.current;
      const holder = field.current?.querySelector<HTMLElement>(
        `[data-card="${index}"]`,
      );
      const card = holder?.querySelector<HTMLElement>('.dk-front');
      if (!sheet || !card || !holder || calm()) return;
      const back = path(sheet, card);
      const ghost = sheet.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('id');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.dataset.ghost = '';
      sheet.parentElement?.insertBefore(ghost, sheet);
      holder.dataset.away = '';
      const home = ghost.animate(frames(back, 30), {
        duration: 560,
        direction: 'reverse',
        fill: 'forwards',
      });
      const done = () => {
        ghost.remove();
        delete holder.dataset.away;
      };
      home.onfinish = done;
      home.oncancel = done;
    },
    [path, frames],
  );

  const show = useCallback(
    (index: number) => {
      if (open === index) return;
      if (open !== null) putBack(open);
      setOpen(index);
    },
    [open, putBack],
  );
  const close = useCallback(
    (focus = true) => {
      if (open === null) return;
      putBack(open);
      setOpen(null);
      if (focus)
        field.current
          ?.querySelector<HTMLElement>(`[data-card="${open}"] summary`)
          ?.focus({ preventScroll: true });
    },
    [open, putBack],
  );
  const turn = (step: number) => {
    if (open === null) return;
    const at = chosen.indexOf(open);
    const next = chosen[(at + step + chosen.length) % chosen.length];
    // 手机上把要拿的那张先划进来
    const pan = field.current?.parentElement;
    const holder = slot(next);
    if (pan && holder && pan.scrollWidth > pan.clientWidth + 4)
      pan.scrollTo({
        left: holder.offsetLeft - pan.clientWidth / 2 + holder.offsetWidth / 2,
        behavior: 'instant',
      });
    show(next);
  };

  // Esc、左右键：只在有一张拿起来的时候
  const latest = useRef({ close, turn });
  useEffect(() => {
    latest.current = { close, turn };
  });
  useEffect(() => {
    if (open === null) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') latest.current.close();
      else if (event.key === 'ArrowRight') latest.current.turn(1);
      else if (event.key === 'ArrowLeft') latest.current.turn(-1);
      else return;
      event.preventDefault();
    };
    // 点在桌面别处，合上
    const onPoint = (event: globalThis.MouseEvent) => {
      const target = event.target as Element;
      if (target.closest('.dk-sheet, .dk-card, .dk-filter')) return;
      latest.current.close(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onPoint);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onPoint);
    };
  }, [open]);

  // 地址里带 ?flow= 的，先收拢那一处
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get('flow');
    if (!asked || !(used as string[]).includes(asked)) return;
    const frame = requestAnimationFrame(() => setFlow(asked as Flow));
    return () => cancelAnimationFrame(frame);
  }, []);

  const choose = (next: Flow | null) => {
    if (open !== null) close(false);
    setFlow(next);
    // 推开过的卡片回到各自的位置
    field.current
      ?.querySelectorAll<HTMLElement>('[data-card]')
      .forEach((li) => {
        li.style.removeProperty('--dx');
        li.style.removeProperty('--dy');
      });
    field.current?.parentElement?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  // ---- 鼠标把卡片在桌上推来推去 ----
  const holderOf = (event: PointerEvent | MouseEvent) =>
    (event.target as Element).closest<HTMLElement>('[data-card]');
  const down = (event: PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || event.button) return;
    const li = holderOf(event);
    if (!li) return;
    const style = getComputedStyle(li);
    Object.assign(slide.current, {
      index: Number(li.dataset.card),
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      fromX: Number.parseFloat(style.getPropertyValue('--dx')) || 0,
      fromY: Number.parseFloat(style.getPropertyValue('--dy')) || 0,
      moved: false,
      tilt: 0,
      last: event.clientX,
    });
  };
  const move = (event: PointerEvent<HTMLUListElement>) => {
    const state = slide.current;
    if (state.index < 0) return;
    const li = slot(state.index);
    if (!li) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      state.moved = true;
      event.currentTarget.setPointerCapture(state.id);
      state.top += 1;
      li.style.zIndex = String(state.top);
      li.dataset.held = '';
    }
    // 推得快，纸歪得多一点
    state.tilt = state.tilt * 0.8 + (event.clientX - state.last) * 0.24;
    state.last = event.clientX;
    li.style.setProperty('--dx', `${state.fromX + dx}px`);
    li.style.setProperty('--dy', `${state.fromY + dy}px`);
    li.style.setProperty(
      '--swing',
      `${Math.max(-9, Math.min(9, state.tilt)).toFixed(1)}deg`,
    );
  };
  const up = () => {
    const state = slide.current;
    const li = state.index < 0 ? null : slot(state.index);
    if (li) {
      delete li.dataset.held;
      li.style.setProperty('--swing', '0deg');
    }
    state.index = -1;
  };
  const press = (event: MouseEvent<HTMLUListElement>) => {
    const li = holderOf(event);
    if (!li || !(event.target as Element).closest('summary')) return;
    // 有 JS 时 <details> 不在原地展开，改成拿起来
    event.preventDefault();
    if (slide.current.moved) {
      slide.current.moved = false;
      return;
    }
    show(Number(li.dataset.card));
  };
  /** 方向键在桌上挑卡：找那个方向上最近的一张 */
  const walk = (event: KeyboardEvent<HTMLUListElement>) => {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const go = steps[event.key];
    const here = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (!go || !here || open !== null) return;
    const from = here.getBoundingClientRect();
    let best: HTMLElement | null = null;
    let least = Infinity;
    for (const index of chosen) {
      const li = slot(index);
      if (!li || li === here) continue;
      const to = li.getBoundingClientRect();
      const dx = to.left - from.left;
      const dy = to.top - from.top;
      const ahead = dx * go[0] + dy * go[1];
      const aside = Math.abs(dx * go[1]) + Math.abs(dy * go[0]);
      if (ahead < from.width * 0.4) continue;
      const cost = ahead + aside * 2.4;
      if (cost < least) {
        least = cost;
        best = li;
      }
    }
    if (!best) return;
    event.preventDefault();
    best.querySelector<HTMLElement>('summary')?.focus();
  };

  // 手机上在这张纸上左右划，换一张
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const touch = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch')
      swipe.current = { x: event.clientX, y: event.clientY };
  };
  const lift = (event: PointerEvent<HTMLElement>) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    if (
      Math.abs(dx) > 48 &&
      Math.abs(dx) > 2 * Math.abs(event.clientY - from.y)
    )
      turn(dx < 0 ? 1 : -1);
  };

  const reading = open === null ? null : cards[open];

  return (
    <section
      className="dk-along"
      id="along"
      aria-labelledby="along-title"
      ref={root}
      data-open={open === null ? undefined : ''}
    >
      <div className="dk-copy">
        <h2 className="dk-title" id="along-title">
          {along.title.split(/(?<=，|许多)/).map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
        <p className="dk-lead">
          <Phrases text={along.lead} />
        </p>
        <fieldset className="dk-filter">
          <legend className="sr-only">{alongUi.filterLabel}</legend>
          {used.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={flow === key}
              onClick={() => choose(flow === key ? null : key)}
            >
              {alongUi.flow[key]}
              <span className="num">{countOf(key)}</span>
            </button>
          ))}
        </fieldset>
        <p className="sr-only" aria-live="polite">
          {flow ? alongUi.showing(chosen.length) : ''}
        </p>
      </div>

      <div className="dk-table">
        <div className="dk-pan">
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 事件都来自里面的 summary，这里只是代收 */}
          <ul
            className="dk-cards"
            ref={field}
            aria-label={alongUi.cards(cards.length)}
            data-tidy={flow ? '' : undefined}
            data-big={tidy?.big || undefined}
            style={{ '--cols': tidy?.narrowColumns ?? NARROW } as Vars}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onClick={press}
            onKeyDown={walk}
            onDragStart={(event) => event.preventDefault()}
          >
            {cards.map((card, index) => {
              const order = tidy ? chosen.indexOf(index) : -1;
              const a = wide[index];
              const b = narrow[index];
              return (
                <li
                  key={card.item.name}
                  data-card={index}
                  data-flow={card.flow}
                  data-off={(tidy && order < 0) || undefined}
                  data-lifted={open === index || undefined}
                  style={
                    {
                      '--x': a.x.toFixed(4),
                      '--y': a.y.toFixed(4),
                      '--mx': b.x.toFixed(4),
                      '--my': b.y.toFixed(4),
                      '--turn': `${order >= 0 ? 0 : a.r.toFixed(1)}deg`,
                      '--z': order >= 0 ? 60 + order : a.z,
                      ...(tidy && order >= 0
                        ? {
                            '--gx': tidy.wide[order].x,
                            '--gy': tidy.wide[order].y,
                            '--ngx': tidy.narrow[order].x,
                            '--ngy': tidy.narrow[order].y,
                            '--late': `${Math.min(order * 14, 320)}ms`,
                          }
                        : null),
                    } as Vars
                  }
                  data-in={order >= 0 || undefined}
                >
                  <details className="dk-card">
                    <summary
                      className="dk-front"
                      aria-haspopup="dialog"
                      tabIndex={tidy && order < 0 ? -1 : undefined}
                    >
                      <Face card={card} />
                    </summary>
                    <div className="dk-under">
                      <Story card={card} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </div>

        {reading ? (
          <div className="dk-stand">
            <dialog
              open
              className="dk-sheet"
              aria-labelledby="dk-reading"
              tabIndex={-1}
              ref={reader}
              onPointerDown={touch}
              onPointerUp={lift}
            >
              {/* 正面：和桌上那张一模一样，飞的时候先看到它 */}
              <div className="dk-obverse" aria-hidden="true">
                <div className="dk-front" data-flow={reading.flow}>
                  <Face card={reading} />
                </div>
              </div>
              <div className="dk-reverse" key={open}>
                <Glyph name={reading.item.name} />
                <h3 className="dk-reading" id="dk-reading">
                  <span lang="en">{reading.name}</span>
                  {reading.original ? <small>{reading.original}</small> : null}
                </h3>
                <Story card={reading} />
                <button
                  type="button"
                  className="dk-x"
                  aria-label={alongUi.close}
                  onClick={() => close()}
                >
                  <X size={18} strokeWidth={1.5} aria-hidden="true" />
                </button>
                <div className="dk-turn">
                  <button
                    type="button"
                    aria-label={alongUi.prev}
                    onClick={() => turn(-1)}
                  >
                    <ChevronLeft
                      size={18}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={alongUi.next}
                    onClick={() => turn(1)}
                  >
                    <ChevronRight
                      size={18}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </dialog>
          </div>
        ) : null}
      </div>
    </section>
  );
}
