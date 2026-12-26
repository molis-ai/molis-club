'use client';
import { useEffect, useRef, useState } from 'react';
import './section-index.css';

/** 章节索引：读到哪一节，那一节就亮。脚本没来时它就是一组普通的锚点 */
export function SectionIndex({
  items,
}: {
  items: { id: string; label: string }[];
}) {
  const [now, setNow] = useState(0);
  const until = useRef(0);
  const ids = items.map(({ id }) => id).join(' ');
  useEffect(() => {
    const heads = ids.split(' ').map((id) => document.getElementById(id));
    let frame = 0;
    const read = () => {
      frame = 0;
      // 刚点过的那一项先算数，等页面滚到位
      if (performance.now() < until.current) return;
      // 点锚点时标题停在顶栏下 80px；线放低一点，短的一节也轮得到
      const line = 180;
      const end =
        window.scrollY > 8 &&
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 4;
      let at = 0;
      heads.forEach((head, index) => {
        // 还没排进版面的（正在流式换入、还没载完）不算
        if (
          head?.getClientRects().length &&
          head.getBoundingClientRect().top <= line
        )
          at = index;
      });
      setNow(end ? heads.length - 1 : at);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    request();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    // 内容载入后版面变高，也重看一次
    const layout = new ResizeObserver(request);
    layout.observe(document.body);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      layout.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [ids]);
  return (
    <ol
      className="m-index"
      style={{ '--at': now } as React.CSSProperties}
    >
      {items.map(({ id, label }, index) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={now === index ? 'true' : undefined}
            onClick={() => {
              until.current = performance.now() + 900;
              setNow(index);
            }}
          >
            {label}
          </a>
        </li>
      ))}
    </ol>
  );
}
