'use client';

import type { ReactNode } from 'react';
import { ActHead } from '../../_site/matrix/title';
import { Act } from './act';
import { Handset } from './handset';
import { clamp, type Follow, type Live } from './motion';
import { Bar, Clock, Tools } from './phone-ui';

const before =
  '幕布架在西岸灯塔南侧的草坡，朝东，天黑以后正对观众。坡上能坐四十人，';
const writing =
  '坐垫从车上搬下来，按四排摆开，第一排留给孩子。风大就放下半幅幕布，声音留着。';
const START = 9;
const names = { phone: '手机', tablet: 'iPad', laptop: '另一台电脑' } as const;
type Kind = keyof typeof names;
const kinds = Object.keys(names) as Kind[];

// 每块屏幕平时放在哪、拿起来时在哪：中心的横竖位置（舞台宽高的百分比）和缩放。
type Spots = Record<Kind, { rest: number[]; held: number[]; tilt: number }>;
const wide: Spots = {
  laptop: { rest: [75, 57, 0.86], held: [56, 50, 1.06], tilt: 0 },
  tablet: { rest: [40, 62, 0.8], held: [47, 50, 1.08], tilt: -2.4 },
  phone: { rest: [13.5, 63, 0.82], held: [27, 51, 1.06], tilt: 1.6 },
};

const narrow: Spots = {
  laptop: { rest: [66, 73, 0.72], held: [50, 46, 1.02], tilt: 0 },
  tablet: { rest: [54, 76, 0.7], held: [50, 46, 1.16], tilt: -2.4 },
  phone: { rest: [18, 76, 0.74], held: [50, 48, 1.3], tilt: 1.6 },
};

function setup(act: Live, root: HTMLElement) {
  const stage = act.need('.lk-any-stage');
  const cards = Object.fromEntries(
    kinds.map((k) => [k, act.need(`[data-d=${k}]`)]),
  ) as Record<Kind, HTMLElement>;
  const k: Record<Kind, number> = { phone: 0, tablet: 1, laptop: 0 };
  let on: Kind = 'tablet';
  let typed = START;

  const place = (kind: Kind, extra = 0) => {
    const { rest, held, tilt } = (stage.clientWidth < 900 ? narrow : wide)[
      kind
    ];
    const x = k[kind];
    const at = (i: number) => rest[i] + (held[i] - rest[i]) * x;
    const style = cards[kind].style;
    style.setProperty('--x', at(0).toFixed(3));
    style.setProperty('--y', (at(1) + extra).toFixed(3));
    style.setProperty('--s', at(2).toFixed(4));
    style.setProperty('--r', (tilt * x).toFixed(3) + 'deg');
    style.setProperty('--lift', clamp(x, 0, 1.1).toFixed(3));
  };
  const springs = Object.fromEntries(
    kinds.map((kind) => [
      kind,
      act.follow(
        () => k[kind],
        (x) => {
          k[kind] = x;
          place(kind);
        },
        { stiffness: 105, damping: 14.5 },
      ),
    ]),
  ) as Record<Kind, Follow>;

  const write = (kind: Kind) => {
    act.need('[data-now]', cards[kind]).textContent = writing.slice(0, typed);
  };
  function take(kind: Kind) {
    on = kind;
    root.dataset.on = kind;
    for (const other of kinds) {
      springs[other].to(other === kind ? 1 : 0);
      act
        .need('button', cards[other])
        .setAttribute('aria-pressed', String(other === kind));
    }
    write(kind);
  }
  for (const kind of kinds) {
    place(kind);
    act.click(act.need('button', cards[kind]), () => take(kind));
    // 往上提也行，提过一点就换手。
    act.drag(act.need('button', cards[kind]), {
      start: () => k[kind],
      move: (_, dy, from) => {
        if (kind === on) return;
        springs[kind].stop();
        k[kind] = clamp(from - dy / 190, -0.06, 1);
        place(kind);
      },
      end: (moved) => {
        if (!moved || kind === on) return;
        if (k[kind] > 0.22) take(kind);
        else springs[kind].to(0);
      },
    });
  }
  // 字一直在往下写。换哪块屏幕，都从这儿接着。
  let wait = 0;
  act.frame((_, dt) => {
    wait += dt;
    if (typed >= writing.length || wait < 0.15) return;
    wait = 0;
    typed += 1;
    write(on);
  });
  act.once(() => {
    take('phone');
    act.later(() => act.touched() || take('laptop'), 2300);
    act.later(() => act.touched() || take('tablet'), 4600);
  }, 1500);
  act.size(stage, () => kinds.forEach((kind) => place(kind)));
}

function Page({ children }: { children?: ReactNode }) {
  return (
    <div className="lk-page">
      <h3>场地说明</h3>
      <p>
        {before}
        <mark data-now>{writing.slice(0, START)}</mark>
        <i />
      </p>
      {children}
    </div>
  );
}
const more = (
  <>
    <p>
      电从灯塔值班室接，线沿石墙走，过路的地方压上胶条。投影离幕布九米，先用测试卡对焦，再换片子。
    </p>
    <p>末班车 21:10，北门上车。散场后先收线，再收幕布，最后数坐垫。</p>
  </>
);

/** 桌上三块屏幕，拿起哪一块，它就接着刚才那一行往下写。另外两块停在原处。 */
export function Devices() {
  return (
    <Act className="lk-any" setup={setup}>
      <img
        className="lk-any-room"
        src="/site/link/any-2400.webp"
        alt=""
        width={2400}
        height={1500}
        loading="lazy"
        decoding="async"
      />
      <div className="lk-any-stage">
        <div className="lk-dev" data-d="laptop">
          <div className="lk-lid">
            <div className="lk-dev-screen">
              <div className="lk-mac-bar">
                <b>工作室 Mac</b>
                <span>近控 · 4K</span>
              </div>
              <div className="lk-dev-win">
                <aside aria-hidden="true">
                  <span>场地说明</span>
                  <span>报名表</span>
                  <span>放映单</span>
                </aside>
                <Page>{more}</Page>
              </div>
            </div>
            <img
              src="/site/link/laptop.webp"
              alt=""
              width={1500}
              height={973}
              loading="lazy"
            />
          </div>
          <div className="lk-lip" />
          <Taken kind="laptop" />
        </div>
        <div className="lk-dev" data-d="tablet">
          <div className="lk-dev-screen">
            <div className="lk-mac-bar">
              <b>工作室 Mac</b>
              <span>近控 · 4K</span>
            </div>
            <Page>{more}</Page>
          </div>
          <img
            src="/site/link/tablet.webp"
            alt=""
            width={1500}
            height={1089}
            loading="lazy"
          />
          <Taken kind="tablet" />
        </div>
        <div className="lk-dev" data-d="phone">
          <Handset>
            <Clock at="9:41" near />
            <Bar
              path="near"
              window="备忘录"
              speed="1.2 MB/s"
              action="返回整屏"
            />
            <Page>{more}</Page>
            <Tools />
          </Handset>
          <Taken kind="phone" />
        </div>
      </div>
      <div className="m-wrap">
        <ActHead
          title="手边是什么，就用什么。"
          rest="拿起哪一块，它就接着刚才那一行。"
        />
      </div>
      <span className="mx-sample">示意</span>
    </Act>
  );
}
function Taken({ kind }: { kind: Kind }) {
  return (
    <button
      type="button"
      aria-label={`拿起${names[kind]}`}
      aria-pressed={kind === 'tablet'}
    >
      <span>已由另一台设备接管</span>
    </button>
  );
}
