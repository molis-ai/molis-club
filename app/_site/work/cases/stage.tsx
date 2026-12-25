'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { cashflowMeta, cashflowWorld } from '../../../../content/site/work-cases/cashflow';
import { popupMeta, popupWorld } from '../../../../content/site/work-cases/popup';
import { quarterlyMeta, quarterlyWorld } from '../../../../content/site/work-cases/quarterly';
import { shopMeta, shopWorld } from '../../../../content/site/work-cases/shop';
import type { CaseMeta } from '../../../../content/site/work-cases/types';
import type { ShellWorld } from '../../../../content/site/work-story/shell';
import { useReducedMotion, useVisible } from '../../motion';
import { DemoNote, FitStage, Workbench, type GlyphName } from '../story/kit';
import { usePhone } from '../story/motion';
import { CashflowHero } from './cashflow';
import { PopupHero } from './popup';
import { QuarterlyHero } from './quarterly';
import { ShopHero } from './shop';
import './stage.css';

// 开屏主舞台：一个外壳，四个页签是四张形态不同的工作台。自己慢慢轮换，访客一碰就接管。
// 换页签时外壳按案例重新挂载（各案例有自己的项目、插件和资料），页签栏本身不变，看上去只是换了一页。

const CASES: readonly { meta: CaseMeta; world: ShellWorld; Panel: ComponentType }[] = [
  { meta: quarterlyMeta, world: quarterlyWorld, Panel: QuarterlyHero },
  { meta: popupMeta, world: popupWorld, Panel: PopupHero },
  { meta: shopMeta, world: shopWorld, Panel: ShopHero },
  { meta: cashflowMeta, world: cashflowWorld, Panel: CashflowHero },
];
const TABS = CASES.map(({ meta }) => ({
  id: meta.id,
  label: meta.tab.label,
  icon: meta.tab.icon as GlyphName,
}));
/** 每张工作台停留多久再换下一张；窗下那条线走满的时间在 stage.css 里是同一个数 */
const HOLD_MS = 7000;

export function CasesStage() {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  /** 访客碰过舞台之后不再自己换 */
  const [held, setHeld] = useState(false);
  const refocus = useRef(false);
  const reduced = useReducedMotion();
  const visible = useVisible(root, 0.25);
  // 手机上四张工作台高矮差得多，自己换会把下面的内容顶来顶去，所以只在宽屏上轮换
  const phone = usePhone();
  const turning = !held && !reduced && !phone && visible;

  useEffect(() => {
    if (!turning) return;
    const timer = setTimeout(() => setAt((old) => (old + 1) % CASES.length), HOLD_MS);
    return () => clearTimeout(timer);
  }, [turning, at]);

  // 访客在舞台里点一下或按一个键，就算接管
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const hold = () => setHeld(true);
    node.addEventListener('pointerdown', hold);
    node.addEventListener('keydown', hold);
    return () => {
      node.removeEventListener('pointerdown', hold);
      node.removeEventListener('keydown', hold);
    };
  }, []);

  // 外壳重新挂载后，把键盘焦点还给刚点的那个页签
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    root.current
      ?.querySelector<HTMLButtonElement>('[data-slot="tab-' + CASES[at].meta.id + '"] button')
      ?.focus({ preventScroll: true });
  }, [at]);

  const current = CASES[at];
  const pick = (id: string, fromShell = false) => {
    const next = CASES.findIndex(({ meta }) => meta.id === id);
    if (next < 0) return;
    refocus.current = fromShell;
    setHeld(true);
    setAt(next);
  };

  return (
    <div className="wk-set m-ws wch" ref={root}>
      <div className="wk-stage">
        <FitStage>
          <Workbench
            key={current.meta.id}
            world={current.world}
            tabs={TABS}
            active={current.meta.id}
            onTab={(id) => pick(id, true)}
            label={current.meta.windowLabel}
          >
            <div className="wch-panel">
              <current.Panel />
            </div>
          </Workbench>
        </FitStage>
        <div className="wch-foot">
          <ol className="wch-cases" data-turning={turning || undefined}>
            {CASES.map(({ meta }, i) => (
              <li key={meta.id}>
                <button type="button" aria-pressed={i === at} onClick={() => pick(meta.id)}>
                  <b>{meta.label}</b>
                  <span>{meta.scene}</span>
                </button>
              </li>
            ))}
          </ol>
          <DemoNote />
        </div>
      </div>
    </div>
  );
}
