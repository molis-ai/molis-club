import type { ReactNode } from 'react';

/** 正面朝前的那台手机。机身和玻璃是渲染好的静态图，屏幕位置留空给界面。 */
export function Handset({
  className = '',
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`lk-shell ${className}`}>
      <div className="lk-glass">{children}</div>
      <img
        src="/site/link/phone-front.webp"
        alt=""
        width={960}
        height={1630}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </div>
  );
}
