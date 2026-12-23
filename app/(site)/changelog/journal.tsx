'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { changes } from '../../../content/site/resources';
import { catalog } from '../../../content/site/catalog';
import { DOCS } from '../../_site/routes';
import { More } from '../../_site/ui';

const filters = ['全部', '公开版本', '主线开发'] as const;

export function Journal() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('全部');
  const entries = changes.filter(
    (entry) =>
      filter === '全部' ||
      (entry.version ? filter === '公开版本' : filter === '主线开发'),
  );

  return (
    <div className="m-reading">
      <header className="m-reading-head">
        <h1>更新日志</h1>
        <fieldset className="m-journal-filter" aria-label="筛选更新类型">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </fieldset>
      </header>
      <div aria-live="polite">
        {entries.map(({ date, product, version, title, summary, links }) => (
          <article key={date + title} className="m-journal-entry">
            <header>
              <time dateTime={date}>{date.replaceAll('-', '.')}</time>
              <span data-release={version ? '' : undefined}>
                {version ? '公开版本 · ' + version : '主线开发'}
              </span>
            </header>
            <div>
              <Link
                className="m-journal-product"
                href={DOCS + '#' + product}
                title="查看产品文档"
              >
                {catalog.find((item) => item.id === product)?.name}
                <ArrowRight size={14} aria-hidden />
              </Link>
              <h2>{title}</h2>
              <p>{summary}</p>
              <div className="m-actions">
                {links.map(([label, href]) => (
                  <More key={href} href={href} external>
                    {label}
                  </More>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
