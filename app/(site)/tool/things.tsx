'use client';
import { toolHero } from '../../../content/site/tool';
import { LOOK } from './lens';

// 键盘和读屏用的入口：Tab 走到哪样东西，那样东西就画完、被框住；回车进动作条，Esc 回来。平时看不见。
function look(button: HTMLElement, id: number, enter: boolean) {
  const canvas = button.closest('.tl-stage')?.querySelector('canvas');
  if (canvas)
    button.dispatchEvent(
      new CustomEvent(LOOK, { bubbles: true, detail: { canvas, id, enter } }),
    );
}

export function Things({ ids }: { ids: number[] }) {
  return (
    <fieldset className="sr-only" aria-label={toolHero.touch}>
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          onFocus={(event) => look(event.currentTarget, id, false)}
          onClick={(event) => look(event.currentTarget, id, true)}
        >
          {toolHero.things[id]}
        </button>
      ))}
    </fieldset>
  );
}
