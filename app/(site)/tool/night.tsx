'use client';
import { useEffect, useRef, useState } from 'react';
import type { Easel } from './easel';
import { Painting } from './painting';
import { useStore } from './store';

/** 结尾那张：没有界面。桌上还是那盏灯，上一幕开着，走到眼前光就铺开；关着，就暗着 */
export function Night({ alt }: { alt: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const { calc } = useStore();
  const [near, setNear] = useState(false);
  const [easel, setEasel] = useState<Easel | null>(null);
  useEffect(() => {
    if (!holder.current) return;
    const seen = new IntersectionObserver(
      ([entry]) => setNear(entry?.isIntersecting ?? false),
      { threshold: 0.35 },
    );
    seen.observe(holder.current);
    return () => seen.disconnect();
  }, []);
  useEffect(() => easel?.lamp(calc && near), [easel, calc, near]);
  return (
    <div ref={holder} className="tl-world">
      <Painting
        name="dusk"
        loose="dusk-off.webp"
        alt={alt}
        onReady={setEasel}
      />
    </div>
  );
}
