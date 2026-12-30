'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  Pause,
  Play,
  Plus,
  Route,
  Sparkles,
} from 'lucide-react';
import { shelfAct } from '../../../content/site/molis-read';
import { ActHead } from '../../_site/matrix/title';
import { useReducedMotion, useVisible } from '../../_site/motion';
import { AssistantIcon, CornerBar, StudioPainting, WindowDots } from './chrome';

const BEAT_MS = 4000;

type ShelfView = {
  kind: 'book' | 'topic';
  bookIndex: number;
};

/**
 * 第二幕（书架 · 默认自动演示 3 拍 + 允许轻点切书或写主题，带暂停键）：
 * 忠实还原 Shelf.tsx + bookshelf.png 的电影片尾字幕式书架：
 * 1) 停在《末班车开走之前》露出上次原句与陶土词链接；
 * 2) 柔和切至《如何读一张照片》只读本地原句预览；
 * 3) 底部切入「写主题」模式，展示没书也能由 AI 写出第一篇文章当场开读。
 */
export function ShelfAct() {
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(frameRef, 0.25);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [beat, setBeat] = useState(0);
  const [manual, setManual] = useState<ShelfView | null>(null);

  const running = visible && !reduced && !paused && manual === null;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setBeat((prev) => (prev + 1) % shelfAct.beats.length);
    }, BEAT_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  const active: ShelfView =
    manual ?? (reduced ? shelfAct.beats[0] : shelfAct.beats[beat]);
  const book = shelfAct.books[active.bookIndex];
  const isTopic = active.kind === 'topic';

  const pickBook = (index: number) => {
    setManual({ kind: 'book', bookIndex: index });
    setPaused(true);
  };

  const toggleTopic = () => {
    setManual((prev) =>
      prev?.kind === 'topic' || (!prev && isTopic)
        ? { kind: 'book', bookIndex: 0 }
        : { kind: 'topic', bookIndex: 0 },
    );
    setPaused(true);
  };

  const togglePause = () => {
    if (paused) {
      setManual(null);
      setPaused(false);
    } else {
      setPaused(true);
    }
  };

  return (
    <section className="rd-act m-wrap" aria-labelledby="rd-shelf-title">
      <div id="rd-shelf-title">
        <ActHead title={shelfAct.title} rest={shelfAct.rest} />
      </div>

      <div
        ref={frameRef}
        className="rd-frame rd-shelf-frame"
        data-mode={isTopic ? 'topic' : 'book'}
      >
        <StudioPainting name="day" />
        <section
          className="rd-win rd-shelf-win"
          aria-label="Molis Read 电影字幕式书架与无书开读示意"
        >
          <div className="rd-titlebar rd-shelf-head">
            <WindowDots />
            <span className="rd-win-name" lang="en">
              Molis Read
            </span>
          </div>

          <div className="rd-shelf-stage">
            <div className="rd-shelf-left">
              <ul className="rd-shelf-list" aria-label="书架目录">
                {shelfAct.books.map((item, idx) => {
                  const dist = Math.abs(idx - active.bookIndex);
                  const scope = dist === 0 ? 0 : dist === 1 ? 1 : 2;
                  const current = !isTopic && idx === active.bookIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="rd-shelf-item"
                        data-scope={scope}
                        data-current={current || undefined}
                        aria-current={current ? 'true' : undefined}
                        onClick={() => pickBook(idx)}
                      >
                        <span className="rd-shelf-when">{item.when}</span>
                        <span className="rd-shelf-title">{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="rd-shelf-actions">
                <span className="rd-shelf-action-muted" aria-hidden="true">
                  <Plus size={13} strokeWidth={1.8} />
                  <span>添加到书架</span>
                </span>
                <button
                  type="button"
                  className={isTopic ? 'is-on' : undefined}
                  aria-pressed={isTopic}
                  onClick={toggleTopic}
                >
                  <Sparkles size={13} strokeWidth={1.7} aria-hidden="true" />
                  <span>写主题</span>
                </button>
                <span className="rd-shelf-action-muted" aria-hidden="true">
                  <Route size={13} strokeWidth={1.7} />
                  <span>续学</span>
                </span>
              </div>
            </div>

            <div className="rd-shelf-right">
              {isTopic ? (
                <div className="rd-shelf-preview is-topic" key="topic">
                  <p className="rd-eyebrow">{shelfAct.topicDemo.eyebrow}</p>
                  <h3 className="rd-topic-title">
                    {shelfAct.topicDemo.articleTitle}
                  </h3>
                  <p className="rd-shelf-quote">
                    {shelfAct.topicDemo.articleExcerpt}
                  </p>
                  <p className="rd-topic-note">{shelfAct.topicDemo.note}</p>
                </div>
              ) : (
                <div className="rd-shelf-preview" key={book.id}>
                  <p className="rd-eyebrow">
                    <span>{book.eyebrow}</span>
                    <span className="rd-dash" aria-hidden="true">
                      ——
                    </span>
                    <span>{book.chapter}</span>
                  </p>
                  <p className="rd-shelf-quote">
                    {book.excerptParts.map((part, i) =>
                      'linked' in part && part.linked ? (
                        <span key={i} className="rd-shelf-word">
                          {part.text}
                        </span>
                      ) : (
                        <span key={i}>{part.text}</span>
                      ),
                    )}
                  </p>
                  <div className="rd-shelf-next" aria-hidden="true">
                    <span className="is-primary">{book.primaryAction}</span>
                    <span>{book.secondaryAction}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <CornerBar />
          <div className="rd-dock-shell" aria-hidden="true">
            {isTopic ? (
              <div className="rd-dock-pill rd-compose-pill">
                <span className="rd-compose-import">
                  <Plus size={13} strokeWidth={1.8} />
                  <span>{shelfAct.topicDemo.importHint}</span>
                </span>
                <span className="rd-compose-input">
                  {shelfAct.topicDemo.prompt}
                </span>
                <span className="rd-compose-mode">
                  <span>{shelfAct.topicDemo.modeLabel}</span>
                  <ChevronDown size={12} strokeWidth={1.8} />
                </span>
                <span className="rd-dock-send is-accent">
                  <ArrowUp size={14} strokeWidth={2} />
                </span>
              </div>
            ) : (
              <div className="rd-dock-pill rd-shelf-dock">
                <AssistantIcon />
                <span className="rd-dock-text">
                  今天想读点什么？或直接拖入一本书…
                </span>
                <span className="rd-dock-send">
                  <ArrowUp size={14} strokeWidth={2} />
                </span>
              </div>
            )}
          </div>
        </section>

        {!reduced ? (
          <button
            type="button"
            className="m-pause rd-pause"
            aria-label={paused ? '继续播放书架演示' : '暂停书架演示'}
            aria-pressed={paused}
            onClick={togglePause}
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

      <p className="rd-caption">{shelfAct.caption}</p>
    </section>
  );
}
