'use client';

import { useEffect, useRef } from 'react';
import { still } from '../../_site/matrix/spring';
import {
  clamp,
  clock,
  INK_LIMIT,
  mix,
  SEA,
  smooth,
  sunColor,
  verdict,
  weights,
  words,
  type Word,
} from './coast';
import { createCoach } from './coach';
import { Phone, Say, Sky, Win } from './kit';
import { live, roomy, warm } from './motion';

/** 主画面取景：太阳在哪一竖线上，天顶和海平线在画高的几分之几 */
const SUN = { x: 0.692, top: 0.114, sea: 0.6653 };
const seats = [1, 2, 3, 4, 5, 6];
const marks =
  'M14 2v6M128 2v6M140 2v6M254 2v6M14 160v6M128 160v6M140 160v6M254 160v6' +
  'M2 16h7M2 56h7M2 64h7M2 104h7M2 112h7M2 152h7M259 16h7M259 56h7M259 64h7M259 104h7M259 112h7M259 152h7' +
  'M128 8h12M134 2v12M128 160h12M134 154v12';

/** 两张桌子推到一起，接着拖太阳：一个人改天色，几个人手里的东西一起变。 */
export function Desks() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return meet(root.current);
  }, []);
  return (
    <div className="co-desks" ref={root}>
      <div className="co-says">
        <div data-when="apart">
          <Say
            title="一张桌子能装进口袋，两张桌子就能接在一起。"
            rest="下面是设想，还没有上线。"
          />
        </div>
        <div data-when="joined">
          <Say
            as="h3"
            title="改一处，三个人桌上一起变。"
            rest="主画面、海报、票根各在各的 Mac 上，谁卡住了，当场就看得见。"
          />
        </div>
      </div>
      <div className="co-stage" data-word="ink">
        <div className="co-scene">
          <div className="co-piece" data-side="mine">
            <Sky name="bridge" />
            <canvas aria-hidden="true" />
            <Menubar app="画布" owner="阿禾的 Mac" />
            <Win
              title="夏日放映，主画面"
              dark
              className="co-main"
              note={<em data-night>还不像晚上</em>}
            >
              <div className="co-shot">
                <div className="co-pic">
                  <Sky name="wide" />
                  <span className="co-heaven" aria-hidden="true">
                    <i data-glow />
                    <i data-disc />
                  </span>
                  <i className="co-ring" aria-hidden="true" />
                  <b className="co-hour" data-on="day" aria-hidden="true">
                    17:58
                  </b>
                  <button
                    type="button"
                    className="co-sun"
                    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 拖的是画里的太阳，range 的滑块贴不上去
                    role="slider"
                    aria-label="太阳的高低"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={20}
                    aria-valuetext="17:58"
                  />
                </div>
              </div>
            </Win>
          </div>
          <div className="co-piece" data-side="theirs">
            <Sky name="bridge" />
            <canvas aria-hidden="true" />
            <Menubar app="海报" owner="小林的 Mac" />
            <Menubar app="印刷" owner="老周的 Mac" third />
            <Win
              title="海报"
              left
              className="co-post"
              note={<em data-read data-ok="">字看得清</em>}
            >
              <div className="co-paper">
                <div className="co-poster">
                  <Sky name="poster" />
                  <strong>
                    夏日
                    <br />
                    放映
                  </strong>
                  <small>
                    周六 19:30
                    <br />
                    西岸灯塔，草坡上
                  </small>
                  <i className="co-select" aria-hidden="true" />
                </div>
              </div>
            </Win>
            <Win
              title="拼版"
              left
              className="co-press"
              note={<em data-print data-ok="">印得了</em>}
            >
              <div className="co-plate">
                <svg viewBox="0 0 268 168" aria-hidden="true">
                  <path d={marks} />
                  <circle cx="134" cy="8" r="3.4" />
                  <circle cx="134" cy="160" r="3.4" />
                </svg>
                {seats.map((n) => (
                  <div key={n} className="co-ticket">
                    <span>
                      <Sky name="wide" />
                    </span>
                    <p>
                      <b>夏日放映</b>
                      19:30
                      <br />第 {n} 排
                    </p>
                  </div>
                ))}
                <span className="co-inks" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <p className="co-ink">
                <span>墨量</span>
                <i aria-hidden="true">
                  <i data-ink />
                  <u style={{ left: `${(INK_LIMIT / 260) * 100}%` }} />
                </i>
                <b data-inks>134%</b>
              </p>
            </Win>
            <Phone className="co-cover">
              <div className="co-poster">
                <Sky name="poster" />
                <strong>
                  夏日
                  <br />
                  放映
                </strong>
                <small>
                  周六 19:30
                  <br />
                  西岸灯塔
                </small>
              </div>
            </Phone>
            <span className="co-swatch" aria-hidden="true">
              <i />
              <i />
            </span>
            <Pointer name="小林" className="co-lin" />
            <Pointer name="小满" className="co-man" />
          </div>
          <button type="button" className="co-latch" aria-label="把两张桌子推到一起">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 12h6m-3-3 3 3-3 3M21 12h-6m3-3-3 3 3 3" />
            </svg>
          </button>
          <button type="button" className="co-pick" aria-disabled="true">
            <i aria-hidden="true" />
            <span aria-live="polite">阿禾说，还不像晚上</span>
          </button>
        </div>
        <span className="mx-sample co-mark">概念，还没有上线</span>
      </div>
    </div>
  );
}

function Menubar({
  app,
  owner,
  third = false,
}: {
  app: string;
  owner: string;
  third?: boolean;
}) {
  return (
    <div className="co-menubar" data-third={third || undefined}>
      <b>{app}</b>
      <span>文件</span>
      <span>显示</span>
      <span>{owner}</span>
    </div>
  );
}

function Pointer({ name, className }: { name: string; className: string }) {
  return (
    <span className={`co-pointer ${className}`} aria-hidden="true">
      <svg viewBox="0 0 22 26">
        <path d="M3 2l15 13.2-7.4.7L6.9 23z" />
      </svg>
      <em>{name}</em>
    </span>
  );
}

function meet(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const [mine, theirs] = act.all('.co-piece');
  const latch = act.need<HTMLButtonElement>('.co-latch');
  const pick = act.need<HTMLButtonElement>('.co-pick');
  const pic = act.need('.co-pic');
  const sun = act.need<HTMLButtonElement>('.co-sun');
  const [glow, disc, ring, hour] = ['[data-glow]', '[data-disc]', '.co-ring', '.co-hour'].map((q) => act.need(q));
  const [night, read, print, inks, bar] = ['[data-night]', '[data-read]', '[data-print]', '[data-inks]', '[data-ink]'].map((q) => act.need(q));
  const said = act.need('.co-pick > span');
  const canvases = act.all<HTMLCanvasElement>('.co-piece > canvas');
  const coaches = canvases.map((c) => createCoach(c));

  let k = 1;
  let t = 0.2;
  /** 对面那张桌子上的天色。没接上时各过各的。 */
  let far = 0.46;
  let train = 0.318;
  let joined = false;
  let gap = { x: 62, y: 40 };
  let off = { x: 62, y: 40 };
  let word: Word = 'ink';
  let busy = false;
  let bad = 0;
  let done: number | null = null;
  let touched = false;
  let held = false;
  let drawn = '';

  const dress = (el: HTMLElement, x: number) =>
    weights(x).forEach((w, i) => el.style.setProperty(`--h${i + 1}`, w.toFixed(3)));
  const tell = (el: HTMLElement, ok: boolean, text: string) => {
    if (el.textContent !== text) el.textContent = text;
    if (ok) el.dataset.ok = '';
    else delete el.dataset.ok;
  };

  /* ---------- 推到一起 ---------- */
  function place() {
    theirs.style.transform = `translate3d(${off.x}px, ${off.y}px, 0)`;
    const open = clamp(Math.hypot(off.x / gap.x || 0, off.y / gap.y || 0) / 1.42, 0, 1);
    stage.style.setProperty('--open', open.toFixed(3));
    latch.style.transform = `translate(${off.x / 2}px, ${off.y / 2}px)`;
  }
  const slideX = act.follow(() => off.x, (x) => {
    off.x = x;
    place();
  }, { stiffness: 260, damping: 25, rest: 0.05 });
  const slideY = act.follow(() => off.y, (y) => {
    off.y = y;
    place();
  }, { stiffness: 260, damping: 25, rest: 0.05 });
  const drive = act.follow(() => train, (s) => {
    train = s;
    move();
  }, { stiffness: 3.2, damping: 3.4, rest: 0.0004 });
  const share = act.follow(() => far, (x) => {
    far = x;
    dress(theirs, far);
    move();
  }, { stiffness: 26, damping: 10, rest: 0.002 });
  const move = () => {
    if (canvases[0].clientWidth) coaches[0].draw(train, t);
    coaches[1].draw(train, far);
  };
  function join(vx = 0, vy = 0) {
    slideX.to(0, vx);
    slideY.to(0, vy);
    if (joined) return;
    joined = true;
    touched = true;
    root.dataset.joined = '';
    share.to(t);
    drive.to(0.5);
    wake();
  }
  function part(vx = 0, vy = 0) {
    slideX.to(gap.x, vx);
    slideY.to(gap.y, vy);
    if (joined) loose();
  }
  function loose() {
    joined = false;
    delete root.dataset.joined;
    done = null;
    drive.to(0.318);
    share.to(0.46);
  }
  act.click(latch, () => join());
  act.drag(theirs, {
    start: () => {
      slideX.stop();
      slideY.stop();
      stage.dataset.drag = '';
      return { ...off, dx: 0, dy: 0 };
    },
    move(px, py, from) {
      // 接上和扯开的那一刻，都从当时的位置重新算起。
      const again = () => Object.assign(from, off, { dx: px, dy: py });
      const [dx, dy] = [(px - from.dx) / k, (py - from.dy) / k];
      const far = Math.hypot(dx, dy);
      if (joined) {
        // 接着的时候先扯不动，扯过一截才分开。
        if (far < 26) return;
        slideX.stop();
        slideY.stop();
        const give = (0.5 * (far - 26)) / far;
        off = { x: dx * give, y: dy * give };
        place();
        if (far > 74) {
          loose();
          again();
        }
        return;
      }
      off = {
        x: clamp(from.x + dx, -6, gap.x * 1.7),
        y: clamp(from.y + dy, -gap.y * 0.8, gap.y * 1.8),
      };
      place();
      if (Math.abs(off.x) < 12 && Math.abs(off.y) < 12) {
        join();
        Object.assign(from, { x: 0, y: 0, dx: px, dy: py });
      }
    },
    end(moved, vx, vy) {
      delete stage.dataset.drag;
      if (!moved) return;
      const [x, y] = [off.x + vx * 160, off.y + vy * 160];
      const close = Math.hypot(x / gap.x, y / gap.y) < 0.85;
      if (close) join((vx * 1000) / k, (vy * 1000) / k);
      else part((vx * 1000) / k, (vy * 1000) / k);
    },
  });

  /* ---------- 太阳 ---------- */
  const W = () => pic.offsetWidth;
  const H = () => pic.offsetHeight;
  const yOf = (x: number) => mix(SUN.top, SUN.sea, x / SEA) * H();
  const tOf = (y: number) => ((y / H() - SUN.top) / (SUN.sea - SUN.top)) * SEA;
  function swap(to: Word) {
    if (busy) return;
    busy = true;
    root.dataset.busy = '';
    act.later(() => {
      word = to;
      stage.dataset.word = to;
      act.later(() => {
        busy = false;
        delete root.dataset.busy;
        wake();
      }, still() ? 0 : 650);
    }, still() ? 0 : 620);
  }
  function draw(now: number) {
    const y = yOf(t) + (touched || still() ? 0 : Math.sin(now / 620) * 2.2);
    const x = SUN.x * W() - 22 * (1 - t / SEA) ** 2;
    const spot = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    for (const el of [glow, disc, ring, sun]) el.style.transform = spot;
    hour.style.transform = `translate(${(x + 30).toFixed(1)}px, ${(y - 10).toFixed(1)}px)`;
    glow.style.opacity = String((0.25 + 0.75 * smooth(0.2, 0.66, t)) * (1 - smooth(0.8, 1, t)));
    ring.style.opacity = String(0.75 * smooth(SEA + 0.02, SEA + 0.12, t));
    if (drawn !== t.toFixed(4)) {
      drawn = t.toFixed(4);
      dress(mine, t);
      stage.style.setProperty('--sun', sunColor(t).join(' '));
      hour.textContent = clock(t);
      hour.dataset.on = t < 0.42 ? 'day' : 'dusk';
      sun.setAttribute('aria-valuenow', String(Math.round(t * 100)));
      sun.setAttribute('aria-valuetext', clock(t));
      if (joined) {
        far = t;
        share.stop();
        dress(theirs, t);
      }
      move();
    }
    stage.style.setProperty('--word', words[word].join(' '));
    const facts = verdict(joined ? t : 0.2, word);
    tell(night, verdict(t, word).night, verdict(t, word).night ? '有晚上的样子了' : '还不像晚上');
    tell(read, facts.legible, facts.legible ? '字看得清' : '字看不清了');
    tell(print, facts.prints, facts.prints ? '印得了' : '太深，会印糊');
    inks.textContent = `${facts.ink}%`;
    bar.style.transform = `scaleX(${facts.ink / 260})`;
    // 一个人把字换个颜色，大家就都能用了。
    if (joined && !busy && facts.swap) {
      bad ||= now;
      if (now - bad > (still() ? 0 : 380)) {
        bad = 0;
        swap(word === 'ink' ? 'cream' : 'ink');
      }
    } else bad = 0;
    const ready = joined && facts.night && facts.legible && facts.prints && !busy;
    if (done !== null && Math.abs(done - t) > 0.004) done = null;
    const text =
      done !== null
        ? `定了，${clock(t)} 的天色`
        : ready
          ? '三边都成立，就用这个天色'
          : !facts.night
            ? '阿禾说，还不像晚上'
            : !facts.legible || busy
              ? '小林在换字的颜色'
              : '老周说，再深就印糊了';
    if (said.textContent !== text) said.textContent = text;
    pick.setAttribute('aria-disabled', String(!ready));
    pick.dataset.done = String(done !== null);
  }
  let id = 0;
  const wake = () => {
    if (!id) id = requestAnimationFrame(loop);
  };
  function loop(now: number) {
    draw(now);
    id = touched && !busy && !bad ? 0 : requestAnimationFrame(loop);
  }
  act.end(() => cancelAnimationFrame(id));
  const sink = act.follow(() => t, (x) => {
    t = clamp(x, -0.02, 1.02);
    wake();
  }, { stiffness: 30, damping: 11, rest: 0.0004 });
  act.drag(sun, {
    start: (e) => {
      sink.stop();
      touched = true;
      held = true;
      return e.clientY / k - yOf(t);
    },
    move(_dx, dy, from) {
      // from 是手指离太阳中心多远
      const y = startY + dy / k - from;
      const next = tOf(y);
      t = next < 0 ? next * 0.2 : next > 1 ? 1 + (next - 1) * 0.2 : next;
      wake();
    },
    end(moved, _vx, vy) {
      held = false;
      if (!moved) return wake();
      const v = ((vy * 1000) / k / H() / (SUN.sea - SUN.top)) * SEA;
      sink.to(clamp(t + v * 0.16, 0, 1), v);
    },
  });
  let startY = 0;
  sun.addEventListener('pointerdown', (e) => void (startY = e.clientY / k), { signal: act.signal, capture: true });
  sun.addEventListener(
    'keydown',
    (e) => {
      const d = { ArrowDown: 0.02, ArrowRight: 0.02, ArrowUp: -0.02, ArrowLeft: -0.02, PageDown: 0.1, PageUp: -0.1, Home: -9, End: 9 }[e.key];
      if (!d) return;
      e.preventDefault();
      sink.stop();
      touched = true;
      t = clamp(t + d, 0, 1);
      wake();
    },
    { signal: act.signal },
  );
  act.click(pick, () => {
    if (pick.getAttribute('aria-disabled') === 'true') return;
    sink.stop();
    done = t;
    wake();
  });

  act.size(stage, () => {
    const wide = roomy();
    k = wide ? stage.clientWidth / 1300 : 1;
    stage.style.setProperty('--k', String(k));
    const style = getComputedStyle(stage);
    gap = { x: Number.parseFloat(style.getPropertyValue('--ox')), y: Number.parseFloat(style.getPropertyValue('--oy')) };
    if (!joined) off = { ...gap };
    place();
    drawn = '';
    move();
    wake();
  });
  act.near(() => {
    warm(act.all<HTMLImageElement>('.co-sky img'));
    Promise.all(coaches.map((c) => c.load())).then(move, () => {});
  });
  dress(theirs, far);
  root.dataset.on = '';
  // 第一次看见时，右边那张往这边靠一下又回去。
  act.once(() => {
    slideX.to(gap.x * 0.55);
    act.later(() => act.touched() || joined || slideX.to(gap.x), 380);
  }, 700, 0.5);
  void held;
  return () => act.dispose();
}
