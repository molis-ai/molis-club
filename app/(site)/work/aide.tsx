'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import {
  aideCopy as copy,
  clock,
  DECIDE,
  draft,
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
  threads,
  xOf,
  type KnotId,
  type MemoryId,
  type PathId,
} from '../../../content/site/work-assistant';
import { Glyph } from '../../_site/brand-icons';
import { FitStage } from '../../_site/work/story/kit';
import { Act, Frame, Painting } from './frame';

// 个人助理：一幅从黄昏走到清晨的海面。三条项目线，只有放映季那条是亮的，你的注意力停在上面；
// 一粒光（个人助理，没有脸）在暗处走，从书店那条线牵出两根线，在你按下去之前打成结。
// 早上只递来一件事：三条路、按你的口吻备好的稿；选哪条，右半边跟着重画。
// 没有脚本或要求减少动态时停在清晨。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const at = (x: number, y: number): Vars => ({ '--x': x, '--y': y });
const noop = () => () => {};
const PLAY_MS = 11000;
const chatAt = pointOf(night[2]);
const promiseAt = pointOf(night[3]);
const THREADS = {
  chat: `M${chatAt[0]} ${chatAt[1]} C${chatAt[0] + 170} ${chatAt[1] + 14}, ${DECIDE.x - 170} ${DECIDE.y + 96}, ${DECIDE.x} ${DECIDE.y}`,
  promise: `M${promiseAt[0]} ${promiseAt[1]} C${promiseAt[0] + 240} ${promiseAt[1] - 64}, ${DECIDE.x - 280} ${DECIDE.y + 34}, ${DECIDE.x} ${DECIDE.y}`,
};

export function AideAct() {
  const root = useRef<HTMLDivElement>(null);
  const ran = useRef(false);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [mem, setMem] = useState(memStart);
  const [picked, setPicked] = useState<PathId | null>(null);
  const [open, setOpen] = useState<KnotId | null>(null);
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
      { threshold: 0.45 },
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

  const toggle = (id: MemoryId) => {
    setMem((old) => ({ ...old, [id]: !old[id] }));
    setSent(false);
    // 原则变了，推荐的那条跟着变
    if (id === 'promise') setPicked(null);
  };

  return (
    <Act id="wo-aide" name="aide" stage="跨项目记忆 · 开发中">
      <Frame className="wo-aide" frameRef={root} data-morning={morning ? '' : undefined}>
        <Painting name="bay-through" at="50% 0" />
        <div className="wo-roll">
          <FitStage width={ROLL.width} height={ROLL.height}>
            <svg viewBox={`0 0 ${ROLL.width} ${ROLL.height}`} aria-hidden="true">
              {lines.map((line) => (
                <g key={line.id} data-lit={line.lit || undefined}>
                  <path d={`M36 ${line.y}H150`} />
                  <path d={`M178 ${line.y}H${ROLL.width - 36}`} />
                </g>
              ))}
              <path className="wo-thread" d={THREADS.chat} pathLength={1} style={{ strokeDashoffset: 1 - thread.chat }} />
              <path className="wo-thread" d={THREADS.promise} pathLength={1} style={{ strokeDashoffset: 1 - thread.promise }} />
              <g className="wo-light" style={{ transform: `translate(${light[0]}px, ${light[1]}px)` }}>
                <circle r="16" />
                <circle r="5.5" />
              </g>
            </svg>
            <p className="wo-clock">
              <small>{now.day}</small>
              {now.time}
            </p>
            {lines.map((line) => (
              <p key={line.id} className="wo-line" style={at(36, line.y)} data-lit={line.lit || undefined}>
                {line.name}
              </p>
            ))}
            <p className="wo-you" style={at(Math.min(xOf(minute), NIGHT.x1), lines[0].y)} aria-hidden="true">
              {copy.you}
              <i />
            </p>
            {night.map((event) => {
              if (minute < event.minute) return null;
              const [x, y] = pointOf(event);
              const knot = event.id in knots ? (event.id as KnotId) : null;
              const body = (
                <>
                  <b>{event.label}</b>
                  {event.note && <small>{event.note}</small>}
                </>
              );
              const props = { className: 'wo-event', 'data-kind': event.kind, 'data-side': event.side, style: at(x, y) };
              return knot ? (
                <button
                  key={event.id}
                  type="button"
                  {...props}
                  aria-expanded={open === knot}
                  onClick={() => setOpen(open === knot ? null : knot)}
                >
                  {body}
                </button>
              ) : (
                <p key={event.id} {...props}>
                  {body}
                </p>
              );
            })}
            {open && (
              <aside
                className="wo-source"
                style={{ left: Math.min(Math.max(20, (open === 'promise' ? PAST_X : open === 'chat' ? chatAt[0] : DECIDE.x) - 40), 920) }}
                data-knot={open}
              >
                <small>
                  {knots[open].from} · {knots[open].when}
                </small>
                {knots[open].said}
                {knots[open].why && <small>{knots[open].why}</small>}
              </aside>
            )}
            {morning && (
              <ul className="wo-after" key={path.id}>
                {path.after.map((item) => (
                  <li
                    key={item.text}
                    style={at(item.x, lines.find((line) => line.id === item.line)?.y ?? 0)}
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

        <section className="wo-one" inert={!morning} aria-label="只有这一件等你">
          <div>
            <h3>{copy.clash}</h3>
            <ol>
              {order.map((id, i) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={path.id === id}
                    onClick={() => {
                      setPicked(id);
                      setSent(false);
                    }}
                  >
                    <b>
                      {paths[id].name}
                      {i === 0 && <i>{rankNote(mem)}</i>}
                      {!paths[id].keepsPromise && <i data-warn="">要失约</i>}
                    </b>
                    <span>{paths[id].cost}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="wo-draft">
            <small>
              写给{paths[path.id].to} · {sent ? copy.sent : '没发'}
            </small>
            <blockquote key={path.id + String(mem.voice)}>{draft(path.id, mem)}</blockquote>
            {!sent && (
              <button type="button" className="wo-go" onClick={() => setSent(true)}>
                {copy.go}
              </button>
            )}
          </div>
        </section>
      </Frame>
      <div className="wo-foot">
        <span className="wo-mem">
          {copy.remembers}
          {memories.map((item) => (
            <button key={item.id} type="button" role="switch" aria-checked={mem[item.id]} onClick={() => toggle(item.id)}>
              {item.text}
            </button>
          ))}
        </span>
        {live && (
          <span className="wo-scrub">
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
            <button
              type="button"
              aria-label={copy.replay}
              title={copy.replay}
              disabled={playing}
              onClick={() => {
                setOpen(null);
                setProgress(0);
                setPlaying(true);
              }}
            >
              <Glyph name="replay" size={14} />
            </button>
          </span>
        )}
        <p aria-live="polite">{copy.final}</p>
      </div>
    </Act>
  );
}
