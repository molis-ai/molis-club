'use client';
import { useEffect, useRef, useState } from 'react';
import type { Art, GiftItem } from '../../../../content/site/work-story/home-builder';

// 「定制礼盒台」里的小画和数字滚动。颜色由父级的 data-tone 给出（builder.css）：
// f 浅底、d 深一档、w 白、s 只有线、h 高光、k 小点。物料是插画，不算图标，所以不走 <Glyph>。

/** 物料架上的小图（48 × 48） */
function IconBody({ item }: { item: GiftItem }) {
  switch (item.art) {
    case 'drip':
      return (
        <>
          <rect className="f" x="9.5" y="10.5" width="29" height="27" rx="3.5" />
          <path className="s" d="M9.5 16.5h29" strokeDasharray="1.5 2.6" />
          <ellipse className="d" cx="24" cy="27.5" rx="4.6" ry="6" transform="rotate(-28 24 27.5)" />
          <path className="s" d="M21.7 31.6c2.3-1.7 2.5-6.2 4.7-8.2" />
        </>
      );
    case 'bean':
      return (
        <>
          <path className="f" d="M14 11.5h20l2.5 6v19a2.5 2.5 0 0 1-2.5 2.5H14a2.5 2.5 0 0 1-2.5-2.5v-19z" />
          <path className="s" d="M11.5 17.5h25" />
          <rect className="w" x="17.5" y="23" width="13" height="10" rx="2" />
          <path className="s" d="M21 28h6" />
        </>
      );
    case 'cup':
      return (
        <>
          <path className="s" d="M35 19.6c4.6-.4 7 1.6 7 4.4s-2.4 4.8-7 4.4" />
          <circle className="f" cx="22.5" cy="24" r="13.5" />
          <circle className="d" cx="22.5" cy="24" r="9.3" />
        </>
      );
    case 'filter':
      return (
        <>
          <path className="f" d="M8.5 14.5h31L31.5 35h-15z" />
          <path className="s" d="M16 14.5 20 35M24 14.5V35M32 14.5 28 35" />
          <path className="s" d="M19.5 39h9" />
        </>
      );
    case 'honey':
      return (
        <>
          <rect className="d" x="15.5" y="8.5" width="17" height="6.5" rx="2" />
          <path className="f" d="M14.5 17.5h19a3 3 0 0 1 3 3V36a4 4 0 0 1-4 4h-17a4 4 0 0 1-4-4V20.5a3 3 0 0 1 3-3z" />
          <path className="w" d="M24 23.4l4.6 2.6v5.3L24 33.9l-4.6-2.6V26z" />
        </>
      );
    case 'cookie':
      return (
        <>
          <circle className="f" cx="24" cy="24" r="15.5" />
          <circle className="d" cx="18.4" cy="19.4" r="5.2" />
          <circle className="d" cx="29.6" cy="21" r="5.2" />
          <circle className="d" cx="23.4" cy="30.6" r="5.2" />
        </>
      );
    case 'card':
      return (
        <>
          <rect className="w" x="10" y="12.5" width="26" height="18" rx="2.5" transform="rotate(-7 23 21.5)" />
          <g transform="rotate(4 25 26.5)">
            <rect className="f" x="12" y="17.5" width="26" height="18" rx="2.5" />
            <rect className="d" x="30.5" y="20.5" width="4.5" height="5.5" rx="1" />
            <path className="s" d="M16 27.5h9M16 31h6" />
          </g>
        </>
      );
    case 'band':
      return (
        <>
          <rect className="s" x="10.5" y="9.5" width="27" height="29" rx="4" strokeDasharray="2 3" />
          <rect className="f" x="5.5" y="18" width="37" height="12" rx="2" />
          <circle className="w" cx="24" cy="24" r="3" />
        </>
      );
  }
}

export function ItemIcon({ item }: { item: GiftItem }) {
  return (
    <span className="m-wsb-ic" data-tone={item.tone} aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <IconBody item={item} />
      </svg>
    </span>
  );
}

/** 盒里的实物：俯视，按占格画（2×2 画在 96×96，3×1 画在 156×44，1×2 画在 44×100） */
function ArtBody({ item }: { item: GiftItem }) {
  switch (item.art) {
    case 'drip':
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => {
            const x = 4 + i * 30.5;
            return (
              <g key={i}>
                <rect className="f" x={x} y="4" width="26" height="36" rx="3.5" />
                <path className="h" d={`M${x + 2.5} 13h3v24h-1.5a1.5 1.5 0 0 1-1.5-1.5z`} />
                <path className="s" d={`M${x} 10.5h26`} strokeDasharray="1.6 2.6" />
                <ellipse
                  className="d"
                  cx={x + 13}
                  cy="25.5"
                  rx="4.2"
                  ry="5.8"
                  transform={`rotate(-28 ${x + 13} 25.5)`}
                />
              </g>
            );
          })}
        </>
      );
    case 'bean':
      return (
        <>
          <path className="f" d="M22 11h52l7 13v54a7 7 0 0 1-7 7H22a7 7 0 0 1-7-7V24z" />
          <path className="h" d="M19 32h4v48h-1a3 3 0 0 1-3-3z" />
          <path className="d" d="M15 24h66v5H15z" />
          <path className="s" d="M27 17.5h42" strokeDasharray="2 3.2" />
          <rect className="w" x="30" y="40" width="36" height="33" rx="5" />
          <ellipse className="d" cx="48" cy="52.5" rx="6" ry="8.4" transform="rotate(-28 48 52.5)" />
          <path className="s" d="M44.6 58.8c3.2-2.6 3.6-9 6.8-12" />
          <path className="s" d="M38.5 66.5h19" />
        </>
      );
    case 'cup':
      return (
        <>
          <path
            className="f"
            d="M68 36.5c14-2.6 23 3.4 23 11.5s-9 14.1-23 11.5v-7c8.6 1.5 15-.8 15-4.5s-6.4-6-15-4.5z"
          />
          <circle className="f" cx="42" cy="48" r="33" />
          <circle className="d" cx="42" cy="48" r="24.5" />
          <path className="k" d="M42 23.5a24.5 24.5 0 0 0-23 33A27 27 0 0 1 42 29a27 27 0 0 1 23 27.5 24.5 24.5 0 0 0-23-33z" />
          <path className="hl" d="M16 58a28 28 0 0 0 13 16" />
        </>
      );
    case 'filter':
      return (
        <>
          <path className="f" d="M9 23h78L67 75H29z" />
          <path className="s" d="M25 30l9.5 45M37 30l5 45M48 30v45M59 30l-5 45M71 30l-9.5 45" />
          <path className="d" d="M9 23h78l-2.7 7H11.7z" />
          <rect className="d" x="35" y="75" width="26" height="9" rx="3.5" />
          <path className="h" d="M16 33h4l14 39h-4z" />
        </>
      );
    case 'honey':
      return (
        <>
          <rect className="d" x="10.5" y="5" width="23" height="14" rx="3.5" />
          <path className="s" d="M13.5 10h17M13.5 14h17" />
          <path className="f" d="M10 23h24a5 5 0 0 1 5 5v59a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8V28a5 5 0 0 1 5-5z" />
          <path className="h" d="M8.5 32h3.5v54h-1a2.5 2.5 0 0 1-2.5-2.5z" />
          <path className="w" d="M22 44l9.5 5.5v11L22 66l-9.5-5.5v-11z" />
          <path className="s" d="M18 55h8" />
        </>
      );
    case 'cookie':
      return (
        <>
          <circle className="f" cx="48" cy="48" r="37" />
          <circle className="w" cx="48" cy="48" r="30" />
          <circle className="d" cx="37" cy="38.5" r="12" />
          <circle className="d" cx="60" cy="42" r="12" />
          <circle className="d" cx="46.5" cy="61" r="12" />
          <g className="dot">
            <circle cx="33.5" cy="35.5" r="1.7" />
            <circle cx="40" cy="42" r="1.7" />
            <circle cx="57" cy="38" r="1.7" />
            <circle cx="63.5" cy="45.5" r="1.7" />
            <circle cx="43" cy="58.5" r="1.7" />
            <circle cx="50.5" cy="64.5" r="1.7" />
          </g>
        </>
      );
    case 'card':
      return (
        <>
          <rect className="w" x="7" y="9" width="31" height="80" rx="3" transform="rotate(-5 22 49)" />
          <g transform="rotate(3 22 52)">
            <rect className="f" x="6.5" y="12" width="31" height="80" rx="3" />
            <rect className="d" x="25.5" y="17" width="8" height="10" rx="1.5" />
            <path className="s" d="M11 60h17M11 67h13M11 74h17" />
          </g>
        </>
      );
    case 'band':
      return null;
  }
}

/** 每幅画贴着图形裁，放进格子里才撑得满 */
const VIEWBOX: Record<Art, string> = {
  drip: '1 1 154 42',
  bean: '11 7 74 82',
  cup: '5 11 90 74',
  filter: '5 19 86 69',
  honey: '2 2 40 96',
  cookie: '7 7 82 82',
  card: '0 3 44 96',
  band: '0 0 48 48',
};

export function ItemArt({ item }: { item: GiftItem }) {
  return (
    <svg className="m-wsb-art" viewBox={VIEWBOX[item.art]} aria-hidden="true">
      <ArtBody item={item} />
    </svg>
  );
}

/**
 * 会滚动的数字。初次渲染（含服务端）直接写终值；之后数值变化时从当前显示的数滚到新值。
 * zero 变化时先归零再滚（搭建时「接上盒子，数字从 0 滚起来」）。format 要传稳定的函数。
 */
export function Num({
  value,
  format,
  zero = 0,
  className = '',
}: {
  value: number;
  format: (value: number) => string;
  zero?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const zeroSeen = useRef(zero);
  // React 这边的文字永远是首次的那一串，之后由下面的 effect 直接改文本，避免每帧重渲染
  const [initial] = useState(() => format(value));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (zeroSeen.current !== zero) {
      zeroSeen.current = zero;
      shown.current = 0;
    }
    const from = shown.current;
    if (from === value || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown.current = value;
      el.textContent = format(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 650);
      shown.current = t < 1 ? from + (value - from) * (1 - Math.pow(1 - t, 3)) : value;
      el.textContent = format(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, zero, format]);

  return (
    <span ref={ref} className={`num ${className}`} suppressHydrationWarning>
      {initial}
    </span>
  );
}
