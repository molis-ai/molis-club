'use client';

import { ActHead } from '../../../_site/matrix/title';
import { Act } from '../act';
import { clamp, type Live } from '../motion';
import { five, HALL, meet, VOICE, type Span } from './rules';

const clock = (t: number) => {
  const m = Math.round(t * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
const lanes = [
  {
    who: '策划公司',
    card: HALL,
    fog: [
      [8.2, 9.6],
      [9.9, 11.7],
      [12, 13.7],
      [16.4, 17.6],
      [18, 20],
      [20.4, 22],
    ] as Span[],
  },
  {
    who: '同传公司',
    card: VOICE,
    fog: [
      [7.6, 9],
      [9.3, 11],
      [11.3, 12.2],
      [12.5, 14.4],
      [17.4, 18.7],
      [19, 21],
    ] as Span[],
  },
];
// 横轴一屏 7.4 小时，左边从 11:12 开始。
const X = (t: number) => ((t - 11.2) / 7.4) * 100;
const words = [
  (d: number) => [
    `${clock(five(14 + d))} – ${clock(five(16 + d))}`,
    `嘉宾最晚 ${clock(five(15 + d))} 开讲`,
  ],
  (d: number) => [clock(five(14.75 + d)), ''],
];

function setup(act: Live, root: HTMLElement) {
  const beam = act.need('.nx-beam');
  const offset = [0, 1.6];
  const hour = () => root.clientWidth / 7.4;
  const put = (i: number) => {
    const lane = act.all('.nx-lane')[i];
    lane.style.setProperty('--x', (offset[i] / 7.4) * 100 + 'cqw');
    const [a, b] = words[i](offset[i]);
    act.need('[data-a]', lane).textContent = a;
    act.need('[data-b]', lane).textContent = b;
    act.need<HTMLInputElement>('input', lane).setAttribute('aria-valuetext', a);
    const from = meet(offset[0], offset[1]);
    beam.toggleAttribute('data-on', from !== null);
    if (from === null) return;
    beam.style.left = X(from) + '%';
    act.need('strong', beam).innerText =
      `${clock(from)}\n${clock(from + 0.75)}`;
  };
  act.all('.nx-lane').forEach((lane, i) => {
    const go = act.follow(
      () => offset[i],
      (x) => {
        offset[i] = x;
        put(i);
      },
      { stiffness: 90, damping: 15 },
    );
    act.drag(lane, {
      start: () => {
        go.stop();
        return offset[i];
      },
      move: (dx, _, from) => {
        const x = from + dx / hour();
        offset[i] =
          Math.abs(x) > 2.2
            ? Math.sign(x) * (2.2 + (Math.abs(x) - 2.2) * 0.25)
            : x;
        put(i);
      },
      end: (_, vx) => {
        const x = clamp(offset[i] + (vx * 120) / hour(), -2.2, 2.2);
        go.to(Math.abs(x) < 0.14 ? 0 : five(x), (vx * 1000) / hour());
      },
    });
    const slide = act.need<HTMLInputElement>('input', lane);
    slide.value = String(Math.round(offset[i] * 12));
    slide.addEventListener('input', () => go.to(Number(slide.value) / 12), {
      signal: act.signal,
    });
    put(i);
    if (i) act.once(() => go.to(0), 1200);
  });
}

/** 场景 06。两边的排期都只露出愿意承诺的那一格，别的客户始终是雾。 */
export function Pact() {
  return (
    <Act className="nx nx-pact" setup={setup}>
      <div className="nx-lanes">
        {lanes.map(({ who, card, fog }, i) => (
          <div key={who} className="nx-lane">
            <span className="nx-who">{who}</span>
            <input
              type="range"
              min={-26}
              max={26}
              defaultValue={0}
              aria-label={i ? '译员最早能开讲的时间' : '小会议厅空着的时间'}
            />
            <div className="nx-run">
              {fog.map(([a, b]) => (
                <i
                  key={a}
                  style={{ left: X(a) + '%', width: X(b) - X(a) + '%' }}
                />
              ))}
              <div
                className="nx-card"
                style={{
                  left: X(card[0]) + '%',
                  width: X(card[1]) - X(card[0]) + '%',
                }}
              >
                {i ? '译员最早能开讲' : '小会议厅空着'}
                <span data-a>{words[i](0)[0]}</span>
                <span data-b>{words[i](0)[1]}</span>
              </div>
            </div>
          </div>
        ))}
        <div
          className="nx-beam"
          data-on
          style={{ left: X(14.75) + '%', width: (0.75 / 7.4) * 100 + '%' }}
        >
          <strong>
            14:45
            <br />
            15:30
          </strong>
        </div>
      </div>
      <ActHead
        title="两家各说一句，就能定下来。"
        rest="排期表不用交出去，只说自己能承诺的。"
      />
      <span className="mx-sample">概念</span>
    </Act>
  );
}
