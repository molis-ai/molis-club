'use client';

import { useRef, useState } from 'react';
import { Key, useEnter } from './enter';
import { changes, removals } from './session';
import { type Flow, Valley } from './valley';
import { Cmd, Term } from './windows';

/** 第 5 屏：不加 --confirm 只列清单。加上再按一次才真的做，河谷里的灯跟着亮起来。 */
export function Consent() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const [armed, setArmed] = useState(false);
  const [on, setOn] = useState(false);
  // 没加 --confirm 就按回车：清单重打一遍，提醒还没执行
  const [asked, setAsked] = useState(0);

  function act() {
    if (on) {
      setOn(false);
      setArmed(false);
      setAsked(0);
    } else if (armed) {
      setOn(true);
      flow.current?.(26);
    } else {
      setAsked(asked + 1);
      flow.current?.(4);
    }
  }
  useEnter(root, act);

  return (
    <section className="cl-act m-wrap">
      <h2 className="mx-act">
        <span>要动你的系统，先给你看清单。</span>{' '}
        <span>
          不加 <code>--confirm</code>，只列出要改什么，一样都不动。
        </span>
      </h2>
      <div className="cl-stage cl-consent" ref={root} data-on={on}>
        <Valley id={4} ref={flow} lit={on} />
        <Term title="~ — zsh">
          <Cmd cwd="~" group="service" verb="install" />
          <div key={asked} className="cl-ran">
            <p className="cl-out">准备安装并启动 Molis Work Web 常驻服务</p>
            <p className="cl-out">
              状态：<i className="cl-ok">ready</i>
            </p>
            <p className="cl-out">
              命令：~/.molis-work/bin/molis-work-web --home ~/.molis-work
            </p>
            <ul className="cl-plan">
              {changes.map(({ verb, target, note }) => (
                <li key={verb}>
                  <b>{verb}</b>
                  <span>{target}</span>
                  <small># {note}</small>
                </li>
              ))}
            </ul>
            <p className="cl-out">
              <i className="cl-warn">未执行。</i>确认后重新运行并加 --confirm
            </p>
          </div>
          <Cmd cwd="~" group="service" verb="install" caret={!armed && !on}>
            <button
              type="button"
              className="cl-ghost"
              aria-pressed={armed}
              disabled={on}
              onClick={() => setArmed(!armed)}
            >
              --confirm
            </button>
            {armed && !on && <i className="cl-caret" />}
          </Cmd>
          {on && (
            <p className="cl-ok cl-ran">
              Molis Work Web 已作为 macOS 用户级服务运行；关闭终端或 Runtime
              Session 不会使它退出
            </p>
          )}
        </Term>
        <Term title="~ — zsh" className="cl-off">
          <Cmd cwd="~" verb="uninstall" />
          <p className="cl-out">
            已生成安全卸载预览；<i className="cl-ok">用户数据会保留</i>
          </p>
          <p className="cl-out">
            用户项目：3（<i className="cl-ok">保留</i>）
          </p>
          <ul className="cl-plan">
            {on && <li className="cl-ran">停止并移除常驻 Web 服务</li>}
            {removals.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="cl-out">卸载程序和自有接入；保留用户项目、备份与日志</p>
        </Term>
        <Key
          label={
            on ? '从头再来' : 'service install' + (armed ? ' --confirm' : '')
          }
          onPress={act}
        />
        <output className="cl-sr">
          {on && '已经执行：常驻服务装好并在运行。'}
          {!on && asked > 0 && '没有执行，只列了清单。加上 --confirm 再运行。'}
        </output>
        <span className="mx-sample">示意 · 输出节选</span>
      </div>
    </section>
  );
}
