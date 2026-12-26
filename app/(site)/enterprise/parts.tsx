import type { ReactNode } from 'react';
import { people, type PersonId } from '../../../content/site/enterprise-studio';
import { BrandGlyph } from '../../_site/brand-icons';
import { Phrases } from '../../_site/ui';

// 各屏共用的小零件：头像、Agent 的标、两句标题。工作台窗口在 bench.tsx。

export function Face({ id }: { id: PersonId }) {
  return (
    <img
      className="en-face"
      src={`/site/home-avatar-${id}-160.webp`}
      width={160}
      height={160}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}
export function AgentMark() {
  return (
    <span className="en-agent" aria-hidden="true">
      <BrandGlyph size={12} />
    </span>
  );
}
/** 人用头像，Agent 用同一个标 */
export const Who = ({ id }: { id: string }) =>
  id in people ? <Face id={id as PersonId} /> : <AgentMark />;
export const nameOf = (id: string) =>
  id in people ? people[id as PersonId].name : id;

/** 一屏的两句标题 */
export function Opening({
  id,
  title,
  line,
  as: Tag = 'h2',
  children,
}: {
  id: string;
  title: string;
  line: string;
  as?: 'h1' | 'h2';
  children?: ReactNode;
}) {
  return (
    <header className="en-head">
      <div>
        <Tag id={id}>
          <Phrases text={title} />
        </Tag>
        <p>
          <Phrases text={line} />
        </p>
      </div>
      {children}
    </header>
  );
}
