'use client';

import { useState, type ComponentType } from 'react';
import { wishes } from '../../../content/site/work-season';
import { Glyph } from '../../_site/brand-icons';
import { CashflowBench } from '../../_site/work/cases/cashflow';
import { PopupBench } from '../../_site/work/cases/popup';
import { QuarterlyBench } from '../../_site/work/cases/quarterly';
import { ShopBench } from '../../_site/work/cases/shop';
import { FitStage } from '../../_site/work/story/kit';
import { Act, Foot, Frame, Painting } from './frame';

type WishId = (typeof wishes)[number]['id'];
const BENCH: Record<WishId, ComponentType> = {
  quarterly: QuarterlyBench,
  popup: PopupBench,
  shop: ShopBench,
  cashflow: CashflowBench,
};

/** 说一句，长出一张工作台。四张形态完全不同，外壳是同一个；每张都带着做出来的成品 */
export function GrownAct() {
  const [id, setId] = useState<WishId>('quarterly');
  const wish = wishes.find((item) => item.id === id)!;
  const Bench = BENCH[id];
  return (
    <Act id="wo-grown" name="grown" stage="插件创作 · 预览">
      <Frame className="wo-grown">
        <Painting name="town-morning" />
        <p className="wo-say" key={'say-' + id}>
          <Glyph name="wand" size={14} />
          {wish.say}
        </p>
        <div className="wo-bench" key={id}>
          <FitStage>
            <Bench />
          </FitStage>
        </div>
      </Frame>
      <Foot items={wishes} active={id} onPick={setId} line="同一个安装包，半年后是四张不同的桌子。" />
    </Act>
  );
}
