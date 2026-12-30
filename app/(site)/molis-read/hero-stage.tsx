'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, LayoutGrid, Library, PanelLeft, X } from 'lucide-react';
import {
  INITIAL_HERO_VIEW,
  heroBook,
  heroPhrases,
  promoteBesideToTab,
  returnToHeroSource,
  selectHeroPhrase,
  type HeroView,
  type PhraseId,
} from '../../../content/site/molis-read';

/**
 * 第一幕（核心交互 1）：点击正文里带墨绿下划线的词句，
 * 在右侧留白展开句旁短答，或沿原句打开延展签页；点题记或按 Esc 回到原句并短暂照亮。
 */
export function HeroStage() {
  const [view, setView] = useState<HeroView>(INITIAL_HERO_VIEW);

  useEffect(() => {
    if (view.mode !== 'source' || !view.flash) return;
    const timer = window.setTimeout(() => {
      setView((prev) =>
        prev.mode === 'source' && prev.flash
          ? { ...prev, flash: null }
          : prev,
      );
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    if (view.mode === 'source' && !view.beside) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setView((prev) => returnToHeroSource(prev));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  const activeTab = view.mode === 'tab' ? heroPhrases[view.phrase] : null;
  const activeBeside =
    view.mode === 'source' && view.beside ? heroPhrases[view.beside] : null;

  const pickPhrase = (id: PhraseId) => {
    setView((prev) => selectHeroPhrase(prev, id));
  };

  const backToOrigin = () => {
    setView((prev) => returnToHeroSource(prev));
  };

  const promoteBeside = () => {
    setView((prev) => promoteBesideToTab(prev));
  };

  const statusLine =
    view.mode === 'tab'
      ? `延展签页 · 「${heroPhrases[view.phrase].tab.title}」—— 点页首原句题记或按 Esc 回到刚才那一句。`
      : view.beside
        ? `句旁短答 · 「${heroPhrases[view.beside].word}」—— 回答落在右侧空白，正文一行未动。点击「信息差」或「倒计时」试试展开签页。`
        : '点击正文里带墨绿下划线的词，展开句旁短答或沿原句打开新签页。';

  return (
    <>
      <div className="rd-frame rd-hero-frame" data-tone="paper">
        <div className="rd-light rd-light-morning" aria-hidden="true" />
        <section
          className="rd-win rd-hero-win"
          aria-label="Molis Read 阅读窗口示意"
        >
          <div className="rd-titlebar">
            <span className="rd-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="rd-tb-tool" aria-hidden="true">
              <PanelLeft size={13} strokeWidth={1.7} />
            </span>
            <span className="rd-tb-chip" aria-hidden="true">
              <Library size={12} strokeWidth={1.7} />
              <span>书架</span>
            </span>
            {view.mode === 'tab' ? (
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
                aria-selected={view.mode === 'source'}
                className={`rd-tab${view.mode === 'source' ? ' is-on' : ''}`}
                onClick={backToOrigin}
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
          </div>

          <div className="rd-body">
            <aside className="rd-outline" aria-label="画布目录">
              <p className="rd-outline-head">目录</p>
              <ul>
                {heroBook.outline.map((item) => {
                  const isCurrent =
                    (item.id === 'root' && view.mode === 'source') ||
                    (view.mode === 'tab' && view.phrase === item.id);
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
                        <i aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <div className="rd-sheet" data-mode={view.mode}>
              {view.mode === 'source' ? (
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
                              view.flash === seg.id || view.beside === seg.id;
                            return (
                              <button
                                key={seg.id}
                                type="button"
                                className="rd-phrase"
                                data-lit={isLit || undefined}
                                data-flash={view.flash === seg.id || undefined}
                                aria-pressed={
                                  view.beside === seg.id ? true : undefined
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
                        aria-label={`「${activeBeside.word}」的句旁回答`}
                      >
                        <p className="rd-beside-q">
                          {activeBeside.beside.question}
                        </p>
                        <p className="rd-beside-a">
                          {activeBeside.beside.answer}
                        </p>
                        <div className="rd-beside-actions">
                          {activeBeside.beside.canPromote ? (
                            <button
                              type="button"
                              className="rd-text-action is-accent"
                              onClick={promoteBeside}
                            >
                              展开成签页
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="rd-text-action"
                            onClick={backToOrigin}
                          >
                            收起
                          </button>
                        </div>
                      </aside>
                    ) : null}
                  </div>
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
                    <cite>
                      {heroBook.title} · 回到原句
                    </cite>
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
          </div>
        </section>
        <span className="mx-sample">界面示意</span>
      </div>

      <div className="rd-foot">
        <p aria-live="polite">{statusLine}</p>
        {view.mode === 'tab' || view.beside ? (
          <button
            type="button"
            className="rd-foot-reset"
            onClick={backToOrigin}
          >
            {view.mode === 'tab' ? '回到原文' : '收起旁注'}
          </button>
        ) : null}
      </div>
    </>
  );
}
