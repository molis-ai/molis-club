'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { fixedPages, nearestPage, type Mark } from './nearest-page.ts';

const never = () => () => {};
const Marks = ({ marks }: { marks: Mark[] }) =>
  marks.map(({ text, odd }, index) =>
    odd ? <b key={index}>{text}</b> : <span key={index}>{text}</span>,
  );

/** 「你输入的是」和最可能想去的一页。没有 JavaScript 时只有三个固定去处 */
export function LostPage() {
  const path = usePathname();
  // 服务端不碰访客输入的地址，接管之后才在浏览器里比对
  const ready = useSyncExternalStore(never, () => true, () => false);
  const { typed, best, rows } = ready
    ? nearestPage(path)
    : { typed: null, best: null, rows: fixedPages };
  return (
    <>
      <p className="m-lost-typed" data-ready={ready || undefined}>
        {typed ? (
          <>
            <span>你输入的是</span>
            <code dir="ltr">
              <Marks marks={typed} />
            </code>
          </>
        ) : null}
      </p>
      <nav className="m-lost-go" aria-label="可以去这里">
        {rows.map(({ href, label }) => {
          const near = best?.href === href ? best : null;
          return (
            <Link key={href} href={href} data-near={near ? '' : undefined}>
              <code aria-hidden="true">
                {near ? <Marks marks={near.marks} /> : href}
              </code>
              <span>{label}</span>
              <i aria-hidden="true">
                <ArrowRight size={14} strokeWidth={1.7} />
              </i>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
