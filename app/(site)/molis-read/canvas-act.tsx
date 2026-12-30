'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { canvasAct } from '../../../content/site/molis-read';
import { ActHead } from '../../_site/matrix/title';
import { useReducedMotion, useVisible } from '../../_site/motion';

const BEAT_MS = 3800;

/**
 * 第二幕（自动演示）：放大是一页完整的文章，缩小是自己走过的阅读路径。
 * 进视口自动柔和演完三拍（原句 → 展开画布 → 循线回溯），离开视口自动暂停；
 * 减少动态偏好与无脚本下直接停在完整清晰的第 3 拍。
 */
export function CanvasAct() {
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(frameRef, 0.28);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [beat, setBeat] = useState(2);

  const running = visible && !reduced && !paused;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setBeat((prev) => (prev + 1) % canvasAct.beats.length);
    }, BEAT_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  const currentBeat = reduced ? 2 : beat;
  const phase = canvasAct.beats[currentBeat];

  return (
    <section className="rd-act m-wrap" aria-labelledby="rd-canvas-title">
      <div id="rd-canvas-title">
        <ActHead title={canvasAct.title} rest={canvasAct.rest} />
      </div>

      <div
        ref={frameRef}
        className="rd-frame rd-canvas-frame"
        data-phase={phase.id}
      >
        <div className="rd-light rd-light-noon" aria-hidden="true" />
        <figure
          className="rd-win rd-canvas-win"
          aria-label="Molis Read 阅读画布演示：从《末班车开走之前》的「信息差」与「倒计时」原句连出延展卡片与二级分支"
        >
          <div className="rd-titlebar rd-titlebar-quiet">
            <span className="rd-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="rd-tb-canvas is-on">
              <span>{canvasAct.root.title} · 画布</span>
            </span>
            <span className="rd-phase-pill" aria-live="off">
              <i aria-hidden="true" />
              <span>{phase.note}</span>
            </span>
          </div>

          <div className="rd-canvas-viewport">
            <div className="rd-canvas-plane">
              <svg
                className="rd-canvas-edges"
                viewBox="0 0 1000 440"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  className="rd-edge rd-edge-gap"
                  d="M 358 190 C 414 190, 424 132, 476 132"
                  pathLength={1}
                />
                <path
                  className="rd-edge rd-edge-twist"
                  d="M 702 132 C 736 132, 744 132, 774 132"
                  pathLength={1}
                />
                <path
                  className="rd-edge rd-edge-countdown"
                  d="M 358 268 C 414 268, 424 318, 476 318"
                  pathLength={1}
                />
                <path
                  className="rd-edge rd-edge-order"
                  d="M 702 318 C 736 318, 744 318, 774 318"
                  pathLength={1}
                />
                <circle className="rd-knot rd-knot-gap" cx="358" cy="190" r="3.5" />
                <circle className="rd-knot rd-knot-gap" cx="476" cy="132" r="3" />
                <circle className="rd-knot rd-knot-twist" cx="774" cy="132" r="3" />
                <circle className="rd-knot rd-knot-cd" cx="358" cy="268" r="3.5" />
                <circle className="rd-knot rd-knot-cd" cx="476" cy="318" r="3" />
                <circle className="rd-knot rd-knot-cd" cx="774" cy="318" r="3" />
              </svg>

              <article className="rd-node rd-node-root">
                <p className="rd-node-meta">{canvasAct.root.chapter}</p>
                <h3>{canvasAct.root.title}</h3>
                <p className="rd-node-prose">
                  她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点
                  <mark className="rd-mark-gap">信息差</mark>里。
                </p>
                <p className="rd-node-prose">
                  只剩三分钟。她停下来，弯腰系鞋带。车站很静，我们心里却响起了
                  <mark className="rd-mark-cd">倒计时</mark>。
                </p>
              </article>

              <article className="rd-node rd-node-branch rd-node-gap">
                <p className="rd-node-meta">{canvasAct.nodes.gap.origin}</p>
                <h4>{canvasAct.nodes.gap.title}</h4>
                <p>{canvasAct.nodes.gap.excerpt}</p>
              </article>

              <article className="rd-node rd-node-branch rd-node-twist">
                <p className="rd-node-meta">{canvasAct.nodes.twist.origin}</p>
                <h4>{canvasAct.nodes.twist.title}</h4>
                <p>{canvasAct.nodes.twist.excerpt}</p>
              </article>

              <article className="rd-node rd-node-branch rd-node-cd">
                <p className="rd-node-meta">{canvasAct.nodes.countdown.origin}</p>
                <h4>{canvasAct.nodes.countdown.title}</h4>
                <p>{canvasAct.nodes.countdown.excerpt}</p>
              </article>

              <article className="rd-node rd-node-branch rd-node-order">
                <p className="rd-node-meta">{canvasAct.nodes.order.origin}</p>
                <h4>{canvasAct.nodes.order.title}</h4>
                <p>{canvasAct.nodes.order.excerpt}</p>
              </article>
            </div>
          </div>
        </figure>

        {!reduced ? (
          <button
            type="button"
            className="m-pause rd-pause"
            aria-label={paused ? '继续播放画布演示' : '暂停画布演示'}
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

      <p className="rd-caption">{canvasAct.caption}</p>
    </section>
  );
}
