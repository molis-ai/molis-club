import {
  AlignLeft,
  ArrowRight,
  Braces,
  Globe,
  type LucideProps,
} from 'lucide-react';
import type { Petal } from './samples';

const frame = {
  viewBox: '0 0 18 18',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** 菜单栏图标：一只漏斗，下面一道架子。照 DropAgent 的 StatusIcon.swift 画。 */
export function Hopper() {
  return (
    <svg {...frame} strokeWidth={1.45}>
      <path d="M3.55 5.55H14.45L9 12.55Z" fill="currentColor" />
      <rect
        x="4.9"
        y="14.4"
        width="8.2"
        height="1.65"
        rx=".825"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}
function Tray() {
  return (
    <svg {...frame}>
      <path d="M9 1.8v7M6.4 6.4 9 9l2.6-2.6M5 6H3.9L1.8 10.4v4.2c0 .8.6 1.4 1.4 1.4h11.6c.8 0 1.4-.6 1.4-1.4v-4.2L14.1 6H13M1.8 10.6h4c0 1.8 1.4 3 3.2 3s3.2-1.2 3.2-3h4" />
    </svg>
  );
}
function Leaf() {
  return (
    <svg {...frame}>
      <rect x="3" y="1.8" width="12" height="14.4" rx="1.8" />
      <path d="M5.6 5h2.2M10 5h2.4M5.6 7.4h6.8M5.6 13.2V10h6.8v3.2Z" />
    </svg>
  );
}

const thin: LucideProps = { strokeWidth: 1.6, 'aria-hidden': true };
export function Glyph({ id }: { id: Petal }) {
  if (id === 'shelf') return <Tray />;
  if (id === 'convert') return <Leaf />;
  if (id === 'send') return <ArrowRight {...thin} />;
  if (id === 'summary') return <AlignLeft {...thin} />;
  if (id === 'extract') return <Braces {...thin} />;
  return <Globe {...thin} />;
}
