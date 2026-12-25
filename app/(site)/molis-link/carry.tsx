'use client';

import { FileText, FolderClosed, Image as Photo, Pause } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { ActHead } from '../../_site/matrix/title';
import { Act } from './act';
import { chair, chairPen } from './day';
import { Handset } from './handset';
import { clamp, type Live } from './motion';
import { Clock } from './phone-ui';

const line = '幕布六点前到，沙袋我带。';
/** 飞过去要这么多秒，够人伸手去接。 */
const FLIGHT = 3;
type Side = 0 | 1;

function setup(act: Live, root: HTMLElement) {
  const stage = act.need('.lk-carry-stage');
  const slots = [act.need('[data-slot="0"]'), act.need('[data-slot="1"]')];
  let ends = [
    { x: 0, y: 0, w: 0 },
    { x: 0, y: 0, w: 0 },
  ];
  const files = act.all('.lk-file').map((el, n) => {
    const home = Number(el.dataset.home) as Side;
    const file = {
      el,
      n,
      k: home as number,
      to: home,
      fly: false,
      hold: false,
      ox: 0,
      oy: 0,
      lean: 0,
    };
    return file;
  });
  type File = (typeof files)[number];
  const home = { stiffness: 90, damping: 14, rest: 0.1 };
  const back = files.map((f) => ({
    x: act.follow(
      () => f.ox,
      (x) => {
        f.ox = x;
        draw(f);
      },
      home,
    ),
    y: act.follow(
      () => f.oy,
      (y) => {
        f.oy = y;
        draw(f);
      },
      home,
    ),
  }));

  function measure() {
    const box = stage.getBoundingClientRect();
    ends = slots.map((slot) => {
      const r = slot.getBoundingClientRect();
      return {
        x: r.left - box.left + r.width / 2,
        y: r.top - box.top + r.height / 2,
        w: r.width,
      };
    });
    files.forEach(draw);
  }
  function draw(f: File) {
    const [a, b] = ends;
    const e = f.k * f.k * (3 - 2 * f.k);
    const up = Math.sin(Math.PI * f.k) * stage.clientHeight * 0.24;
    // 两份文件在各自的架子上错开放，飞起来再归到一条线上。
    const side = (at: number) => (f.n ? 1 : -1) * ends[at].w * 0.25;
    const x = a.x + (b.x - a.x) * e + side(0) * (1 - e) + side(1) * e + f.ox;
    const y = a.y + (b.y - a.y) * e - up + f.oy;
    const air = Math.sin(Math.PI * clamp(f.k, 0, 1));
    const s = 1 + 0.42 * air + (f.hold ? 0.06 : 0);
    f.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${(air * (f.n ? -9 : 9) + f.lean).toFixed(2)}deg) scale(${s.toFixed(3)})`;
    f.el.style.setProperty('--k', Math.abs(f.k - (1 - f.to)).toFixed(4));
    f.el.dataset.air = String(f.fly);
    f.el.dataset.hold = String(f.fly && f.hold);
  }
  const names = ['改过的图纸', '放映单'];
  function label(f: File) {
    const to = f.to ? '传到 Mac' : '取回手机';
    f.el.setAttribute(
      'aria-label',
      f.fly
        ? `${f.hold ? '继续' : '暂停'}：${names[f.n]}`
        : `把${names[f.n]}${f.k > 0.5 ? '取回手机' : '传到 Mac'}`,
    );
    root.dataset['f' + f.n] = f.fly ? 'air' : String(f.k);
    act.need('[data-say]').textContent = f.fly
      ? `${names[f.n]}，正在${to}${f.hold ? '，已暂停' : ''}`
      : `${names[f.n]}，${f.k > 0.5 ? '在 Mac 上' : '在手机上'}`;
  }
  function send(f: File) {
    f.to = f.k > 0.5 ? 0 : 1;
    f.fly = true;
    f.hold = false;
    if (still()) land(f);
    label(f);
    draw(f);
  }
  function land(f: File) {
    f.k = f.to;
    f.fly = false;
    f.hold = false;
    label(f);
    draw(f);
  }
  files.forEach((f, i) => {
    label(f);
    let dragged = false;
    act.drag(f.el, {
      start: () => {
        back[i].x.stop();
        back[i].y.stop();
        if (f.fly) f.hold = true;
        label(f);
        return [f.ox, f.oy];
      },
      move: (dx, dy, [ox, oy], vx) => {
        dragged = true;
        f.ox = ox + dx;
        f.oy = oy + dy;
        f.lean = clamp(vx * 7, -12, 12);
        draw(f);
      },
      end: (moved, vx, vy) => {
        f.lean = 0;
        // 按住就是暂停，松手接着飞。
        if (f.fly) f.hold = false;
        else if (moved) {
          const way = f.k > 0.5 ? -1 : 1;
          if (f.ox * way > 70 || vx * way > 0.5 || vy < -0.7) send(f);
        }
        back[i].x.to(0, vx * 260);
        back[i].y.to(0, vy * 260);
        label(f);
        act.later(() => (dragged = false), 0);
      },
    });
    // 键盘：在架子上按一下就传，飞着按一下就停。
    act.click(f.el, () => {
      if (dragged) return;
      if (!f.fly) send(f);
    });
    f.el.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== ' ' || !f.fly) return;
        e.preventDefault();
        f.hold = !f.hold;
        label(f);
        draw(f);
      },
      { signal: act.signal },
    );
  });
  act.size(stage, measure);
  act.frame((_, dt) => {
    for (const f of files) {
      if (!f.fly || f.hold) continue;
      f.k = clamp(f.k + ((f.to ? 1 : -1) * dt) / FLIGHT, 0, 1);
      if (f.k === f.to) land(f);
      else draw(f);
    }
  });

  // 草稿：字一个一个过去，停在回车之前。
  const draft = act.need<HTMLTextAreaElement>('textarea');
  const fill = act.need<HTMLButtonElement>('.lk-fill');
  const input = act.need('.lk-chat-input span');
  const enter = act.need<HTMLButtonElement>('.lk-enter');
  const note = act.need('.lk-draft-note');
  const chat = act.need('.lk-chat');
  let target = 'chat';
  let busy = false;
  const focus = (where: string) => {
    target = where;
    root.dataset.focus = where;
    if (where === 'chat') note.textContent = '';
  };
  act.click(act.need('.lk-finder-bar'), () => focus('finder'));
  act.click(act.need('.lk-chat-bar'), () => focus('chat'));
  const ready = () => {
    enter.disabled = !input.textContent;
    root.dataset.ready = String(!!input.textContent);
  };
  act.click(fill, () => {
    const words = Array.from(draft.value.trim());
    if (busy || !words.length) return;
    if (target !== 'chat') {
      note.textContent = 'Mac 的输入位置变了，草稿留在手机上。';
      return;
    }
    note.textContent = '';
    input.textContent = '';
    if (still()) {
      input.textContent = words.join('');
      ready();
      return;
    }
    busy = true;
    const box = stage.getBoundingClientRect();
    const a = draft.getBoundingClientRect();
    words.forEach((word, i) => {
      act.later(() => {
        const b = input.getBoundingClientRect();
        const el = document.createElement('i');
        el.className = 'lk-glyph';
        el.textContent = word;
        stage.appendChild(el);
        const x0 = a.left - box.left + 14 + Math.min(i * 13, a.width - 30);
        const y0 = a.top - box.top + 20;
        const x1 = b.right - box.left;
        const y1 = b.top - box.top + b.height / 2;
        const flight = el.animate(
          [
            { transform: `translate(${x0}px, ${y0}px)`, opacity: 0.2 },
            {
              transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 70}px) scale(1.25)`,
              opacity: 1,
              offset: 0.5,
            },
            { transform: `translate(${x1}px, ${y1 - 12}px)`, opacity: 0.6 },
          ],
          { duration: 560, easing: 'cubic-bezier(.4,.1,.3,1)' },
        );
        flight.onfinish = () => {
          el.remove();
          input.textContent += word;
          if (i === words.length - 1) busy = false;
          ready();
        };
      }, i * 46);
    });
  });
  act.click(enter, () => {
    if (busy || !input.textContent) return;
    const p = document.createElement('p');
    p.textContent = input.textContent;
    act.need('.lk-chat-log', chat).appendChild(p);
    input.textContent = '';
    draft.value = '';
    ready();
  });
  focus('chat');
  ready();

  act.once(() => {
    send(files[0]);
    // 飞到一半替人按住一下，看得见它停在半空。
    act.later(() => {
      if (act.touched() || !files[0].fly) return;
      files[0].hold = true;
      draw(files[0]);
      act.later(() => {
        files[0].hold = false;
        draw(files[0]);
      }, 900);
    }, 1350);
    act.later(() => act.touched() || fill.click(), 4600);
  }, 1100);
}

function Card({ n, home }: { n: number; home: Side }) {
  return (
    <button
      type="button"
      className="lk-file"
      data-home={home}
      data-kind={n}
      aria-label={n ? '把放映单取回手机' : '把改过的图纸传到 Mac'}
    >
      {n ? (
        <span className="lk-bill">
          <b>海边放映会</b>
          周六 19:00
          <br />
          西岸灯塔
        </span>
      ) : (
        <svg viewBox="0 0 200 250" aria-hidden="true">
          <path d={chair} />
          <path d={chairPen} data-pen />
          <text x="22" y="22">
            扶手再低一点
          </text>
        </svg>
      )}
      <svg className="lk-ring" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="34" />
        <circle cx="40" cy="40" r="34" pathLength={1} />
      </svg>
      <Pause className="lk-hold" aria-hidden="true" />
    </button>
  );
}

/** 文件抛过去就到，半空按住就停。话送到输入框为止，回车留给人按。 */
export function Carry() {
  return (
    <Act className="lk-carry" setup={setup}>
      <img
        className="lk-carry-desk"
        src="/site/enterprise-desk-1672.webp"
        alt=""
        width={1672}
        height={941}
        loading="lazy"
        decoding="async"
      />
      <div className="lk-carry-stage">
        <div className="lk-far-mac">
          <img
            src="/site/wall-noon-1800.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
          <div className="lk-finder">
            <button type="button" className="lk-finder-bar">
              <i />
              <i />
              <i />
              <span>下载</span>
            </button>
            <div className="lk-finder-body">
              <FolderClosed aria-hidden="true" />
              <div data-slot="1" />
            </div>
          </div>
          <div className="lk-chat">
            <button type="button" className="lk-chat-bar">
              <i />
              <i />
              <i />
              <span>群聊</span>
            </button>
            <div className="lk-chat-log">
              <p data-them>灯塔那边风大，幕布几点到？</p>
            </div>
            <div className="lk-chat-input">
              <div>
                <span>{line}</span>
                <i />
              </div>
              <button type="button" className="lk-enter" aria-label="回车发送">
                ⏎
              </button>
            </div>
          </div>
        </div>
        <Handset className="lk-carry-phone">
          <Clock at="16:30" near={false} />
          <div className="lk-album">
            <span>
              <Photo aria-hidden="true" />
              手机
            </span>
            <div data-slot="0" />
          </div>
          <div className="lk-draft">
            <span>
              <FileText aria-hidden="true" />
              草稿
            </span>
            <textarea
              aria-label="草稿"
              defaultValue={line}
              maxLength={40}
              rows={2}
            />
            <button type="button" className="lk-fill">
              填入 Mac
            </button>
            <output className="lk-draft-note" />
          </div>
        </Handset>
        <Card n={0} home={0} />
        <Card n={1} home={1} />
      </div>
      <div className="m-wrap">
        <ActHead
          title="内容，也能接着走。"
          rest="抛过去就到，半空按住就停。话送到输入框，回车留给你。"
        />
      </div>
      <output className="sr-only" data-say />
      <span className="mx-sample">示意</span>
    </Act>
  );
}
