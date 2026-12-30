import type { ReactNode } from 'react';
import type { CatalogId } from '../../../content/site/catalog';

// 五件产品的线条图形：窗与分栏、摊开的书页、一大一小两块屏、菜单栏下的托盘、取景框里的光标。
// 品牌图标定稿后在这里替换。
const marks: Record<CatalogId, ReactNode> = {
  work: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="3.6" />
      <path d="M3 9.2h18M14.6 9.2v10.3M6.2 13.2h5M6.2 16h3.2" />
    </>
  ),
  'molis-read': (
    <>
      <path d="M4 5.5c2.6-.7 5.4-.2 8 1.6 2.6-1.8 5.4-2.3 8-1.6v12.8c-2.6-.7-5.4-.2-8 1.6-2.6-1.8-5.4-2.3-8-1.6Z" />
      <path d="M12 7.1v12.8" />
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
  tool: (
    <>
      <path d="M3.6 8.2V6.4a2.8 2.8 0 0 1 2.8-2.8h1.8M15.8 3.6h1.8a2.8 2.8 0 0 1 2.8 2.8v1.8M20.4 15.8v1.8a2.8 2.8 0 0 1-2.8 2.8h-1.8M8.2 20.4H6.4a2.8 2.8 0 0 1-2.8-2.8v-1.8" />
      <path d="m8.8 8.8 2.7 7.2 1.5-3 3-1.5z" />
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
