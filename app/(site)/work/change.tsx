'use client';

import { useRef, useState } from 'react';
import {
  count,
  follow,
  kept,
  over,
  price,
  season,
  seasonWorld,
  type SiteId,
} from '../../../content/site/work-season';
import { Glyph } from '../../_site/brand-icons';
import { Workbench } from '../../_site/work/story/kit';
import { CoastMap } from './coast-map';
import { Act, Frame } from './frame';
import { type Flow, Valley } from './valley';

const TABS = [
  { id: 'home', label: '项目主页', icon: 'home' },
  { id: 'map', label: '放映季方案', icon: 'slides' },
] as const;

/** 第 2 幕（核心交互 #1）：点放映点改场次，八处当场重算；点锁头按住的那一处纹丝不动。 */
export function ChangeAct() {
  const flow = useRef<Flow | null>(null);
  const [on, setOn] = useState<readonly SiteId[]>(kept);
  const [pinned, setPinned] = useState<Readonly<Record<string, string>>>({});
  const n = on.length;
  const rows = follow(n, pinned);
  const extra = over(n);

  const pick = (id: SiteId) => {
    flow.current?.(8);
    setOn((old) =>
      old.includes(id) ? old.filter((item) => item !== id) : [...old, id],
    );
  };
  const pin = (id: string, value: string) => {
    flow.current?.(5);
    setPinned((old) => {
      if (!(id in old)) return { ...old, [id]: value };
      const rest = { ...old };
      delete rest[id];
      return rest;
    });
  };

  const held = Object.keys(pinned).length;
  const unchanged =
    held === 0 &&
    on.length === kept.length &&
    kept.every((id) => on.includes(id));

  return (
    <Act id="wo-change" name="change">
      <Frame className="wo-change">
        <Valley id={1} ref={flow} />
        <div className="wo-win">
          <Workbench
            tabs={TABS}
            active="map"
            decorative
            label="改一个数，看八处怎么跟"
            world={seasonWorld}
          >
            <div className="wo-pane">
              <article className="wo-deck">
                <small>点一个点，留下或砍掉</small>
                <h3>
                  {count(n)}场{' '}
                  <b data-over={extra > 0 || undefined}>{price(n)} 万</b>
                </h3>
                <CoastMap on={on} onPick={pick} />
                <p
                  className="wo-budget"
                  style={{
                    ['--v' as string]: price(n) / price(6),
                    ['--at' as string]: season.budget / price(6),
                  }}
                >
                  <i data-over={extra > 0 || undefined} />
                  <span>批复 {season.budget} 万</span>
                </p>
              </article>
              <ol className="wo-rows">
                {rows.map((row) => (
                  <li key={row.id} data-pinned={row.pinned || undefined}>
                    {row.name}
                    <b key={row.value}>{row.value}</b>
                    <button
                      type="button"
                      aria-pressed={row.pinned}
                      aria-label={(row.pinned ? '放开：' : '按住：') + row.name}
                      onClick={() => pin(row.id, row.value)}
                    >
                      <Glyph name="lock" size={13} />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </Workbench>
        </div>
      </Frame>
      <div className="wo-foot">
        <button
          type="button"
          className="wo-reset"
          disabled={unchanged}
          onClick={() => {
            flow.current?.(6);
            setOn(kept);
            setPinned({});
          }}
        >
          回到四场
        </button>
        <p aria-live="polite">
          {extra > 0
            ? `${count(n)}场要 ${price(n)} 万，超出批复 ${extra} 万。`
            : held
              ? `你按住了 ${held} 处，其余 ${8 - held} 处照着${count(n)}场重算。`
              : `${count(n)}场，${price(n)} 万，八处已经对上。点右侧锁图标可按住任意一处。`}
        </p>
      </div>
    </Act>
  );
}
