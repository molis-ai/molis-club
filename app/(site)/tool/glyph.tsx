// 动作的图标：16 格，1.35 线宽。
const paths = {
  frame: 'M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3',
  translate:
    'M2 3.5h6M5 2v1.5M3.2 3.5c.5 2.2 2 3.9 4.3 4.8M6.8 3.5C6.3 5.9 4.7 7.6 2.4 8.5M8.5 14l2.6-6.5L13.7 14M9.4 12h3.4',
  explain:
    'M8 2.4a5.6 5.6 0 1 0 0 11.2A5.6 5.6 0 0 0 8 2.4M6.3 6.3a1.8 1.8 0 1 1 2.5 1.6c-.5.2-.8.6-.8 1.1v.4M8 11.4v.1',
  reply: 'M6.5 4L2.8 7.5l3.7 3.5M3 7.5h6.2c2.5 0 4.3 1.6 4.3 4.5',
  tally: 'M5.5 2.5l-1 11M11.5 2.5l-1 11M2.6 6h11M2.1 10h11',
  crop: 'M4.5 1.5v10h10M1.5 4.5h10v10',
  convert: 'M3 5.5h9.5L10 3M13 10.5H3.5L6 13',
  table:
    'M3.5 3h9A1.5 1.5 0 0 1 14 4.5v7a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5v-7A1.5 1.5 0 0 1 3.5 3M2 6.5h12M2 9.8h12M6.5 3v10',
  sum: 'M12 3.5H4l4.3 4.5L4 12.5h8',
  decide: 'M2.5 4.2l1.2 1.2 2-2.4M2.5 10.2l1.2 1.2 2-2.4M8.5 4.5h5M8.5 10.5h5',
  put: 'M8 2.5v7M5 6.8L8 9.8l3-3M2.5 10.5v3h11v-3',
  close: 'M4 4l8 8M12 4l-8 8',
  replay: 'M3 8a5 5 0 1 0 1.4-3.5L3 6M3 2.8V6h3.2',
} as const;

export type GlyphName = keyof typeof paths;

export function Glyph({ name }: { name: GlyphName }) {
  return (
    <svg className="tl-i" viewBox="0 0 16 16" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
