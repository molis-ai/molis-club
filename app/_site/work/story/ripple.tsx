'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { assistantName, people } from '../../../../content/site/work-story/home-work';
import {
  rippleCase,
  rippleCount,
  rippleDecided,
  rippleOwnerName,
  rippleReply,
  type RippleItem,
  type RippleItemId,
  type RippleOption,
} from '../../../../content/site/work-story/home-ripple';
import {
  AgentMark,
  Avatar,
  ChapterHead,
  DemoNote,
  FitStage,
  Glyph,
  Workbench,
  type GlyphName,
} from './kit';
import { useReducedMotion, useSeen } from './motion';
import './ripple.css';

// 「从 IM 到工作」：群里一句话，牵连到的八处各自找到该办的人和 Agent 并开工，只有一处停下等我。
// 到了才播一次，不跟滚动；播完停在等我定的画面。服务端、减少动态时直接是播完的样子。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const C = rippleCase;

const ICON: Record<RippleItemId, GlyphName> = {
  pack: 'package',
  hero: 'images',
  cost: 'table',
  price: 'tag',
  presale: 'doc',
  card: 'mail',
  letter: 'stamp',
  reserve: 'users',
};

/** 图的逻辑画布 916×616：源点在左，七张卡分两列错开，停下那张横在下面 */
const MAP = { w: 916, h: 616 };
const SRC = { x: 66, y: 198 };
const CARD_H = 62;
const GATE_ANCHOR = 40;
const SPOT: Record<RippleItemId, { x: number; y: number; w: number }> = {
  pack: { x: 172, y: 40, w: 316 },
  hero: { x: 172, y: 124, w: 316 },
  cost: { x: 172, y: 208, w: 316 },
  price: { x: 172, y: 292, w: 316 },
  presale: { x: 548, y: 82, w: 320 },
  card: { x: 548, y: 166, w: 320 },
  letter: { x: 548, y: 250, w: 320 },
  reserve: { x: 172, y: 398, w: 696 },
};

function linkPath(item: RippleItem) {
  const spot = SPOT[item.id];
  if (item.gate) {
    const y = spot.y + GATE_ANCHOR;
    return `M${SRC.x} ${SRC.y} C ${SRC.x} ${SRC.y + 150}, ${SRC.x + 30} ${y}, ${spot.x} ${y}`;
  }
  const y = spot.y + CARD_H / 2;
  const mid = SRC.x + (spot.x - SRC.x) * 0.5;
  return `M${SRC.x} ${SRC.y} C ${mid} ${SRC.y}, ${mid} ${y}, ${spot.x} ${y}`;
}

/**
 * 播放的节拍。第 1–3 拍是三条消息，第 4 拍助理回话、源点亮起，
 * 第 5–12 拍八处依次连上，最后一拍给出计数。
 */
const MSG_BEATS = 3;
const ACK_BEAT = MSG_BEATS + 1;
const FIRST_ITEM_BEAT = ACK_BEAT + 1;
const LAST_BEAT = FIRST_ITEM_BEAT + C.items.length;
const BEAT_AT = [
  300,
  1050,
  1850,
  2650,
  ...C.items.map((_, k) => 3000 + k * 200),
  3000 + C.items.length * 200 + 250,
];
const FOLLOW_AT = [450, 1000, 1550];

function OwnerMark({ item }: { item: RippleItem }) {
  return item.owner.kind === 'agent' ? (
    <AgentMark size={15} />
  ) : (
    <Avatar id={item.owner.id} size={15} />
  );
}

export function Ripple() {
  const chatRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const seen = useSeen(chatRef, 0.35);
  /** 播到第几拍；null 是还没开始播 */
  const [beat, setBeat] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [choice, setChoice] = useState<RippleOption['id'] | null>(null);
  const [followed, setFollowed] = useState(0);

  useEffect(() => {
    if (reduced || !seen) return;
    const timers = BEAT_AT.map((ms, i) => setTimeout(() => setBeat(i + 1), ms));
    return () => timers.forEach((t) => clearTimeout(t));
  }, [reduced, seen, run]);

  useEffect(() => {
    if (reduced || !choice) return;
    const timers = FOLLOW_AT.map((ms, i) => setTimeout(() => setFollowed(i + 1), ms));
    return () => timers.forEach((t) => clearTimeout(t));
  }, [reduced, choice]);

  const at = reduced ? LAST_BEAT : (beat ?? 0);
  const shown = (n: number) => (at >= n ? '' : undefined);
  const option = C.gate.options.find((o) => o.id === choice) ?? null;
  const followedNow = reduced ? C.gate.followUps.length : followed;
  const [running, waiting] = rippleCount(option !== null).split(' · ');

  const choose = (id: RippleOption['id']) => {
    setFollowed(0);
    setChoice(id);
  };
  const redo = () => {
    setChoice(null);
    setFollowed(0);
  };
  const replay = () => {
    redo();
    setBeat(0);
    setRun((n) => n + 1);
  };

  return (
    <section className="m-ws-chapter" id="hw-ripple" data-chapter="ripple">
      <div className="m-ws-wrap">
        <ChapterHead id="ripple" />
        <FitStage>
          <Workbench
            tabs={[
              { id: 'home', label: C.tabs.home, icon: 'home' },
              { id: 'chat', label: C.tabs.chat, icon: 'chat' },
            ]}
            active="chat"
            label={`${C.group}：${C.source}，${C.title}`}
          >
            <div className="m-wsr" data-live={reduced ? undefined : ''}>
              {/* ---- 左：群聊 ---- */}
              <section className="m-wsr-chat" ref={chatRef} aria-label={C.group}>
                <header className="m-wsr-h">
                  <b>{C.group}</b>
                  <span>{C.groupMeta}</span>
                </header>
                <ol className="m-wsr-msgs">
                  {C.messages.map((m, k) => (
                    <li key={m.time} className="m-wsr-msg" data-step="" data-in={shown(k + 1)}>
                      <Avatar id={m.who} size={26} />
                      <div>
                        <p className="m-wsr-who">
                          {people[m.who].name} · {people[m.who].role} <time>{m.time}</time>
                        </p>
                        <p className="m-wsr-bub">{m.text}</p>
                      </div>
                    </li>
                  ))}
                  <li className="m-wsr-msg" data-step="" data-in={shown(MSG_BEATS)}>
                    <Avatar id="me" size={26} />
                    <div>
                      <p className="m-wsr-who">
                        {people.me.name} <time>{C.command.time}</time>
                      </p>
                      <p className="m-wsr-bub" data-mine="">
                        <span className="m-wsr-at">{C.command.mention}</span>
                        {C.command.text}
                      </p>
                    </div>
                  </li>
                  <li className="m-wsr-msg" data-step="" data-in={shown(ACK_BEAT)}>
                    <AgentMark size={26} />
                    <div>
                      <p className="m-wsr-who">
                        {assistantName} <time>{C.ack.time}</time>
                      </p>
                      <div className="m-wsr-bub" data-ai="">
                        <p>{C.ack.text}</p>
                        <p className="m-wsr-sum num" data-step="" data-in={shown(LAST_BEAT)}>
                          {option ? (
                            <span className="m-wsr-tick" aria-hidden="true" />
                          ) : (
                            <span className="m-wsr-spin" aria-hidden="true" />
                          )}
                          <span>
                            {running}
                            {waiting && <em> · {waiting}</em>}
                          </span>
                        </p>
                      </div>
                    </div>
                  </li>
                  {option && (
                    <li className="m-wsr-msg m-wsr-msg-late" aria-live="polite">
                      <AgentMark size={26} />
                      <div>
                        <p className="m-wsr-bub" data-ai="">
                          {rippleReply(option)}
                        </p>
                      </div>
                    </li>
                  )}
                </ol>
                {!reduced && (
                  <button
                    type="button"
                    className="m-wsr-replay"
                    data-step=""
                    data-in={shown(LAST_BEAT)}
                    onClick={replay}
                  >
                    <Glyph name="replay" size={13} />
                    {C.replay}
                  </button>
                )}
              </section>

              {/* ---- 右：牵连到的八处 ---- */}
              <section className="m-wsr-side" aria-label={`${C.source}，${C.title}`}>
                <header className="m-wsr-h" data-step="" data-in={shown(ACK_BEAT)}>
                  <b>{C.source}</b>
                  <span>{C.title}</span>
                  <output
                    className="m-wsr-count num"
                    aria-live="polite"
                    data-step=""
                    data-in={shown(LAST_BEAT)}
                  >
                    {running}
                    {waiting && <em> · {waiting}</em>}
                  </output>
                </header>
                <div className="m-wsr-map">
                  <svg
                    className="m-wsr-links"
                    viewBox={`0 0 ${MAP.w} ${MAP.h}`}
                    aria-hidden="true"
                    focusable="false"
                  >
                    {C.items.map((item, k) => {
                      const d = linkPath(item);
                      const held = item.gate && !option;
                      return (
                        <g key={item.id} data-held={held ? '' : undefined}>
                          <path
                            className="m-wsr-link"
                            d={d}
                            pathLength={1}
                            data-in={shown(FIRST_ITEM_BEAT + k)}
                          />
                          {!held && (
                            <path
                              className="m-wsr-beam"
                              d={d}
                              pathLength={1}
                              data-in={shown(FIRST_ITEM_BEAT + k)}
                              style={{ animationDelay: `${-k * 0.37}s` }}
                            />
                          )}
                        </g>
                      );
                    })}
                  </svg>
                  <div
                    className="m-wsr-src"
                    data-step=""
                    data-in={shown(ACK_BEAT)}
                    style={{ left: SRC.x, top: SRC.y }}
                    aria-hidden="true"
                  >
                    <i />
                    <i />
                    <i />
                    <b />
                  </div>
                  <span
                    className="m-wsr-src-tag"
                    data-step=""
                    data-in={shown(ACK_BEAT)}
                    style={{ left: SRC.x, top: SRC.y + 28 }}
                  >
                    {C.source}
                  </span>
                  <ul className="m-wsr-nodes">
                    {C.items.map((item, k) => {
                      const spot = SPOT[item.id];
                      const vars: Vars = { '--x': spot.x, '--y': spot.y, '--w': spot.w };
                      const inNow = shown(FIRST_ITEM_BEAT + k);
                      if (!item.gate) {
                        return (
                          <li
                            key={item.id}
                            className="m-wsr-node"
                            data-step=""
                            data-in={inNow}
                            style={vars}
                          >
                            <span className="m-wsr-ic" aria-hidden="true">
                              <Glyph name={ICON[item.id]} size={16} />
                            </span>
                            <div className="m-wsr-tx">
                              <b>{item.name}</b>
                              <span>
                                <OwnerMark item={item} />
                                {rippleOwnerName(item.owner)} · {item.action}
                              </span>
                            </div>
                            {item.owner.kind === 'agent' ? (
                              <span className="m-wsr-spin" aria-hidden="true" />
                            ) : (
                              <span className="m-wsr-handed" aria-hidden="true">
                                <Glyph name="eye" size={14} />
                              </span>
                            )}
                          </li>
                        );
                      }
                      return (
                        <li
                          key={item.id}
                          className="m-wsr-node m-wsr-gate"
                          data-step=""
                          data-in={inNow}
                          data-decided={option ? '' : undefined}
                          style={vars}
                        >
                          <div className="m-wsr-gate-h">
                            <span className="m-wsr-ic" aria-hidden="true">
                              <Glyph name={ICON[item.id]} size={16} />
                            </span>
                            <div className="m-wsr-tx">
                              <b>{item.name}</b>
                              <span>{C.gate.note}</span>
                            </div>
                            {option ? (
                              <button type="button" className="m-wsr-redo" onClick={redo}>
                                {C.gate.redo}
                              </button>
                            ) : (
                              <span className="m-wsr-wait">
                                <i aria-hidden="true" />
                                {C.gate.waiting}
                              </span>
                            )}
                          </div>
                          {option ? (
                            <div className="m-wsr-after" aria-live="polite">
                              <p className="m-wsr-decided">
                                <span className="m-wsr-tick" aria-hidden="true" />
                                <b>{rippleDecided(option)}</b>
                                <span>{option.effect}</span>
                              </p>
                              <ul className="m-wsr-follow">
                                {C.gate.followUps.map((text, n) => (
                                  <li key={text} data-done={followedNow > n ? '' : undefined}>
                                    <span className="m-wsr-tick" aria-hidden="true" />
                                    {text}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : (
                            <div className="m-wsr-opts">
                              {C.gate.options.map((o) => (
                                <button
                                  key={o.id}
                                  type="button"
                                  className="m-wsr-opt"
                                  onClick={() => choose(o.id)}
                                >
                                  <b>{o.label}</b>
                                  <span>{o.effect}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            </div>
          </Workbench>
        </FitStage>
        <DemoNote />
      </div>
    </section>
  );
}
