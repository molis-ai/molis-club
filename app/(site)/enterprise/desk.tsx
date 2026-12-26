'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Clock,
  Database,
  MapPin,
  Receipt,
  Search,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  crew,
  flow,
  overview,
  people,
  type StepId,
} from '../../../content/site/enterprise-studio';
import type { Vars } from '../../_site/ui';
import { Bench, type Size } from './bench';
import { forgetTrails, type Place } from './flights';
import { Overview } from './overview';
import { AgentMark, Face, Who, nameOf } from './parts';
import { Scene, place, useStage } from './room';
import { costOf, route } from './studio';
import { headOf } from './views';

// ⑤ 下午：说一句平时怎么走，流程就多一步。然后这一单真的在屋里走一圈：
// 从一个人的屏到下一个人的屏，走过的线留在画上，那就是你们自己的流程。先只读，写回之前停下来问。

const icons: Record<StepId, LucideIcon> = {
  read: Database,
  member: Search,
  quote: Receipt,
  deposit: Wallet,
  plan: Clock,
  address: MapPin,
  confirm: ClipboardCheck,
  write: Database,
};
/** 每一步落在谁的哪块屏上 */
const stops: Record<StepId, Place> = {
  read: 'chen-0',
  member: 'su-1',
  quote: 'me-2',
  deposit: 'su-1',
  plan: 'zhou-0',
  address: 'su-0',
  confirm: 'me-1',
  write: 'me-1',
};

export function Desk() {
  const [added, setAdded] = useState<StepId[]>(['address']);
  const [written, setWritten] = useState(false);
  const [now, setNow] = useState<StepId | null>(null);
  const [tab, setTab] = useState('flow');
  const [size, setSize] = useState<Size>('side');
  const [settled, setSettled] = useState<string[]>([]);
  const stage = useStage('desk');
  const { idle, live, ref } = stage;
  const walking = useRef<AbortController>(null);

  /** 这一单按现在的流程走一圈 */
  const walk = async (steps: StepId[]) => {
    walking.current?.abort();
    if (ref.current) forgetTrails(ref.current);
    const stop = new AbortController();
    walking.current = stop;
    const path = route(steps).filter((step) => step.id !== 'write');
    setNow(path[0].id);
    for (let i = 1; i < path.length; i += 1) {
      await stage.send(
        stops[path[i - 1].id],
        stops[path[i].id],
        {
          text: path[i - 1].id === 'read' ? '企业单 200 盒' : path[i - 1].name,
          keep: true,
          ms: 1500,
        },
        stop.signal,
      );
      if (stop.signal.aborted) return;
      setNow(path[i].id);
      await new Promise((done) => window.setTimeout(done, 420));
      if (stop.signal.aborted) return;
    }
    await new Promise((done) => window.setTimeout(done, 5200));
    if (stop.signal.aborted) return;
    setNow(null);
    if (ref.current) forgetTrails(ref.current);
  };
  const start = useRef(walk);
  useEffect(() => {
    start.current = walk;
  });
  const played = useRef(false);
  useEffect(() => {
    if (!idle || played.current) return;
    const timer = window.setTimeout(() => {
      played.current = true;
      void start.current(['address']);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [idle]);
  useEffect(() => {
    if (!live) walking.current?.abort();
  }, [live]);

  const steps = route(added);
  const last = added.at(-1);
  const said = flow.asks.find((item) => item.step === last);
  /** 窗口里摆三行：刚加的几步优先，再补报价和排产，顺序照流程 */
  const shown = [...added.toReversed(), 'quote', 'plan'].slice(0, 3);
  const rows = steps.filter((step) => shown.includes(step.id));
  const toggle = (step: StepId) => {
    stage.touch();
    setWritten(false);
    const next = added.includes(step)
      ? added.filter((item) => item !== step)
      : [...added, step];
    setAdded(next);
    if (!added.includes(step)) void walk(next);
  };

  return (
    <Scene
      view="desk"
      stage={stage}
      near={size === 'full'}
      below={
        <>
          <div className="en-card en-say">
            <p>
              <Face id="me" />
              <b key={last ?? 'idle'}>{said ? `「${said.say}」` : flow.idle}</b>
            </p>
            {said ? (
              <small aria-live="polite">
                <AgentMark />
                {flow.added(steps.findIndex((step) => step.id === last) + 1)}
              </small>
            ) : null}
            <ul>
              {flow.asks
                .filter((item) => !added.includes(item.step))
                .map((item) => (
                  <li key={item.step}>
                    <button type="button" onClick={() => toggle(item.step)}>
                      {item.say}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
          <Bench
            stage={stage}
            view="desk"
            desk={['me', 1]}
            label={flow.name}
            tabs={[
              { id: 'all', label: overview.tab, icon: 'activity' },
              { id: 'flow', label: flow.name, icon: 'route' },
            ]}
            active={tab}
            onTab={setTab}
            size={size}
            onSize={setSize}
            className="en-b-flow"
          >
            {tab === 'all' ? (
              <Overview
                eyes="me"
                settled={settled}
                onSettle={(id) => setSettled([...settled, id])}
              />
            ) : (
              <div className="en-page en-flow">
                <div>
                  <header>
                    <h3>{flow.name}</h3>
                    <small>
                      <Face id={flow.by} />
                      {people[flow.by].name}
                      {flow.made}
                    </small>
                    <button
                      type="button"
                      className="en-go"
                      onClick={() => {
                        stage.touch();
                        setWritten(!written);
                      }}
                    >
                      {written ? flow.written : flow.confirm}
                    </button>
                  </header>
                  <ol style={{ '--n': steps.length } as Vars}>
                    {steps.map((step) => {
                      const Icon = icons[step.id];
                      const fresh = added.includes(step.id);
                      return (
                        <li
                          key={step.id}
                          data-step={step.id}
                          data-now={now === step.id || undefined}
                          data-fresh={fresh || undefined}
                          data-done={
                            (written &&
                              (step.id === 'confirm' || step.id === 'write')) ||
                            undefined
                          }
                        >
                          <Icon aria-hidden="true" />
                          <b>{step.name}</b>
                          <small>
                            {written && step.id === 'write'
                              ? flow.written
                              : step.note}
                          </small>
                          {fresh ? (
                            <button
                              type="button"
                              aria-label={`${flow.undo}：${step.name}`}
                              onClick={() => toggle(step.id)}
                            >
                              <X aria-hidden="true" />
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                  <div>
                    <dl>
                      {flow.order.map(([term, value]) => (
                        <div key={term}>
                          <dt>{term}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <ul>
                      {rows.map((step) => (
                        <li
                          key={step.id}
                          data-fresh={added.includes(step.id) || undefined}
                        >
                          <span>
                            <Who id={step.who} />
                            {nameOf(step.who)}
                          </span>
                          {step.did}
                          <small>
                            {added.includes(step.id) ? flow.fresh : step.proof}
                          </small>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <section className="en-more">
                    <h4>{flow.sheet}</h4>
                    <table>
                      <tbody>
                        {flow.costs.map(([name, cost, source]) => (
                          <tr key={name}>
                            <th scope="row">{name}</th>
                            <td className="num">¥{cost.toFixed(1)}</td>
                            <td>
                              <small>{source}</small>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <dl>
                      {[costOf(), flow.price, flow.price * flow.boxes].map(
                        (sum, index) => (
                          <div key={flow.sums[index]}>
                            <dt>{flow.sums[index]}</dt>
                            <dd className="num">
                              ¥{sum.toLocaleString('en-US')}
                            </dd>
                          </div>
                        ),
                      )}
                    </dl>
                  </section>
                </div>
                <aside>
                  <h4>{flow.past}</h4>
                  <ol className="en-log">
                    {[
                      ...flow.log,
                      ...added.map((step, index) => [
                        `15:${31 + index * 3}`,
                        '我',
                        flow.say(flow.steps[step].name),
                      ]),
                      ...(written ? [['15:52', '我', flow.written]] : []),
                    ].map(([time, who, did]) => (
                      <li key={did}>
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
        </>
      }
    >
      {crew.map((person) => (
        <div
          key={person}
          className="en-pin"
          data-who={person}
          data-hot={
            (now && (stops[now] as string))?.startsWith(person) || undefined
          }
          style={place('desk', headOf(person), 6)}
        >
          <Face id={person} />
          <b>{people[person].name}</b>
        </div>
      ))}
    </Scene>
  );
}
