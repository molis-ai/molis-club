'use client';

import { useEffect, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import {
  agents,
  crew,
  morning as copy,
  overview,
  people,
  projects,
  relays,
  type PersonId,
} from '../../../content/site/enterprise-studio';
import type { Vars } from '../../_site/ui';
import { Bench, type Size } from './bench';
import type { Place } from './flights';
import { Overview } from './overview';
import { AgentMark, Face } from './parts';
import { Scene, place, useStage } from './room';
import { agentOf, agentsOf } from './studio';
import { deskBox, headOf, project, screenAt } from './views';

// ① 清晨：退后看整间屋子。五个人、二十五个 Agent，东西在大家的屏幕之间递来递去。
// 卡片跟着正在递的那件事，写明过去这要专门配哪个岗位；点谁的桌子，就走近看谁的完整工作台。

const placeOf = (id: string): Place => {
  const agent = agentOf(id);
  return `${agent.by}-${agent.screen}`;
};
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done) => {
    const timer = window.setTimeout(done, ms);
    signal.addEventListener('abort', () => window.clearTimeout(timer), {
      once: true,
    });
  });

/** 一个人带着的五个 Agent：画上跟在名字后面，窄屏排成名单 */
function Crew({
  person,
  picked,
  pick,
}: {
  person: PersonId;
  picked: string;
  pick: (id: string) => void;
}) {
  return (
    <span className="en-crew">
      {agentsOf(person).map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === picked}
          aria-label={`${people[person].name}的${item.name}：${item.task}`}
          onClick={() => pick(item.id)}
        >
          <AgentMark />
        </button>
      ))}
    </span>
  );
}

export function Morning() {
  const [picked, setPicked] = useState('lin-2');
  const [turn, setTurn] = useState(0);
  const [size, setSize] = useState<Size>('off');
  const [eyes, setEyes] = useState<PersonId>('me');
  const [settled, setSettled] = useState<string[]>([]);
  const stage = useStage('morning');
  const { idle, send } = stage;
  const quiet = size === 'off';

  // 没人动手时，一件接一件地递：先从递的人那块屏起飞，落到接的人那块屏上
  const playing = idle && quiet;
  useEffect(() => {
    if (!playing) return;
    const stop = new AbortController();
    void (async () => {
      await wait(900, stop.signal);
      for (let n = 0; !stop.signal.aborted; n += 1) {
        const relay = relays[n % relays.length];
        const from = agentOf(relay.from);
        setTurn(n % relays.length);
        setPicked(relay.from);
        await send(
          placeOf(relay.from),
          placeOf(relay.to),
          { text: relay.slip, face: from.by, ms: 2700, lift: 1.5 },
          stop.signal,
        );
        if (stop.signal.aborted) return;
        setPicked(relay.to);
        await wait(2600, stop.signal);
      }
    })();
    return () => stop.abort();
    // send 每次渲染都是新的，但只读 ref，不必重来
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const pick = (id: string) => {
    stage.touch();
    setPicked(id);
  };
  const open = (person: PersonId) => {
    stage.touch();
    setEyes(person);
    setSize('full');
  };
  const agent = agentOf(picked);
  const spot = project('morning', screenAt(agent.by, agent.screen));
  /** 卡片跟着那块屏左右走，但不出画，也不压到右下角的旁白 */
  const tip = Math.min(48, Math.max(2, spot.x - 11));
  const relay = relays[turn];

  return (
    <Scene
      view="morning"
      eager
      stage={stage}
      near={!quiet}
      below={
        <>
          <div
            className="en-card en-tip"
            style={{ '--left': tip } as Vars}
            aria-live={idle ? 'off' : 'polite'}
          >
            <p>
              <AgentMark />
              <b>{agent.name}</b>
              <span>{copy.follow(people[agent.by].name)}</span>
            </p>
            <div key={agent.id}>
              <h3>{agent.task}</h3>
              <i
                className="en-prog"
                style={{ '--done': agent.done / agent.of } as Vars}
              />
              <small>
                {copy.progress(agent.done, agent.of, agent.unit)}
                <b>{copy.was(agent.was)}</b>
              </small>
            </div>
          </div>

          <ul className="en-card en-roster">
            {crew.map((person) => (
              <li key={person}>
                <button type="button" onClick={() => open(person)}>
                  <Face id={person} />
                  <b>{people[person].name}</b>
                  <span className="en-role">{people[person].role}</span>
                </button>
                <Crew person={person} picked={picked} pick={pick} />
              </li>
            ))}
          </ul>

          <p className="en-voice" key={relay.at} aria-hidden="true">
            <time>{relay.at}</time>
            {relay.say}
          </p>

          <div className="en-strip">
            <span>
              <b className="num">{crew.length}</b> 个人
            </span>
            <span data-lit>
              <b className="num">{agents.length}</b> 个 Agent
            </span>
            <span className="en-strip-day">
              {projects.gift.name}等 {Object.keys(projects).length} 个项目
            </span>
            <button type="button" onClick={() => open('me')}>
              <Maximize2 aria-hidden="true" />
              {copy.open}
            </button>
          </div>

          <Bench
            stage={stage}
            view="morning"
            desk={[eyes, 0]}
            label={copy.open}
            tabs={[{ id: 'all', label: overview.tab, icon: 'activity' }]}
            active="all"
            onTab={() => {}}
            size={size}
            rest="off"
            onSize={setSize}
          >
            <Overview
              eyes={eyes}
              onEyes={setEyes}
              settled={settled}
              onSettle={(id) => setSettled([...settled, id])}
            />
          </Bench>
        </>
      }
    >
      {crew.map((person) => {
        const wide = deskBox('morning', person, 'wide');
        const tall = deskBox('morning', person, 'tall');
        return (
          <button
            key={person}
            type="button"
            className="en-desk"
            style={
              {
                '--x': wide.x,
                '--y': wide.y,
                '--w': wide.w,
                '--h': wide.h,
                '--tx': tall.x,
                '--ty': tall.y,
                '--tw': tall.w,
                '--th': tall.h,
              } as Vars
            }
            aria-label={copy.near(people[person].name)}
            onClick={() => open(person)}
          />
        );
      })}
      {crew.map((person) => (
        <div
          key={person}
          className="en-pin"
          data-who={person}
          data-hot={agent.by === person || undefined}
          style={place('morning', headOf(person), 8)}
        >
          <button type="button" tabIndex={-1} onClick={() => open(person)}>
            <Face id={person} />
            <b>{people[person].name}</b>
            <span className="en-role">{people[person].role}</span>
          </button>
          <Crew person={person} picked={picked} pick={pick} />
        </div>
      ))}
    </Scene>
  );
}
