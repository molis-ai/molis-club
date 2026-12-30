'use client';

import { useState } from 'react';
import {
  ArrowUp,
  BookMarked,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  History,
  Library,
  ListChecks,
  Maximize2,
  MessageSquarePlus,
  Paperclip,
  Quote,
  Sparkles,
} from 'lucide-react';
import {
  assistantAct,
  judgePractice,
  type AssistantPanelTab,
  type ChoiceIndex,
  type PracticeState,
} from '../../../content/site/molis-read';
import { ActHead } from '../../_site/matrix/title';
import { AssistantIcon, CornerBar, StudioPainting, WindowDots } from './chrome';

const INITIAL_PRACTICE: PracticeState = { selected: null, attempts: 0 };

/**
 * 第四幕（灵魂交互 2 · 夜色山间书房油画）：
 * 静默正文与防剧透分界线之下，升起真实展开的 AssistantDock 面板。
 * 点击回答下方真实的三项动作即时切换：
 * 1) 回答与出处（默认：防剧透引用条 + 工具检索与保存笔记提案）
 * 2) 记住 · 记忆卡片（对照 read-040-card-form.png：跨书联系、作用范围与人工确认）
 * 3) 试一试 · 正文下练习（对照 src_demo.ts 换情境二选一互动题：首次答错给线索，答对原地解释并打勾）
 */
export function AssistantAct() {
  const [tab, setTab] = useState<AssistantPanelTab>('answer');
  const [noteSaved, setNoteSaved] = useState(false);
  const [memoryScope, setMemoryScope] = useState<0 | 1>(0);
  const [memorySaved, setMemorySaved] = useState(false);
  const [practice, setPractice] = useState<PracticeState>(INITIAL_PRACTICE);
  const [feedback, setFeedback] = useState<{
    verdict: 'clue' | 'correct';
    message: string;
  } | null>(null);

  const solved = feedback?.verdict === 'correct';

  const pickChoice = (index: ChoiceIndex) => {
    const res = judgePractice(practice, index);
    setPractice(res.next);
    setFeedback({ verdict: res.verdict, message: res.message });
  };

  const resetPractice = () => {
    setPractice(INITIAL_PRACTICE);
    setFeedback(null);
  };

  return (
    <section className="rd-act m-wrap" aria-labelledby="rd-assist-title">
      <div id="rd-assist-title">
        <ActHead title={assistantAct.title} rest={assistantAct.rest} />
      </div>

      <div className="rd-frame rd-night-frame">
        <StudioPainting name="night" />
        <section
          className="rd-win rd-assist-win"
          aria-label="Molis Read 阅读助理、记忆卡片与正文下练习示意"
        >
          <div className="rd-titlebar">
            <WindowDots />
            <span className="rd-tb-home" aria-hidden="true">
              <Library size={13} strokeWidth={1.65} />
              <span>书架</span>
            </span>
            <span className="rd-tb-book">{assistantAct.bookTitle}</span>
            <span className="rd-tb-chapter">{assistantAct.chapter}</span>
          </div>

          <div className="rd-assist-backdrop">
            <div className="rd-assist-prose">
              <p>
                <span className="rd-sel-highlight">
                  {assistantAct.selectedText}
                </span>
                <span>{assistantAct.afterText}</span>
              </p>
              <div className="rd-boundary" aria-hidden="true">
                <span>{assistantAct.boundaryLabel}</span>
              </div>
              <p className="rd-unread">{assistantAct.unreadText}</p>
            </div>
          </div>

          <div className="rd-assist-sheet">
            <div className="rd-assist-top">
              <strong>阅读助理</strong>
              <span className="rd-assist-book">{assistantAct.bookTitle}</span>
              <div className="rd-assist-tools" aria-hidden="true">
                <span className="rd-assist-pill">
                  <Paperclip size={12} strokeWidth={1.7} />
                  <span>本次资料</span>
                </span>
                <span className="rd-assist-pill">
                  <ListChecks size={12} strokeWidth={1.7} />
                  <span>任务</span>
                </span>
                <span className="rd-assist-tool-icon">
                  <History size={13} strokeWidth={1.7} />
                </span>
                <span className="rd-assist-tool-icon">
                  <MessageSquarePlus size={13} strokeWidth={1.7} />
                </span>
                <span className="rd-assist-tool-icon">
                  <Maximize2 size={12} strokeWidth={1.7} />
                </span>
                <span className="rd-assist-tool-icon">
                  <ChevronDown size={13} strokeWidth={1.8} />
                </span>
              </div>
            </div>

            <div
              className="rd-assist-switcher"
              role="tablist"
              aria-label="助理面板视图"
            >
              {assistantAct.tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  className={tab === item.id ? 'is-on' : undefined}
                  onClick={() => setTab(item.id)}
                >
                  {item.id === 'answer' ? (
                    <BookOpen size={12} strokeWidth={1.7} aria-hidden="true" />
                  ) : item.id === 'memory' ? (
                    <BookMarked size={12} strokeWidth={1.7} aria-hidden="true" />
                  ) : (
                    <Sparkles size={12} strokeWidth={1.7} aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {tab === 'answer' ? (
              <div className="rd-assist-body" key="answer">
                <div className="rd-ask-bubble">
                  <p className="rd-ask-quote">
                    <Quote size={11} strokeWidth={1.8} aria-hidden="true" />
                    <span>{assistantAct.answer.quote}</span>
                  </p>
                  <p>{assistantAct.answer.question}</p>
                </div>

                <p className="rd-reply-text">{assistantAct.answer.reply}</p>

                <div className="rd-answer-foot">
                  <span className="rd-answer-tag" aria-hidden="true">
                    存为签页
                  </span>
                  <button
                    type="button"
                    className="rd-text-action is-accent"
                    onClick={() => setTab('memory')}
                  >
                    记住
                  </button>
                  <button
                    type="button"
                    className="rd-text-action is-accent"
                    onClick={() => setTab('practice')}
                  >
                    试一试
                  </button>
                </div>

                <div className="rd-proposal">
                  <p>{assistantAct.answer.proposalNote}</p>
                  <div className="rd-proposal-row">
                    <button
                      type="button"
                      className="rd-proposal-btn"
                      aria-pressed={noteSaved}
                      onClick={() => setNoteSaved((v) => !v)}
                    >
                      {noteSaved ? (
                        <>
                          <Check size={12} strokeWidth={2.2} aria-hidden="true" />
                          <span>已保存笔记（示意）</span>
                        </>
                      ) : (
                        <span>{assistantAct.answer.proposalAction}</span>
                      )}
                    </button>
                    <span className="rd-hits-cue" aria-hidden="true">
                      <ChevronRight size={12} strokeWidth={1.8} />
                      <span>{assistantAct.answer.hitsLabel}</span>
                    </span>
                  </div>
                  <small className="rd-tools-trace">
                    {assistantAct.answer.toolsTrace}
                  </small>
                </div>

                <div className="rd-cite-strip" aria-hidden="true">
                  <Check size={12} strokeWidth={2} />
                  <span>{assistantAct.answer.citeLabel}</span>
                </div>

                <div className="rd-assist-inputbar" aria-hidden="true">
                  <AssistantIcon />
                  <span className="rd-dock-text">想问这段话的什么？</span>
                  <span className="rd-dock-send">
                    <ArrowUp size={14} strokeWidth={2} />
                  </span>
                </div>
              </div>
            ) : tab === 'memory' ? (
              <div className="rd-assist-body rd-memory-card" key="memory">
                <div className="rd-memory-head">
                  <h4>{assistantAct.memory.title}</h4>
                  <small>仅在本人确认后生效，不自动推断画像</small>
                </div>
                <div className="rd-memory-box">
                  <span>内容</span>
                  <p>{assistantAct.memory.content}</p>
                </div>
                <div className="rd-memory-fields">
                  <div className="rd-field">
                    <span>记忆卡片</span>
                    <strong>{assistantAct.memory.cardName}</strong>
                    <small>{assistantAct.memory.cardHint}</small>
                  </div>
                  <div className="rd-field">
                    <span>使用范围</span>
                    <fieldset
                      className="rd-scope-seg"
                      aria-label="选择记忆使用范围"
                    >
                      {assistantAct.memory.scopes.map((label, idx) => (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={memoryScope === idx}
                          onClick={() => {
                            setMemoryScope(idx as 0 | 1);
                            setMemorySaved(false);
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </fieldset>
                    <small>有效至：{assistantAct.memory.expiryLabel}</small>
                  </div>
                </div>
                <div className="rd-memory-foot">
                  <small>{assistantAct.memory.honestNotice}</small>
                  <button
                    type="button"
                    className="rd-strong-btn"
                    aria-pressed={memorySaved}
                    onClick={() => setMemorySaved((v) => !v)}
                  >
                    {memorySaved ? (
                      <>
                        <Check size={13} strokeWidth={2.2} aria-hidden="true" />
                        <span>已记住 · 可随时停用</span>
                      </>
                    ) : (
                      <span>确认记住</span>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rd-assist-body rd-practice-card" key="practice">
                <div className="rd-practice-head">
                  <span className="rd-practice-step">
                    {assistantAct.practice.stepHeader}
                  </span>
                  <span className="rd-mini-steps" aria-hidden="true">
                    <i data-done="">01</i>
                    <i data-done={solved ? '' : undefined} data-active={!solved ? '' : undefined}>
                      {solved ? <Check size={9} strokeWidth={2.6} /> : '02'}
                    </i>
                    <i data-active={solved ? '' : undefined}>03</i>
                  </span>
                </div>
                <p className="rd-practice-q">
                  {assistantAct.practice.question}
                </p>
                <div className="rd-quiz-choices">
                  {assistantAct.practice.choices.map((label, idx) => {
                    const choiceIdx = idx as ChoiceIndex;
                    const chosen = practice.selected === choiceIdx;
                    const verdict = !chosen
                      ? undefined
                      : choiceIdx === assistantAct.practice.correct
                        ? 'right'
                        : 'clue';
                    return (
                      <button
                        key={label}
                        type="button"
                        className="rd-choice"
                        data-state={verdict}
                        aria-pressed={chosen}
                        onClick={() => pickChoice(choiceIdx)}
                      >
                        <span className="rd-choice-key" aria-hidden="true">
                          {idx === 0 ? 'A' : 'B'}
                        </span>
                        <span>{label}</span>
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
                      onClick={resetPractice}
                    >
                      重选
                    </button>
                  </output>
                ) : (
                  <p className="rd-practice-tip">
                    先选一句试试：首次答错只给温和线索，答对后原地给出依据并推进下一步。
                  </p>
                )}
                <noscript>
                  <p className="rd-feedback" data-verdict="correct">
                    参考判断：选 B。{assistantAct.practice.fullExplanation}
                  </p>
                </noscript>
              </div>
            )}
          </div>

          <CornerBar />
        </section>
        <span className="mx-sample">界面示意</span>
      </div>

      <p className="rd-caption">{assistantAct.caption}</p>
    </section>
  );
}
