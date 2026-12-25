'use client';

import { ExternalLink, Eye, Lock, MousePointer2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { still } from '../../_site/matrix/spring';
import { clamp } from './coast';
import { Plate, Stage, useScene, Win } from './kit';
import { live, warm } from './motion';

const CODE = '6382';
const LONG = 30 * 60;

/** 四位数两边一样，这边点头，那边才看得见。能看，动不了。 */
export function Visit() {
  const root = useScene(host);
  return (
    <div className="co-visit" ref={root} data-visit="ask">
      <Stage mark="示意">
        <Plate name="shop-dusk" alt="傍晚的木工作坊，门口堆着木料" />
        <Win title="柜门改图" className="co-host" note={<em>你的 Mac</em>}>
          <Drawing>
            <button type="button" className="co-circle" aria-label="圈出要改的地方，可以拖动">
              <i />
              <span>这两扇换玻璃</span>
            </button>
          </Drawing>
          <p className="co-watching" data-when="on">
            <Eye aria-hidden="true" />
            访客正在看
            <time data-left aria-hidden="true">
              30:00
            </time>
            <button type="button" data-do="end">
              结束访问
            </button>
          </p>
        </Win>
        <Win title="一次性访客链接" className="co-visitor" note={<Pop />}>
          <Mirror />
        </Win>
        <section className="co-asking" aria-label="访客请求">
          <div data-when="ask">
            <strong>访客请求连接</strong>
            <p>
              <Eye aria-hidden="true" />
              <span>
                仅观看你的屏幕
                <small>30 分钟</small>
              </span>
            </p>
            <p className="co-code">
              核对码 <b data-code>{CODE}</b>
            </p>
            <div>
              <button type="button" data-do="no">
                拒绝
              </button>
              <button type="button" data-do="yes">
                允许观看
              </button>
            </div>
          </div>
          <div data-when="over">
            <strong data-over>本次访问已结束</strong>
            <p>
              <span>这条链接已经失效，再来要发新的。</span>
            </p>
            <div>
              <button type="button" data-do="new">
                创建链接
              </button>
            </div>
          </div>
        </section>
      </Stage>
    </div>
  );
}

function Pop() {
  return (
    <button type="button" className="co-pop" data-pop aria-label="另开一个窗口，自己当一回访客">
      <ExternalLink aria-hidden="true" />
    </button>
  );
}

/** 访客那边看见的，和你这边是同一张图。 */
function Mirror() {
  return (
    <div className="co-mirror" data-guest>
      <div className="co-fogged" aria-hidden="true">
        <Drawing />
      </div>
      <div className="co-clear">
        <Drawing>
          <span className="co-circle" data-echo>
            <i />
            <span>这两扇换玻璃</span>
          </span>
        </Drawing>
        <span className="co-only">
          <Eye aria-hidden="true" />
          仅观看
        </span>
        <output className="co-tapped" />
        <MousePointer2 className="co-guest-hand" aria-hidden="true" />
      </div>
      <p className="co-wait">
        <Lock aria-hidden="true" />
        <b data-code>{CODE}</b>
        <span data-wait>等对方点头</span>
      </p>
    </div>
  );
}

function Drawing({ children }: { children?: ReactNode }) {
  return (
    <div className="co-drawing">
      <svg viewBox="0 0 560 430" aria-hidden="true">
        <g fill="none" stroke="#4c5257" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M112 46h336v318H112zM112 62h336M280 62v302M112 364v20h22v-20M426 364v20h22v-20" />
          <path d="M128 80h136v268H128zM296 80h136v268H296z" />
          <path d="M150 102h92v224h-92zM318 102h92v224h-92z" />
          <path d="M252 206v26M308 206v26" strokeWidth="3" />
        </g>
        <g fill="none" stroke="#b3532c" strokeWidth="1.1">
          <path d="M112 24v14M448 24v14M112 31h336M86 46h14M86 364h14M93 46v318" />
        </g>
        <g fill="#8a4a2b" fontSize="13">
          <text x="262" y="24">
            840
          </text>
          <text x="58" y="210">
            800
          </text>
        </g>
      </svg>
      {children}
    </div>
  );
}

function host(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const mine = act.need('.co-host .co-drawing');
  const circle = act.need<HTMLButtonElement>('.co-host .co-circle');
  const guests = [act.need('[data-guest]')];
  const left = act.need('[data-left]');
  const over = act.need('[data-over]');
  const go = Object.fromEntries(
    ['yes', 'no', 'end', 'new'].map((name) => [name, act.need<HTMLButtonElement>(`[data-do=${name}]`)]),
  );
  let k = 1;
  let state: 'ask' | 'on' | 'over' = 'ask';
  let code = CODE;
  let time = LONG;
  let clear = 0;
  let mark = { x: 0.5, y: 0.5 };
  let popup: Window | null = null;

  const every = (q: string, fn: (el: HTMLElement) => void) =>
    guests.forEach((g) => g.querySelectorAll<HTMLElement>(q).forEach(fn));
  function show() {
    root.dataset.visit = state;
    for (const g of guests) {
      g.dataset.visit = state;
      g.style.setProperty('--clear', clear.toFixed(3));
    }
    every('[data-wait]', (el) => (el.textContent = state === 'over' ? over.textContent : '等对方点头'));
    every('[data-code]', (el) => (el.textContent = code));
    act.all('[data-code]').forEach((el) => (el.textContent = code));
    place();
  }
  function place() {
    const at = `translate(-50%, -50%)`;
    circle.style.cssText = `left:${mark.x * 100}%;top:${mark.y * 100}%;transform:${at}`;
    every('[data-echo]', (el) => (el.style.cssText = circle.style.cssText));
  }
  const wipe = act.follow(() => clear, (v) => {
    clear = v;
    for (const g of guests) g.style.setProperty('--clear', v.toFixed(3));
  }, { stiffness: 34, damping: 11, rest: 0.002 });
  function tell() {
    left.textContent = `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`;
  }
  function turn(next: typeof state, why = '本次访问已结束') {
    state = next;
    over.textContent = why;
    wipe.to(next === 'on' ? 1 : 0);
    if (next === 'on') {
      time = LONG;
      tell();
    }
    show();
  }
  act.click(go.yes, () => turn('on'));
  act.click(go.no, () => turn('over', '对方没有同意'));
  act.click(go.end, () => turn('over'));
  act.click(go.new, () => {
    code = String(1000 + Math.floor(Math.random() * 9000));
    turn('ask');
  });
  const ticking = setInterval(() => {
    if (state !== 'on') return;
    time--;
    tell();
    if (time <= 0) turn('over');
  }, 1000);
  act.end(() => clearInterval(ticking));

  // 这边拖着圈走，那边当场看见。
  const room = () => [mine.clientWidth, mine.clientHeight];
  const put = (x: number, y: number) => {
    mark = { x: clamp(x, 0.14, 0.86), y: clamp(y, 0.2, 0.86) };
    place();
  };
  act.drag(circle, {
    start: () => ({ ...mark }),
    move(dx, dy, from) {
      const [w, h] = room();
      put(from.x + dx / k / w, from.y + dy / k / h);
    },
  });
  circle.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    put(mark.x + d[0] * 0.04, mark.y + d[1] * 0.05);
  }, { signal: act.signal });

  /** 访客怎么点都没用，只留下一圈水纹。 */
  function watch(guest: HTMLElement) {
    const pane = guest.querySelector<HTMLElement>('.co-clear');
    const hand = guest.querySelector<HTMLElement>('.co-guest-hand');
    const told = guest.querySelector<HTMLElement>('.co-tapped');
    if (!pane || !hand || !told) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const spot = (e: PointerEvent) => {
      const box = pane.getBoundingClientRect();
      return [((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100];
    };
    pane.addEventListener('pointermove', (e) => {
      const [x, y] = spot(e);
      hand.style.left = `${x}%`;
      hand.style.top = `${y}%`;
      hand.dataset.on = '';
    }, { signal: act.signal });
    pane.addEventListener('pointerleave', () => delete hand.dataset.on, { signal: act.signal });
    pane.addEventListener('pointerdown', (e) => {
      if (state !== 'on') return;
      const [x, y] = spot(e);
      told.textContent = '只能看，点了没有反应';
      told.style.left = `${clamp(x, 22, 78)}%`;
      told.style.top = `${clamp(y, 12, 86)}%`;
      told.dataset.on = '';
      if (!still())
        told.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], 160);
      clearTimeout(timer);
      timer = act.later(() => delete told.dataset.on, 1400);
    }, { signal: act.signal });
  }
  watch(guests[0]);

  // 真的另开一个窗口当访客。两个窗口在同一台电脑里，直接写过去，不经过服务器。
  act.click(act.need('[data-pop]'), () => {
    if (popup && !popup.closed) return popup.focus();
    popup = window.open('', 'molis-link-guest', 'popup,width=640,height=560');
    if (!popup) return;
    const { document: page } = popup;
    page.title = '一次性访客链接 · 示意';
    page.documentElement.lang = 'zh-CN';
    page.documentElement.className = document.documentElement.className;
    page.head.replaceChildren(
      ...Array.from(document.querySelectorAll('link[rel=stylesheet], style'), (el) => {
        const copy = page.importNode(el, true) as HTMLElement;
        const { href } = el as HTMLLinkElement;
        if (href) copy.setAttribute('href', href);
        return copy;
      }),
    );
    page.body.className = `${document.body.className} co-popup`;
    const copy = page.importNode(guests[0], true);
    page.body.replaceChildren(copy);
    guests.splice(1, 1, copy);
    popup.addEventListener('pagehide', () => guests.splice(1, 1));
    watch(copy);
    show();
  });
  act.end(() => popup?.close());

  act.stage(stage, (scale) => {
    k = scale;
  });
  mark = { x: 0.5, y: 0.5 };
  show();
  tell();
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
