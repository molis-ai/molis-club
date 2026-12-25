'use client';

import { FileText, Folder, X } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { clamp, mix } from './coast';
import { at, Phone, Plate, Stage, useScene, Win } from './kit';
import { live } from './motion';

/** 两张纸，各从一头出发。大小是示例。 */
const sheets = [
  { id: 'chair', name: '扶手高一点.pdf', size: 1.2, from: 'phone' },
  { id: 'plan', name: '场地平面图.pdf', size: 2.1, from: 'mac' },
] as const;
type Side = 'phone' | 'mac';

/** 文件扔过去就到。飞到哪儿，就是传到了百分之几；半空按住，就停在那儿。 */
export function Pass() {
  const root = useScene(toss);
  return (
    <div className="co-pass" ref={root}>
      <Stage mark="示意">
        <Plate name="town-day" alt="上午的镇子，红屋顶和钟楼" />
        <Win title="夏日放映" className="co-finder" note={<em>工作室 Mac</em>}>
          <div className="co-icons" aria-hidden="true">
            <span>
              <FileText />
              放映单.pdf
            </span>
            <span>
              <Folder />
              分镜
            </span>
          </div>
          <span className="co-dockpad" data-pad="mac" data-n="0" />
          <span className="co-dockpad" data-pad="mac" data-n="1" />
        </Win>
        <Phone>
          <div className="co-ui">
            <div className="co-clock" aria-hidden="true">
              <span>11:20</span>
              <i />
              <span>Wi-Fi</span>
            </div>
            <div className="co-files">
              <header>
                <span>
                  <small>这台 Mac</small>
                  <strong>文件</strong>
                </span>
                <X aria-hidden="true" />
              </header>
              <div className="co-tabs" aria-hidden="true">
                <span data-tab="mac">Mac 文件</span>
                <span data-tab="phone" data-on>
                  上传到 Mac
                </span>
                <span>传输记录</span>
              </div>
              <span className="co-dockpad" data-pad="phone" data-n="0" />
              <span className="co-dockpad" data-pad="phone" data-n="1" />
              <div className="co-choose" aria-hidden="true">
                <span>
                  优先添加到电脑输入框
                  <i />
                </span>
                <span>选择文件</span>
                <span>相册照片</span>
              </div>
            </div>
          </div>
        </Phone>
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            className="co-paper-sheet"
            data-sheet={s.id}
            data-at={s.from}
            aria-label={`${s.name}，${s.from === 'phone' ? '在手机里，传到 Mac' : '在 Mac 里，传到手机'}`}
          >
            {s.id === 'chair' ? <img src={at('chair')} alt="" width={400} height={500} loading="lazy" draggable={false} /> : <Plan />}
            <span>{s.name}</span>
          </button>
        ))}
        {sheets.map((s) => (
          <output key={s.id} className="co-going" data-going={s.id} hidden>
            <span>
              <b data-verb>上传</b> · {s.name}
            </span>
            <i>
              <i data-bar />
            </i>
            <small data-count />
          </output>
        ))}
      </Stage>
    </div>
  );
}

function Plan() {
  return (
    <svg viewBox="0 0 200 250" aria-hidden="true">
      <path fill="#fbfaf5" d="M0 0h200v250H0z" />
      <g fill="none" stroke="#4c5257" strokeWidth="1.6" strokeLinecap="round">
        <path d="M26 44C60 30 120 28 172 46C182 92 178 150 168 206C120 222 70 220 30 204C18 150 18 96 26 44Z" />
        <path d="M70 64h62M66 58v12M136 58v12" />
        <path d="M56 104q44 14 90 0M52 124q48 16 98 0M50 144q50 18 102 0M50 164q50 18 102 0" strokeDasharray="7 6" />
        <circle cx="152" cy="78" r="9" />
      </g>
      <path d="M101 200V178M94 185l7-8 7 8" fill="none" stroke="#b3532c" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function toss(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const scene = act.need('.co-scene');
  let k = 1;
  type Spot = { x: number; y: number; w: number };
  const pads = act.all('[data-pad]');
  const tabs = act.all('[data-tab]');
  const spot = (side: Side, n: number): Spot => {
    const pad = pads.find((p) => p.dataset.pad === side && p.dataset.n === String(n));
    const a = pad?.getBoundingClientRect() ?? new DOMRect();
    const b = scene.getBoundingClientRect();
    return { x: (a.left + a.width / 2 - b.left) / k, y: (a.top + a.height / 2 - b.top) / k, w: a.width / k };
  };

  const papers = sheets.map((sheet, n) => {
    const el = act.need<HTMLButtonElement>(`[data-sheet=${sheet.id}]`);
    const card = act.need(`[data-going=${sheet.id}]`);
    const verb = act.need('[data-verb]', card);
    const bar = act.need('[data-bar]', card);
    const count = act.need('[data-count]', card);
    let side: Side = sheet.from;
    let to: Side = side;
    let pos: Spot = { x: 0, y: 0, w: 100 };
    let fly: { a: Spot; t: number; lift: number; ms: number } | null = null;
    let held = false;
    let last = 0;
    let id = 0;

    /** 离出发的地方走了几成 */
    function gone() {
      const a = spot(side, n);
      const b = spot(side === 'phone' ? 'mac' : 'phone', n);
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      return clamp(((pos.x - a.x) * dx + (pos.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    }
    function draw(turn = 0) {
      el.style.setProperty('--w', `${pos.w.toFixed(1)}px`);
      el.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px) translate(-50%, -50%) rotate(${turn.toFixed(2)}deg)`;
      const p = gone();
      const busy = held || fly !== null;
      el.toggleAttribute('data-busy', busy);
      if (busy) tabs.forEach((tab) => tab.toggleAttribute('data-on', tab.dataset.tab === side));
      card.hidden = !busy;
      if (!busy) return;
      verb.textContent = held ? '已暂停' : side === 'phone' ? '上传' : '下载';
      bar.style.transform = `scaleX(${p.toFixed(3)})`;
      count.textContent = `${Math.round(p * 100)}% · ${(p * sheet.size).toFixed(1)} / ${sheet.size} MB${held ? '' : ' · 8.4 MB/s'}`;
      card.dataset.held = String(held);
      const room = stage.clientWidth / k;
      card.style.transform = `translate(${clamp(pos.x - 104, 12, room - 220).toFixed(1)}px, ${(pos.y + pos.w * 0.72 + 12).toFixed(1)}px)`;
    }
    function rest() {
      fly = null;
      held = false;
      pos = spot(side, n);
      el.dataset.at = side;
      el.setAttribute('aria-label', `${sheet.name}，${side === 'phone' ? '在手机里，传到 Mac' : '在 Mac 里，传到手机'}`);
      draw();
    }
    function step(now: number) {
      id = 0;
      if (!fly) return;
      const dt = last ? Math.min(48, now - last) : 16;
      last = now;
      fly.t = Math.min(1, fly.t + dt / fly.ms);
      const b = spot(to, n);
      const e = 1 - (1 - fly.t) ** 1.7;
      const { a, lift } = fly;
      pos = {
        x: mix(a.x, b.x, e),
        y: mix(a.y, b.y, e) - Math.sin(Math.PI * e) * lift,
        w: mix(a.w, b.w, e),
      };
      draw(Math.sin(Math.PI * e) * (b.x < a.x ? -9 : 9));
      if (fly.t < 1) return void (id = requestAnimationFrame(step));
      side = to;
      el.dataset.fresh = '';
      act.later(() => delete el.dataset.fresh, 900);
      rest();
    }
    function send(where: Side, push = 0) {
      to = where;
      held = false;
      if (still()) {
        side = where;
        return rest();
      }
      const b = spot(to, n);
      const far = Math.hypot(b.x - pos.x, b.y - pos.y);
      fly = {
        a: { ...pos },
        t: 0,
        lift: Math.min(130, far * 0.2),
        ms: clamp(420 + far * 1.55 - Math.abs(push) * 160, 380, 1900),
      };
      last = 0;
      if (!id) id = requestAnimationFrame(step);
    }
    act.drag(el, {
      start: () => {
        cancelAnimationFrame(id);
        id = 0;
        const air = fly !== null;
        fly = null;
        held = air;
        el.dataset.held = '';
        if (air) draw();
        return { ...pos, air };
      },
      move(dx, dy, from) {
        held = true;
        pos = { x: from.x + dx / k, y: from.y + dy / k, w: mix(pos.w, 112, 0.2) };
        draw(clamp(dx / 40, -5, 5));
      },
      end(moved, vx, vy) {
        delete el.dataset.held;
        const other: Side = side === 'phone' ? 'mac' : 'phone';
        // 半空按了一下就松手：接着往原来的方向传。
        if (!moved) return send(held ? to : other);
        const [a, b] = [spot(side, n), spot(other, n)];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const push = (vx * (b.x - a.x) + vy * (b.y - a.y)) / len;
        send(push > 0.25 || (push > -0.25 && gone() > 0.4) ? other : side, push);
      },
    });
    // 键盘：直接送到另一头。飞着的时候再按，就停住或接着走。
    const press = (e: MouseEvent) => {
      if (e.detail) return;
      if (fly) {
        cancelAnimationFrame(id);
        id = 0;
        fly = null;
        held = true;
        draw();
      } else if (held) send(to);
      else send(side === 'phone' ? 'mac' : 'phone');
    };
    el.addEventListener('click', press, { signal: act.signal });
    return { rest, send, busy: () => held || fly !== null, draw };
  });

  act.stage(stage, (scale) => {
    k = scale;
    papers.forEach((p) => p.busy() || p.rest());
  });
  root.dataset.on = '';
  act.once(() => papers[0].send('mac'), 900);
  return () => act.dispose();
}
