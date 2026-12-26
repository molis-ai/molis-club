'use client';

import { useState, type PointerEvent } from 'react';
import {
  ArrowRight,
  Check,
  CircleDashed,
  Package,
  Paperclip,
} from 'lucide-react';
import {
  handoff as copy,
  overview,
  people,
  projects,
} from '../../../content/site/enterprise-studio';
import type { Vars } from '../../_site/ui';
import { Bench, type Size } from './bench';
import { shape, type Place } from './flights';
import { Overview } from './overview';
import { AgentMark, Face } from './parts';
import { Scene, place, useOnce, useStage } from './room';
import { headOf, project, screenAt } from './views';

// ③ 中午：把「包装打样」从林夏手上交给周远，或者交给周远带着的一个 Agent。能拖，也能按按钮。
// 来龙去脉、已定的、还没做的三样排成一串跟着走；东西落到谁那儿，窗口就从谁的屏上展开。

type Holder = 'lin' | 'zhou' | 'agent';
type Point = { x: number; y: number };
const spots: Record<
  Holder,
  { at: Place; near: readonly [number, number, number] }
> = {
  lin: { at: 'lin-0', near: screenAt('lin', 0) },
  zhou: { at: 'zhou-1', near: screenAt('zhou', 1) },
  agent: { at: 'zhou-2', near: screenAt('zhou', 2) },
};
/** 包裹停在那块屏的正上方，不压住名字 */
const rest = (holder: Holder): Vars => {
  const [x, y, z] = spots[holder].near;
  const wide = place('noon', [
    x + (holder === 'agent' ? 0.5 : holder === 'zhou' ? 1.12 : 1),
    y + 0.72,
    z,
  ]);
  // 手机的画小，名牌相对更大：包裹抬到名牌上面
  const { '--tx': tx, '--ty': ty } = place('noon', [x + 0.2, y + 1.5, z]);
  return { ...wide, '--tx': tx, '--ty': ty };
};

export function Noon() {
  const [holder, setHolder] = useState<Holder>('zhou');
  const [away, setAway] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [drag, setDrag] = useState<Point | null>(null);
  const [tab, setTab] = useState('hand');
  const [size, setSize] = useState<Size>('side');
  const [settled, setSettled] = useState<string[]>([]);
  const stage = useStage('noon');

  const give = async (to: Holder) => {
    setDrag(null);
    setResumed(false);
    setTab('hand');
    if (to === 'lin') return setHolder('lin');
    setHolder('lin');
    setAway(true);
    await stage.send(spots.lin.at, spots[to].at, {
      text: copy.parcel,
      face: 'lin',
      tails: copy.groups.map((group) => group.name),
      ms: 2300,
      lift: 1.1,
    });
    setAway(false);
    setHolder(to);
  };
  useOnce(
    stage.idle,
    () => setHolder('lin'),
    () => void give('zhou'),
    1300,
  );

  const at = (event: PointerEvent): Point => {
    const box = stage.canvas.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * 100,
      y: ((event.clientY - box.top) / box.height) * 100,
    };
  };
  const drop = (point: Point) => {
    const near = (['agent', 'zhou'] as const)
      .map((id) => {
        const spot = project('noon', spots[id].near, shape());
        return {
          id,
          far: Math.hypot(point.x - spot.x, (point.y - spot.y) * 0.6),
        };
      })
      .toSorted((a, b) => a.far - b.far)[0];
    if (near.far < 13) void give(near.id);
    else setDrag(null);
  };

  const goal = holder === 'agent' ? 'agent' : 'zhou';
  const handed = holder !== 'lin';

  return (
    <Scene
      view="noon"
      stage={stage}
      near={size === 'full'}
      below={
        <Bench
          stage={stage}
          view="noon"
          desk={handed ? ['zhou', holder === 'agent' ? 2 : 1] : ['lin', 0]}
          label={copy.parcel}
          tabs={[
            { id: 'all', label: overview.tab, icon: 'activity' },
            { id: 'hand', label: copy.parcel, icon: 'package' },
          ]}
          active={tab}
          onTab={setTab}
          size={size}
          onSize={setSize}
          className="en-b-hand"
        >
          {tab === 'all' ? (
            <Overview
              eyes={handed ? 'zhou' : 'lin'}
              settled={settled}
              onSettle={(id) => setSettled([...settled, id])}
            />
          ) : (
            <div className="en-page en-hand">
              <div>
                <header>
                  <Face id="lin" />
                  <b>{people.lin.name}</b>
                  {handed ? (
                    <>
                      <ArrowRight aria-label="交给" />
                      {holder === 'agent' ? <AgentMark /> : <Face id="zhou" />}
                      <b>
                        {holder === 'agent' ? copy.agent : people.zhou.name}
                      </b>
                    </>
                  ) : null}
                  <small aria-live="polite">
                    {!handed
                      ? copy.carry
                      : resumed
                        ? copy.first[goal]
                        : holder === 'agent'
                          ? copy.access
                          : `${copy.time} · ${projects.gift.name}`}
                  </small>
                  {handed ? (
                    <button
                      type="button"
                      className="en-go"
                      onClick={() => {
                        if (resumed) void give('lin');
                        else setResumed(true);
                      }}
                    >
                      {resumed ? copy.again : copy.resume}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="en-go"
                        disabled={away}
                        onClick={() => void give('zhou')}
                      >
                        {copy.to.zhou}
                      </button>
                      <button
                        type="button"
                        className="en-soft"
                        disabled={away}
                        onClick={() => void give('agent')}
                      >
                        {copy.to.agent}
                      </button>
                    </>
                  )}
                </header>
                <div className="en-cols" data-away={away || undefined}>
                  {copy.groups.map((group) => (
                    <section key={group.id} data-kind={group.id}>
                      <h4>{group.name}</h4>
                      <ul>
                        {group.items.map(([text, source], index) => (
                          <li
                            key={text}
                            data-now={
                              (resumed && group.id === 'open' && index === 0) ||
                              undefined
                            }
                          >
                            {group.id === 'set' ? (
                              <Check aria-hidden="true" />
                            ) : null}
                            {group.id === 'open' ? (
                              <CircleDashed aria-hidden="true" />
                            ) : null}
                            <span>
                              {text}
                              <small>{source}</small>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
                <div className="en-more">
                  <section>
                    <h4>{copy.proofs}</h4>
                    <ul className="en-proofs">
                      {copy.versions.map(([name, note, box, band], index) => (
                        <li key={name} data-on={index === 1 || undefined}>
                          <svg viewBox="0 0 120 84" aria-hidden="true">
                            <path d="M18 34 60 22l42 12-42 13z" fill={box} />
                            <path
                              d="M18 34v26l42 15V47z"
                              fill={box}
                              style={{ filter: 'brightness(.93)' }}
                            />
                            <path
                              d="M102 34v26L60 75V47z"
                              fill={box}
                              style={{ filter: 'brightness(.84)' }}
                            />
                            <path
                              d="M34 29.4 76 42v27.3l6-2.1V40L40 27.7z"
                              fill={band}
                            />
                          </svg>
                          <b>{name}</b>
                          <small>
                            {index === 1 ? `${note} · ${copy.chosen}` : note}
                          </small>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h4>{copy.draft}</h4>
                    <blockquote>{copy.letter}</blockquote>
                    <small>{copy.by}</small>
                  </section>
                </div>
              </div>
              <aside>
                <h4>{copy.past}</h4>
                <ol className="en-log">
                  {copy.log.map(([time, who, did]) => (
                    <li key={did}>
                      <time>{time}</time>
                      <span>
                        <b>{who}</b>
                        {did}
                      </span>
                    </li>
                  ))}
                </ol>
                <h4>{copy.files}</h4>
                <ul className="en-files">
                  {copy.carried.map((name) => (
                    <li key={name}>
                      <Paperclip aria-hidden="true" />
                      {name}
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          )}
        </Bench>
      }
    >
      {(['lin', 'zhou'] as const).map((person) => (
        <div
          key={person}
          className="en-pin"
          data-who={person}
          data-hot={(person === 'lin' ? !handed : handed) || undefined}
          style={place('noon', headOf(person), 8)}
        >
          <Face id={person} />
          <b>{people[person].name}</b>
          <span className="en-role">
            {person === 'lin' ? copy.give : copy.take}
          </span>
        </div>
      ))}
      <button
        type="button"
        className="en-parcel"
        hidden={away}
        data-drag={drag ? '' : undefined}
        style={
          drag
            ? ({
                '--x': drag.x,
                '--y': drag.y,
                '--tx': drag.x,
                '--ty': drag.y,
              } as Vars)
            : rest(holder)
        }
        aria-label={`${copy.parcel}，${copy.drag}`}
        onPointerDown={(event) => {
          stage.touch();
          event.currentTarget.setPointerCapture(event.pointerId);
          setDrag(at(event));
        }}
        onPointerMove={(event) => {
          if (drag) setDrag(at(event));
        }}
        onPointerUp={(event) => {
          if (!drag) return;
          const start = project('noon', spots[holder].near, shape());
          const end = at(event);
          // 没怎么拖就松手，当作点了一下：在林夏手上就递出去，否则拿回来重交
          if (Math.hypot(end.x - start.x, end.y - start.y) < 14)
            void give(holder === 'lin' ? 'zhou' : 'lin');
          else drop(end);
        }}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          stage.touch();
          void give(holder === 'lin' ? 'zhou' : 'lin');
        }}
      >
        <Package aria-hidden="true" />
        {copy.parcel}
      </button>
    </Scene>
  );
}
