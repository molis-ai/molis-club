'use client';

import { useEffect, useRef, useState } from 'react';
import { Database, FileBraces, FileText, Trash2 } from 'lucide-react';
import { ActHead } from '../../_site/matrix/title';
import { Key, useEnter } from './enter';
import { backup } from './session';
import { type Flow, Valley } from './valley';
import {
  Bench,
  Cmd,
  type Item,
  Lights,
  Term,
  Tick,
  Todo,
  todoTabs,
  todoTools,
} from './windows';

const icons = [Database, Database, FileBraces, FileText];
const mess: Item[] = [
  { text: '', when: '' },
  { text: '确认场地（旧）', when: '周二' },
  { text: '', when: '' },
  { text: '放映单 副本 2', when: '' },
];
const STEP = 150;

type State = 'idle' | 'checking' | 'refused' | 'restored';

/** 第 4 屏：周五存一份，周六随便改乱，恢复换回周五。备份被改过一个字节就不恢复。 */
export function Backup() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const [items, setItems] = useState(mess);
  const [broken, setBroken] = useState(false);
  const [state, setState] = useState<State>('restored');
  // 已经核对过几个文件
  const [checked, setChecked] = useState<number>(backup.length);

  useEffect(() => {
    if (state !== 'checking') return;
    const timer = setTimeout(() => {
      if (checked < backup.length) {
        const bad = broken && checked === backup.length - 1;
        if (bad) setState('refused');
        else setChecked(checked + 1);
      } else {
        setState('restored');
        flow.current?.(18);
      }
    }, STEP);
    return () => clearTimeout(timer);
  }, [state, checked, broken]);

  function act() {
    setChecked(0);
    setState('checking');
    flow.current?.(5);
  }
  useEnter(root, act);

  const touch = (next: Item[]) => {
    setItems(next);
    setState('idle');
    setChecked(0);
  };
  const back = state === 'restored';
  return (
    <section className="cl-act m-wrap">
      <ActHead
        title="大改之前，先存一份。"
        rest="snapshot 存下整个工作台，不用停。restore 换回那天的样子。"
      />
      <div className="cl-stage cl-backup" ref={root} data-state={state}>
        <Valley id={3} ref={flow} />
        <p className="cl-pill cl-c1">周五，存一份</p>
        <Bench className="cl-c1" tabs={todoTabs} active={1} tools={todoTools}>
          <Todo />
        </Bench>
        <Term title="zsh" className="cl-c1">
          <Cmd cwd="~" group="home" verb="snapshot" time="3.0s" />
          <p className="cl-out">{'  --to ~/Backups/fri'}</p>
          <p className="cl-ok">快照已保存：~/Backups/fri</p>
          <p className="cl-out">共 7 个文件，其中 2 个 SQLite 库。</p>
        </Term>

        <p className="cl-pill cl-c2">周六，改乱了</p>
        <Bench className="cl-c2" tabs={todoTabs} active={1} tools={todoTools}>
          <div className="cl-todo">
            <h3>夏日放映 副本 2</h3>
            <p>没有日期</p>
            <ul>
              {items.map(({ text, when, done }, i) => (
                <li key={i} data-done={!!done} data-nil={!text}>
                  <button
                    type="button"
                    aria-pressed={!!done}
                    aria-label={`把「${text || '未命名'}」${done ? '改回没做' : '勾掉'}`}
                    onClick={() =>
                      touch(
                        items.map((item, at) =>
                          at === i ? { ...item, done: !done } : item,
                        ),
                      )
                    }
                  >
                    <i>{done && <Tick />}</i>
                    <span>{text || '未命名'}</span>
                  </button>
                  <time>{when}</time>
                  <button
                    type="button"
                    className="cl-bin"
                    aria-label={`删掉「${text || '未命名'}」`}
                    onClick={() => touch(items.filter((_, at) => at !== i))}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </li>
              ))}
              {!items.length && <li className="cl-none">一条也没有了</li>}
            </ul>
          </div>
        </Bench>
        <div className="cl-win cl-finder cl-c2">
          <div className="cl-wbar" aria-hidden="true">
            <Lights />
            <span>~/Backups/fri</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>名称</th>
                <th>大小</th>
                <th>SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {backup.map((file, i) => {
                const Icon = icons[i];
                const bad = 'broken' in file && broken;
                return (
                  <tr
                    key={file.path}
                    data-ok={i < checked}
                    data-bad={bad}
                    data-stop={bad && state === 'refused'}
                  >
                    <td>
                      <Icon aria-hidden="true" />
                      {file.path}
                    </td>
                    <td>{file.size}</td>
                    <td>
                      {'broken' in file ? (
                        <button
                          type="button"
                          aria-pressed={broken}
                          aria-label={
                            broken
                              ? '把这个文件改回来'
                              : '把这个文件改掉一个字节'
                          }
                          onClick={() => {
                            setBroken(!broken);
                            setState('idle');
                            setChecked(0);
                          }}
                        >
                          {broken ? file.broken : file.sum}
                        </button>
                      ) : (
                        file.sum
                      )}
                      <Tick />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="cl-pill cl-c3">{back ? '恢复以后' : '周六，还没恢复'}</p>
        <Bench className="cl-c3" tabs={todoTabs} active={1} tools={todoTools}>
          {back ? (
            <Todo key="back" />
          ) : (
            <Todo
              key="mess"
              title="夏日放映 副本 2"
              sub="没有日期"
              items={items}
            />
          )}
        </Bench>
        <Term title="zsh" className="cl-c3">
          <Cmd cwd="~" group="service" verb="stop" />
          <Cmd
            cwd="~"
            group="home"
            verb="restore"
            time={back ? '2.3s' : undefined}
          />
          <p className="cl-out">
            {'  --from ~/Backups/fri'}
            {state === 'idle' && <i className="cl-caret" />}
          </p>
          {back && <p className="cl-ok">恢复已完成。</p>}
          {state === 'refused' && (
            <p className="cl-warn">
              「blobs/6a/6a562520-…」与快照记录不符，文件可能已被更改或损坏。
            </p>
          )}
        </Term>
        <Key label="运行 home restore" onPress={act} />
        <output className="cl-sr">
          {state === 'refused' && '没有恢复：备份里有一个文件被改过。'}
          {back && '恢复完成，待办回到周五的样子。'}
        </output>
        <span className="mx-sample">示意 · 输出节选</span>
      </div>
    </section>
  );
}
