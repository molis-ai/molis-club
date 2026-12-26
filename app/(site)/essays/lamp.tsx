'use client';
import { useEffect, useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { essayUi } from '../../../content/site/essays';

// 正文页的灯绳和打印。灯绳从顶栏下面垂下来，拉一下，「日光」换成「灯下」：
// 纸变成暖黑，一团灯光落在正在读的那一段上，前后的段落退成暗一档的字色（仍有 7:1 左右的对比）；往下读，灯光换到下一段。
// 开着灯这件事记在本机（localStorage），下一篇还是灯下。没有 JS：没有灯绳，就是日光。

const KEY = 'molis-essay-light';
const remembered = () => {
  try {
    return localStorage.getItem(KEY) === 'lamp';
  } catch {
    return false;
  }
};

export function Lamp({ page, body }: { page: string; body: string }) {
  const [lamp, setLamp] = useState(false);
  const glow = useRef<HTMLDivElement>(null);
  const cord = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!remembered()) return;
    const frame = requestAnimationFrame(() => setLamp(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const article = document.getElementById(page);
    const text = document.getElementById(body);
    const light = glow.current;
    if (!article || !text || !light || !lamp) return;
    article.dataset.light = 'lamp';
    // 顶栏的字跟着换成浅色（chrome.tsx 读 data-tone）
    article.dataset.tone = 'film';
    window.dispatchEvent(new Event('m-tone-refresh'));

    const parts = Array.from(text.children) as HTMLElement[];
    let current: HTMLElement | null = null;
    let frame = 0;
    const read = () => {
      frame = 0;
      // 正在读的一段：最靠近视口上方四成处的那一段
      const line = window.innerHeight * 0.42;
      let best: HTMLElement | null = null;
      let least = Infinity;
      for (const part of parts) {
        const { top, bottom } = part.getBoundingClientRect();
        const away =
          top > line ? top - line : bottom < line ? line - bottom : 0;
        if (away < least) {
          least = away;
          best = part;
        }
      }
      if (!best || best === current) return;
      current?.removeAttribute('data-lit');
      current = best;
      best.dataset.lit = '';
      light.style.setProperty(
        '--y',
        `${best.offsetTop + best.offsetHeight / 2}px`,
      );
      light.style.setProperty('--h', `${best.offsetHeight}px`);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    text.appendChild(light);
    read();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      current?.removeAttribute('data-lit');
      delete article.dataset.light;
      delete article.dataset.tone;
      window.dispatchEvent(new Event('m-tone-refresh'));
    };
  }, [lamp, page, body]);

  const pull = () => {
    const next = !lamp;
    setLamp(next);
    try {
      localStorage.setItem(KEY, next ? 'lamp' : 'day');
    } catch {
      // 存不了就只在这一页有效
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      cord.current?.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(20px)', offset: 0.24 },
          { transform: 'translateY(-7px)', offset: 0.5 },
          { transform: 'translateY(3px)', offset: 0.74 },
          { transform: 'translateY(0)' },
        ],
        { duration: 620, easing: 'cubic-bezier(.3,.6,.3,1)' },
      );
  };

  return (
    <div className="es-tools m-noprint">
      <button
        ref={cord}
        type="button"
        className="es-cord"
        aria-pressed={lamp}
        aria-label={essayUi.lamp}
        onClick={pull}
      >
        <span className="es-cord-line" aria-hidden="true" />
        <span className="es-cord-word" aria-hidden="true">
          {lamp ? essayUi.day : essayUi.lamp}
        </span>
      </button>
      <button
        type="button"
        className="es-print"
        aria-label={essayUi.print}
        onClick={() => window.print()}
      >
        <Printer size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <div className="es-glow" ref={glow} aria-hidden="true" />
    </div>
  );
}
