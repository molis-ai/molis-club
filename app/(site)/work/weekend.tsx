'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { workTerms } from '../../../content/site/work';
import {
  morningChecks,
  season,
  seasonWorld,
  stops,
} from '../../../content/site/work-season';
import { Glyph } from '../../_site/brand-icons';
import { Workbench } from '../../_site/work/story/kit';
import { useReducedMotion } from '../../_site/work/story/motion';
import { Deck, Ripple } from './deck';
import { Foot, Frame } from './frame';
import { type Flow, Valley } from './valley';

const TABS = [
  { id: 'home', label: workTerms.home, icon: 'home' },
  { id: 'deck', label: '放映季方案', icon: 'slides' },
  { id: 'sheet', label: '报价表', icon: 'table' },
  { id: 'cal', label: '档期', icon: 'cal' },
] as const;

const LAST = stops.length - 1;
const items = stops.map((stop) => ({ id: stop.id, name: stop.at }));
const noop = () => () => {};

/** 第 1 幕（开屏总览）：周五 16:02 到周一 08:50，四拍自动演完并停在清晨定格帧。 */
export function Weekend() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const ran = useRef(false);
  // 服务端、无脚本与减少动态时直接落定在周一清晨
  const [at, setAt] = useState(LAST);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const live = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  // 第一次进视口，从周五下午四点起自动走一遍
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || ran.current) return;
        ran.current = true;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          return;
        setAt(0);
        setPlaying(true);
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || reduced) return;
    if (at >= LAST) {
      const done = window.setTimeout(() => setPlaying(false), 0);
      return () => window.clearTimeout(done);
    }
    const timer = window.setTimeout(() => {
      flow.current?.(12);
      setAt((old) => Math.min(LAST, old + 1));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [playing, at, reduced]);

  const stop = stops[at];
  const world = {
    ...seasonWorld,
    matters: {
      turn: stop.id === 'decide' ? ['砍哪儿：六场留四场'] : [],
      now: stop.id === 'night' ? ['跟着改 · 八处'] : [],
      done: stop.id === 'ready' ? ['八处改完，三处报价对得上'] : [],
    },
  };

  return (
    <>
      <Frame className="wo-weekend" frameRef={root} data-beat={stop.id}>
        <Valley id={0} ref={flow} eager />
        <div className="wo-win">
          <Workbench
            tabs={TABS}
            active="deck"
            decorative
            label="一个周末里的工作台"
            world={world}
          >
            <div className="wo-pane">
              <Deck state={at === 0 ? 'old' : at === 1 ? 'marked' : 'new'} />
              <aside key={stop.id} className="wo-beat-aside">
                {stop.id === 'hit' && (
                  <p className="wo-msg">
                    <small>{season.contact} · 客户群 16:02</small>
                    {season.message}
                  </p>
                )}
                {stop.id === 'decide' && (
                  <div className="wo-note-card" data-tone="amber">
                    <small>你的决定</small>
                    <b>留四场，麦田和牧场放明年</b>
                    <p>预算落在 56 万以内，其余八处交由工作台同步更新。</p>
                  </div>
                )}
                {stop.id === 'night' && <Ripple rolling />}
                {stop.id === 'ready' && (
                  <div className="wo-note-card" data-tone="ok">
                    <small>周一 08:50 · 已改妥</small>
                    <b>改好了，等你过目</b>
                    <ul>
                      {morningChecks.map((text) => (
                        <li key={text}>
                          <Glyph name="check" size={12} />
                          <span>{text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </Workbench>
        </div>
      </Frame>
      <Foot items={items} active={stop.id} line={stop.line}>
        {live && !playing && !reduced && (
          <button
            type="button"
            className="wo-replay"
            aria-label="重看这一遍"
            title="重看这一遍"
            onClick={() => {
              flow.current?.(14);
              setAt(0);
              setPlaying(true);
            }}
          >
            <Glyph name="replay" size={13} />
          </button>
        )}
      </Foot>
    </>
  );
}
