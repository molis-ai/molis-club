'use client';

import { useContext, type CSSProperties, type ReactNode } from 'react';
import type { CaseMeta } from '../../../../content/site/work-cases/types';
import { Note } from '../../ui';
import { DemoNote, FitStage } from '../story/kit';
import { CaseEmbed } from './embed';
import './cases.css';

/**
 * 一幕的外框：幕名与一句话、几拍、舞台、落款。四个案例共用，窗口里的东西由各案例自己给。
 * 几拍既是说明也是入口：点一拍，onCue 把这一拍的 id 交回案例，由它决定窗口里演哪一段。
 * children 按 1280×760 的逻辑画布排版（通常就是一只 <Workbench>）。
 * 嵌在「长出来的样子」一章里时，案例的名字已经写在上面的选择条上，这里只留几拍。
 */
export function CaseAct({
  meta,
  cue,
  onCue,
  children,
}: {
  meta: CaseMeta;
  cue: string;
  onCue: (id: string) => void;
  children: ReactNode;
}) {
  const count = { '--n': meta.cues.length } as CSSProperties;
  const embed = useContext(CaseEmbed);
  const Tag = embed ? 'div' : 'section';
  return (
    <Tag
      className="m-ws wc-act"
      id={'wc-' + meta.id}
      data-tone={meta.tone}
      data-embed={embed || undefined}
      aria-labelledby={embed ? undefined : 'wc-' + meta.id + '-title'}
    >
      <div className="m-ws-wrap">
        <header className="wc-head">
          {!embed && (
            <div>
              <p className="wc-kicker">
                {meta.label}
                <span>{meta.scene}</span>
                {meta.stage && <Note>{meta.stage}</Note>}
              </p>
              <h2 id={'wc-' + meta.id + '-title'}>{meta.title}</h2>
            </div>
          )}
          <ol className="wc-cues" style={count}>
            {meta.cues.map((item) => (
              <li key={item.id}>
                <button type="button" aria-pressed={cue === item.id} onClick={() => onCue(item.id)}>
                  <b>
                    {item.label}
                    {item.stage && <Note>{item.stage}</Note>}
                  </b>
                  <span>{item.line}</span>
                </button>
              </li>
            ))}
          </ol>
        </header>
        <div className="wc-stage">
          <FitStage>{children}</FitStage>
        </div>
        <footer className="wc-foot">
          <ul className="wc-mech" aria-label="用到的产品机制">
            {meta.mechanisms.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <DemoNote />
        </footer>
      </div>
    </Tag>
  );
}
