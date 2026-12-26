'use client';

import { useState } from 'react';
import {
  crew,
  overview as copy,
  people,
  waiting,
  type PersonId,
} from '../../../content/site/enterprise-studio';
import { Bench, type Size } from './bench';
import { Overview } from './overview';
import { Face } from './parts';
import { Scene, place, useStage } from './room';
import { agentOf } from './studio';
import { headOf } from './views';

// ② 上午：指挥室。完整的工作台摊在屋子前面，四个项目、二十四条线一眼看完，只有三件等主理人定。
// 点屋里的人或左边的名字，工作台从那个人的屏上重新展开；定下一件，纸条就飞回手上带着这件事的那块屏。

export function Command() {
  const [eyes, setEyes] = useState<PersonId>('me');
  const [settled, setSettled] = useState<string[]>([]);
  const [size, setSize] = useState<Size>('side');
  const stage = useStage('command', 0.25);
  const look = (person: PersonId) => {
    stage.touch();
    setEyes(person);
  };
  const settle = (id: string) => {
    stage.touch();
    setSettled([...settled, id]);
    const item = waiting.find((one) => one.id === id)!;
    const agent = agentOf(item.agent);
    const from = agent.by === eyes && agent.screen === 0 ? 1 : 0;
    void stage.send(`${eyes}-${from}`, `${agent.by}-${agent.screen}`, {
      text: `${copy.settled}：${item.title.split('，')[0]}`,
      face: eyes,
      lift: 0.6,
      ms: 1900,
    });
  };

  return (
    <Scene
      view="command"
      stage={stage}
      near={size === 'full'}
      below={
        <Bench
          stage={stage}
          view="command"
          desk={[eyes, 0]}
          label={copy.tab}
          tabs={[{ id: 'all', label: copy.tab, icon: 'activity' }]}
          active="all"
          onTab={() => {}}
          size={size}
          onSize={setSize}
          className="en-b-all"
        >
          <Overview
            eyes={eyes}
            onEyes={look}
            settled={settled}
            onSettle={settle}
          />
        </Bench>
      }
    >
      {crew.map((person) => (
        <div
          key={person}
          className="en-pin"
          data-who={person}
          data-eyes={eyes === person || undefined}
          style={place('command', headOf(person), 7)}
        >
          <button
            type="button"
            aria-pressed={eyes === person}
            aria-label={copy.see(people[person].name)}
            onClick={() => look(person)}
          >
            <Face id={person} />
            <b>{people[person].name}</b>
          </button>
        </div>
      ))}
    </Scene>
  );
}
