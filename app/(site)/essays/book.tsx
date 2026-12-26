import type { ReactNode } from 'react';
import type { Vars } from '../../_site/ui';
import {
  essayLength,
  splitTitle,
  type Story,
} from '../../../content/site/essays';
import {
  COAT,
  FEET,
  HAIR,
  LEFT_ARM,
  LEFT_HAND,
  rightArm,
  TROUSERS,
} from '../about/figure';
import './book.css';

// 一本小书：封面、书脊、一叠书页，封面沿书脊翻开。关于页的桌上放三本，正文页的扉页放一本小的，用的是同一个。
// 封面都是线画，各讲一件事：
//   《隐形的工作》许多根线缠成一团，只有一根橙色的走出去，一直走到书外面当书签带；
//   《人的尺度》一把以人为单位的尺，零点上站着「线结」那一屏的那个人；
//   《落地主义》一个还飘着的想法，被四根线拴回地面。

type Cover = { cloth: 'rust' | 'navy' | 'sand'; art: ReactNode };

/** 封面上那团线：左边进来的十三根，绕着绕着收到一个点上 */
const tangle = (() => {
  let h = 2166136261 ^ 9;
  const next = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
  return Array.from({ length: 13 }, (_line, k) => {
    const start = 196 + k * 9;
    const phase = next() * 6.3;
    const wide = 20 + next() * 26;
    const tall = 20 + next() * 22;
    const points = Array.from({ length: 25 }, (_point, j) => {
      const u = j / 24;
      const e = Math.sin(Math.PI * Math.min(1, u * 1.15));
      return [
        18 + (204 - 18) * u + e * wide * Math.cos(phase + u * 15),
        start + (300 - start) * u + e * tall * Math.sin(phase + u * 13),
      ];
    });
    let d = `M${points[0].map((n) => n.toFixed(1)).join(' ')}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const mx = (points[i][0] + points[i + 1][0]) / 2;
      const my = (points[i][1] + points[i + 1][1]) / 2;
      d += `Q${points[i].map((n) => n.toFixed(1)).join(' ')} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    return `${d}L204 300`;
  });
})();

const arm = rightArm(0);

const covers: Record<string, Cover> = {
  'hidden-work': {
    cloth: 'rust',
    art: (
      <>
        {tangle.map((d) => (
          <path key={d} d={d} strokeOpacity={0.66} />
        ))}
        <g stroke="var(--bk-thread)" strokeWidth={2}>
          <path d="M204 300C226 312 238 330 236 356C234 378 226 392 228 410" />
        </g>
        <circle cx="204" cy="300" r="5" fill="var(--bk-thread)" stroke="none" />
      </>
    ),
  },
  'human-scale': {
    cloth: 'navy',
    art: (
      <>
        <g stroke="var(--bk-thread)" strokeWidth={1.2}>
          <path d="M44 118V346" />
          {Array.from({ length: 24 }, (_tick, i) => (
            <path
              key={i}
              d={`M44 ${(346 - i * 9.7).toFixed(1)}h${i % 6 === 0 ? 20 : i % 3 === 0 ? 12 : 7}`}
            />
          ))}
        </g>
        <path d="M44 346H252" strokeOpacity={0.5} />
        <circle cx="44" cy="346" r="4" fill="var(--bk-thread)" stroke="none" />
        {/* 正好六格高：尺子是照着人画的 */}
        <g
          transform="translate(98 287.8) scale(.582)"
          strokeWidth={1.9}
          fill="#232b3a"
        >
          <path d={FEET} />
          <path d={TROUSERS} />
          <path d={LEFT_HAND} />
          <path d={LEFT_ARM} />
          <path d={arm.hand} />
          <path d={arm.sleeve} />
          <path d={COAT} />
          <path d={HAIR} fill="currentColor" />
        </g>
        <path d="M66 287.8H86" strokeOpacity={0.45} strokeDasharray="2 3" />
      </>
    ),
  },
  idealism: {
    cloth: 'sand',
    art: (
      <>
        <circle cx="206" cy="206" r="20" />
        <path d="M206 226l-3.6 6h7.2z" />
        <path d="M206 232C202 264 148 270 116 298C100 312 95 330 92 346" />
        <path d="M206 232C200 272 148 298 130 346" strokeOpacity={0.7} />
        <path d="M206 232C210 276 184 308 170 346" strokeOpacity={0.7} />
        <path d="M206 232C218 276 230 316 234 346" strokeOpacity={0.7} />
        <path d="M82 346h20v11H82zM120 346h20v11h-20zM160 346h20v11h-20zM224 346h20v11h-20z" />
        <path d="M44 357H258" strokeOpacity={0.55} />
        <circle
          cx="206"
          cy="206"
          r="5.2"
          fill="var(--bk-thread)"
          stroke="none"
        />
      </>
    ),
  },
};
const plain: Cover = { cloth: 'sand', art: null };

/** 书名排两行：「的」后面断开，没有「的」就对半 */
const titleLines = (title: string) => {
  const at = title.indexOf('的') + 1 || Math.ceil(title.length / 2);
  return [title.slice(0, at), title.slice(at)].filter(Boolean);
};

/** 正文开头的几句，印在翻开露出来的那一页上 */
const firstPage = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part && !/^[#>-]/.test(part))
    .slice(0, 4)
    .map((part) => part.replace(/\*/g, ''));

export function Book({
  story,
  still = false,
}: {
  story: Story;
  still?: boolean;
}) {
  const { main, sub } = splitTitle(story.title);
  const cover = covers[story.slug] ?? plain;
  // 书的厚薄跟着字数走
  const thick = Math.round(7 + essayLength(story.body).words / 900);
  return (
    <span
      className="bk"
      data-cloth={cover.cloth}
      data-still={still || undefined}
      style={{ '--thick': `${thick}px` } as Vars}
      aria-hidden="true"
    >
      <span className="bk-shadow" />
      <span className="bk-body">
        <span className="bk-back" />
        <span className="bk-edge bk-edge-side" />
        <span className="bk-edge bk-edge-foot" />
        <span className="bk-pages">
          {still ? null : (
            <span className="bk-text">
              {firstPage(story.body).map((text) => (
                <span key={text}>{text}</span>
              ))}
            </span>
          )}
        </span>
        <span className="bk-cover">
          <span className="bk-front">
            <svg
              className="bk-art"
              viewBox="0 0 286 410"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.1}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {cover.art}
            </svg>
            <span className="bk-title">
              {titleLines(main).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
            <span className="bk-sub">{sub}</span>
            <span className="bk-foot">Molis AI</span>
          </span>
          <span className="bk-inside" />
        </span>
        <span className="bk-ribbon" />
      </span>
    </span>
  );
}
