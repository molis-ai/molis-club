'use client';

import { useEffect, useRef, useState } from 'react';
import { ListTodo } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { Key, useEnter } from './enter';
import { steps } from './session';
import { TideNotes } from './tide';
import { type Flow, Valley } from './valley';
import {
  Bench,
  Cmd,
  Json,
  Term,
  Todo,
  tideTabs,
  tideTools,
  todoTabs,
  todoTools,
} from './windows';

const LAST = steps.length;

/** 第 1 屏：按一次回车跑一条，第四条跑完，工作台里多一件工具。 */
export function Make() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const [at, setAt] = useState(0);
  const done = at === LAST;

  function act() {
    setAt(done ? 0 : at + 1);
    flow.current?.(at === LAST - 1 ? 22 : 11);
  }
  useEnter(root, act, done ? null : at ? 1500 : 1300, at);

  // 减少动态：直接停在装好的画面。
  useEffect(() => {
    if (!still()) return;
    const frame = requestAnimationFrame(() => setAt(LAST));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="cl-stage cl-make" ref={root} data-at={at}>
      <Valley id={0} ref={flow} eager />
      <Term title="plugins — zsh">
        {steps.map(({ note, verb, rest, time, out }, i) => (
          <div key={verb} data-on={i <= at} data-done={i < at}>
            <p className="cl-note"># {note}</p>
            <Cmd
              group="plugin"
              verb={verb}
              rest={rest}
              time={time}
              caret={i === at}
            />
            <p className="cl-out">
              <Json>{out}</Json>
            </p>
          </div>
        ))}
        <p className="cl-cmd cl-idle" data-on={done}>
          <b>~/plugins </b>
          <em>❯</em> <i className="cl-caret" />
        </p>
      </Term>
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
        tabs={[...tideTabs.slice(0, 1), { icon: ListTodo, name: '待办' }, tideTabs[1]]}
        active={2}
        tools={tideTools}
      >
        <TideNotes width={590} flip />
      </Bench>
      <Key
        label={done ? '从头再来' : '运行 ' + steps[at].verb}
        onPress={act}
      />
      <output className="cl-sr">{at > 0 && steps[at - 1].said}</output>
      <span className="mx-sample">示意</span>
    </div>
  );
}
