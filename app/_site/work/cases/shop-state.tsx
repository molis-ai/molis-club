'use client';

import { useReducer } from 'react';
import {
  advance,
  decideRestock,
  resolve,
  shopStart,
  type Actor,
  type ShopState,
  type StockId,
} from '../../../../content/site/work-cases/shop';

// 今天这张桌子的状态：订单、库存、收款和待确认都在一处，经营台和预订看板看的是同一份。

export type ShopAction =
  | { type: 'advance'; key: string; actor: Actor }
  | { type: 'restock'; id: StockId; agreed: boolean; packs: number }
  | { type: 'resolve'; id: string; how: 'group' | 'owe' | 'record' };
export type ShopDispatch = (action: ShopAction) => void;

/** 连带亮起来的那一样：一张单、一位客人、一种原料或一笔收款 */
export type Focus = { kind: 'order' | 'customer' | 'stock' | 'receipt'; id: string } | null;

function reduce(state: ShopState, action: ShopAction): ShopState {
  switch (action.type) {
    case 'advance':
      return advance(state, action.key, action.actor);
    case 'restock':
      return decideRestock(state, action.id, action.agreed, action.packs);
    case 'resolve':
      return resolve(state, action.id, action.how);
  }
}

export function useShop() {
  return useReducer(reduce, shopStart);
}
