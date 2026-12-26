'use client';

import { useSyncExternalStore } from 'react';
import type { LaneId } from '../../../content/site/work-harness-run';
import { allBad, type Forks } from './judge';

// 图 1、图 2、图 5 共用的页面内状态：四个岔口怎么拨、第 12 步的记录是否缺失。只在这一页的内存里，不落存储。
export type Run = { forks: Forks; torn: boolean };

const initial: Run = { forks: allBad, torn: true };
let current = initial;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(next: Run) {
  current = next;
  for (const notify of listeners) notify();
}

export function setFork(lane: LaneId, value: 0 | 1) {
  if (current.forks[lane] === value) return;
  emit({ ...current, forks: { ...current.forks, [lane]: value } });
}

export function setTorn(torn: boolean) {
  if (current.torn !== torn) emit({ ...current, torn });
}

export function useRun() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => initial,
  );
}
