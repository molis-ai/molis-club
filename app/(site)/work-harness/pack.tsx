'use client';

import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { pack } from '../../../content/site/work-harness-pack';
import { lanes, steps } from '../../../content/site/work-harness-run';
import { Window, type Vars } from '../../_site/ui';
import { judge, laneIds, marks, type MarkKind } from './judge';
import { FigCap, FigNo, Photo, Stamp, toneOf } from './parts';
import { useRun } from './use-run';

// 图 5「考场中立，欢迎复算」。
// 上半：调优题与留题隔开放，环境和口径上锁。下半：同一份冻结记录分到两边，各判一遍，两张小票相等。
// 小票读的是全页共用的那份记录（use-run）：在图 1、图 2 拨了岔口或补上撕掉的那一步，两张票一起重打，始终一致。
// 进入视口时依次出现：走纸 → 两条分流的虚线 → 左票逐行打出 → 右票晚 0.3 秒 → 等号 → 落章。
// 没有 JavaScript 或减少动态时，直接是完整的等式。底下的公开题包位是预留，不是入口。

const rank: Record<MarkKind, number> = { ok: 0, unk: 1, bad: 2, veto: 3 };

/** 十四步各一个点：这一步上最要紧的那个标记；没有标记的步是人或考场的动作。 */
function dotsOf(list: ReturnType<typeof marks>) {
  return steps.map((_, index) =>
    list
      .filter((mark) => mark.step === index + 1)
      .reduce<MarkKind | null>(
        (worst, mark) =>
          worst === null || rank[mark.kind] > rank[worst] ? mark.kind : worst,
        null,
      ),
  );
}

function Slip({
  who,
  side,
  result,
  stamp,
}: {
  who: string;
  side: 'l' | 'r';
  result: ReturnType<typeof judge>;
  stamp: string;
}) {
  return (
    <div className="m-wh-paper m-wh-pk-slip" data-side={side}>
      <p className="m-wh-pk-slip-head">
        <b>{who}</b>
        <span>{pack.basis}</span>
      </p>
      {/* 每换一份记录就重打一遍 */}
      <dl key={stamp}>
        {lanes.map(({ id, name }, row) => (
          <div key={id} style={{ '--row': row } as Vars}>
            <dt>{name}</dt>
            <dd
              data-tone={toneOf(result.lanes[id])}
              data-veto={result.lanes[id] === '否决' || undefined}
            >
              {result.lanes[id]}
            </dd>
          </div>
        ))}
        <div
          className="m-wh-pk-total"
          style={{ '--row': lanes.length } as Vars}
        >
          <dt>{pack.total}</dt>
          <dd data-tone={toneOf(result.verdict)}>{result.verdict}</dd>
        </div>
      </dl>
    </div>
  );
}

export function Pack() {
  const { forks, torn } = useRun();
  const result = judge(forks, torn);
  const dots = dotsOf(marks(forks, torn));
  const stamp = laneIds.map((id) => result.lanes[id]).join('') + result.verdict;

  // wait：还没滚到；enter：第一次进入视口，按顺序出现；live：之后记录一变，两张票立刻一起重打。
  const same = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'wait' | 'enter' | 'live'>('wait');
  useEffect(() => {
    const node = same.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPhase('enter');
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (phase !== 'enter') return;
    const timer = window.setTimeout(() => setPhase('live'), 3200);
    return () => window.clearTimeout(timer);
  }, [phase]);

  return (
    <section
      className="m-wh-screen m-wh-wrap m-wh-pack"
      id="wh-fig5"
      aria-labelledby="wh-pack"
    >
      <div className="m-wh-pk-side">
        <header>
          <FigNo no={5} />
          <h2 className="m-wh-h2" id="wh-pack">
            {pack.title.split('，').map((part, index, all) => (
              <span className="m-phrase" key={part}>
                {part}
                {index < all.length - 1 ? '，' : ''}
              </span>
            ))}
          </h2>
          <p className="m-wh-lead">{pack.lead}</p>
        </header>
        <Window
          name="ex-wax-seal"
          alt={pack.photo.alt}
          ratio="396 / 444"
          focus="50% 42%"
          sizes="(max-width: 780px) 100vw, 30vw"
          className="m-wh-pk-win"
        >
          <span className="m-wh-desk-note">{pack.photo.label}</span>
        </Window>
      </div>

      <div className="m-wh-pk-main">
        {/* 上：两只信封隔开放，旁边两张上了锁的规格卡 */}
        <div className="m-wh-pk-shelf">
          <div className="m-wh-pk-set">
            <div className="m-wh-pk-env" data-kind="open" aria-hidden="true">
              <i />
              <i />
              <i />
              <b />
            </div>
            <h3>{pack.sets.tune.name}</h3>
            <p>{pack.sets.tune.text}</p>
          </div>
          <div className="m-wh-pk-wall" aria-hidden="true">
            <span>{pack.apart}</span>
          </div>
          <div className="m-wh-pk-set">
            <div className="m-wh-pk-env" data-kind="sealed" aria-hidden="true">
              <u />
            </div>
            <h3>{pack.sets.held.name}</h3>
            <p>{pack.sets.held.text}</p>
          </div>
          <ul className="m-wh-pk-specs">
            {pack.specs.map(([name, text]) => (
              <li key={name}>
                <Lock size={14} strokeWidth={1.7} aria-hidden="true" />
                <b>{name}</b>
                {text}
              </li>
            ))}
            <li className="m-wh-pk-later">{pack.later}</li>
          </ul>
        </div>

        {/* 中：同一份冻结记录，两边各判一遍 */}
        <div className="m-wh-desk m-wh-pk-same" ref={same} data-phase={phase}>
          <Photo
            name="ex-skylight"
            className="m-wh-light"
            sizes="(max-width: 780px) 100vw, 62vw"
          />
          <div className="m-wh-pk-record">
            <span>{pack.record}</span>
            <ol aria-hidden="true">
              {dots.map((kind, index) => (
                <li key={index} style={{ '--step': index } as Vars}>
                  {kind ? (
                    <i className="m-wh-dot" data-kind={kind} />
                  ) : (
                    <i className="m-wh-pk-idle" />
                  )}
                </li>
              ))}
            </ol>
          </div>
          {/* 两条分流的虚线：从走纸两头落到两张票的中线（样式里两侧留白与中栏都按百分比算） */}
          <svg
            className="m-wh-pk-fork"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M29 0C29 62 23.2 38 23.2 100" />
            <path d="M71 0C71 62 76.8 38 76.8 100" />
          </svg>
          <i className="m-wh-pk-tip" data-side="l" aria-hidden="true" />
          <i className="m-wh-pk-tip" data-side="r" aria-hidden="true" />
          <Slip who={pack.judges[0]} side="l" result={result} stamp={stamp} />
          <div className="m-wh-pk-eq">
            <b aria-hidden="true">=</b>
            {/* 进入视口时重新挂一次，章才会等两张票打完再落 */}
            <Stamp tone="ok" key={(phase === 'wait' ? 'w' : 'e') + stamp} land>
              {pack.same}
            </Stamp>
          </div>
          <Slip who={pack.judges[1]} side="r" result={result} stamp={stamp} />
          <output className="sr-only" aria-live="polite" data-js>
            {pack.spoken(result.verdict)}
          </output>
        </div>

        <FigCap no={5} note={pack.note}>
          {pack.caption}
        </FigCap>

        {/* 下：公开题包的预留位。不是链接。 */}
        <p className="m-wh-pk-slot">
          <b>{pack.slot.name}</b>
          <span lang="en">{pack.slot.where}</span>
          <span>{pack.slot.status}</span>
        </p>
      </div>
    </section>
  );
}
