'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import {
  assistantCopy as copy,
  clock,
  DECIDE,
  draft,
  evening,
  knots,
  lightAt,
  lines,
  memories,
  memStart,
  minuteAt,
  night,
  NIGHT,
  PAST_X,
  paths,
  pointOf,
  rank,
  rankNote,
  ROLL,
  scopes,
  threads,
  xOf,
  type KnotId,
  type MemoryId,
  type PathId,
  type Scope,
} from '../../../content/site/work-assistant';
import { Glyph } from '../../_site/brand-icons';
import { ChapterHead, DemoNote, FitStage } from '../../_site/work/story/kit';

// 个人助理 · 暗线。不是工作台窗口，是一幅从傍晚到清晨的长卷：三条项目线，只有礼盒那条是亮的，
// 你的注意力停在上面；一粒暖光（个人助理，没有脸）在暗处走。它从另外两条线各牵出一根线，
// 在你明早按下去之前打成结。早上只递来一件事：三条路、按你的口吻备好的稿；选哪条，长卷右半边跟着重画。
// 没有脚本或要求减少动态时停在清晨：结已经打好，那一件事和按你的原则排在第一的路都在。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const at = (x: number, y: number): Vars => ({ '--x': x, '--y': y });
const noop = () => () => {};
/** 自己播一遍这一夜要多久 */
const PLAY_MS = 12000;
const [KILN, PROMISE] = [knots.kiln.at, knots.promise.at];
const THREADS = {
  kiln: `M${KILN[0]} ${KILN[1]} C${KILN[0] + 210} ${KILN[1]}, ${DECIDE.x - 150} ${DECIDE.y + 128}, ${DECIDE.x} ${DECIDE.y}`,
  promise: `M${PROMISE[0]} ${PROMISE[1]} C${PROMISE[0] + 230} ${PROMISE[1] - 84}, ${DECIDE.x - 240} ${DECIDE.y + 52}, ${DECIDE.x} ${DECIDE.y}`,
};
const knotOf: Partial<Record<string, KnotId>> = { kiln: 'kiln', promise: 'promise', ask: 'decide' };

export function Assistant() {
  const root = useRef<HTMLElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const ran = useRef(false);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [mem, setMem] = useState(memStart);
  const [picked, setPicked] = useState<PathId | null>(null);
  const [open, setOpen] = useState<KnotId | null>(null);
  const [edited, setEdited] = useState(false);
  const [learned, setLearned] = useState<Scope | null>(null);
  const [sent, setSent] = useState(false);
  // 服务端和没有脚本时是 false：那时不画要脚本才能用的时间条
  const live = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const minute = minuteAt(progress);
  const now = clock(minute);
  const morning = progress >= 1;
  const order = rank(mem);
  const path = paths[picked ?? order[0]];
  const thread = threads(minute);
  const light = lightAt(minute);
  const asleep = minute > 262 && minute < 745;

  const replay = () => {
    setOpen(null);
    setProgress(0);
    setPlaying(true);
  };

  // 第一次进视口，自己把这一夜走一遍
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || ran.current) return;
        ran.current = true;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        setProgress(0);
        setPlaying(true);
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const step = (time: number) => {
      const delta = (time - last) / PLAY_MS;
      last = time;
      setProgress((old) => {
        const next = Math.min(1, old + delta);
        if (next >= 1) setPlaying(false);
        return next;
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // 手机上长卷要横着拖：时间走到哪，就把暖光所在的那一段带进视野
  const lightX = light[0];
  useEffect(() => {
    const node = roll.current;
    if (!node || node.scrollWidth <= node.clientWidth + 1) return;
    node.scrollLeft = (lightX / ROLL.width) * node.scrollWidth - node.clientWidth / 2;
  }, [lightX]);

  const pick = (id: PathId) => {
    setPicked(id);
    setEdited(false);
    setSent(false);
  };
  const toggle = (id: MemoryId) => {
    setMem((old) => ({ ...old, [id]: !old[id] }));
    setSent(false);
    if (id === 'voice') setEdited(false);
    // 原则变了，推荐的那条跟着变：不替访客留着旧的选择
    if (id === 'promise') setPicked(null);
  };

  return (
    <section className="m-ws-chapter wa" id="hw-assistant" data-chapter="assistant" ref={root}>
      <div className="m-ws-wrap">
        <ChapterHead id="assistant" />
        <div className="wa-roll" ref={roll} data-morning={morning || undefined} data-sent={sent || undefined}>
          <FitStage width={ROLL.width} height={ROLL.height}>
            <svg className="wa-ink" viewBox={`0 0 ${ROLL.width} ${ROLL.height}`} aria-hidden="true">
              <defs>
                <linearGradient id="wa-night" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#f7dcc9" />
                  <stop offset="0.3" stopColor="#ebe4ea" />
                  <stop offset="0.72" stopColor="#e8e6ee" />
                  <stop offset="1" stopColor="#f8f0de" />
                </linearGradient>
              </defs>
              <rect className="wa-nightband" x={NIGHT.x0} y={64} width={NIGHT.x1 - NIGHT.x0} height={ROLL.height - 96} rx={22} />
              <line className="wa-nowline" x1={xOf(minute)} x2={xOf(minute)} y1={64} y2={ROLL.height - 32} />
              <line className="wa-morrow" x1={DECIDE.x} x2={DECIDE.x} y1={64} y2={ROLL.height - 32} />
              {lines.map((line) => (
                <g key={line.id} data-lit={line.lit || undefined}>
                  <path className="wa-line" d={`M${PAST_X - 46} ${line.y} H${PAST_X + 44}`} />
                  <path className="wa-line wa-gap" d={`M${PAST_X + 52} ${line.y} H${NIGHT.x0 - 14}`} />
                  <path className="wa-line" d={`M${NIGHT.x0 - 8} ${line.y} H${ROLL.width - 24}`} />
                </g>
              ))}
              <path className="wa-thread" d={THREADS.kiln} pathLength={1} style={{ strokeDashoffset: 1 - thread.kiln }} />
              <path className="wa-thread" d={THREADS.promise} pathLength={1} style={{ strokeDashoffset: 1 - thread.promise }} />
              {thread.tied && (
                <g className="wa-knot">
                  <circle cx={DECIDE.x - 5} cy={DECIDE.y} r={8} />
                  <circle cx={DECIDE.x + 5} cy={DECIDE.y} r={8} />
                </g>
              )}
              <g className="wa-light" style={{ transform: `translate(${light[0]}px, ${light[1]}px)` }}>
                <circle r={17} />
                <circle r={6} />
              </g>
            </svg>

            <p className="wa-clock">
              <small>{now.day}</small>
              {now.time}
            </p>
            <ol className="wa-evening">
              {evening.map((item) => (
                <li key={item.label} style={at(xOf(item.minute), 0)} data-on={minute >= item.minute || undefined}>
                  {item.label}
                </li>
              ))}
            </ol>
            <p className="wa-zone" style={at(PAST_X, 0)}>
              {copy.past}
            </p>
            <p className="wa-zone" style={at(DECIDE.x + 34, 0)}>
              {copy.after}
            </p>
            {lines.map((line) => (
              <p key={line.id} className="wa-name" style={at(40, line.y)} data-lit={line.lit || undefined}>
                {line.name}
              </p>
            ))}

            <p
              className="wa-you"
              style={at(Math.min(xOf(minute), NIGHT.x1), lines[0].y)}
              data-asleep={asleep || undefined}
            >
              {copy.you}
              <i />
            </p>

            {night.map((event) => {
              if (minute < event.minute) return null;
              const [x, y] = pointOf(event);
              const knot = knotOf[event.id];
              const body = (
                <>
                  <b>{event.label}</b>
                  <small>{event.note}</small>
                </>
              );
              return knot ? (
                <button
                  key={event.id}
                  type="button"
                  className="wa-event"
                  data-kind={event.kind}
                  data-side={event.side}
                  style={at(x, y)}
                  aria-expanded={open === knot}
                  onClick={() => setOpen(open === knot ? null : knot)}
                >
                  {body}
                </button>
              ) : (
                <p key={event.id} className="wa-event" data-kind={event.kind} data-side={event.side} style={at(x, y)}>
                  {body}
                </p>
              );
            })}

            {open && (
              <aside className="wa-source" style={at(knots[open].at[0], knots[open].at[1])} data-knot={open}>
                <small>
                  {knots[open].from} · {knots[open].when}
                </small>
                <p>{knots[open].said}</p>
                {knots[open].why && <small>{knots[open].why}</small>}
                {open === 'decide' && <small>{copy.math}</small>}
              </aside>
            )}

            {morning && (
              <ul className="wa-after" key={path.id}>
                {path.after.map((item, i) => (
                  <li
                    key={item.text}
                    style={{ ...at(item.x, lines.find((line) => line.id === item.line)?.y ?? 0), '--i': i } as Vars}
                    data-changed={item.changed || undefined}
                  >
                    <small>{item.date}</small>
                    {item.text}
                  </li>
                ))}
              </ul>
            )}
          </FitStage>
        </div>

        {live && (
          <div className="wa-scrub">
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              aria-label="拖动这一夜的时间"
              aria-valuetext={now.day + ' ' + now.time}
              onChange={(event) => {
                // 访客自己拖过时间，就不再替他从头播
                ran.current = true;
                setPlaying(false);
                setProgress(Number(event.target.value) / 1000);
              }}
            />
            <button type="button" className="m-ws-btn" data-ghost="" onClick={replay} disabled={playing}>
              <Glyph name="replay" size={13} />
              {copy.replay}
            </button>
          </div>
        )}

        <div className="wa-hand" inert={!morning} data-wait={!morning || undefined}>
          <section className="wa-mem" aria-label={copy.remembers}>
            <h4>{copy.remembers}</h4>
            <ul>
              {memories.map((item) => (
                <li key={item.id} data-off={!mem[item.id] || undefined}>
                  <span>
                    <small>
                      {item.kind} · {item.scope}
                    </small>
                    {item.text}
                  </span>
                  <button type="button" role="switch" aria-checked={mem[item.id]} onClick={() => toggle(item.id)}>
                    {mem[item.id] ? copy.on : copy.off}
                  </button>
                </li>
              ))}
              {learned && learned !== '不用记' && (
                <li data-new="">
                  <span>
                    <small>刚学到 · {learned}</small>
                    {path.lesson}
                  </span>
                </li>
              )}
            </ul>
          </section>

          <section className="wa-one" aria-label={copy.one}>
            <h4>{copy.one}</h4>
            <p>{copy.clashLine}</p>
            <small>{copy.math}</small>
            <ol>
              {order.map((id, i) => {
                const item = paths[id];
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={path.id === id} onClick={() => pick(id)}>
                      <b>{item.name}</b>
                      <span>{item.cost}</span>
                      <em>
                        {i === 0 && <i data-first="">{rankNote(mem)}</i>}
                        {!item.keepsPromise && <i data-warn="">要改口</i>}
                        {item.outward && <i>对外</i>}
                      </em>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="wa-draft" aria-label="备好的稿">
            <h4>
              写给 {path.to}
              <i data-sent={sent || undefined}>{sent ? copy.sent : copy.unsent}</i>
            </h4>
            <blockquote key={path.id + mem.voice + edited}>{draft(path.id, mem, edited)}</blockquote>
            <small>{mem.voice ? '按你的口吻写的' : '通用写法：它不记得你怎么说话'}</small>
            {edited && learned === null && !sent && (
              <p className="wa-learn">
                {copy.learn}
                {scopes.map((scope) => (
                  <button key={scope} type="button" onClick={() => setLearned(scope)}>
                    {scope}
                  </button>
                ))}
              </p>
            )}
            {sent ? (
              <p className="wa-final">{copy.final}</p>
            ) : (
              <footer>
                <button type="button" className="m-ws-btn" onClick={() => setSent(true)}>
                  {path.go}
                </button>
                {mem.voice && !edited && (
                  <button
                    type="button"
                    className="m-ws-btn"
                    data-ghost=""
                    onClick={() => {
                      setEdited(true);
                      setLearned(null);
                    }}
                  >
                    {copy.edit}
                  </button>
                )}
              </footer>
            )}
          </section>
        </div>
        <DemoNote />
      </div>
    </section>
  );
}
