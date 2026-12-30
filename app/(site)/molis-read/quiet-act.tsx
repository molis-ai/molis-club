'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, Play } from 'lucide-react';
import { quietAct } from '../../../content/site/molis-read';
import { ActHead } from '../../_site/matrix/title';
import { useReducedMotion, useVisible } from '../../_site/motion';

const BEAT_MS = 4000;

/**
 * 第三幕（自动演示）：平常静静读书，需要时 AI 就在那一句旁边。
 * 进视口自动演示三拍（静默原书 → 划选四动作 → 句旁作答与剧透边界）；
 * 减少动态偏好与无脚本下停在第 3 拍完整展示。
 */
export function QuietAct() {
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(frameRef, 0.28);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [beat, setBeat] = useState(2);

  const running = visible && !reduced && !paused;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setBeat((prev) => (prev + 1) % quietAct.beats.length);
    }, BEAT_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  const currentBeat = reduced ? 2 : beat;
  const phase = quietAct.beats[currentBeat];

  return (
    <section className="rd-act m-wrap" aria-labelledby="rd-quiet-title">
      <div id="rd-quiet-title">
        <ActHead title={quietAct.title} rest={quietAct.rest} />
      </div>

      <div
        ref={frameRef}
        className="rd-frame rd-quiet-frame"
        data-phase={phase.id}
      >
        <div className="rd-light rd-light-dusk" aria-hidden="true" />
        <figure
          className="rd-win rd-quiet-win"
          aria-label="Molis Read 静默阅读与句旁作答演示：正文居中不动，按需在原句旁展开回答，上下文止于当前段落不剧透后文"
        >
          <div className="rd-titlebar rd-titlebar-quiet">
            <span className="rd-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="rd-tb-book">{quietAct.bookTitle}</span>
            <span className="rd-phase-pill" aria-live="off">
              <i aria-hidden="true" />
              <span>{phase.status}</span>
            </span>
          </div>

          <div className="rd-quiet-body">
            <div className="rd-read-grid rd-quiet-grid">
              <div className="rd-prose-col">
                <p className="rd-chapter">{quietAct.chapter}</p>
                <div className="rd-prose">
                  <p>{quietAct.beforeSentence}</p>
                  <p className="rd-quiet-anchor">
                    <span className="rd-sel-wrap">
                      <span className="rd-sel-pop" aria-hidden="true">
                        {quietAct.selectionActions.map((label) => (
                          <span
                            key={label}
                            data-hot={label === '问这句' || undefined}
                          >
                            {label}
                          </span>
                        ))}
                      </span>
                      <span className="rd-sel-text">
                        {quietAct.targetSentence}
                      </span>
                    </span>
                    <span>{quietAct.afterSentence}</span>
                  </p>
                  <div className="rd-boundary" aria-hidden="true">
                    <span>{quietAct.boundaryLabel}</span>
                  </div>
                  <p className="rd-unread">{quietAct.unreadParagraph}</p>
                </div>
              </div>

              <div className="rd-margin">
                <div className="rd-beside rd-quiet-beside">
                  <p className="rd-beside-q">{quietAct.besideQuestion}</p>
                  <p className="rd-beside-a">{quietAct.besideAnswer}</p>
                  <p className="rd-beside-meta">存为签页 · 继续追问</p>
                </div>
              </div>
            </div>

            <div className="rd-dock" aria-hidden="true">
              <span className="rd-dock-quote">{quietAct.dockQuote}</span>
              <div className="rd-dock-bar">
                <span className="rd-dock-icon">
                  <BookOpen size={13} strokeWidth={1.7} />
                </span>
                <span className="rd-dock-placeholder">{quietAct.dockHint}</span>
                <span className="rd-dock-key">⌘J</span>
              </div>
            </div>
          </div>
        </figure>

        {!reduced ? (
          <button
            type="button"
            className="m-pause rd-pause"
            aria-label={paused ? '继续播放句旁作答演示' : '暂停句旁作答演示'}
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? (
              <Play size={12} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Pause size={12} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        ) : null}
        <span className="mx-sample">界面示意</span>
      </div>

      <p className="rd-caption">{quietAct.caption}</p>
    </section>
  );
}
