import type { BreadId } from '../../../../content/site/work-cases/shop';

// 六样面包的画法：平涂加几道明暗，俯视或四分之三侧面。画在 64×48 的格子里，下面带一小片落影。

const SHADOW = 'rgb(96 62 28 / 0.16)';

function Shape({ id }: { id: BreadId }) {
  switch (id) {
    case 'sourdough':
      return (
        <>
          <ellipse cx="32" cy="41.6" rx="23" ry="3.3" fill={SHADOW} />
          <path d="M7 27C7 14 18 6 32 6s25 8 25 21c0 9-11 14-25 14S7 36 7 27Z" fill="#bb7b41" />
          <path d="M7 27c0 9 11 14 25 14s25-5 25-14c-1 7-11 10.6-25 10.6S8 34 7 27Z" fill="#96592a" />
          <g fill="none" stroke="#f3e6cc" strokeLinecap="round" opacity="0.92">
            <path d="M12.6 22.6C15.4 14.6 22 10.4 30.4 9.6" strokeWidth="1.5" />
            <path d="M10.8 29.4c.8-3.6 2-6.2 3.6-8.4" strokeWidth="1.3" />
            <path d="M51.4 22.6C48.6 14.6 42.4 10.6 35 9.8" strokeWidth="1.5" />
            <path d="M53.2 29.4c-.8-3.6-2-6.2-3.6-8.4" strokeWidth="1.3" />
            <path d="M17 33.6c5 2 9.6 2.8 15 2.8s10-.8 15-2.8" strokeWidth="1.2" opacity="0.7" />
          </g>
          <path d="M19 28c6-10.4 17-13 26.4-6.4" fill="none" stroke="#7f4a22" strokeWidth="5.6" strokeLinecap="round" />
          <path d="M19.8 27.4c5.8-8.8 16.2-11 24.6-5.4" fill="none" stroke="#f0d5a3" strokeWidth="3.1" strokeLinecap="round" />
          <path d="M22 25.4c4.6-5.6 12-7.4 18.6-4.4" fill="none" stroke="#fbeccb" strokeWidth="1" strokeLinecap="round" opacity="0.9" />
        </>
      );
    case 'croissant':
      return (
        <>
          <ellipse cx="32" cy="40.4" rx="24" ry="3.1" fill={SHADOW} />
          <path
            d="M4.6 31.6C5.6 15.6 17.6 6 32 6s26.4 9.6 27.4 25.6c.3 3.6-3.9 4.8-6 1.9C49.2 27.6 41.4 23.8 32 23.8s-17.2 3.8-21.4 9.7c-2.1 2.9-6.3 1.7-6-1.9Z"
            fill="#dc9d50"
          />
          <path
            d="M4.6 31.6c.5 3 4 3.6 6 .9C14.8 26.6 22.6 22.8 32 22.8s17.2 3.8 21.4 9.7c2 2.7 5.5 2.1 6-.9.3 3.6-3.9 4.8-6 1.9C49.2 27.6 41.4 23.8 32 23.8s-17.2 3.8-21.4 9.7c-2.1 2.9-6.3 1.7-6-1.9Z"
            fill="#a9642a"
          />
          <g fill="none" stroke="#b6702e" strokeWidth="1.5" strokeLinecap="round" opacity="0.9">
            <path d="M32 6.4v16.4" />
            <path d="M22.4 7.8l3.6 15.6" />
            <path d="M41.6 7.8 38 23.4" />
            <path d="M13.6 14 20 26.4" />
            <path d="M50.4 14 44 26.4" />
            <path d="M7.4 22.4l6 7.4" />
            <path d="M56.6 22.4l-6 7.4" />
          </g>
          <g fill="none" stroke="#f4cf93" strokeLinecap="round" opacity="0.85">
            <path d="M26.6 10.4c1.6-.5 3.4-.8 5.4-.8" strokeWidth="2" />
            <path d="M16 17.4c1.4-2 3-3.6 4.8-4.8" strokeWidth="1.8" />
            <path d="M37.4 10.2c2.6.6 4.8 1.8 6.8 3.4" strokeWidth="1.6" opacity="0.7" />
          </g>
        </>
      );
    case 'baguette':
      return (
        <>
          <ellipse cx="32" cy="41.4" rx="25" ry="2.9" fill={SHADOW} />
          <g transform="rotate(-17 32 25)">
            <rect x="1" y="17" width="62" height="15.4" rx="7.7" fill="#d59c57" />
            <path d="M1.4 26.6c.9 3.3 4 5.8 7.3 5.8h46.6c3.3 0 6.4-2.5 7.3-5.8-1.4 1.9-4 2.9-7.3 2.9H8.7c-3.3 0-5.9-1-7.3-2.9Z" fill="#a8692c" />
            {[9, 21, 33, 45].map((x) => (
              <g key={x}>
                <path d={`M${x} 19.2q6.4 1.6 9.4 8`} fill="none" stroke="#8d5524" strokeWidth="4.2" strokeLinecap="round" />
                <path d={`M${x + 0.6} 19.4q5.8 1.6 8.4 7.4`} fill="none" stroke="#f3dfb3" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            ))}
            <path d="M7 19.6c1-.8 2.2-1.2 3.6-1.2" fill="none" stroke="#f1cf96" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          </g>
        </>
      );
    case 'toast':
      return (
        <>
          <ellipse cx="32" cy="42.2" rx="25" ry="2.9" fill={SHADOW} />
          <path
            d="M6.6 21.4C2.8 19.2 3.2 12 8.6 9.4c3.4-1.6 6.8-.8 8.8.8 3-2.4 7.2-2.4 10.2 0 3-2.4 7.2-2.4 10.2 0 2-1.6 5.4-2.4 8.8-.8 5.4 2.6 5.8 9.8 2 12Z"
            fill="#b56f37"
          />
          <path d="M6.6 21.4h42v17a3.2 3.2 0 0 1-3.2 3.2H9.8a3.2 3.2 0 0 1-3.2-3.2Z" fill="#dfad6b" />
          <path d="M6.6 21.4h42v3.4h-42Z" fill="#c88948" />
          <path d="M6.6 37.8v.6a3.2 3.2 0 0 0 3.2 3.2h35.6a3.2 3.2 0 0 0 3.2-3.2v-.6Z" fill="#c08445" />
          <g fill="none" stroke="#e3b272" strokeWidth="1.6" strokeLinecap="round" opacity="0.9">
            <path d="M10 13c1.8-1.4 4-1.6 5.8-.8" />
            <path d="M20.6 12.2c1.8-1.2 4.4-1.2 6.2 0" />
            <path d="M31 12.2c1.8-1.2 4.4-1.2 6.2 0" />
          </g>
          <path
            d="M40.2 24.6c-3.4-1.4-3.6-6.8.8-8.6 2.4-1 4.8-.4 6.4.8 1.6-1.2 4-1.8 6.4-.8 4.4 1.8 4.2 7.2.8 8.6v14.8a2.2 2.2 0 0 1-2.2 2.2h-10a2.2 2.2 0 0 1-2.2-2.2Z"
            fill="#f8e9c8"
            stroke="#bd7a3d"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <g fill="#ecd6a8">
            <circle cx="44.6" cy="24" r="1" />
            <circle cx="49.8" cy="29.4" r="1.2" />
            <circle cx="45.4" cy="34.6" r="0.9" />
            <circle cx="50.6" cy="21.8" r="0.8" />
            <circle cx="47" cy="38.4" r="0.8" />
          </g>
        </>
      );
    case 'cinnamon':
      return (
        <>
          <ellipse cx="32" cy="41.2" rx="20" ry="3.1" fill={SHADOW} />
          <circle cx="32" cy="23.6" r="17.6" fill="#dfb274" />
          <path d="M14.4 23.6c0 9.7 7.9 17.6 17.6 17.6s17.6-7.9 17.6-17.6c-.8 8-8.4 13.6-17.6 13.6s-16.8-5.6-17.6-13.6Z" fill="#b8803f" />
          <path
            d="M32 23.6c2.2-1.2 4.6.6 4.2 3-.5 2.9-4 4.3-6.8 2.8-3.6-1.9-4.4-6.8-1.6-10 3.6-4.2 10.4-4.2 14.2 0 4.4 4.8 3.8 12.4-1.2 16.4-5.8 4.6-14.4 3.6-19-2.2"
            fill="none"
            stroke="#87491f"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <g fill="none" stroke="#fffaf0" strokeLinecap="round">
            <path d="M18 16.6c3.4 2.4 5.6-2.6 9.4-1s4.6 5.2 8.6 3.4 5.4-1.4 8 .8" strokeWidth="2.7" />
            <path d="M17.6 27c3 2.2 5.6.2 8 2.2s5.8 3.2 9 1.2 6.2-1.2 9.4 1" strokeWidth="2.5" />
          </g>
        </>
      );
    case 'bagel':
      return (
        <>
          <ellipse cx="32" cy="41.2" rx="21" ry="3.1" fill={SHADOW} />
          <path fillRule="evenodd" d="M12 23.6a20 16.6 0 1 0 40 0a20 16.6 0 1 0-40 0ZM25.4 22.8a6.6 4.4 0 1 0 13.2 0a6.6 4.4 0 1 0-13.2 0Z" fill="#cb8c49" />
          <path d="M12 23.6c0 9.2 9 16.6 20 16.6s20-7.4 20-16.6c-.7 7.4-9.3 12.8-20 12.8s-19.3-5.4-20-12.8Z" fill="#a5672b" />
          <path d="M25.4 22.8a6.6 4.4 0 0 1 13.2 0c-.8-1.8-3.4-3-6.6-3s-5.8 1.2-6.6 3Z" fill="#8c5422" />
          <path d="M17 17.2c2.8-4 8-6.4 13.6-6.8" fill="none" stroke="#edc689" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <g fill="#f7e9c8">
            {[
              [19, 22, 30],
              [23, 14.4, -20],
              [30, 12.6, 10],
              [38.6, 13.6, 40],
              [44, 18.4, -30],
              [45.4, 26, 20],
              [40, 31.4, -10],
              [31, 32.6, 35],
              [22.6, 30, -40],
              [17.4, 27, 5],
              [35, 16.6, -25],
            ].map(([x, y, turn], i) => (
              <ellipse key={i} cx={x} cy={y} rx="1.5" ry="0.8" transform={`rotate(${turn} ${x} ${y})`} />
            ))}
          </g>
        </>
      );
  }
}

/** 一只面包。size 是宽度，高是宽的四分之三 */
export function Bread({ id, size = 40 }: { id: BreadId; size?: number }) {
  return (
    <svg className="wcs-bread" viewBox="0 0 64 48" width={size} height={size * 0.75} aria-hidden="true">
      <Shape id={id} />
    </svg>
  );
}

/** 店标：一穗麦子 */
export function WheatMark({ size = 18 }: { size?: number }) {
  return (
    <svg className="wcs-wheat" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M12 22.5V9" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      {[16.4, 12.4, 8.4].map((y) => (
        <g key={y} fill="currentColor">
          <path d={`M11.5 ${y}c-3.3 0-5-1.8-5-4.6 2.8-.2 4.8 1.4 5 4.6Z`} />
          <path d={`M12.5 ${y}c3.3 0 5-1.8 5-4.6-2.8-.2-4.8 1.4-5 4.6Z`} />
        </g>
      ))}
      <path d="M12 6.8c-1.8-1.5-1.9-3.5 0-5.6 1.9 2.1 1.8 4.1 0 5.6Z" fill="currentColor" />
    </svg>
  );
}
