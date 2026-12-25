import { useLayoutEffect, useState } from 'react';
import { ABOUT, CONTACT } from '../routes';

type Tone = 'film' | 'light' | 'paper';
/** 首屏是满幅照片的页：服务端渲染时就按压在照片上画（没有 JS 时也是这个样子） */
const topTone: Record<string, Tone> = {
  '/': 'film',
  '/login': 'film',
  // 「关于」第二版首屏是压暗的白展厅，白字（负责人 2026-10-19）
  [ABOUT]: 'film',
  // 联系页左上是照片、右边是有光的墙，顶栏透明、墨字
  [CONTACT]: 'light',
};

/** 顶栏下面压着的是画面还是纸：读顶栏中线下方最近的 [data-tone] */
export function useTone(path: string) {
  const [tone, setTone] = useState<Tone>(topTone[path] ?? 'paper');
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    let frame = 0;
    let trail = 0;
    let lastHitAt = 0;
    const read = (force = false) => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      const now = performance.now();
      if (!force && now - lastHitAt < 96) {
        if (!trail) {
          trail = window.setTimeout(() => {
            trail = 0;
            read(true);
          }, 110);
        }
        return;
      }
      lastHitAt = now;
      const under = document
        .elementsFromPoint(window.innerWidth / 2, 40)
        .map((node) => node.closest('[data-tone]'))
        .find(Boolean);
      const next = under?.getAttribute('data-tone');
      setTone(next === 'film' || next === 'light' ? next : 'paper');
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(() => read(false));
    };
    const refreshNow = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      read(true);
    };
    read(true);
    // 刷新后浏览器会恢复滚动位置，稍后再读一次
    const again = window.setTimeout(refreshNow, 150);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', refreshNow);
    window.addEventListener('m-tone-refresh', refreshNow);
    return () => {
      window.clearTimeout(again);
      if (trail) window.clearTimeout(trail);
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', refreshNow);
      window.removeEventListener('m-tone-refresh', refreshNow);
    };
  }, [path]);
  return { tone, scrolled };
}
