'use client';

import { useState } from 'react';
import { doneBy, months, plate, toolsBy } from '../../../content/site/work-season';
import { workHero } from '../../../content/site/work';
import { WORK_BUILD } from '../../../content/site/products';
import { contactHref } from '../../_site/routes';
import { Btn, More } from '../../_site/ui';
import { ActHead } from './frame';
import { WorkLicense } from './license';

const W = 42;
const H = 30;

/** 收尾：一句大字、一面越长越高的墙、几行铭牌 */
export function Plate() {
  const [month, setMonth] = useState<number>(months.length);
  return (
    <footer className="wo-plate m-wrap">
      <div className="wo-last">
        <div>
          <ActHead id="wo-close" name="close" />
          <span className="mx-actions">
            <Btn href={contactHref('work')}>{workHero.go}</Btn>
            <More href={WORK_BUILD} external>
              从源码构建
            </More>
          </span>
        </div>
        <figure className="wo-wall">
          <svg viewBox={`0 0 ${months.length * (W + 5)} 288`} aria-hidden="true">
            {months.map((item, m) =>
              Array.from({ length: item.done }, (_, k) => {
                const tool = item.tool !== null && k === item.done - 1;
                return (
                  <rect
                    key={`${m}-${k}`}
                    data-tool={tool || undefined}
                    data-off={m >= month || undefined}
                    x={m * (W + 5)}
                    y={284 - (k + 1) * (H + 5)}
                    width={W}
                    height={H}
                  />
                );
              }),
            )}
          </svg>
          <ol>
            {months.map((item, m) => (
              <li key={m}>
                <button
                  type="button"
                  aria-label={`第 ${m + 1} 个月`}
                  aria-pressed={m + 1 === month}
                  onClick={() => setMonth(m + 1)}
                  onPointerEnter={() => setMonth(m + 1)}
                >
                  {m + 1}
                </button>
              </li>
            ))}
          </ol>
          <figcaption aria-live="polite">
            用到第 {month} 个月，做成 {doneBy(month)} 件事，<b>留下 {toolsBy(month)} 件工具</b>。
          </figcaption>
        </figure>
      </div>
      <dl>
        {plate.map(([term, line]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{line}</dd>
          </div>
        ))}
        <div>
          <dt>许可</dt>
          <dd>
            <WorkLicense />
          </dd>
        </div>
      </dl>
    </footer>
  );
}
