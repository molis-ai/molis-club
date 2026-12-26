'use client';

import { useEffect, useRef, useState } from 'react';
import { ListTodo, MessageSquare, SquareTerminal } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { ActHead } from '../../_site/matrix/title';
import { Key, useEnter } from './enter';
import { installed } from './session';
import { TideNotes } from './tide';
import { type Flow, Valley } from './valley';
import {
  Bench,
  Cmd,
  Json,
  Lights,
  Term,
  Todo,
  tideTabs,
  tideTools,
  todoTabs,
  todoTools,
} from './windows';

const ASK = '周六傍晚几点满潮？放映来得及吗';

/** 第 3 屏：装一次，页面和外部 AI 都能用。对外接入关上，只有 AI 那边没了。 */
export function Both() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  // 装过几次：0 没装，1 刚装上，2 同一份又装了一遍
  const [times, setTimes] = useState(0);
  const [open, setOpen] = useState(true);
  const ready = times > 0;

  function act() {
    setTimes(Math.min(2, times + 1));
    flow.current?.(ready ? 6 : 20);
  }
  useEnter(root, act, ready ? null : 1500);

  useEffect(() => {
    if (!still()) return;
    const frame = requestAnimationFrame(() => setTimes(1));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="cl-act m-wrap">
      <ActHead
        title="装一次，你和 AI 都能用。"
        rest="install 装进正在运行的工作台。让不让 AI 用，开关在你手里。"
      />
      <div
        className="cl-stage cl-both"
        ref={root}
        data-at={ready ? 4 : 0}
        data-open={open}
      >
        <Valley id={2} ref={flow} />
        <Bench
          className="cl-before"
          tabs={todoTabs}
          active={1}
          tools={todoTools}
        >
          <Todo />
        </Bench>
        <Bench
          className="cl-after"
          tabs={[tideTabs[0], { icon: ListTodo, name: '待办' }, tideTabs[1]]}
          active={2}
          tools={tideTools}
        >
          <TideNotes width={546} />
        </Bench>
        <Term title="西岸放映 — claude" className="cl-claude">
          {ready && (
            <div key={String(open)}>
              <p className="cl-ask">
                <em>&gt;</em> {ASK}
              </p>
              {open ? (
                <>
                  <p className="cl-call">
                    <span>molis-work · molis_work_v1_action_….tide.high</span>
                    <span>
                      <Json>
                        {'{"time":"18:52","metres":2.8,"next_low":"01:05"}'}
                      </Json>
                    </span>
                  </p>
                  <p className="cl-says">
                    周六 <b>18:52</b> 满潮，<b>2.8 米</b>。
                    <br />
                    20:00 开场时水位 2.6 米，来得及。第一排往后挪半米更稳。
                  </p>
                </>
              ) : (
                <p className="cl-says">
                  对外接入关着，我看不到工作台里的工具，查不了。
                </p>
              )}
            </div>
          )}
          <p className="cl-input">
            <em>&gt;</em> {!ready && ASK}
            <i className="cl-caret" />
          </p>
        </Term>
        <div className="cl-win cl-access">
          <div className="cl-wbar" aria-hidden="true">
            <Lights />
            <span>能力 › 对外接入</span>
          </div>
          <div className="cl-sheet">
            <label>
              <MessageSquare aria-hidden="true" />
              <span>
                <b>Claude Code</b>
                <small>
                  {open ? '可以用这个空间里开放的动作' : '已关闭，一个动作也不给'}
                </small>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-checked={open}
                checked={open}
                onChange={() => {
                  setOpen(!open);
                  flow.current?.(open ? 2 : 8);
                }}
              />
            </label>
            <p>
              <SquareTerminal aria-hidden="true" />
              <span>
                <b>Codex</b>
                <small>没有接入</small>
              </span>
              <i aria-hidden="true" />
            </p>
          </div>
        </div>
        <div className="cl-win cl-term cl-strip">
          <div className="cl-tb">
            <Cmd group="plugin" verb="install" rest="tide.json" caret={!ready} />
            {ready && (
              <p className="cl-out" key={times}>
                <Json>{installed[times - 1]}</Json>
              </p>
            )}
          </div>
        </div>
        <Key label="运行 install" onPress={act} />
        <output className="cl-sr">
          {times === 1 && '装好了。工作台多了「潮汐笔记」，Claude Code 也查得到。'}
          {times === 2 && '内容没变，认出是已经装过的同一份。'}
          {ready && !open && '对外接入已关闭。页面照常，AI 查不到。'}
        </output>
        <span className="mx-sample">示意</span>
      </div>
    </section>
  );
}
