import { useSyncExternalStore } from 'react';
import type { GlyphName } from './glyph';

// 几幕之间共用的一点记忆：做过什么、关注着什么、装了什么能力。
// 只在这一页的内存里，刷新就没了，不发出去。

export type Entry = {
  key: string;
  act: GlyphName;
  title: string;
  from: string;
  /** 裁下来的那张小图 */
  image?: string;
  /** 回到原来的地方，把那张卡片重新打开 */
  back: () => void;
};
export type State = {
  log: readonly Entry[];
  /** 网页关注：低于几个就说一声 */
  watch: { below: number; on: boolean; count: number };
  /** 「计算与换算」装上没有 */
  calc: boolean;
};

export const first: State = {
  log: [],
  watch: { below: 6, on: false, count: 12 },
  calc: false,
};
let state = first;
const listeners = new Set<() => void>();

export const read = () => state;
export function write(change: Partial<State>) {
  state = { ...state, ...change };
  for (const listener of listeners) listener();
}
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
/** 记下做过的一件事；同一处同一个动作只留最近一次 */
export const remember = (entry: Entry) =>
  write({
    log: [entry, ...state.log.filter((old) => old.key !== entry.key)].slice(
      0,
      6,
    ),
  });

export const useStore = () =>
  useSyncExternalStore(subscribe, read, () => first);
