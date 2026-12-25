import { useEffect, useState } from 'react';
import type { Guide } from '../../../content/site/handbooks';
import type { Lesson } from '../../../content/site/handbooks/types';
import { rememberDone, rememberPlace } from './memory';

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** 跟着滚动走：返回正在读第几步（还在课头时是 -1），把步骤轨的进度直接写到各步上。
 *  阅读线从正文开头时的屏幕上沿，慢慢移到读完时的下沿，短的步骤也都会轮到。 */
export function useReading(
  guide: Guide,
  lesson: Lesson | null,
  address: string | null,
) {
  const [place, setPlace] = useState({ lesson: '', step: -1 });
  useEffect(() => {
    if (!lesson) return;
    const article = document.getElementById(lesson.id)!;
    const steps = lesson.sections.map(({ key }) =>
      document.getElementById(lesson.id + '-' + key)!,
    );
    const bar = document.querySelector('.hb-bar')!;
    const meter = document.querySelector<HTMLElement>('.hb');
    // 刚跳到某一步时就算它，等读者自己滚动了再按阅读线算。
    const landed = steps.findIndex(({ id }) => id === address);
    const from = window.scrollY;
    let free = landed < 0;
    let frame = 0;
    let told = -2;

    const update = () => {
      frame = 0;
      free ||= Math.abs(window.scrollY - from) > 24;
      const top = bar.getBoundingClientRect().bottom;
      const room = window.innerHeight - top;
      const body = article.getBoundingClientRect();
      const read = clamp(
        (top + 40 - body.top) / Math.max(1, body.height - room),
      );
      const line = top + 72 + (room - 72) * read;
      const rects = steps.map((step) => step.getBoundingClientRect());
      const passed = free
        ? rects.findLastIndex((rect) => rect.top <= line)
        : landed;
      const now = Math.max(0, passed);
      steps.forEach((step, i) => {
        step.dataset.state = i < now ? 'done' : i === now ? 'now' : 'next';
      });
      const { top: start, height } = rects[now];
      steps[now].style.setProperty(
        '--fill',
        String(clamp((line - start - 32) / Math.max(1, height - 32))),
      );
      meter?.style.setProperty('--read', String(read));
      if (passed === told) return;
      told = passed;
      setPlace({ lesson: lesson.id, step: passed });
      // 只是点开手册第一课还不算读过，别盖掉上次读到的地方。
      if (passed >= 0) rememberPlace(guide.id, steps[now].id);
      else if (lesson !== guide.lessons[0]) rememberPlace(guide.id, lesson.id);
      if (now === steps.length - 1 && passed >= 0) rememberDone(lesson.id);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [guide, lesson, address]);
  return lesson && place.lesson === lesson.id ? place.step : -1;
}
