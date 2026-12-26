'use client';

import { Check, Lock } from 'lucide-react';
import {
  calendar,
  crew,
  overview as copy,
  people,
  projects,
  type PersonId,
} from '../../../content/site/enterprise-studio';
import type { Vars } from '../../_site/ui';
import { tones } from './flights';
import { Face, Who, nameOf } from './parts';
import {
  craftOf,
  hiddenFrom,
  linesFor,
  ownLines,
  projectIds,
  stateOf,
  tally,
  waitingFor,
} from './studio';

// 总览：一支五人小队同时在做的二十四条线，摊在一张桌面上。
// 换一个人的眼睛，看得见的项目、待确认、右边那一栏都跟着变；做事的人还看得到自己定的做法被用过几次。

const at = (day: number) => ((day / calendar.days) * 100).toFixed(2) + '%';

export function Overview({
  eyes,
  onEyes,
  settled,
  onSettle,
}: {
  eyes: PersonId;
  onEyes?: (person: PersonId) => void;
  settled: readonly string[];
  onSettle: (id: string) => void;
}) {
  const lines = linesFor(eyes);
  const count = tally(eyes, settled);
  const mine = waitingFor(eyes);
  const left = waitingFor(eyes, settled).length;
  const hidden = hiddenFrom(eyes);

  return (
    <div className="en-page en-all">
      <ul className="en-team" aria-label={copy.team}>
        {crew.map((person) => (
          <li key={person} style={{ '--c': tones[person] } as Vars}>
            <button
              type="button"
              aria-pressed={person === eyes}
              aria-label={copy.see(people[person].name)}
              disabled={!onEyes}
              onClick={() => onEyes?.(person)}
            >
              <Face id={person} />
              <span>
                <b>{people[person].name}</b>
                <small>{people[person].role}</small>
              </span>
              <small className="num">{copy.mine(ownLines(person))}</small>
            </button>
          </li>
        ))}
      </ul>

      <div
        className="en-lanes"
        style={{ '--today': at(calendar.today) } as Vars}
      >
        <header aria-hidden="true">
          {calendar.months.map(([name, day]) => (
            <span key={name} style={{ left: at(day) }}>
              {name}
            </span>
          ))}
          <b>{copy.today}</b>
        </header>
        {projectIds.map((project) => {
          const rows = lines.filter((line) => line.project === project);
          if (!rows.length) return null;
          return (
            <section key={project}>
              <h4>{projects[project].name}</h4>
              <ul>
                {rows.map((line) => {
                  const state = stateOf(line, settled);
                  return (
                    <li
                      key={line.id}
                      data-state={state}
                      data-mine={line.by === eyes || undefined}
                      style={
                        {
                          '--c': tones[line.by],
                          '--l': at(line.from),
                          '--w': at(line.to - line.from),
                          '--p': line.part,
                        } as Vars
                      }
                    >
                      <span>
                        <Face id={line.by} />
                        {line.name}
                      </span>
                      <i>
                        <u />
                        <em>{state === 'wait' ? copy.waiting : line.agent}</em>
                      </i>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <aside>
        <div className="en-wait">
          <h4>
            {copy.waiting}
            <b className="num">{left}</b>
          </h4>
          <ul>
            {mine.map((item) => {
              const done = settled.includes(item.id);
              return (
                <li key={item.id} data-done={done || undefined}>
                  <span>
                    <Who id={item.from} />
                    {nameOf(item.from)}
                  </span>
                  <b>{item.title}</b>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => onSettle(item.id)}
                  >
                    {done ? <Check aria-hidden="true" /> : null}
                    {done ? copy.settled : copy.settle}
                    <span className="sr-only">：{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        {eyes === 'me' ? null : (
          <div className="en-craft">
            <h4>{copy.craft}</h4>
            <ul>
              {craftOf(eyes).map((way) => (
                <li key={way.id}>
                  {way.name}
                  <small className="num">{copy.used(way.used)}</small>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="en-rest">
          <p aria-live="polite">{left ? copy.rest : copy.clear}</p>
          <dl>
            {(['run', 'queue', 'done'] as const).map((state) => (
              <div key={state}>
                <dt>{copy.states[state]}</dt>
                <dd className="num">{count[state]}</dd>
              </div>
            ))}
          </dl>
          {hidden ? (
            <small>
              <Lock aria-hidden="true" />
              {copy.hidden(hidden)}
            </small>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
