'use client';

import { useSyncExternalStore } from 'react';
import { initialChoice, restoreChoice, type Choice } from './plan';

// 两页共用当前标签页的选项。只记录人数与固定选项，不记录客户手写内容和联系方式。
const key = 'molis:work-choice';
let current: Choice | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot() {
  if (!current) {
    try {
      current = restoreChoice(sessionStorage.getItem(key));
    } catch {
      current = initialChoice;
    }
  }
  return current;
}

export function storeChoice(choice: Choice) {
  try {
    sessionStorage.setItem(key, JSON.stringify(choice));
    return true;
  } catch {
    return false;
  }
}

export function updateChoice(change: Partial<Choice>) {
  current = { ...snapshot(), ...change };
  storeChoice(current);
  for (const notify of listeners) notify();
}

export function useChoice() {
  return useSyncExternalStore(subscribe, snapshot, () => initialChoice);
}
