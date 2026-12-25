'use client';

import { useState, type ComponentType } from 'react';
import { workCases } from '../../../../content/site/work';
import { cashflowMeta } from '../../../../content/site/work-cases/cashflow';
import { popupMeta } from '../../../../content/site/work-cases/popup';
import { quarterlyMeta } from '../../../../content/site/work-cases/quarterly';
import { shopMeta } from '../../../../content/site/work-cases/shop';
import type { CaseMeta } from '../../../../content/site/work-cases/types';
import { Note } from '../../ui';
import { Glyph, type GlyphName } from '../story/kit';
import { CashflowAct } from './cashflow';
import { CaseEmbed } from './embed';
import { PopupAct } from './popup';
import { QuarterlyAct } from './quarterly';
import { ShopAct } from './shop';
import './cases.css';

// 「长出来的样子」：同一套外壳里四张形态完全不同的工作台，一次走进一张。
// 开屏轮换的是它们的门面；这里每张都能逐拍操作，最后一拍是成品。
// 没点开过的案例先不挂载；点开过的留在页面上，切走不丢状态。没有脚本时显示第一张，四张的名字都在。

const CASES: readonly { meta: CaseMeta; Act: ComponentType }[] = [
  { meta: quarterlyMeta, Act: QuarterlyAct },
  { meta: popupMeta, Act: PopupAct },
  { meta: shopMeta, Act: ShopAct },
  { meta: cashflowMeta, Act: CashflowAct },
];

export function CasesChapter() {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState<readonly number[]>([0]);
  const pick = (next: number) => {
    setAt(next);
    setSeen((old) => (old.includes(next) ? old : [...old, next]));
  };
  return (
    <section className="m-ws-chapter wcx" id="wk-cases" data-chapter="cases" aria-labelledby="wk-cases-title">
      <div className="m-ws-wrap">
        <header className="m-ws-head">
          <p className="m-ws-kicker">{workCases.name}</p>
          <h3 className="m-ws-line" id="wk-cases-title">
            {workCases.line}
          </h3>
        </header>
        <ol className="wcx-pick">
          {CASES.map(({ meta }, i) => {
            const [name, form] = meta.scene.split(' · ');
            return (
              <li key={meta.id}>
                <button type="button" aria-pressed={i === at} onClick={() => pick(i)}>
                  <Glyph name={meta.tab.icon as GlyphName} size={17} />
                  <b>
                    {name}
                    {meta.stage && <Note>{meta.stage}</Note>}
                  </b>
                  <span>{form}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <CaseEmbed value={true}>
        {CASES.map(({ meta, Act }, i) =>
          seen.includes(i) ? (
            <div key={meta.id} hidden={i !== at}>
              <Act />
            </div>
          ) : null,
        )}
      </CaseEmbed>
    </section>
  );
}
