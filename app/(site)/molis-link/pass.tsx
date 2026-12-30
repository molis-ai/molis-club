'use client';

import { FileText, Folder, X } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { clamp, mix } from './coast';
import { at, Phone, Plate, Stage, useScene, Win } from './kit';
import { live, warm } from './motion';

/** 两张纸，各从一头出发。大小是示例。 */
const sheets = [
  { id: 'chair', name: '扶手高一点.pdf', size: 1.2, from: 'phone' },
  { id: 'plan', name: '场地平面图.pdf', size: 2.1, from: 'mac' },
] as const;
type Side = 'phone' | 'mac';

/** 进视口自动演示：手机传 Mac 半空暂停再续传，再由 Mac 传回手机。 */
export function Pass() {
  const root = useScene(demo);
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
          <div
            key={s.id}
            className="co-paper-sheet"
            data-sheet={s.id}
            data-at={s.from}
            aria-hidden="true"
          >
            {s.id === 'chair' ? (
              <img
                src={at('chair')}
                alt=""
                width={400}
                height={500}
                loading="lazy"
                draggable={false}
              />
            ) : (
              <Plan />
            )}
            <span>{s.name}</span>
          </div>
        ))}
        {sheets.map((s) => (
          <output
            key={s.id}
            className="co-going"
            data-going={s.id}
            hidden={s.id !== 'chair'}
            aria-hidden="true"
          >
            <span>
              <b data-verb>{s.from === 'phone' ? '上传' : '下载'}</b> · {s.name}
            </span>
            <i>
              <i
                data-bar
                style={s.id === 'chair' ? { transform: 'scaleX(0.55)' } : undefined}
              />
            </i>
            <small data-count>
              {s.id === 'chair' ? '55% · 0.7 / 1.2 MB · 8.4 MB/s' : ''}
            </small>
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
      <g
        fill="none"
        stroke="#4c5257"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <path d="M26 44C60 30 120 28 172 46C182 92 178 150 168 206C120 222 70 220 30 204C18 150 18 96 26 44Z" />
        <path d="M70 64h62M66 58v12M136 58v12" />
        <path
          d="M56 104q44 14 90 0M52 124q48 16 98 0M50 144q50 18 102 0M50 164q50 18 102 0"
          strokeDasharray="7 6"
        />
        <circle cx="152" cy="78" r="9" />
      </g>
      <path
        d="M101 200V178M94 185l7-8 7 8"
        fill="none"
        stroke="#b3532c"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function demo(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const scene = act.need('.co-scene');
  let k = 1;
  type Spot = { x: number; y: number; w: number };
  const pads = act.all('[data-pad]');
  const tabs = act.all('[data-tab]');
  const spot = (side: Side, n: number): Spot => {
    const pad = pads.find(
      (p) => p.dataset.pad === side && p.dataset.n === String(n),
    );
    const a = pad?.getBoundingClientRect() ?? new DOMRect();
    const b = scene.getBoundingClientRect();
    return {
      x: (a.left + a.width / 2 - b.left) / k,
      y: (a.top + a.height / 2 - b.top) / k,
      w: a.width / k,
    };
  };

  const els = sheets.map((sheet) => {
    const el = act.need(`[data-sheet=${sheet.id}]`);
    const card = act.need(`[data-going=${sheet.id}]`);
    return {
      sheet,
      el,
      card,
      verb: act.need('[data-verb]', card),
      bar: act.need('[data-bar]', card),
      count: act.need('[data-count]', card),
    };
  });

  /** 画一张纸：p=0 在出发点，p=1 在落点；held 表示半空暂停态 */
  function placePaper(
    n: number,
    from: Side,
    to: Side,
    p: number,
    { busy = false, held = false }: { busy?: boolean; held?: boolean } = {},
  ) {
    const item = els[n];
    const a = spot(from, n);
    const b = spot(to, n);
    const far = Math.hypot(b.x - a.x, b.y - a.y);
    const lift = from === to ? 0 : Math.min(115, far * 0.19);
    const pos: Spot = {
      x: mix(a.x, b.x, p),
      y: mix(a.y, b.y, p) - Math.sin(Math.PI * p) * lift,
      w: mix(a.w, b.w, p),
    };
    const turn =
      from === to ? 0 : Math.sin(Math.PI * p) * (b.x < a.x ? -8.5 : 8.5);
    item.el.style.setProperty('--w', `${pos.w.toFixed(1)}px`);
    item.el.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px) translate(-50%, -50%) rotate(${turn.toFixed(2)}deg)`;
    item.el.dataset.at = p >= 1 ? to : from;
    item.el.toggleAttribute('data-busy', busy);
    item.el.toggleAttribute('data-held', held);
    if (busy) {
      tabs.forEach((tab) =>
        tab.toggleAttribute('data-on', tab.dataset.tab === from),
      );
    }
    item.card.hidden = !busy;
    if (!busy) return;
    item.verb.textContent = held
      ? '已暂停'
      : from === 'phone'
        ? '上传'
        : '下载';
    item.bar.style.transform = `scaleX(${p.toFixed(3)})`;
    item.count.textContent = `${Math.round(p * 100)}% · ${(p * item.sheet.size).toFixed(1)} / ${item.sheet.size} MB${held ? '' : ' · 8.4 MB/s'}`;
    item.card.dataset.held = String(held);
    const room = stage.clientWidth / k;
    item.card.style.transform = `translate(${clamp(pos.x - 104, 12, room - 220).toFixed(1)}px, ${(pos.y + pos.w * 0.72 + 12).toFixed(1)}px)`;
  }

  /** 减少动态或初始静止帧：手机→Mac 的纸停在半空 55% 处，一眼看懂直传。 */
  function freeze() {
    els.forEach((item) => {
      delete item.el.dataset.fresh;
      delete item.el.dataset.fade;
    });
    placePaper(0, 'phone', 'mac', 0.55, { busy: true, held: false });
    placePaper(1, 'mac', 'mac', 0, { busy: false, held: false });
  }

  function resetRest() {
    els.forEach((item) => delete item.el.dataset.fresh);
    placePaper(0, 'phone', 'phone', 0);
    placePaper(1, 'mac', 'mac', 0);
    tabs.forEach((tab) =>
      tab.toggleAttribute('data-on', tab.dataset.tab === 'phone'),
    );
  }

  let running = false;
  let gen = 0;
  let raf = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stopAll = () => {
    gen++;
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(timer);
    timer = undefined;
  };
  const wait = (id: number, ms: number, fn: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (id === gen && running) fn();
    }, ms);
  };
  const tween = (
    id: number,
    fromP: number,
    toP: number,
    ms: number,
    draw: (p: number) => void,
    done: () => void,
  ) => {
    const start = performance.now();
    const step = (now: number) => {
      if (id !== gen || !running) return;
      const u = clamp((now - start) / ms, 0, 1);
      const e = 1 - (1 - u) ** 1.75;
      draw(mix(fromP, toP, e));
      if (u < 1) raf = requestAnimationFrame(step);
      else {
        raf = 0;
        done();
      }
    };
    raf = requestAnimationFrame(step);
  };

  function runLoop() {
    stopAll();
    const id = gen;
    els.forEach((item) => delete item.el.dataset.fade);
    resetRest();
    // 1. 手机 → Mac，飞到 52% 半空停顿，再续传落入 Mac
    wait(id, 700, () => {
      tween(
        id,
        0,
        0.52,
        920,
        (p) => placePaper(0, 'phone', 'mac', p, { busy: true }),
        () => {
          placePaper(0, 'phone', 'mac', 0.52, { busy: true, held: true });
          wait(id, 1150, () => {
            tween(
              id,
              0.52,
              1,
              860,
              (p) => placePaper(0, 'phone', 'mac', p, { busy: true }),
              () => {
                placePaper(0, 'phone', 'mac', 1, { busy: false });
                els[0].el.dataset.fresh = '';
                wait(id, 900, () => delete els[0].el.dataset.fresh);
                // 2. Mac → 手机，反向直传落袋
                wait(id, 1550, () => {
                  tween(
                    id,
                    0,
                    1,
                    1350,
                    (p) => placePaper(1, 'mac', 'phone', p, { busy: true }),
                    () => {
                      placePaper(1, 'mac', 'phone', 1, { busy: false });
                      els[1].el.dataset.fresh = '';
                      wait(id, 2100, () => {
                        els.forEach((item) => (item.el.dataset.fade = ''));
                        wait(id, 380, () => {
                          resetRest();
                          els.forEach((item) => delete item.el.dataset.fade);
                          wait(id, 650, runLoop);
                        });
                      });
                    },
                  );
                });
              },
            );
          });
        },
      );
    });
  }

  act.watch((active) => {
    running = active;
    if (active) runLoop();
    else stopAll();
  }, 0.3);
  act.end(stopAll);

  act.stage(stage, (scale) => {
    k = scale;
    if (still() || !running) freeze();
  });
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  if (still()) freeze();
  return () => act.dispose();
}
