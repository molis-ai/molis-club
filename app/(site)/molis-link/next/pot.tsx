'use client';

import { still } from '../../../_site/matrix/spring';
import { ActHead } from '../../../_site/matrix/title';
import { Act } from '../act';
import { clamp, type Live } from '../motion';

const title = ['坐下来，', '喝一壶热茶'];
/** 壶的半宽，占照片宽的比例。 */
const HALF = 0.165;

function setup(act: Live, root: HTMLElement) {
  const set = act.need('.nx-set');
  const view = act.need('.nx-view');
  const tea = act.need('.nx-tea');
  const slide = act.need<HTMLInputElement>('.nx-tea-slide');
  const line = act.need<HTMLButtonElement>('.nx-line');
  let c = 0.5;
  let lean = 0;
  const tilt = act.follow(
    () => lean,
    (x) => {
      lean = x;
      root.style.setProperty('--r', x.toFixed(2) + 'deg');
    },
    { stiffness: 210, damping: 9, rest: 0.01 },
  );
  function check() {
    const spout = act.need('[data-k=wide] .nx-pic img').getBoundingClientRect();
    let hit = 0;
    for (const s of act.all('span', line)) {
      const bad =
        s.getBoundingClientRect().right > spout.left + spout.width * 0.02;
      s.toggleAttribute('data-hit', bad);
      hit += Number(bad);
    }
    const says: Record<string, string> = {
      wide: hit ? '壶嘴压到标题' : '',
      square: c - HALF < 0.1667 || c + HALF > 0.8333 ? '出画了' : '',
      tall:
        c + HALF > 0.6885
          ? '把手出画了'
          : c - HALF < 0.3115
            ? '壶嘴出画了'
            : '',
    };
    let ok = 0;
    for (const f of act.all('figure')) {
      const s = says[f.dataset.k ?? ''];
      f.toggleAttribute('data-bad', !!s);
      act.need('figcaption span', f).textContent = s || '可以';
      ok += Number(!s);
    }
    root.dataset.ok = String(ok);
    delete root.dataset.shot;
  }
  const put = (x: number) => {
    c = clamp(x, 0.2, 0.8);
    root.style.setProperty('--c', c.toFixed(4));
    slide.value = String(Math.round(c * 100));
    check();
  };
  const move = act.follow(() => c, put, { stiffness: 120, damping: 17 });
  act.size(set, () => {
    const a = set.getBoundingClientRect();
    const b = view.getBoundingClientRect();
    for (const [n, v] of [
      ['vw', b.width],
      ['vh', b.height],
      ['vx', b.left - a.left],
      ['vy', b.top - a.top],
    ] as const)
      set.style.setProperty('--' + n, v + 'px');
    check();
  });
  act.drag(tea, {
    start: () => {
      move.stop();
      return c;
    },
    move: (dx, _, from, vx) => {
      put(from + dx / view.clientWidth);
      tilt.to(clamp(-vx * 5, -7, 7));
    },
    end: (_, vx) => {
      tilt.to(0);
      const land = c + (vx * 90) / view.clientWidth;
      move.to(
        Math.abs(land - 0.5) < 0.035 ? 0.5 : clamp(land, 0.2, 0.8),
        (vx * 1000) / view.clientWidth,
      );
    },
  });
  slide.addEventListener('input', () => move.to(Number(slide.value) / 100), {
    signal: act.signal,
  });
  act.click(line, () => {
    const two = line.getAttribute('aria-pressed') !== 'true';
    line.setAttribute('aria-pressed', String(two));
    check();
    act.later(check, 420);
  });
  act.click(act.need('.nx-shoot'), () => {
    if (root.dataset.ok !== '3') {
      tilt.to(0, still() ? 0 : 60);
      return;
    }
    root.dataset.shot = '';
    act.all('figcaption span').forEach((s) => (s.textContent = '用这张'));
  });
  void document.fonts.ready.then(check);
  act.once(() => {
    move.to(0.66);
    act.later(() => act.touched() || move.to(0.5), 1900);
  });
}

const Tea = () => (
  <img
    src="/site/link/teapot.webp"
    alt=""
    width={1107}
    height={630}
    loading="lazy"
    decoding="async"
    draggable={false}
  />
);
const frames = [
  ['wide', '官网横幅'],
  ['square', '商城方图'],
  ['tall', '手机竖版'],
] as const;

/** 场景 03。挪壶是摄影师的事，折标题是官网的事，三块屏幕一起看，才知道谁动一小步就够。 */
export function Pot() {
  return (
    <Act className="nx nx-pot" setup={setup}>
      <div className="nx-set">
        <div className="nx-view" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="nx-shade" />
        <div className="nx-tea">
          <input
            className="nx-tea-slide"
            type="range"
            min={20}
            max={80}
            defaultValue={50}
            aria-label="茶壶左右位置"
          />
          <Tea />
        </div>
        <p className="nx-habit">下一场也这样：先发第一张，三边看过再批量拍。</p>
        <button className="nx-shoot" type="button">
          拍
        </button>
      </div>
      <div className="nx-desks">
        {frames.map(([k, name]) => (
          <figure key={k} data-k={k}>
            <div className="nx-crop">
              <div className="nx-pic">
                <Tea />
              </div>
              {k === 'wide' && (
                <button
                  className="nx-line"
                  type="button"
                  aria-label="把标题折成两行"
                  aria-pressed="false"
                >
                  {Array.from(title[0], (t) => (
                    <span key={t}>{t}</span>
                  ))}
                  <i />
                  {Array.from(title[1], (t) => (
                    <span key={t}>{t}</span>
                  ))}
                </button>
              )}
            </div>
            <figcaption>
              {name}
              <span>可以</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <ActHead
        title="挪一下壶，三个版面一起变。"
        rest="谁动一小步，大家都能接着做。"
      />
      <span className="mx-sample">概念</span>
    </Act>
  );
}
