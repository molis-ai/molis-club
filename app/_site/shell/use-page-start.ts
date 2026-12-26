import { useEffect, useLayoutEffect, useRef } from 'react';

// Vinext 换页时可能沿用原滚动位置，长页跳到 /work 就会直接落到后面的场景。
// 只处理新路径。浏览器前进、后退以及带锚点的链接保留各自的位置。
export function usePageStart(path: string) {
  const destination = useRef<string | null>(null);
  useEffect(() => {
    const follow = (event: MouseEvent) => {
      if (
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const a = (event.target as Element)?.closest<HTMLAnchorElement>(
        'a[href]',
      );
      destination.current =
        a &&
        a.origin === location.origin &&
        a.pathname !== location.pathname &&
        !a.hash &&
        !a.target &&
        !a.hasAttribute('download')
          ? a.pathname
          : null;
    };
    const clear = () => {
      destination.current = null;
    };
    document.addEventListener('click', follow, true);
    window.addEventListener('popstate', clear);
    return () => {
      document.removeEventListener('click', follow, true);
      window.removeEventListener('popstate', clear);
    };
  }, []);
  useLayoutEffect(() => {
    if (destination.current === path) {
      destination.current = null;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [path]);
}
