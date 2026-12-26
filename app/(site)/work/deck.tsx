import type { ReactNode } from 'react';
import { allSites, count, kept, plan, price, saturday, season } from '../../../content/site/work-season';
import { CoastMap } from './coast-map';

/** 产品里的修订痕迹：旧的划掉、新的写在旁边；定下来以后只剩新的 */
export function Change({ was, now, mark }: { was: string; now: string; mark: boolean }) {
  if (!mark) return <>{now}</>;
  return (
    <>
      <s>{was}</s>
      <ins>{now}</ins>
    </>
  );
}

/** 方案的那一页：标题、海岸图、三个数 */
export function Deck({ state, children }: { state: 'old' | 'marked' | 'new'; children?: ReactNode }) {
  const old = state === 'old';
  const mark = state === 'marked';
  const pair = (a: string, b: string) => <Change was={a} now={old ? a : b} mark={mark} />;
  return (
    <article className="wo-deck">
      <small>{season.project} · 方案</small>
      <h3>
        {pair(count(6), count(4))}场，沿着海岸放一个夏天
      </h3>
      <CoastMap on={old ? allSites : kept} crossed={mark} />
      <dl>
        <div>
          <dt>预算</dt>
          <dd>{pair(`${price(6)} 万`, `${price(4)} 万`)}</dd>
        </div>
        <div>
          <dt>最后一场</dt>
          <dd>{pair(saturday(5), saturday(3))}</dd>
        </div>
        <div>
          <dt>上会</dt>
          <dd>{season.meeting}</dd>
        </div>
      </dl>
      {children}
    </article>
  );
}

/** 跟着改的八处 */
export function Ripple({ rolling = false }: { rolling?: boolean }) {
  const before = plan(6);
  return (
    <ol className="wo-ripple" data-rolling={rolling || undefined}>
      {plan(4).map((row, i) => (
        <li key={row.id} style={{ animationDelay: rolling ? 0.4 + i * 0.24 + 's' : undefined }}>
          {row.name}
          <span>
            <s>{before[i].value}</s>
            {row.value}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Cursor({ name }: { name: string }) {
  return (
    <span className="wo-cursor" aria-hidden="true">
      <svg viewBox="0 0 16 18">
        <path d="M1 1L14 9L8 10.5L5 16Z" />
      </svg>
      {name}
    </span>
  );
}
