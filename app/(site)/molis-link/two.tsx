'use client';

import { Pause, SkipBack, SkipForward } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { clamp, mix } from './coast';
import { at, Control, Film, Phone, Plate, Stage, Under, useScene, Win } from './kit';
import { live, warm } from './motion';

const names = ['工作室', '家里'];
const says = [
  '早上九点二十，剪辑停在你走时的那一帧。',
  '晚上九点四十，信写到一半，光标还在那一行。',
];
/** 手机能推到的两头，舞台宽 1300 */
const ENDS = { wide: [1098, 202], narrow: [0.64, 0.36] } as const;

/** 同一片海岸的白天和夜里。手机推到哪边，手里就是哪台 Mac。 */
export function Two() {
  const root = useScene(slide);
  return (
    <div className="co-two" ref={root}>
      <Stage mark="示意">
        <div className="co-half" data-half="day">
          <Plate name="home-day" alt="同一座山坡上的房子，左边是白天，右边是夜里" />
          <Win title="剪辑 · 夏日放映" dark className="co-two-film">
            <Film />
          </Win>
          <Win title="周六日程" className="co-two-day">
            <ul>
              <li>
                <b>9:30</b>试一遍投影
              </li>
              <li data-now>
                <b>11:00</b>取放映单
              </li>
              <li>
                <b>18:00</b>幕布到草坡
              </li>
            </ul>
          </Win>
        </div>
        <div className="co-half" data-half="night">
          <Plate name="home-night" />
          <Win title="给妈妈的信" className="co-two-letter">
            <Letter />
          </Win>
          <Win title="正在播放" dark className="co-two-music">
            <Music />
          </Win>
        </div>
        <i className="co-seam" aria-hidden="true" />
        <div className="co-carry">
          <Phone>
            <Control
              link="far"
              quality="1080p"
              clock="9:20"
              signal="5G"
              app="剪辑"
              scope="工作室 Mac · 只看窗口"
            >
              <Film />
              <div className="co-page-letter" hidden>
                <Letter />
              </div>
            </Control>
          </Phone>
          {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 推的是画里的手机，range 的滑块贴不上去 */}
          <button type="button" className="co-push" role="slider" aria-label="在哪台 Mac 前" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-valuetext={names[0]} />
        </div>
      </Stage>
      <Under label="哪一台 Mac" names={names} say={says[0]} />
    </div>
  );
}

function Letter() {
  return (
    <div className="co-letter">
      <p>妈：</p>
      <p>周六晚上我们在灯塔下面放一场电影，就是小时候你带我去看过的那片草坡。</p>
      <p>
        椅子我自己做了两把，扶手照你说的加高了一点。你要是来，
        <i data-caret />
      </p>
    </div>
  );
}

function Music() {
  return (
    <div className="co-music">
      <span aria-hidden="true">
        <img src={at('wide-blue')} alt="" loading="lazy" draggable={false} />
      </span>
      <p>
        退潮以后
        <small>海边录音，第 3 首</small>
      </p>
      <i>
        <i />
      </i>
      <span aria-hidden="true">
        <SkipBack />
        <Pause />
        <SkipForward />
      </span>
    </div>
  );
}

function slide(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const night = act.need('[data-half=night]');
  const carry = act.need('.co-carry');
  const seam = act.need('.co-seam');
  const push = act.need<HTMLButtonElement>('.co-push');
  const ui = act.need('.co-carry .co-ui');
  const film = act.need('.co-carry .co-film');
  const letter = act.need('.co-page-letter');
  const say = act.need('[data-say]');
  const rail = act.rail(act.need('.co-stops'));
  const text = Object.fromEntries(
    ['clock', 'signal', 'mode', 'quality', 'rate', 'app', 'scope'].map((name) => [name, act.need(`[data-${name}]`, ui)]),
  );
  let k = 1;
  let ends: readonly [number, number] = [1098, 202];
  let width = 1300;
  let t = 0;
  let side = -1;

  function land(next: number) {
    const first = side < 0;
    side = next;
    const home = next === 1;
    film.hidden = home;
    letter.hidden = !home;
    const say2 = home
      ? { clock: '21:40', signal: 'Wi-Fi', mode: '近控', quality: '4K', rate: '↓ 1.2 MB/s', app: '给妈妈的信', scope: '家里的 Mac · 只看窗口' }
      : { clock: '9:20', signal: '5G', mode: '远控', quality: '1080p', rate: '↓ 640 KB/s', app: '剪辑', scope: '工作室 Mac · 只看窗口' };
    for (const [name, value] of Object.entries(say2)) text[name].textContent = value;
    ui.dataset.link = home ? 'near' : 'far';
    say.textContent = says[next];
    push.setAttribute('aria-valuetext', names[next]);
    if (first || still()) return;
    (home ? letter : film).animate(
      [
        { transform: `translateX(${home ? 16 : -16}%)`, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 320, easing: 'cubic-bezier(.2,.7,.1,1)' },
    );
  }
  function draw() {
    const x = mix(ends[0], ends[1], t);
    carry.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    seam.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    night.style.clipPath = `inset(0 0 0 ${((x / width) * 100).toFixed(3)}%)`;
    push.setAttribute('aria-valuenow', String(Math.round(clamp(t, 0, 1) * 100)));
    rail.at(clamp(t, 0, 1));
    const next = t > (side === 1 ? 0.44 : 0.56) ? 1 : 0;
    if (next !== side) land(next);
  }
  const go = act.follow(() => t, (v) => {
    t = v;
    draw();
  }, { stiffness: 92, damping: 15.5, rest: 0.0005 });
  act.drag(push, {
    start: () => {
      go.stop();
      return t;
    },
    move(dx, _dy, from) {
      const want = from + dx / k / (ends[1] - ends[0]);
      const kept = clamp(want, 0, 1);
      t = kept + (want - kept) * 0.2;
      draw();
    },
    end(moved, vx) {
      const v = (vx * 1000) / k / (ends[1] - ends[0]);
      go.to(moved ? Math.round(clamp(t + v * 0.2, 0, 1)) : 1 - side, moved ? v : 0);
    },
  });
  act.keys(push, (d) => go.to(d > 0 ? 0 : 1));
  rail.all.forEach((b, i) => act.click(b, () => go.to(i)));
  act.stage(stage, (scale, wide) => {
    k = scale;
    width = stage.clientWidth / k;
    ends = wide ? ENDS.wide : [ENDS.narrow[0] * width, ENDS.narrow[1] * width];
    draw();
  });
  act.once(() => {
    go.to(0.2);
    act.later(() => act.touched() || go.to(0), 520);
  }, 900);
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
