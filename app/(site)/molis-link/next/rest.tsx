'use client';

import { ActHead } from '../../../_site/matrix/title';
import { Act } from '../act';
import { Handset } from '../handset';
import { clamp, type Live } from '../motion';

type State = 'talk' | 'work' | 'call' | 'ask' | 'kept' | 'done';
const verbs: Record<State, string> = {
  talk: '放下',
  work: '拿起来',
  call: '拿起来看一眼',
  ask: '先放着',
  kept: '放下',
  done: '拿起来',
};
const kept = {
  new: '报价草稿按新材料改好，等你确认再发。',
  old: '只算这一单。下一笔，线还在原来的地方。',
};

function setup(act: Live, root: HTMLElement) {
  const put = act.need<HTMLButtonElement>('.nx-put');
  const body = act.need('.nx-body');
  let d = 0;
  let state: State = 'talk';
  let turn = 0;
  let answered = false;
  let glow = 0;
  const set = (x: number) => {
    d = x;
    root.style.setProperty('--d', clamp(x, -0.04, 1.03).toFixed(4));
    root.style.setProperty('--sharp', clamp(x, 0, 1).toFixed(4));
  };
  const move = act.follow(() => d, set, { stiffness: 62, damping: 11.5 });
  const say = (next: State) => {
    state = next;
    root.dataset.state = next;
    put.textContent = verbs[next];
    act.need('.nx-ask').inert = next !== 'ask';
  };
  const wait = (fn: () => void, ms: number) => {
    const mine = ++turn;
    act.later(() => mine === turn && fn(), ms);
  };
  function down(v?: number) {
    turn++;
    move.to(1, v);
    if (state === 'ask') say('call');
    else if (answered) say('done');
    else {
      say('work');
      wait(() => say('call'), 3600);
    }
  }
  function lift(v?: number) {
    turn++;
    move.to(0, v);
    if (state === 'call') say('ask');
    else {
      answered = false;
      say('talk');
    }
  }
  act.click(put, () => (d > 0.5 ? lift() : down()));
  act.drag(body, {
    start: () => {
      move.stop();
      return d;
    },
    move: (_, dy, from) => set(clamp(from + dy / 340, 0, 1)),
    end: (moved, _, vy) => {
      if (!moved) {
        move.to(d > 0.5 ? 1 : 0);
        return;
      }
      const v = (vy * 1000) / 340;
      if (d + vy * 0.35 > 0.5) down(v);
      else lift(v);
    },
  });
  for (const b of act.all<HTMLButtonElement>('[data-a]'))
    act.click(b, () => {
      answered = true;
      act.need('.nx-kept').textContent = kept[b.dataset.a as 'new' | 'old'];
      say('kept');
      wait(() => down(), 2100);
    });
  // 越了线，手机边缘亮起来，像有人轻轻敲桌子。
  act.frame((now) => {
    const on = state === 'call' && d > 0.6;
    glow += (Number(on) - glow) * 0.05;
    root.style.setProperty(
      '--glow',
      glow < 0.01
        ? '0px'
        : ((0.6 + 0.4 * Math.sin(now / 520)) * 26 * glow).toFixed(1) + 'px',
    );
  });
  say('talk');
  set(0);
  act.once(() => down(), 2600);
}

/** 场景 09。手机扣在桌上，眼前的事才清楚；要你决定的那一件，它会来叫你。 */
export function Rest() {
  return (
    <Act className="nx nx-rest" setup={setup}>
      <img
        className="nx-room"
        src="/site/link/shop-2400.webp"
        alt=""
        width={2400}
        height={1500}
        loading="lazy"
        decoding="async"
      />
      <div className="nx-slab" />
      <div className="nx-body">
        <div className="nx-flip">
          <Handset className="nx-face">
            <div className="nx-sent">
              <small>已送到工作室 Mac</small>
              <svg viewBox="0 0 220 250" aria-hidden="true">
                <path data-sheet d="M0 0h220v250H0z" />
                <path d="M28 40h164v170H28zM110 40v170M46 60h46v130H46zM128 60h46v130h-46zM101 118v18M119 118v18" />
                <path
                  data-pen
                  d="M38 50c20-10 44-8 60 2 10 50 8 100-2 146-20 8-42 8-58-2-8-50-8-98 0-146zM122 50c20-10 44-8 60 2 10 50 8 100-2 146-20 8-42 8-58-2-8-50-8-98 0-146z"
                />
                <text x="110" y="234">
                  两扇木门，换成玻璃
                </text>
              </svg>
              <p>按说好的分工接着做。</p>
            </div>
            <div className="nx-ask">
              <small>工作室 Mac</small>
              <p>
                沿用原报价，这个项目的毛利会低于工作室的要求。两种都算好了。
              </p>
              <button type="button" data-a="new">
                按新材料调整报价
              </button>
              <button type="button" data-a="old">
                保留原价，算一次例外
              </button>
            </div>
            <output className="nx-kept">{kept.old}</output>
          </Handset>
          <div className="nx-back" aria-hidden="true">
            <i />
          </div>
        </div>
      </div>
      <button className="nx-put" type="button">
        放下
      </button>
      <ActHead
        title="随时能回来，才放心放下。"
        rest="没越线的事接着往前走，越了线才来问你。"
      />
      <span className="mx-sample">概念</span>
    </Act>
  );
}
