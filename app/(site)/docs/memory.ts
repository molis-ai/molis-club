import { useMemo, useSyncExternalStore } from 'react';
import type { Guide } from '../../../content/site/handbooks';

// 读到哪里、读过哪些课、最近搜过什么，只写在这台电脑的浏览器里，不上传。
type Memory = {
  at: Partial<Record<Guide['id'], string>>;
  done: string[];
  terms: string[];
};
const KEY = 'molis-docs';
const blank: Memory = { at: {}, done: [], terms: [] };
const listeners = new Set<() => void>();

function saved(): string {
  try {
    return window.localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}
function parse(text: string): Memory {
  try {
    return { ...blank, ...(JSON.parse(text) as Partial<Memory>) };
  } catch {
    return blank;
  }
}
function save(change: (memory: Memory) => Memory) {
  const before = saved();
  const after = JSON.stringify(change(parse(before)));
  if (after === before) return;
  try {
    window.localStorage.setItem(KEY, after);
  } catch {
    // 浏览器不让写就不记，阅读不受影响。
  }
  for (const notify of listeners) notify();
}
function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener('storage', notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', notify);
  };
}

export function useMemory() {
  const text = useSyncExternalStore(subscribe, saved, () => '');
  return useMemo(() => parse(text), [text]);
}

export const rememberPlace = (guide: Guide['id'], id: string) =>
  save((memory) => ({ ...memory, at: { ...memory.at, [guide]: id } }));

export const rememberDone = (lesson: string) =>
  save((memory) =>
    memory.done.includes(lesson)
      ? memory
      : { ...memory, done: [...memory.done, lesson] },
  );

export const rememberTerm = (term: string) =>
  save((memory) => ({
    ...memory,
    terms: [term, ...memory.terms.filter((old) => old !== term)].slice(0, 5),
  }));
