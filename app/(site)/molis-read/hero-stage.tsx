'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronsUpDown,
  LayoutGrid,
  Library,
  Lightbulb,
  List,
  PanelLeft,
  Split,
  X,
  Zap,
} from 'lucide-react';
import {
  INITIAL_HERO_STATE,
  heroBook,
  heroEditions,
  heroPhrases,
  judgeQuiz,
  promoteBesideToTab,
  readingModeOf,
  returnToHeroSource,
  selectHeroPhrase,
  switchReadingMode,
  type ChoiceIndex,
  type HeroState,
  type PhraseId,
  type PracticeState,
  type ReadingMode,
} from '../../../content/site/molis-read';
import { CornerBar, FloatingDock, StudioPainting, WindowDots } from './chrome';

const INITIAL_QUIZ: PracticeState = { selected: null, attempts: 0 };

/**
 * 第一幕（灵魂交互 1）：真实阅读窗（BookView + Reading + Beside + ReadingOptions + AssistantDock + Corner）。
 * 1) 点击正文陶土细线词句：展开右侧同纸句旁短答，或沿原句打开延展签页（带页首原句题记 Epigraph），点题记/按 Esc 回到原句并短暂照亮；
 * 2) 点击顶栏「阅读方式 ▾」：展开真实 ReadingOptions 浮层，一键切换「原文 / 读懂内容 / 拆解方法 / 快速学习」。
 */
export function HeroStage() {
  const [state, setState] = useState<HeroState>(INITIAL_HERO_STATE);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuQuick, setMenuQuick] = useState(false);
  const [quizState, setQuizState] = useState<PracticeState>(INITIAL_QUIZ);
  const [quizFeedback, setQuizFeedback] = useState<{
    verdict: 'clue' | 'correct';
    message: string;
  } | null>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.screen !== 'source' || !state.flash) return;
    const timer = window.setTimeout(() => {
      setState((prev) =>
        prev.screen === 'source' && prev.flash
          ? { ...prev, flash: null }
          : prev,
      );
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuWrapRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  useEffect(() => {
    const canEsc =
      menuOpen ||
      state.screen === 'tab' ||
      state.reading !== 'original' ||
      (state.screen === 'source' && !!state.beside);
    if (!canEsc) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      setState((prev) => returnToHeroSource(prev));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, state]);

  const activeTab = state.screen === 'tab' ? heroPhrases[state.phrase] : null;
  const activeBeside =
    state.screen === 'source' &&
    state.reading === 'original' &&
    state.beside
      ? heroPhrases[state.beside]
      : null;
  const activeEdition =
    state.screen === 'source' && state.reading !== 'original'
      ? heroEditions[state.reading]
      : null;

  const pickPhrase = (id: PhraseId) => {
    setMenuOpen(false);
    setState((prev) => selectHeroPhrase(prev, id));
  };

  const backToOrigin = () => {
    setMenuOpen(false);
    setState((prev) => returnToHeroSource(prev));
  };

  const promoteBeside = () => {
    setMenuOpen(false);
    setState((prev) => promoteBesideToTab(prev));
  };

  const chooseReading = (mode: ReadingMode) => {
    setMenuOpen(false);
    setQuizState(INITIAL_QUIZ);
    setQuizFeedback(null);
    setState((prev) => switchReadingMode(prev, mode));
  };

  const toggleReadingMenu = () => {
    if (!menuOpen) {
      setMenuQuick(
        state.reading === 'quick' || state.reading === 'writer-quick',
      );
    }
    setMenuOpen((prev) => !prev);
  };

  const answerQuickQuiz = (index: ChoiceIndex) => {
    if (!activeEdition?.quiz) return;
    const res = judgeQuiz(
      quizState,
      index,
      activeEdition.quiz.correct,
      activeEdition.quiz.clue,
      activeEdition.quiz.explanation,
    );
    setQuizState(res.next);
    setQuizFeedback({ verdict: res.verdict, message: res.message });
  };

  const triggerLabel =
    state.screen === 'source' && activeEdition
      ? activeEdition.triggerLabel
      : '阅读方式';
  const triggerIsQuick =
    state.screen === 'source' && !!activeEdition?.isQuick;

  const fullOpt = heroEditions[readingModeOf(menuQuick, false)];
  const methodOpt = heroEditions[readingModeOf(menuQuick, true)];

  const statusLine =
    state.screen === 'tab'
      ? `延展签页 · 「${heroPhrases[state.phrase].tab.title}」—— 点击页首原句题记或按 Esc 回到原句。`
      : activeEdition
        ? `${activeEdition.kicker} —— 同一篇原文，随时在顶栏「阅读方式」切回原文或其它读法。`
        : activeBeside
          ? `句旁短答 · 「${activeBeside.word}」落在右侧留白，正文一行未动。试试点「信息差」「倒计时」，或点右上「阅读方式」。`
          : '点击正文带陶土细线的词句展开签页或句旁短答，也可点右上「阅读方式」切换四种读法。';

  return (
    <>
      <div className="rd-frame rd-hero-frame">
        <StudioPainting name="morning" eager />
        <section
          className="rd-win rd-hero-win"
          aria-label="Molis Read 花园与陶器阅读窗口示意"
        >
          <div className="rd-titlebar">
            <WindowDots />
            <span className="rd-tb-icon" aria-hidden="true">
              <PanelLeft size={14} strokeWidth={1.65} />
            </span>
            <span className="rd-tb-home" aria-hidden="true">
              <Library size={13} strokeWidth={1.65} />
              <span>书架</span>
            </span>
            {state.screen === 'tab' ? (
              <button
                type="button"
                className="rd-tb-back"
                onClick={backToOrigin}
                aria-label="返回原句"
                title="返回原句（Esc）"
              >
                <ArrowLeft size={13} strokeWidth={1.8} />
              </button>
            ) : null}
            <span className="rd-tb-canvas" aria-hidden="true">
              <LayoutGrid size={12} strokeWidth={1.7} />
              <span>{heroBook.title} · 画布</span>
            </span>

            <div className="rd-tabs" role="tablist" aria-label="打开的签页">
              <button
                type="button"
                role="tab"
                aria-selected={state.screen === 'source'}
                className={`rd-tab${state.screen === 'source' ? ' is-on' : ''}`}
                onClick={() => {
                  if (state.screen === 'tab') backToOrigin();
                }}
              >
                {heroBook.title}
              </button>
              {activeTab ? (
                <span className="rd-tab is-on rd-tab-branch">
                  <button
                    type="button"
                    role="tab"
                    aria-selected="true"
                    className="rd-tab-label"
                    onClick={() => {}}
                  >
                    {activeTab.tab.title}
                  </button>
                  <button
                    type="button"
                    className="rd-tab-close"
                    aria-label={`关闭「${activeTab.tab.title}」签页并回到原句`}
                    onClick={backToOrigin}
                  >
                    <X size={11} strokeWidth={2} />
                  </button>
                </span>
              ) : null}
            </div>

            <div className="rd-tb-tools">
              <div className="rd-menu-wrap" ref={menuWrapRef}>
                <button
                  type="button"
                  className="rd-reading-trigger"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                  onClick={toggleReadingMenu}
                >
                  {triggerIsQuick ? (
                    <Zap size={12} strokeWidth={1.8} aria-hidden="true" />
                  ) : null}
                  <span>{triggerLabel}</span>
                  <ChevronDown size={12} strokeWidth={1.8} aria-hidden="true" />
                </button>

                {menuOpen ? (
                  <fieldset
                    className="rd-pop rd-reading-options"
                    aria-label="选择阅读方式"
                  >
                    <button
                      type="button"
                      className="rd-opt-original"
                      aria-pressed={
                        state.screen === 'source' &&
                        state.reading === 'original'
                      }
                      onClick={() => chooseReading('original')}
                    >
                      <BookOpen size={14} strokeWidth={1.7} aria-hidden="true" />
                      <span>原文</span>
                      <small>{heroBook.title}</small>
                      {state.screen === 'source' &&
                      state.reading === 'original' ? (
                        <Check
                          size={14}
                          className="rd-opt-check"
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>

                    <fieldset
                      className="rd-depth-choice"
                      aria-label="阅读篇幅"
                    >
                      <button
                        type="button"
                        aria-pressed={!menuQuick}
                        onClick={() => setMenuQuick(false)}
                      >
                        完整阅读
                      </button>
                      <button
                        type="button"
                        aria-pressed={menuQuick}
                        onClick={() => setMenuQuick(true)}
                      >
                        快速学习
                      </button>
                    </fieldset>

                    <div className="rd-purpose-choices">
                      {[
                        {
                          opt: fullOpt,
                          label: '读懂内容',
                          Icon: Lightbulb,
                        },
                        {
                          opt: methodOpt,
                          label: '拆解方法',
                          Icon: Split,
                        },
                      ].map(({ opt, label, Icon }) => {
                        const isCurrent =
                          state.screen === 'source' &&
                          state.reading === opt.mode;
                        return (
                          <button
                            key={opt.mode}
                            type="button"
                            aria-pressed={isCurrent}
                            onClick={() => chooseReading(opt.mode)}
                          >
                            <Icon
                              size={14}
                              strokeWidth={1.7}
                              aria-hidden="true"
                            />
                            <span className="rd-purpose-name">{label}</span>
                            {isCurrent ? (
                              <Check
                                size={14}
                                className="rd-opt-check"
                                aria-hidden="true"
                              />
                            ) : (
                              <small>试读</small>
                            )}
                            <span className="rd-purpose-ex">
                              {opt.question}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ) : null}
              </div>

              <span className="rd-tb-icon" aria-hidden="true">
                <List size={14} strokeWidth={1.65} />
              </span>
              <span className="rd-tb-icon" aria-hidden="true">
                <ChevronsUpDown size={13} strokeWidth={1.65} />
              </span>
            </div>
          </div>

          <div className="rd-book-body">
            <aside className="rd-outline" aria-label="画布目录">
              <p className="rd-outline-head">目录</p>
              <ul>
                {heroBook.outline.map((item) => {
                  const isCurrent =
                    (item.id === 'root' && state.screen === 'source') ||
                    (state.screen === 'tab' && state.phrase === item.id);
                  return (
                    <li
                      key={item.id}
                      data-depth={item.depth}
                      data-current={isCurrent || undefined}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          item.id === 'root'
                            ? backToOrigin()
                            : pickPhrase(item.id)
                        }
                      >
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <div className="rd-sheet">
              {state.screen === 'source' && state.reading === 'original' ? (
                <div className="rd-read-grid">
                  <div className="rd-prose-col">
                    <p className="rd-chapter">{heroBook.chapter}</p>
                    <h2 className="rd-book-title">{heroBook.title}</h2>
                    <div className="rd-prose">
                      {heroBook.paragraphs.map((paragraph, pIdx) => (
                        <p key={pIdx}>
                          {paragraph.map((seg, sIdx) => {
                            if (seg.kind === 'text') {
                              return <span key={sIdx}>{seg.text}</span>;
                            }
                            const isLit =
                              state.flash === seg.id || state.beside === seg.id;
                            return (
                              <button
                                key={seg.id}
                                type="button"
                                className="rd-phrase"
                                data-lit={isLit || undefined}
                                data-flash={state.flash === seg.id || undefined}
                                aria-pressed={
                                  state.beside === seg.id ? true : undefined
                                }
                                onClick={() => pickPhrase(seg.id)}
                              >
                                {seg.text}
                              </button>
                            );
                          })}
                        </p>
                      ))}
                    </div>
                  </div>

                  <div className="rd-margin">
                    {activeBeside ? (
                      <aside
                        className="rd-beside"
                        aria-label={`「${activeBeside.word}」的句旁短答`}
                      >
                        <p className="rd-beside-q">
                          {activeBeside.beside.question}
                        </p>
                        <p className="rd-beside-a">
                          {activeBeside.beside.answer}
                        </p>
                        <div className="rd-beside-foot">
                          <button
                            type="button"
                            className="rd-text-action is-accent"
                            onClick={promoteBeside}
                          >
                            存为签页
                          </button>
                          <button
                            type="button"
                            className="rd-text-action"
                            onClick={backToOrigin}
                          >
                            收起
                          </button>
                        </div>
                        <p className="rd-beside-next" aria-hidden="true">
                          接着问…
                        </p>
                      </aside>
                    ) : null}
                  </div>
                </div>
              ) : activeEdition ? (
                <div className="rd-edition-view" key={activeEdition.mode}>
                  <p className="rd-chapter">{activeEdition.kicker}</p>
                  <h2 className="rd-book-title">{activeEdition.title}</h2>
                  <p className="rd-edition-q">{activeEdition.question}</p>
                  <div className="rd-prose">
                    {activeEdition.paragraphs?.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  {activeEdition.compare ? (
                    <div className="rd-compare">
                      {activeEdition.compare.map((row) => (
                        <p key={row.label}>
                          <span>{row.label}</span>
                          {row.text}
                        </p>
                      ))}
                    </div>
                  ) : null}
                  {activeEdition.afterCompare ? (
                    <div className="rd-prose rd-prose-after">
                      {activeEdition.afterCompare.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  ) : null}
                  {activeEdition.quiz ? (
                    <div className="rd-inline-quiz">
                      <p className="rd-quiz-q">{activeEdition.quiz.question}</p>
                      <div className="rd-quiz-choices">
                        {activeEdition.quiz.choices.map((label, idx) => {
                          const choiceIdx = idx as ChoiceIndex;
                          const chosen = quizState.selected === choiceIdx;
                          const verdict = !chosen
                            ? undefined
                            : choiceIdx === activeEdition.quiz!.correct
                              ? 'right'
                              : 'clue';
                          return (
                            <button
                              key={label}
                              type="button"
                              className="rd-choice"
                              data-state={verdict}
                              aria-pressed={chosen}
                              onClick={() => answerQuickQuiz(choiceIdx)}
                            >
                              <span className="rd-choice-key" aria-hidden="true">
                                {idx === 0 ? 'A' : 'B'}
                              </span>
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                      {quizFeedback ? (
                        <output
                          className="rd-feedback"
                          data-verdict={quizFeedback.verdict}
                          aria-live="polite"
                        >
                          <p>{quizFeedback.message}</p>
                        </output>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : activeTab ? (
                <div className="rd-branch-view" key={activeTab.id}>
                  <p className="rd-chapter">{activeTab.tab.kicker}</p>
                  <h2 className="rd-book-title">{activeTab.tab.title}</h2>
                  <button
                    type="button"
                    className="rd-epigraph"
                    onClick={backToOrigin}
                    aria-label={`回到《${heroBook.title}》中的「${activeTab.epigraph.word}」`}
                  >
                    <span className="rd-epigraph-text">
                      “{activeTab.epigraph.before}
                      <mark>{activeTab.epigraph.word}</mark>
                      {activeTab.epigraph.after}”
                    </span>
                    <cite>{heroBook.title} · 回到原句</cite>
                  </button>
                  <div className="rd-prose">
                    {activeTab.tab.paragraphs.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  <p className="rd-branch-hint">{activeTab.tab.followUp}</p>
                </div>
              ) : null}
            </div>

            <CornerBar />
            <FloatingDock placeholder="想问这段话的什么？" />
          </div>
        </section>
        <span className="mx-sample">界面示意</span>
      </div>

      <div className="rd-foot">
        <p aria-live="polite">{statusLine}</p>
        {state.screen === 'tab' ||
        state.reading !== 'original' ||
        state.beside ? (
          <button
            type="button"
            className="rd-foot-reset"
            onClick={backToOrigin}
          >
            {state.screen === 'tab' || state.reading !== 'original'
              ? '回到原文'
              : '收起旁注'}
          </button>
        ) : null}
      </div>
    </>
  );
}
