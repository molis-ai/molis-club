import { useLayoutEffect, type RefObject } from 'react';

/** 一块底在各项之间滑动：把当前项的位置写进容器的变量，由样式去动。
 *  第一次出现、换了尺寸时直接到位，不从别处滑过来。 */
export function useGlide(
  ref: RefObject<HTMLElement | null>,
  selector: string,
  current: unknown,
) {
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const place = () => {
      const item = box.querySelector<HTMLElement>(selector);
      if (!item?.offsetWidth) {
        delete box.dataset.glide;
        return;
      }
      box.style.setProperty('--gx', item.offsetLeft + 'px');
      box.style.setProperty('--gy', item.offsetTop + 'px');
      box.style.setProperty('--gw', item.offsetWidth + 'px');
      box.style.setProperty('--gh', item.offsetHeight + 'px');
      box.dataset.glide ||= 'set';
    };
    place();
    const frame = requestAnimationFrame(() => {
      if (box.dataset.glide) box.dataset.glide = 'on';
    });
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref, selector, current]);
}
