'use client';

import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  firstDay as copy,
  overview,
  people,
  ways,
  type WayKind,
} from '../../../content/site/enterprise-studio';
import type { Vars } from '../../_site/ui';
import { Bench, type Size } from './bench';
import { AgentMark, Face } from './parts';
import { Scene, place, useStage } from './room';
import { firstWays, wayOf } from './studio';
import { headOf, newcomerAt, stickyAt } from './views';

// ④ 下午：大白板上每张便签是一条做法。点一张，它从板上飞到唐可的屏里；左下写着谁定的、为什么定。
// 右边是唐可第一天的工作台：用得上的几条已经在手边，展开能看到全队的做法。

const kinds = [...new Set(ways.map((way) => way.kind))] as WayKind[];

/** 全队的做法，按种类排 */
function Library({
  picked,
  pick,
}: {
  picked: string;
  pick: (id: string) => void;
}) {
  return (
    <div className="en-lib">
      {kinds.map((kind) => (
        <section key={kind}>
          <h4>{kind}</h4>
          <ul>
            {ways
              .filter((way) => way.kind === kind)
              .map((way) => (
                <li key={way.id} style={{ '--c': way.tone } as Vars}>
                  <button
                    type="button"
                    aria-pressed={way.id === picked}
                    onClick={() => pick(way.id)}
                  >
                    {way.name}
                    <Face id={way.by} />
                    <small className="num">{overview.used(way.used)}</small>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Board() {
  const [picked, setPicked] = useState(firstWays[0].id);
  const [tab, setTab] = useState('first');
  const [size, setSize] = useState<Size>('side');
  const stage = useStage('board');
  const { idle } = stage;
  const flying = useRef<AbortController>(null);

  const pick = (id: string, mine = true) => {
    if (mine) stage.touch();
    setPicked(id);
    flying.current?.abort();
    flying.current = new AbortController();
    const way = wayOf(id);
    void stage.send(
      stickyAt(way.at),
      'chen-0',
      { text: way.name, tone: way.tone, note: true, lift: 0.75, ms: 2400 },
      flying.current.signal,
    );
  };
  const show = useRef(pick);
  useEffect(() => {
    show.current = pick;
  });
  useEffect(() => {
    if (!idle) return;
    let index = 0;
    const next = () => {
      show.current(firstWays[index % firstWays.length].id, false);
      index += 1;
    };
    const first = window.setTimeout(next, 700);
    const timer = window.setInterval(next, 4800);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [idle]);

  const way = wayOf(picked);

  return (
    <Scene
      view="board"
      stage={stage}
      near={size === 'full'}
      below={
        <>
          <div className="en-card en-why" aria-live={idle ? 'off' : 'polite'}>
            <div key={way.id}>
              <p>
                <u>{way.kind}</u>
                <b>{way.name}</b>
              </p>
              <h3>
                {copy.why}：{way.why}
              </h3>
              <small>
                <Face id={way.by} />
                {people[way.by].name} · {way.when} · {copy.version(way.version)}
                <span className="num">{overview.used(way.used)}</span>
              </small>
            </div>
          </div>
          <Bench
            stage={stage}
            view="board"
            desk={['chen', 0]}
            owner={
              <>
                <span className="en-newface" aria-hidden="true">
                  {copy.mark}
                </span>
                {copy.name}
              </>
            }
            label={copy.title}
            tabs={[
              { id: 'first', label: '第一天', icon: 'sun' },
              { id: 'library', label: copy.library, icon: 'book' },
            ]}
            active={tab}
            onTab={setTab}
            size={size}
            onSize={setSize}
            className="en-b-first"
          >
            {tab === 'library' ? (
              <div className="en-page">
                <Library picked={picked} pick={pick} />
              </div>
            ) : (
              <div className="en-page en-first">
                <div>
                  <header>
                    <span className="en-newface" aria-hidden="true">
                      {copy.mark}
                    </span>
                    <div>
                      <h3>{copy.title}</h3>
                      <small>{copy.role}</small>
                    </div>
                  </header>
                  <p>{copy.lead}</p>
                  <ul>
                    {firstWays.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={item.id === picked}
                          onClick={() => pick(item.id)}
                        >
                          <u>{item.kind}</u>
                          <span>{item.name}</span>
                          <Face id={item.by} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <section>
                    <h4>{copy.job}</h4>
                    <b>{copy.task}</b>
                    <p key={(way.use ? way : firstWays[0]).id}>
                      <AgentMark />
                      {(way.use ? way : firstWays[0]).use}
                    </p>
                  </section>
                  <footer>
                    <Lock aria-hidden="true" />
                    {copy.hidden}
                  </footer>
                </div>
                <aside>
                  <Library picked={picked} pick={pick} />
                </aside>
              </div>
            )}
          </Bench>
        </>
      }
    >
      <div
        className="en-pin"
        data-who="new"
        data-hot
        style={place('board', newcomerAt, 5)}
      >
        <span className="en-newface" aria-hidden="true">
          {copy.mark}
        </span>
        <b>{copy.name}</b>
      </div>
      <div
        className="en-pin"
        data-who="chen"
        style={place('board', headOf('chen'), 6)}
      >
        <Face id="chen" />
        <b>{people.chen.name}</b>
      </div>
      {ways.map((item) => (
        <button
          key={item.id}
          type="button"
          className="en-sticky"
          style={place('board', stickyAt(item.at))}
          aria-pressed={item.id === picked}
          aria-label={`${item.kind}：${item.name}`}
          onClick={() => pick(item.id)}
        />
      ))}
    </Scene>
  );
}
