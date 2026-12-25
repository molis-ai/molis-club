'use client';

import { type RefObject, useEffect, useEffectEvent, useRef } from 'react';
import { CornerDownLeft } from 'lucide-react';
import { still } from '../../_site/matrix/spring';

// 一页上有好几颗回车键。键盘上的回车归眼前露得最多的那一屏。
type Stage = { el: HTMLElement; press(): void };
const stages = new Set<Stage>();

function sink(el: HTMLElement, down: boolean) {
  const key = el.querySelector<HTMLElement>('.cl-key');
  if (key) key.dataset.down = String(down);
}

function listen(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.metaKey || event.ctrlKey || event.altKey)
    return;
  if (event.type === 'keyup') {
    for (const { el } of stages) sink(el, false);
    return;
  }
  // 焦点在链接、按钮上时，回车是它们自己的。
  const focus = document.activeElement;
  if (event.repeat || (focus && focus !== document.body)) return;
  let target: Stage | undefined;
  let most = 0.35;
  for (const stage of stages) {
    const box = stage.el.getBoundingClientRect();
    const shown =
      (Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) /
      Math.min(box.height, innerHeight);
    if (shown > most) [target, most] = [stage, shown];
  }
  if (!target) return;
  event.preventDefault();
  sink(target.el, true);
  target.press();
}

/**
 * 把一屏接到回车上。auto 是没人碰的时候隔多久替访客按一次，null 就不按；
 * 访客动过这一屏以后就不再自动。turn 变一次，重新数一次。
 */
export function useEnter(
  root: RefObject<HTMLElement | null>,
  act: () => void,
  auto: number | null = null,
  turn = 0,
) {
  const touched = useRef(false);
  const run = useEffectEvent(act);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const touch = () => {
      touched.current = true;
    };
    const stage: Stage = {
      el,
      press() {
        touch();
        run();
      },
    };
    if (!stages.size) {
      addEventListener('keydown', listen);
      addEventListener('keyup', listen);
    }
    stages.add(stage);
    el.addEventListener('pointerdown', touch);
    el.addEventListener('keydown', touch);
    return () => {
      stages.delete(stage);
      el.removeEventListener('pointerdown', touch);
      el.removeEventListener('keydown', touch);
      if (stages.size) return;
      removeEventListener('keydown', listen);
      removeEventListener('keyup', listen);
    };
  }, [root]);

  useEffect(() => {
    const el = root.current;
    if (!el || auto === null || still()) return;
    let timer = 0;
    const watch = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry.isIntersecting || touched.current) return;
        timer = window.setTimeout(() => {
          if (touched.current) return;
          sink(el, true);
          window.setTimeout(() => sink(el, false), 150);
          run();
        }, auto);
      },
      // 画面正中那条线落在这一屏里，就算轮到它了
      { rootMargin: '-49% 0px -49% 0px' },
    );
    watch.observe(el);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [root, auto, turn]);
}

export function Key({ label, onPress }: {
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      className="cl-key"
      aria-label={'回车，' + label}
      onClick={onPress}
    >
      <span>
        <CornerDownLeft aria-hidden="true" />
        <small aria-hidden="true">return</small>
      </span>
    </button>
  );
}
