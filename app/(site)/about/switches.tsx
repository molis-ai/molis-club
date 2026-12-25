'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { makers } from '../../../content/site/about';
import { useReducedMotion, useVisible } from '../../_site/motion';
import type { Vars } from '../../_site/ui';
import {
  drafts,
  landing,
  position,
  settle,
  toastAt,
  trace,
  WINDOW,
  type Draft,
} from './feel';
import { useMakersStage } from './makers-pin';

// 三只能拨的开关：第 1 稿、第 4 稿、定稿。手感的数都在 feel.ts。
// 第 1 稿没有行程，啪一下连提示一起跳出来；第 4 稿匀速冲过头再弹回来，提示抢在前面；
// 定稿按下去旋钮先鼓一点，能拖着走，底色跟着旋钮铺开，落定以后提示才浮上来。
// 每只下面一条小曲线，是这一下旋钮走过的路，杏色点是提示出来的时刻：拨一次，重新描一遍。
// 滚到这里时三只一起自己拨一次，之后交给手。减少动态：不走动画，直接切换。

const CHART = { w: 132, h: 40 };

function Switch({ draft, show }: { draft: Draft; show: boolean }) {
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  const pad = useRef<HTMLButtonElement>(null);
  const play = useRef({
    frame: 0,
    /** 旋钮现在在哪（0 关，1 开） */
    at: 0,
    /** 手指按着：起点、按下时旋钮的位置、有没有拖动 */
    hold: null as null | { x: number; from: number; moved: boolean },
    skip: false,
  });
  const chart = trace(draft, CHART.w, CHART.h);

  const paint = (at: number, toast: number, clock: number, squash = 0) => {
    const node = pad.current;
    if (!node) return;
    play.current.at = at;
    node.style.setProperty('--at', at.toFixed(4));
    node.style.setProperty('--toast', toast.toFixed(3));
    node.style.setProperty('--clock', clock.toFixed(4));
    node.style.setProperty('--squash', squash.toFixed(3));
  };

  /** 从现在的位置拨到 next；一帧帧按 feel.ts 的位置走 */
  const flick = (next: boolean) => {
    const state = play.current;
    cancelAnimationFrame(state.frame);
    setOn(next);
    const from = state.at;
    const to = next ? 1 : 0;
    if (reduced) {
      paint(to, next ? 1 : 0, 1);
      return;
    }
    const began = performance.now();
    let previous = from;
    const tick = (now: number) => {
      const ms = now - began;
      const at = from + (to - from) * position(draft, ms);
      const speed = Math.abs(at - previous);
      previous = at;
      // 定稿的提示花 260 毫秒浮上来；另外两稿说来就来
      const since = ms - toastAt(draft);
      const soft = draft.ease === 'settle';
      const toast = next
        ? soft
          ? settle(since / 260)
          : since >= 0
            ? 1
            : 0
        : 0;
      const clock = chart.start + (1 - chart.start) * Math.min(1, ms / WINDOW);
      paint(at, toast, clock, soft ? Math.min(0.22, speed * 2.4) : 0);
      if (ms < Math.max(WINDOW, landing(draft) + 420))
        state.frame = requestAnimationFrame(tick);
      else paint(to, next ? 1 : 0, 1);
    };
    // 没有行程的那一稿，当场就到
    if (!draft.travel) paint(to, next ? 1 : 0, chart.start);
    state.frame = requestAnimationFrame(tick);
  };
  const latest = useRef(flick);
  useEffect(() => {
    latest.current = flick;
  });

  // 第一次看到时自己拨一次
  useEffect(() => {
    if (!show || reduced) return;
    const timer = window.setTimeout(() => latest.current(true), 1500);
    return () => window.clearTimeout(timer);
  }, [show, reduced]);
  useEffect(() => {
    const state = play.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);

  /** 旋钮能走多远（像素），从样式里量 */
  const room = () => {
    const track = pad.current?.querySelector<HTMLElement>('.sw-track');
    const knob = pad.current?.querySelector<HTMLElement>('.sw-knob');
    if (!track || !knob) return 50;
    return track.clientWidth - knob.offsetWidth - 2 * knob.offsetLeft;
  };
  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (!draft.follows || reduced || event.button) return;
    play.current.hold = {
      x: event.clientX,
      from: play.current.at,
      moved: false,
    };
    pad.current?.style.setProperty('--squash', '0.14');
  };
  const drag = (event: PointerEvent<HTMLButtonElement>) => {
    const { hold } = play.current;
    if (!hold) return;
    const dx = event.clientX - hold.x;
    if (!hold.moved && Math.abs(dx) < 4) return;
    if (!hold.moved) {
      hold.moved = true;
      cancelAnimationFrame(play.current.frame);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    // 拖过头有一点阻力
    const raw = hold.from + dx / room();
    const at = raw < 0 ? raw * 0.16 : raw > 1 ? 1 + (raw - 1) * 0.16 : raw;
    paint(at, on ? 1 - settle((1 - at) * 2) : 0, 1, 0.14);
  };
  const up = () => {
    const { hold } = play.current;
    if (!hold) return;
    play.current.hold = null;
    if (!hold.moved) {
      pad.current?.style.setProperty('--squash', '0');
      return;
    }
    // 拖过之后跟着来的那次点击不算
    play.current.skip = true;
    window.setTimeout(() => {
      play.current.skip = false;
    }, 0);
    flick(play.current.at > 0.5);
  };

  return (
    <li className="sw" data-ease={draft.ease}>
      <button
        ref={pad}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={draft.name}
        className="sw-pad"
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => {
          if (!play.current.skip) flick(!on);
        }}
        style={{ '--start': chart.start } as Vars}
      >
        <span className="sw-name">{draft.name}</span>
        <span className="sw-track">
          <i className="sw-fill" />
          <i className="sw-knob" />
        </span>
        <span className="sw-toast">{makers.switches.toast}</span>
        <svg
          className="sw-chart"
          viewBox={`0 0 ${CHART.w} ${CHART.h}`}
          aria-hidden="true"
        >
          <path className="sw-path" d={chart.d} />
          <path className="sw-path sw-run" d={chart.d} />
          <circle className="sw-dot" cx={chart.dot.x} cy={chart.dot.y} r="3" />
        </svg>
      </button>
      <p className="sw-note">{draft.note}</p>
    </li>
  );
}

export function Switches() {
  const box = useRef<HTMLUListElement>(null);
  const visible = useVisible(box, 0.6);
  const { pinned, stage } = useMakersStage();
  const [seen, setSeen] = useState(false);
  if (!seen && visible && (!pinned || stage === 2)) setSeen(true);
  return (
    <ul className="sw-row" ref={box} aria-label={makers.switches.label}>
      {drafts.map((draft) => (
        <Switch key={draft.name} draft={draft} show={seen} />
      ))}
    </ul>
  );
}
