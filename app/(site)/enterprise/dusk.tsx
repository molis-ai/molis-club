'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { enterprise } from '../../../content/site/enterprise';
import {
  overview,
  payment as copy,
  people,
  type Approver,
} from '../../../content/site/enterprise-studio';
import { Bench, type Size } from './bench';
import type { Place } from './flights';
import { Overview } from './overview';
import { AgentMark, Face } from './parts';
import { Scene, place, useOnce, useStage } from './room';
import {
  approve,
  approversOf,
  force,
  isPaid,
  paymentStart,
  refuse,
  setPolicy,
  waitingOn,
  type Payment,
} from './studio';
import { gardenAt, glassAt, headOf } from './views';

// ⑥ 傍晚：窗外就是外面。Agent 想直接把货款付出去，飞到玻璃前被拦回来；
// 付款单送到指定的人屏上，等人点头，才飞出窗去。换个人批、要两个人批，都跟着变。

const name = (person: Approver) => people[person].name;
const seat: Record<Approver, Place> = { me: 'me-1', zhou: 'zhou-1' };
const bill = `付陶坊 ${copy.amount}`;

export function Dusk() {
  // 没有 JS 时停在「Agent 试过一次，被拦下」的样子
  const [state, setState] = useState<Payment>({ ...paymentStart, tries: 1 });
  const [tab, setTab] = useState('pay');
  const [size, setSize] = useState<Size>('side');
  const [settled, setSettled] = useState<string[]>([]);
  const stage = useStage('dusk');

  const attempt = async () => {
    // 撞上玻璃的那一刻就写下「拦下了」；减少动态时没有飞，直接写
    let hit = false;
    const block = () => {
      if (!hit) setState(force);
      hit = true;
    };
    await stage.send('zhou-0', glassAt, {
      text: bill,
      tone: '#b0463c',
      stop: block,
      lift: 0.5,
      ms: 1500,
    });
    block();
  };
  useOnce(
    stage.idle,
    () => setState((now) => ({ ...now, tries: 0 })),
    () =>
      void attempt().then(() =>
        stage.send('zhou-0', 'me-1', { text: bill, face: 'zhou', lift: 0.8 }),
      ),
    1200,
  );
  const act = (change: (now: Payment) => Payment) => {
    stage.touch();
    const next = change(state);
    const was = waitingOn(state);
    const then = waitingOn(next);
    setState(next);
    if (isPaid(next) && !isPaid(state) && was)
      void stage.send(seat[was], gardenAt, {
        text: bill,
        face: was,
        tone: '#2e7f63',
        lift: 0.6,
        ms: 2600,
      });
    else if (then && was && then !== was)
      void stage.send(seat[was], seat[then], {
        text: bill,
        face: was,
        lift: 0.8,
      });
  };

  const list = approversOf(state.policy);
  const waiting = waitingOn(state);
  const paid = isPaid(state);
  const over = paid || state.returned;

  return (
    <>
      <Scene
        view="dusk"
        stage={stage}
        near={size === 'full'}
        below={
          <>
            <Bench
              stage={stage}
              view="dusk"
              desk={[waiting ?? 'me', 1]}
              label={copy.tab}
              tabs={[
                { id: 'all', label: overview.tab, icon: 'activity' },
                { id: 'pay', label: copy.tab, icon: 'receipt' },
              ]}
              active={tab}
              onTab={setTab}
              size={size}
              onSize={setSize}
              className="en-b-pay"
            >
              {tab === 'all' ? (
                <Overview
                  eyes={waiting ?? 'me'}
                  settled={settled}
                  onSettle={(id) => setSettled([...settled, id])}
                />
              ) : (
                <div className="en-page en-pay">
                  <div>
                    <header>
                      <b>{copy.amount}</b>
                      <small>{copy.detail}</small>
                    </header>
                    <ol>
                      {copy.before.map((step) => (
                        <li key={step.did} data-state="ok">
                          <AgentMark />
                          <div>
                            <b>{step.did}</b>
                            <small>
                              {step.who} · {step.at}
                            </small>
                          </div>
                        </li>
                      ))}
                      {list.map((person) => {
                        const agreed = state.votes.includes(person);
                        return (
                          <li
                            key={person}
                            data-state={
                              agreed ? 'ok' : state.returned ? 'off' : 'wait'
                            }
                          >
                            <Face id={person} />
                            <div>
                              <b>
                                {agreed
                                  ? copy.agreed(name(person))
                                  : copy.wait(name(person))}
                              </b>
                              <small>
                                {list.length > 1
                                  ? copy.votes(state.votes.length, list.length)
                                  : copy.only}
                              </small>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                    <section className="en-more">
                      <h4>{copy.match}</h4>
                      <table>
                        <thead>
                          <tr>
                            {copy.papers.map((paper) => (
                              <th key={paper} scope="col">
                                {paper}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {copy.rows.map(([term, ...cells]) => (
                            <tr key={term}>
                              <th scope="row">{term}</th>
                              {cells.map((cell, index) => (
                                <td key={index} className="num">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                    <footer aria-live="polite">
                      {over ? (
                        <>
                          <b data-paid={paid || undefined}>
                            {paid ? copy.paid : copy.returned}
                          </b>
                          <button
                            type="button"
                            className="en-soft"
                            onClick={() =>
                              act((now) => ({
                                ...now,
                                votes: [],
                                returned: false,
                              }))
                            }
                          >
                            {copy.again}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="en-go"
                            onClick={() => act((now) => approve(now, waiting!))}
                          >
                            {copy.approve}
                          </button>
                          <button
                            type="button"
                            className="en-soft"
                            onClick={() => act(refuse)}
                          >
                            {copy.refuse}
                          </button>
                          <small>{copy.final}</small>
                        </>
                      )}
                    </footer>
                  </div>
                  <aside>
                    <h4>{copy.past}</h4>
                    <ol className="en-log">
                      {[
                        ...copy.before.map((step) => [
                          step.at,
                          step.who,
                          step.did,
                        ]),
                        ...(state.tries
                          ? [['16:04', copy.agent, copy.tried]]
                          : []),
                        ...state.votes.map((person, index) => [
                          `16:${20 + index * 6}`,
                          name(person),
                          copy.approve,
                        ]),
                        ...(paid ? [['16:30', copy.agent, copy.paid]] : []),
                        ...(state.returned
                          ? [['16:22', name(list[0]), copy.refuse]]
                          : []),
                      ].map(([time, who, did]) => (
                        <li key={who + did}>
                          <time>{time}</time>
                          <span>
                            <b>{who}</b>
                            {did}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </aside>
                </div>
              )}
            </Bench>

            <div className="en-card en-policy">
              <h3 id="en-policy">{copy.ask}</h3>
              <div>
                {copy.policies.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={state.policy === item.id}
                    aria-describedby="en-policy"
                    onClick={() => act((now) => setPolicy(now, item.id))}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="en-card en-force"
              data-hit={state.tries || undefined}
            >
              <p>
                <AgentMark />
                <b>{state.tries ? copy.forceTitle : copy.agent}</b>
              </p>
              <div aria-live="polite">
                {state.tries ? (
                  <div key={state.tries}>
                    <h3>
                      <Lock aria-hidden="true" />
                      {copy.blocked}
                    </h3>
                    <small>{copy.logged}</small>
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                className="en-soft"
                onClick={() => {
                  stage.touch();
                  void attempt();
                }}
              >
                {copy.force}
              </button>
            </div>
          </>
        }
      >
        {(['me', 'zhou'] as const).map((person) => (
          <div
            key={person}
            className="en-pin"
            data-who={person}
            data-hot={waiting === person || undefined}
            style={place('dusk', headOf(person), 6)}
          >
            <Face id={person} />
            <b>{people[person].name}</b>
          </div>
        ))}
      </Scene>
      <dl className="en-bounds">
        {enterprise.dusk.bounds.map(([term, line]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{line}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
