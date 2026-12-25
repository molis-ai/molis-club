'use client';

import { still } from '../../_site/matrix/spring';
import { Phrases } from '../../_site/ui';
import { clamp, smooth } from './coast';
import { at, Phone, Plate, Say, Stage, useScene } from './kit';
import { live, warm } from './motion';

type State = 'talk' | 'work' | 'call' | 'ask' | 'kept' | 'done';
const verbs: Record<State, string> = {
  talk: '把手机扣下',
  work: '拿起来',
  call: '拿起来看一眼',
  ask: '先放着',
  kept: '放下',
  done: '拿起来',
};
const answers = {
  new: '按新材料改好，等你确认再发。',
  old: '只算这一单。下一笔，线还在原来的地方。',
};
/** 夜走到几成 */
const dark: Record<State, number> = { talk: 0, work: 0.62, call: 0.62, ask: 0.62, kept: 0.7, done: 1 };

/** 手机扣在桌上，事情接着往前。越了线，它的边才亮一下。 */
export function Rest() {
  const root = useScene(settle);
  return (
    <div className="co-rest" ref={root} data-state="talk">
      <Say
        title="把手机扣下，Mac 上的 Work 接着干。"
        rest="越了你定的线，它才亮一下，只问那一件。"
      />
      <Stage mark="概念">
        <Plate name="rest-dusk" alt="海边的木桌，旁边是一把正在做的椅子，远处灯塔亮着" />
        <Plate name="rest-night" />
        <span className="co-screening" aria-hidden="true">
          <img src={at('film')} alt="" loading="lazy" draggable={false} />
        </span>
        <span className="co-cast" aria-hidden="true" />
        <span className="co-spill" aria-hidden="true" />
        <div className="co-lay">
          <div className="co-flip">
            <Phone>
              <div className="co-today" data-face="talk">
                <time>18:52</time>
                <small>周六，西岸灯塔</small>
                <strong>Work 手上三件事</strong>
                <p>
                  柜门改玻璃，重新核价<span>进行中</span>
                </p>
                <p>
                  《夏日放映》导出<span>62%</span>
                </p>
                <p>
                  放映单二十份<span>已送印</span>
                </p>
              </div>
              <div className="co-today" data-face="ask" hidden>
                <small>工作室 Mac，Molis Work</small>
                <strong>要你定一件事</strong>
                <p>柜门换成玻璃以后，沿用原报价，这一单的毛利会低于工作室定的线。两种都算好了。</p>
                <button type="button" data-a="new">
                  按新材料调整报价
                </button>
                <button type="button" data-a="old">
                  保留原价，算一次例外
                </button>
              </div>
              <div className="co-today" data-face="kept" hidden>
                <small>工作室 Mac，Molis Work</small>
                <strong>记下了</strong>
                <p data-kept>{answers.old}</p>
              </div>
            </Phone>
            <span className="co-back" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="co-edge" aria-hidden="true" />
          </div>
        </div>
        <button type="button" className="co-pick" data-put>
          <i aria-hidden="true" />
          <span aria-live="polite">{verbs.talk}</span>
        </button>
      </Stage>
      <blockquote className="co-quote">
        <Phrases text="我们追求效率，归根结底，是想让人拥有不必事事追求效率的自由。" />
      </blockquote>
    </div>
  );
}

function settle(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const put = act.need<HTMLButtonElement>('[data-put]');
  const word = act.need('[data-put] > span');
  const lay = act.need('.co-lay');
  const keptNote = act.need('[data-kept]');
  let k = 1;
  let state: State = 'talk';
  let d = 0;
  let night = 0;
  let glow = 0;
  let turn = 0;

  const set = (x: number) => {
    d = x;
    root.style.setProperty('--d', clamp(x, -0.03, 1.02).toFixed(4));
    root.style.setProperty('--quiet', smooth(0.35, 1, x).toFixed(3));
  };
  const lean = act.follow(() => d, set, { stiffness: 58, damping: 12, rest: 0.0006 });
  const dusk = act.follow(() => night, (x) => {
    night = x;
    root.style.setProperty('--n', clamp(x, 0, 1).toFixed(3));
  }, { stiffness: 1.6, damping: 2.6, rest: 0.002 });
  const wait = (fn: () => void, ms: number) => {
    const mine = ++turn;
    act.later(() => mine === turn && fn(), ms);
  };
  function say(next: State) {
    state = next;
    root.dataset.state = next;
    word.textContent = verbs[next];
    dusk.to(dark[next]);
    act.all('[data-face]').forEach((el) => {
      const on = el.dataset.face === (next === 'ask' || next === 'call' ? 'ask' : next === 'kept' || next === 'done' ? 'kept' : 'talk');
      el.hidden = !on;
      el.inert = d > 0.5 && next !== 'ask';
    });
  }
  function down(v = 0) {
    turn++;
    lean.to(1, v);
    if (state === 'talk' || state === 'work') {
      say('work');
      wait(() => say('call'), still() ? 1200 : 4200);
    } else say(state === 'ask' ? 'call' : 'done');
  }
  function lift(v = 0) {
    turn++;
    lean.to(0, v);
    if (state === 'call') say('ask');
    else if (state === 'done') say('kept');
    else say('talk');
  }
  act.click(put, () => (d > 0.5 ? lift() : down()));
  act.drag(lay, {
    through: true,
    start: () => {
      lean.stop();
      return d;
    },
    move(_dx, dy, from) {
      const want = from + dy / k / 380;
      const kept = clamp(want, 0, 1);
      set(kept + (want - kept) * 0.12);
    },
    end(moved, _vx, vy) {
      if (!moved) {
        // 扣着的时候点一下，就是拿起来。
        if (d > 0.5) lift();
        else lean.to(0);
        return;
      }
      const v = (vy * 1000) / k / 380;
      if (d + v * 0.12 > 0.5) down(v);
      else lift(v);
    },
  });
  act.all<HTMLButtonElement>('[data-a]').forEach((b) =>
    act.click(b, () => {
      keptNote.textContent = answers[b.dataset.a as 'new' | 'old'];
      say('kept');
      wait(() => down(), 2000);
    }),
  );
  // 像有人轻轻敲了一下桌子。
  act.frame((now, dt) => {
    const on = state === 'call' && d > 0.8;
    if (!on && glow < 0.004) return;
    glow += (Number(on) - glow) * Math.min(1, dt * 2.4);
    const beat = still() ? 1 : 0.76 + 0.24 * Math.sin(now / 460);
    root.style.setProperty('--glow', (glow * beat).toFixed(3));
  });
  act.stage(stage, (scale) => {
    k = scale;
  });
  say('talk');
  set(0);
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
