'use client';
import { useEffect, useState, type RefObject } from 'react';

export { useReducedMotion, useVisible } from '../../motion';
export {
  clamp,
  lerp,
  seg,
  easeOutCubic,
  easeInOutCubic,
} from '../../../../content/site/work-story/home-work';

/** 进度每帧向滚动位置追近的比例，与全站一致（app/_site/motion.ts） */
const FOLLOW = 0.18;

/**
 * 一段很高的区块里放一个粘性舞台时，读这段的滚动进度：贴住时 0，离开时 1。
 * 只读滚动位置，不拦截、不改写原生滚动。进度带一点跟随缓动，滚轮一格一格跳时画面仍然连续；
 * 减少动态时直接等于滚动位置。onFrame 在进度变化的每一帧调用，引用要稳定（用 useCallback）。
 * offset 是舞台贴住时离视口顶边的距离（比如顶栏高度）。
 */
export function useScrollProgress(
  track: RefObject<HTMLElement | null>,
  onFrame: (progress: number) => void,
  offset = 0,
) {
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let current = -1;
    let target = 0;
    let frame = 0;
    let last = 0;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const span = rect.height - (window.innerHeight - offset);
      target = span > 0 ? Math.min(1, Math.max(0, (offset - rect.top) / span)) : 1;
    };
    const step = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      const k = still.matches ? 1 : 1 - Math.pow(1 - FOLLOW, dt / 16.7);
      const next =
        current < 0 || Math.abs(target - current) < 0.0004
          ? target
          : current + (target - current) * k;
      if (next !== current) {
        current = next;
        onFrame(current);
      }
      if (current !== target) frame = requestAnimationFrame(step);
      else last = 0;
    };
    const request = () => {
      measure();
      if (!frame) frame = requestAnimationFrame(step);
    };
    request();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [track, onFrame, offset]);
}

/** 进过一次视口就一直为真；用来触发「到了才播」的演示 */
export function useSeen<T extends Element>(ref: RefObject<T | null>, threshold = 0.35) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

/** 手机版式（≤860px）。服务端与水合时为 false，样式层另有同一断点的媒体查询兜底 */
export function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const media = matchMedia('(max-width: 860px)');
    const sync = () => setPhone(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return phone;
}
