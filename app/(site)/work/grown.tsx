'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { workTerms } from '../../../content/site/work';
import {
  cliSteps,
  grownBeats,
  seasonWorld,
  tideCall,
  todoPreview,
} from '../../../content/site/work-season';
import { Glyph } from '../../_site/brand-icons';
import { DOCS } from '../../_site/routes';
import { Workbench } from '../../_site/work/story/kit';
import { useReducedMotion } from '../../_site/work/story/motion';
import { Act, Foot, Frame } from './frame';
import { TideNotes } from './tide';
import { type Flow, Valley } from './valley';

const noop = () => () => {};
const LAST = grownBeats.length - 1;
const beatItems = grownBeats.map((b) => ({ id: b.id, name: b.label }));

const PART =
  /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false)\b|[{}[\],:…]+|[^"{}[\],:…]+/g;

function JsonLine({ text }: { text: string }) {
  return [...text.matchAll(PART)].map(([all, str, colon, flag], i) => {
    const kind = str
      ? colon
        ? 'k'
        : 's'
      : flag
        ? 'b'
        : /^[{}[\],:…]/.test(all)
          ? 'p'
          : 'n';
    return (
      <i key={i} className={'wo-j-' + kind}>
        {all}
      </i>
    );
  });
}

/** 第 4 幕（自动播放，吸收 CLI 精华）：从 CLI 装进「潮汐笔记」插件，到工作台与 AI 共用同一能力。 */
export function GrownAct() {
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef<Flow | null>(null);
  const ran = useRef(false);
  // 服务端、无脚本与减少动态时停在完整终帧（CLI 已装入 + 工作台展示曲线 + AI 查出结论）
  const [stage, setStage] = useState<number>(LAST);
  const [cmdAt, setCmdAt] = useState<number>(cliSteps.length);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const live = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  // 第一次进视口，自动演完三拍并停在终帧
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || ran.current) return;
        ran.current = true;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          return;
        setStage(0);
        setCmdAt(1);
        setPlaying(true);
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || reduced) return;
    if (stage === 0) {
      if (cmdAt < cliSteps.length) {
        const t = window.setTimeout(() => {
          flow.current?.(8);
          setCmdAt((c) => c + 1);
        }, 680);
        return () => window.clearTimeout(t);
      }
      const t = window.setTimeout(() => {
        flow.current?.(18);
        setStage(1);
      }, 650);
      return () => window.clearTimeout(t);
    }
    if (stage === 1) {
      const t = window.setTimeout(() => {
        flow.current?.(12);
        setStage(2);
        setPlaying(false);
      }, 2400);
      return () => window.clearTimeout(t);
    }
  }, [playing, stage, cmdAt, reduced]);

  const installed = stage >= 1;
  const shared = stage >= 2;
  const beat = grownBeats[stage];

  const tabs = installed
    ? ([
        { id: 'home', label: workTerms.home, icon: 'home' },
        { id: 'todo', label: '待办', icon: 'check' },
        { id: 'tide', label: '潮汐笔记', icon: 'wand' },
      ] as const)
    : ([
        { id: 'home', label: workTerms.home, icon: 'home' },
        { id: 'todo', label: '待办', icon: 'check' },
      ] as const);

  return (
    <Act id="wo-grown" name="grown" stage="插件创作 · 预览">
      <Frame className="wo-grown" frameRef={root} data-stage={stage}>
        <Valley id={3} ref={flow} />
        <div className="wo-grown-grid">
          <div className="wo-grown-stack">
            <div className="wo-term" aria-label="终端里用 CLI 制作并安装插件">
              <div className="wo-term-bar" aria-hidden="true">
                <span className="wo-lights">
                  <i />
                  <i />
                  <i />
                </span>
                <span>plugins — zsh</span>
              </div>
              <div className="wo-term-body">
                {cliSteps.map((step, i) => {
                  const shown = i < cmdAt;
                  return (
                    <div
                      key={step.verb}
                      className="wo-term-step"
                      data-on={shown || undefined}
                    >
                      <p className="wo-cmd">
                        <b>~/plugins</b> <em>❯</em>{' '}
                        <span>
                          molis-work plugin <strong>{step.verb}</strong>{' '}
                          {step.rest}
                        </span>
                        {step.time && <small>{step.time}</small>}
                      </p>
                      <p className="wo-out">
                        <JsonLine text={step.out} />
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="wo-term wo-agent-call"
              data-on={shared || undefined}
              aria-label="助理与外部 Agent 直接调用同一个插件"
            >
              <div className="wo-term-bar" aria-hidden="true">
                <span className="wo-lights">
                  <i />
                  <i />
                  <i />
                </span>
                <span>西岸放映 — claude / 助理</span>
              </div>
              <div className="wo-term-body">
                <p className="wo-ask-line">
                  <em>&gt;</em> {tideCall.ask}
                </p>
                {shared && (
                  <div className="wo-call-reply">
                    <p className="wo-call-fn">
                      <span>{tideCall.action}</span>
                      <span>
                        <JsonLine text={tideCall.result} />
                      </span>
                    </p>
                    <p className="wo-call-says">
                      <b>{tideCall.answerLead}</b>
                      {tideCall.answerTail}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="wo-grown-win">
            <Workbench
              tabs={tabs}
              active={installed ? 'tide' : 'todo'}
              decorative
              label="装进工作台的潮汐笔记"
              world={seasonWorld}
            >
              {installed ? (
                <TideNotes key="tide" animate={playing && !reduced} />
              ) : (
                <div className="wo-todo-stub" key="todo">
                  <h3>夏日放映</h3>
                  <p>周六，7 月 18 日 · 还有 2 件事</p>
                  <ul>
                    {todoPreview.map((item) => (
                      <li
                        key={item.text}
                        data-done={item.done || undefined}
                        data-focus={!item.done && item.when === '今天' ? '' : undefined}
                      >
                        <i>{item.done && <Glyph name="check" size={10} />}</i>
                        <span>{item.text}</span>
                        <time>{item.when}</time>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Workbench>
          </div>
        </div>
      </Frame>
      <Foot
        items={beatItems}
        active={beat.id}
        line={
          <>
            {beat.line}{' '}
            <a className="wo-inline-link" href={`${DOCS}#cli`}>
              插件开发手册 →
            </a>
          </>
        }
      >
        {live && !playing && !reduced && (
          <button
            type="button"
            className="wo-replay"
            aria-label="重看插件装入过程"
            title="重看插件装入过程"
            onClick={() => {
              flow.current?.(12);
              setStage(0);
              setCmdAt(1);
              setPlaying(true);
            }}
          >
            <Glyph name="replay" size={13} />
          </button>
        )}
      </Foot>
    </Act>
  );
}
