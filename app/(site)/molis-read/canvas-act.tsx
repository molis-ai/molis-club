'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Feather,
  History,
  LayoutGrid,
  Library,
  Link2,
  Map as MapIcon,
  Maximize,
  Minus,
  PanelLeft,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  Rows3,
  X,
} from 'lucide-react';
import { canvasAct } from '../../../content/site/molis-read';
import { ActHead } from '../../_site/matrix/title';
import { useReducedMotion, useVisible } from '../../_site/motion';
import { CornerBar, FloatingDock, StudioPainting, WindowDots } from './chrome';

const BEAT_MS = 3800;

/**
 * 第三幕（无边框纸面画布与学习路径 · 纯自动演示 3 拍，带暂停键）：
 * 对照 preview.png + src_LearningHeader.tsx + src_Canvas.tsx：
 * 普通节点直接写在 #f7f0e6 陶土纸面上，只有当前节点 .rd-leaf.is-current 浮起为 #fffaf3 卡片。
 */
export function CanvasAct() {
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(frameRef, 0.25);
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
        <StudioPainting name="dusk" />
        <figure
          className="rd-win rd-canvas-win"
          aria-label="Molis Read 无边框纸面画布演示：从原书沿原句连出延展签页、概念辨析与当前学习节点"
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
            <span className="rd-tb-canvas is-active" aria-hidden="true">
              <LayoutGrid size={12} strokeWidth={1.7} />
              <span>末班车开走之前 · 画布</span>
            </span>
            <span className="rd-tab" aria-hidden="true">
              信息差
              <X size={11} strokeWidth={1.8} />
            </span>
            <span className="rd-tab" aria-hidden="true">
              倒计时
              <X size={11} strokeWidth={1.8} />
            </span>
            <div className="rd-tb-tools rd-canvas-tools" aria-hidden="true">
              <span className="rd-tool-text">
                <MapIcon size={13} strokeWidth={1.65} />
                <span>领域地图</span>
              </span>
              <span className="rd-tool-text">
                <History size={13} strokeWidth={1.65} />
                <span>记录</span>
              </span>
              <span className="rd-tool-text">
                <Link2 size={13} strokeWidth={1.65} />
                <span>关联</span>
              </span>
              <span className="rd-tool-text">
                <Route size={13} strokeWidth={1.65} />
                <span>学习路径</span>
              </span>
            </div>
          </div>

          <div className="rd-map-intro">
            <div className="rd-map-head">
              <h3 className="rd-map-title">
                <span>{canvasAct.canvasName}</span>
                <Feather size={14} strokeWidth={1.7} aria-hidden="true" />
              </h3>
              <p className="rd-map-sub">{canvasAct.canvasSub}</p>
            </div>
            <div className="rd-map-cue">
              <span className="rd-strong-pill">{canvasAct.resumeBtn}</span>
              <span className="rd-recall-cue">
                <span>{canvasAct.recallCue}</span>
                <ArrowRight size={12} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <ol className="rd-stepline" aria-label="学习路径步骤">
                {canvasAct.steps.map((step) => (
                  <li
                    key={step.no}
                    data-done={'done' in step && step.done ? '' : undefined}
                    data-active={
                      'active' in step && step.active ? '' : undefined
                    }
                  >
                    <span className="rd-step-mark" aria-hidden="true">
                      {'done' in step && step.done ? (
                        <Check size={9} strokeWidth={2.5} />
                      ) : (
                        step.no
                      )}
                    </span>
                    <span>{step.name}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="rd-canvas-viewport">
            <div className="rd-canvas-plane">
              <svg
                className="rd-canvas-edges"
                viewBox="0 0 980 300"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  className="rd-edge rd-edge-top"
                  d="M 278 134 C 324 134, 330 62, 372 62"
                  pathLength={1}
                />
                <path
                  className="rd-edge rd-edge-top-2"
                  d="M 634 62 C 668 62, 678 62, 706 62"
                  pathLength={1}
                />
                <path
                  className="rd-edge rd-edge-bot"
                  d="M 278 156 C 324 156, 330 218, 372 218"
                  pathLength={1}
                />
                <path
                  className="rd-edge rd-edge-bot-2"
                  d="M 634 218 C 668 218, 678 218, 706 218"
                  pathLength={1}
                />
                <circle className="rd-knot rd-knot-top" cx="278" cy="134" r="3" />
                <circle className="rd-knot rd-knot-top" cx="372" cy="62" r="2.8" />
                <circle className="rd-knot rd-knot-top" cx="706" cy="62" r="2.8" />
                <circle className="rd-knot rd-knot-bot" cx="278" cy="156" r="3" />
                <circle className="rd-knot rd-knot-bot" cx="372" cy="218" r="2.8" />
                <circle className="rd-knot rd-knot-bot" cx="706" cy="218" r="2.8" />
              </svg>

              {/* 普通节点直接写在陶土纸面上，无边框盒子（对照 preview.png） */}
              <div className="rd-leaf rd-leaf-root">
                <span className="rd-eyebrow">{canvasAct.nodes.root.eyebrow}</span>
                <h4 className="rd-leaf-title">{canvasAct.nodes.root.title}</h4>
                <p className="rd-leaf-body">{canvasAct.nodes.root.excerpt}</p>
              </div>

              <div className="rd-leaf rd-leaf-gap">
                <span className="rd-eyebrow">{canvasAct.nodes.gap.eyebrow}</span>
                <h4 className="rd-leaf-title">{canvasAct.nodes.gap.title}</h4>
                <p className="rd-leaf-body">{canvasAct.nodes.gap.excerpt}</p>
              </div>

              <div className="rd-leaf rd-leaf-twist">
                <span className="rd-eyebrow">{canvasAct.nodes.twist.eyebrow}</span>
                <h4 className="rd-leaf-title">{canvasAct.nodes.twist.title}</h4>
                <p className="rd-leaf-body">{canvasAct.nodes.twist.excerpt}</p>
              </div>

              {/* 唯一浮起的当前节点卡片（#fffaf3 + 柔阴影 + 展开阅读/试一试） */}
              <div className="rd-leaf is-current rd-leaf-current">
                <span className="rd-eyebrow is-accent">
                  <i aria-hidden="true" />
                  <span>{canvasAct.nodes.current.eyebrow}</span>
                </span>
                <h4 className="rd-leaf-title">{canvasAct.nodes.current.title}</h4>
                <p className="rd-leaf-body">{canvasAct.nodes.current.excerpt}</p>
                <div className="rd-leaf-foot" aria-hidden="true">
                  <span>
                    <BookOpen size={12} strokeWidth={1.7} />
                    <span>展开阅读</span>
                  </span>
                  <span className="is-accent">
                    <span>试一试</span>
                    <ArrowRight size={12} strokeWidth={1.8} />
                  </span>
                </div>
              </div>

              <div className="rd-leaf rd-leaf-next">
                <span className="rd-eyebrow">{canvasAct.nodes.next.eyebrow}</span>
                <h4 className="rd-leaf-title">{canvasAct.nodes.next.title}</h4>
                <p className="rd-leaf-body">{canvasAct.nodes.next.excerpt}</p>
              </div>
            </div>
          </div>

          <CornerBar />
          <FloatingDock
            placeholder="问问助理，接下来可以读什么？"
            variant="canvas"
          />
          <div className="rd-zoom" aria-hidden="true">
            <span>
              <Rows3 size={12} strokeWidth={1.7} />
            </span>
            <span>
              <Minus size={12} strokeWidth={1.7} />
            </span>
            <span className="rd-zoom-pct">100%</span>
            <span>
              <Plus size={12} strokeWidth={1.7} />
            </span>
            <span>
              <Maximize size={12} strokeWidth={1.7} />
            </span>
            <span>
              <RotateCcw size={12} strokeWidth={1.7} />
            </span>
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
