import type { ReactNode } from 'react';
import { matrix } from '../../../content/site/matrix';
import { pageMetadata } from '../../../lib/site';
import { CLI, DROP_AGENT, MOLIS_LINK } from '../routes';
import { Phrases } from '../ui';
import './title.css';

const pages = { cli: CLI, link: MOLIS_LINK, drop: DROP_AGENT };
export type MatrixId = keyof typeof pages;

export function matrixMetadata(id: MatrixId) {
  const { name, lead } = matrix[id];
  return pageMetadata(name, lead, pages[id]);
}

/** 三页只共用这一行标题和按钮。版式、材质和演示由各页自己决定。 */
export function MatrixTitle({
  id,
  children,
}: {
  id: MatrixId;
  children: ReactNode;
}) {
  const { name, line } = matrix[id];
  return (
    <header className="mx-title">
      <h1>
        <span lang="en">{name}</span>{' '}
        <span>
          <Phrases text={line} />
        </span>
      </h1>
      <div className="mx-actions">{children}</div>
    </header>
  );
}

/** 每一幕的开头：前句墨色，后句次一级，和首屏标题同一种说法。 */
export function ActHead({ title, rest }: { title: string; rest: string }) {
  return (
    <h2 className="mx-act">
      <span>
        <Phrases text={title} />
      </span>{' '}
      <span>
        <Phrases text={rest} />
      </span>
    </h2>
  );
}
