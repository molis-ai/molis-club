'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { live, type Live } from './motion';

/** 静态画面由服务端给全，脚本接手后才动得起来。 */
export function Act({
  className,
  setup,
  children,
}: {
  className: string;
  setup: (act: Live, root: HTMLElement) => void;
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    const act = live(root.current);
    setup(act, root.current);
    return () => act.dispose();
  }, [setup]);
  return (
    <section className={className} ref={root}>
      {children}
    </section>
  );
}
