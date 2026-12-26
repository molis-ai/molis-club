'use client';

import { useEffect, useRef, useState } from 'react';
import { workTerms } from '../../../content/site/work';
import { mail } from '../../../content/site/work-trust';
import { season, seasonWorld, stops, type Stop } from '../../../content/site/work-season';
import { Workbench } from '../../_site/work/story/kit';
import { usePhone, useReducedMotion, useVisible } from '../../_site/work/story/motion';
import { Cursor, Deck, Ripple } from './deck';
import { Foot, Frame, Painting } from './frame';

const TABS = [
  { id: 'home', label: workTerms.home, icon: 'home' },
  { id: 'deck', label: '放映季方案', icon: 'slides' },
  { id: 'sheet', label: '报价表', icon: 'table' },
  { id: 'cal', label: '档期', icon: 'cal' },
] as const;
const hours = ['day', 'dusk', 'night', 'morning'] as const;
const items = stops.map((stop) => ({ id: stop.id, name: stop.at }));

/** 开屏：从周五下午四点到周一早上。工作室的天色和窗口里的方案一起走 */
export function Weekend() {
  const root = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<Stop['id']>('hit');
  const [held, setHeld] = useState(false);
  const [sent, setSent] = useState(false);
  const reduced = useReducedMotion();
  const phone = usePhone();
  const visible = useVisible(root, 0.5);
  const at = stops.findIndex((stop) => stop.id === id);
  const stop = stops[at];
  const go = (next: Stop['id']) => {
    setHeld(true);
    setSent(false);
    setId(next);
  };

  // 没人碰的时候自己走一遍，停在等你点头的周一早上
  const turning = visible && !held && !reduced && !phone && at < stops.length - 1;
  useEffect(() => {
    if (!turning) return;
    const timer = window.setTimeout(() => setId(stops[at + 1].id), 4600);
    return () => window.clearTimeout(timer);
  }, [turning, at]);

  const world = {
    ...seasonWorld,
    matters: {
      turn: id === 'decide' ? ['砍哪儿：六场留四场'] : id === 'send' && !sent ? ['把方案发给沈岚'] : [],
      now: id === 'night' ? ['跟着改 · 八处'] : id === 'relay' ? ['第 7 页 · 小林'] : [],
      done: at > 2 ? ['八处改完，三处报价对得上'] : [],
    },
  };
  return (
    <>
      <Frame className="wo-weekend" frameRef={root} data-hour={stop.hour}>
        {hours.map((hour) => (
          <Painting key={hour} name={`studio-${hour}`} on={hour === stop.hour} at="0 60%" />
        ))}
        <div className="wo-win">
          <Workbench
            tabs={TABS}
            active="deck"
            setDressing={['home', 'sheet', 'cal']}
            onTab={() => {}}
            label="一个周末里的工作台"
            world={world}
          >
            <div className="wo-pane">
              <Deck state={at === 0 ? 'old' : at === 1 ? 'marked' : 'new'}>
                {id === 'relay' && <Cursor name="小林" />}
              </Deck>
              <aside>
                {id === 'hit' && (
                  <p className="wo-msg">
                    <small>{season.contact} · 客户群 16:02</small>
                    {season.message}
                  </p>
                )}
                {id === 'decide' && (
                  <div className="wo-ask">
                    <b>砍哪儿，你来定</b>
                    <button type="button" aria-pressed="true" onClick={() => go('night')}>
                      留四场，麦田和牧场放明年
                    </button>
                    <a href="#wo-change">自己在海岸图上挑</a>
                  </div>
                )}
                {(id === 'night' || id === 'relay') && <Ripple key={id} rolling={id === 'night'} />}
                {id === 'send' && (
                  <div className="wo-ask">
                    <b>{mail.title}</b>
                    <dl>
                      {mail.facts.map(([name, value], i) => (
                        <div key={name} data-final={i === 2 || undefined}>
                          <dt>{name}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    {sent ? (
                      <p>已模拟发出 · 08:51</p>
                    ) : (
                      <span>
                        <button
                          type="button"
                          className="wo-go"
                          onClick={() => {
                            setHeld(true);
                            setSent(true);
                          }}
                        >
                          同意
                        </button>
                        <button type="button" onClick={() => go('relay')}>
                          再改改
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </aside>
            </div>
          </Workbench>
        </div>
      </Frame>
      <Foot items={items} active={id} onPick={go} line={stop.line} />
    </>
  );
}
