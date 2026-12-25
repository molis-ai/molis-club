import type { ReactNode } from 'react';
import type { CatalogId } from '../../../content/site/catalog';

// 四件产品的线条图形：窗与分栏、提示符、一大一小两块屏、菜单栏下的托盘。
// 品牌图标定稿后在这里替换。
const marks: Record<CatalogId, ReactNode> = {
  work: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="3.6" />
      <path d="M3 9.2h18M14.6 9.2v10.3M6.2 13.2h5M6.2 16h3.2" />
    </>
  ),
  cli: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="3.6" />
      <path d="m7 10 3.2 2.4L7 14.8M12.6 15.2H17" />
    </>
  ),
  'molis-link': (
    <>
      <path d="M12 14.4H4.8a2.2 2.2 0 0 1-2.2-2.2V6.8a2.2 2.2 0 0 1 2.2-2.2H14a2.2 2.2 0 0 1 2.2 2.2v.2M6.4 18h5.2" />
      <rect x="14.4" y="9.4" width="7" height="11" rx="2" />
      <path d="M17.2 17.8h1.4" />
    </>
  ),
  'drop-agent': (
    <>
      <path d="M3 5.4h18" />
      <rect x="5.2" y="8.6" width="13.6" height="11" rx="3" />
      <path d="M12 11.4V16M9.9 14l2.1 2.1 2.1-2.1" />
    </>
  ),
};

export function ProductGlyph({ id }: { id: CatalogId }) {
  return (
    <svg className="m-nav-mark" viewBox="0 0 24 24" aria-hidden="true">
      {marks[id]}
    </svg>
  );
}
