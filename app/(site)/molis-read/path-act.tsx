'use client';

import { useState } from 'react';
import { Check, Route } from 'lucide-react';
import {
  judgePractice,
  pathAct,
  type ChoiceIndex,
  type PracticeState,
} from '../../../content/site/molis-read';
import { ActHead } from '../../_site/matrix/title';

const INITIAL_PRACTICE: PracticeState = { selected: null, attempts: 0 };

/**
 * 第四幕（核心交互 2）：把书、练习和自己的作品连成一条跨会话的路径。
 * 访客可在正文下直接试答一道真实的快学小题：首次选错先给线索，选对后原地解释并推进步骤。
 */
export function PathAct() {
  const [practice, setPractice] = useState<PracticeState>(INITIAL_PRACTICE);
  const [feedback, setFeedback] = useState<{
    verdict: 'clue' | 'correct';
    message: string;
  } | null>(null);

  const solved = feedback?.verdict === 'correct';

  const pick = (index: ChoiceIndex) => {
    const result = judgePractice(practice, index);
    setPractice(result.next);
    setFeedback({ verdict: result.verdict, message: result.message });
  };

  const reset = () => {
    setPractice(INITIAL_PRACTICE);
    setFeedback(null);
  };

  return (
    <section className="rd-act m-wrap" aria-labelledby="rd-path-title">
      <div id="rd-path-title">
        <ActHead title={pathAct.title} rest={pathAct.rest} />
      </div>

      <div className="rd-frame rd-path-frame">
        <div className="rd-light rd-light-late" aria-hidden="true" />
        <section
          className="rd-win rd-path-win"
          aria-label="Molis Read 学习路径与正文下练习示意"
        >
          <div className="rd-titlebar rd-titlebar-quiet">
            <span className="rd-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="rd-tb-canvas is-on">
              <Route size={12} strokeWidth={1.7} aria-hidden="true" />
              <span>学习路径 · {pathAct.goalTitle}</span>
            </span>
          </div>

          <div className="rd-path-body">
            <aside className="rd-trail" aria-label="跨会话学习步骤">
              <p className="rd-trail-source">{pathAct.goalSource}</p>
              <ol className="rd-steps">
                {pathAct.steps.map((step, index) => {
                  const done = index === 0 || (index === 1 && solved);
                  const active = index === 1 && !solved;
                  const nextUp = index === 2 && solved;
                  const statusText =
                    index === 1 && solved
                      ? '已完成 · 可随时复盘'
                      : index === 2 && solved
                        ? '下一步 · 打开我的草稿'
                        : step.status;
                  return (
                    <li
                      key={step.id}
                      data-done={done || undefined}
                      data-active={active || nextUp || undefined}
                    >
                      <span className="rd-step-dot" aria-hidden="true">
                        {done ? <Check size={10} strokeWidth={2.4} /> : step.no}
                      </span>
                      <div>
                        <b>{step.name}</b>
                        <small>{statusText}</small>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="rd-trail-memory">{pathAct.memoryNote}</p>
            </aside>

            <div className="rd-lesson">
              <p className="rd-chapter">{pathAct.passage.kicker}</p>
              <h3 className="rd-lesson-title">{pathAct.passage.title}</h3>
              <div className="rd-compare">
                {pathAct.passage.compare.map((row) => (
                  <p key={row.label}>
                    <span>{row.label}</span>
                    {row.text}
                  </p>
                ))}
              </div>
              <p className="rd-lesson-takeaway">{pathAct.passage.takeaway}</p>

              <div className="rd-practice">
                <p className="rd-practice-label">{pathAct.quiz.label}</p>
                <p className="rd-practice-q">{pathAct.quiz.question}</p>
                <div className="rd-choices">
                  {pathAct.quiz.choices.map((choice, idx) => {
                    const choiceIdx = idx as ChoiceIndex;
                    const chosen = practice.selected === choiceIdx;
                    const state = !chosen
                      ? undefined
                      : choiceIdx === pathAct.quiz.correct
                        ? 'right'
                        : 'clue';
                    return (
                      <button
                        key={choice}
                        type="button"
                        className="rd-choice"
                        data-state={state}
                        aria-pressed={chosen}
                        onClick={() => pick(choiceIdx)}
                      >
                        <span className="rd-choice-key" aria-hidden="true">
                          {idx === 0 ? 'A' : 'B'}
                        </span>
                        <span>{choice}</span>
                      </button>
                    );
                  })}
                </div>

                {feedback ? (
                  <output
                    className="rd-feedback"
                    data-verdict={feedback.verdict}
                    aria-live="polite"
                  >
                    <p>{feedback.message}</p>
                    <button
                      type="button"
                      className="rd-text-action"
                      onClick={reset}
                    >
                      重选
                    </button>
                  </output>
                ) : null}

                <noscript>
                  <p className="rd-feedback" data-verdict="correct">
                    参考判断：选 B。{pathAct.quiz.fullExplanation}
                  </p>
                </noscript>
              </div>
            </div>
          </div>
        </section>
        <span className="mx-sample">界面示意</span>
      </div>

      <p className="rd-caption">{pathAct.caption}</p>
    </section>
  );
}
