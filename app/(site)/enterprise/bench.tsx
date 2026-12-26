'use client';

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { enterprise } from '../../../content/site/enterprise';
import {
  benchWorld,
  people,
  type PersonId,
} from '../../../content/site/enterprise-studio';
import { Workbench, type WorkbenchTab } from '../../_site/work/story/shell';
import '../../_site/work/story/kit.css';
import { roomy, shape, unfold } from './flights';
import { Face } from './parts';
import type { Stage } from './room';
import { screenQuad, type ViewId } from './views';

// 画上的窗口就是某个人的那块屏。外壳和 /work 用同一份（app/_site/work/story/shell.tsx），画出来的控件都能用。
// 平时摆在旁边（side）；按「展开」走近，变成完整的工作台（full），两侧仍看得见屋子；「退后看」、Esc 或点画面退回去。
// 开屏那一屏平时不摆窗口（off），点谁的桌子，就从谁的屏上展开。

export type Size = 'off' | 'side' | 'full';

const smooth = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Bench({
  stage,
  view,
  desk,
  owner,
  label,
  tabs,
  active,
  onTab,
  size,
  rest = 'side',
  onSize,
  className = '',
  children,
}: {
  stage: Stage;
  view: ViewId;
  /** 从谁的哪块屏上展开 */
  desk: readonly [PersonId, number];
  /** 右上角的名字；新同事不在五个人里，自己给一个 */
  owner?: ReactNode;
  label: string;
  tabs: readonly WorkbenchTab[];
  active: string;
  onTab: (id: string) => void;
  size: Size;
  /** 退后以后回到哪一档 */
  rest?: 'off' | 'side';
  onSize: (size: Size) => void;
  className?: string;
  children: ReactNode;
}) {
  const node = useRef<HTMLDivElement>(null);
  const last = useRef({ size, desk: desk[0] });
  const before = useRef<DOMRect | null>(null);
  const { ref } = stage;
  const [person, index] = desk;

  // 换了一档或换了一个人：从原来的地方长过来
  useLayoutEffect(() => {
    const was = last.current;
    last.current = { size, desk: person };
    const box = node.current;
    const set = ref.current;
    if (!box || !set || size === 'off') return;
    if (was.size === 'off' && !roomy())
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!smooth()) return;
    if (was.size === size && was.desk === person) return;
    if (was.size === 'off' || was.desk !== person) {
      unfold(set, box, screenQuad(view, person, index, shape()));
      return;
    }
    const from = before.current;
    if (size === 'full' && from) {
      const to = box.getBoundingClientRect();
      const inset = [
        from.top - to.top,
        to.right - from.right,
        to.bottom - from.bottom,
        from.left - to.left,
      ]
        .map((n) => `${Math.max(0, n).toFixed(0)}px`)
        .join(' ');
      box.animate(
        [
          { clipPath: `inset(${inset} round 14px)` },
          { clipPath: 'inset(-70px -70px -70px -70px round 14px)' },
        ],
        { duration: 620, easing: 'cubic-bezier(.22,.7,.2,1)' },
      );
      return;
    }
    box.animate(
      [
        { opacity: 0, transform: 'scale(1.05)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 340, easing: 'cubic-bezier(.22,.7,.2,1)' },
    );
  }, [size, person, index, view, ref]);

  const back = async () => {
    const box = node.current;
    const set = ref.current;
    if (rest === 'off' && box && set && smooth())
      await unfold(
        set,
        box,
        screenQuad(view, person, index, shape()),
        true,
      ).finished.catch(() => {});
    onSize(rest);
  };
  const leave = useRef(back);
  useEffect(() => {
    leave.current = back;
  });
  useEffect(() => {
    if (size !== 'full') return;
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void leave.current();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [size]);

  const toggle = () => {
    stage.touch();
    before.current = node.current?.getBoundingClientRect() ?? null;
    if (size === 'full') void back();
    else onSize('full');
  };
  const near = size === 'full';
  const word = near ? enterprise.shrink : enterprise.expand;

  return (
    <>
      {near ? (
        <button
          type="button"
          className="en-away"
          aria-label={enterprise.shrink}
          tabIndex={-1}
          onClick={() => void back()}
        />
      ) : null}
      <div
        className={`en-bench m-ws ${rest === 'off' ? 'en-off' : ''} ${className}`}
        data-size={size}
        hidden={size === 'off'}
        ref={node}
        onPointerDown={stage.touch}
      >
        <Workbench
          tabs={tabs}
          active={active}
          onTab={onTab}
          label={label}
          world={benchWorld}
        >
          {children}
        </Workbench>
        <div className="en-owner">
          {owner ?? (
            <>
              <Face id={person} />
              {people[person].name}
            </>
          )}
          <button
            type="button"
            className="en-size"
            onClick={toggle}
            aria-expanded={near}
          >
            {near ? (
              <Minimize2 aria-hidden="true" />
            ) : (
              <Maximize2 aria-hidden="true" />
            )}
            {word}
          </button>
        </div>
      </div>
    </>
  );
}
