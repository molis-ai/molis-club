'use client';

import { useRef, useState } from 'react';
import {
  FileBraces,
  FileCode,
  Folder,
  FolderOpen,
  type LucideIcon,
} from 'lucide-react';
import { ActHead } from '../../_site/matrix/title';
import { Key, useEnter } from './enter';
import { refusal } from './session';
import { type Flow, Valley } from './valley';
import {
  Bench,
  Cmd,
  Json,
  Lights,
  Todo,
  todoTabs,
  todoTools,
} from './windows';

const tree: [LucideIcon, string, number][] = [
  [FolderOpen, 'tide', 0],
  [Folder, '.dev', 1],
  [FolderOpen, 'locales', 1],
  [FileBraces, 'en.json', 2],
  [FileBraces, 'ja.json', 2],
  [FileBraces, 'zh.json', 2],
  [Folder, 'prompts', 1],
  [Folder, 'skills', 1],
  [FileCode, 'client.mjs', 1],
  [FileCode, 'index.mjs', 1],
  [FileBraces, 'manifest.json', 1],
];

type Run = { id: number; version?: number; packed?: boolean };

/** 第 2 屏：dev 在单独的目录里跑，pack 挑错。旁边正在用的工作台一直不动。 */
export function Trial() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const [filled, setFilled] = useState(false);
  const [version, setVersion] = useState(3);
  const [next, setNext] = useState<'dev' | 'pack'>('pack');
  const [runs, setRuns] = useState<Run[]>([
    { id: 0, version: 3 },
    { id: 1, packed: false },
  ]);
  const last = runs[runs.length - 1];

  function act() {
    const id = last.id + 1;
    flow.current?.(next === 'dev' ? 16 : filled ? 12 : 5);
    if (next === 'dev') {
      setVersion(version + 1);
      setRuns([last, { id, version: version + 1 }]);
      setNext('pack');
    } else {
      setRuns([last, { id, packed: filled }]);
      if (filled) setNext('dev');
    }
  }
  useEnter(root, act);

  const said = last.version
    ? `试跑完成，存下第 ${last.version} 版，数据在 .dev 里。`
    : last.packed
      ? '打包完成，tide.json 写好了。'
      : '没有打包：locales/ja.json 少了一条译文，补上再试。';
  return (
    <section className="cl-act m-wrap">
      <ActHead
        title="没做好之前，不碰你的工作台。"
        rest="dev 在单独的目录里试跑。pack 指出哪个文件错了、怎么补。"
      />
      <div className="cl-stage cl-trial" ref={root} data-filled={filled}>
        <Valley id={1} ref={flow} />
        <div className="cl-win cl-term cl-ide">
          <div className="cl-tbar">
            <Lights />
            <span>tide</span>
          </div>
          <ul aria-hidden="true">
            {tree.map(([Icon, name, depth]) => (
              <li
                key={name}
                style={{ paddingLeft: 9 + depth * 11 }}
                data-name={name}
              >
                <Icon />
                {name}
              </li>
            ))}
          </ul>
          <p className="cl-file" aria-hidden="true">
            <span>
              <FileBraces />
              ja.json
            </span>
          </p>
          <div className="cl-lines">
            <p>
              <em>5</em>
              <Json>{'"….main.saved": "保存済みの結果：{count}",'}</Json>
            </p>
            <button
              type="button"
              aria-pressed={filled}
              aria-label={
                filled ? '把日文的这一条再删掉' : '日文少了一条，补上'
              }
              onClick={() => setFilled(!filled)}
            >
              <em>{filled && 6}</em>
              <span>
                <Json>{'"….main.source": "出典：{names}",'}</Json>
              </span>
              <u>
                {filled ? (
                  '补上了'
                ) : (
                  <>
                    日文少了这一条<b>补上</b>
                  </>
                )}
              </u>
            </button>
            <p>
              <em>{filled ? 7 : 6}</em>
              <Json>{'"….main.title": "潮汐笔记",'}</Json>
            </p>
            <p>
              <em>{filled ? 8 : 7}</em>
              <Json>{'"….helper.title": "ヘルパー"'}</Json>
            </p>
          </div>
          <div className="cl-tb">
            {runs.map((run) => (
              <div key={run.id} className="cl-ran">
                <Cmd
                  cwd=""
                  group="plugin"
                  verb={run.version ? 'dev' : 'pack'}
                  rest={run.version ? 'tide --state tide/.dev' : 'tide'}
                  time={run.version ? '4.3s' : '0.93s'}
                />
                {run.version ? (
                  <p className="cl-out">
                    <Json>
                      {`…"summary":"Saved personal Artifact version ${run.version}"…`}
                    </Json>
                  </p>
                ) : run.packed ? (
                  <p className="cl-out">
                    <Json>{'{"packed":true,"output":"~/plugins/tide.json",…}'}</Json>
                  </p>
                ) : (
                  <>
                    {refusal.map((line) => (
                      <p key={line} className="cl-out">
                        <Json>{line}</Json>
                      </p>
                    ))}
                    <p className="cl-out">
                      <Json>{' "fix":'}</Json>
                      <mark>{'"补上译文"'}</mark>
                      <Json>{'}'}</Json>
                    </p>
                  </>
                )}
              </div>
            ))}
            <Cmd
              key={'next' + last.id}
              cwd=""
              group="plugin"
              verb={next}
              rest={next === 'dev' ? 'tide --state tide/.dev' : 'tide'}
              caret
            />
          </div>
        </div>
        <Bench tabs={todoTabs} active={1} tools={todoTools}>
          <Todo />
        </Bench>
        <p className="cl-pill cl-left">
          试跑的数据都在 .dev 里，第 {version} 版
        </p>
        <p className="cl-pill cl-right">正在用的工作台，没有变化</p>
        <Key label={'运行 ' + next} onPress={act} />
        <output className="cl-sr">{last.id > 1 && said}</output>
        <span className="mx-sample">示意 · 输出节选</span>
      </div>
    </section>
  );
}
