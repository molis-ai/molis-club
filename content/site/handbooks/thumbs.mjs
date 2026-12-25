// 目录里的小截图：44 张按 screens.json 的次序拼成一张，每格只取图注说到的那一带。
// 换了截图或改了标定以后运行：node content/site/handbooks/thumbs.mjs
import { build } from 'esbuild';
import sharp from 'sharp';

export const TILE = [148, 94];
export const COLUMNS = 6;
const output = 'app/(site)/docs/thumbs.webp';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { guides } from './content/site/handbooks';
      export { default as screens } from './content/site/handbooks/screens.json';
      export { around } from './app/(site)/docs/focus';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});
const { guides, screens, around } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

const within = (value, max) => Math.round(Math.max(0, Math.min(value, max)));

/** 每一格的原始像素。测试用它核对拼图没有过期。 */
export async function tiles() {
  const pictures = new Map(
    guides
      .flatMap((guide) => guide.lessons)
      .flatMap((lesson) => lesson.sections)
      .flatMap((section) => section.blocks)
      .filter((block) => block.image)
      .map((screen) => [screen.image, screen]),
  );
  return Promise.all(
    Object.entries(screens).map(([name, [W, H]]) => {
      const screen = pictures.get(name);
      const mark = around(screen.focus[0].boxes, [W, H]);
      const ratio = TILE[0] / TILE[1];
      const share = screen.terminal ? 0.6 : W < 1000 ? 1 : 0.5;
      const width = Math.min(W, H * ratio, Math.max(W * share, mark.w * 1.06));
      const height = width / ratio;
      // 往整张图的中间偏一点，四周的界面也认得出来。横条截图不偏，免得切在字中间
      const lean = W / H > 2.5 ? 0 : 0.4;
      const middle = (from, size, all) =>
        (1 - lean) * (from + size / 2) + lean * (all / 2);
      return sharp(`public/site/handbooks/${name}.webp`)
        .extract({
          // 终端从行首看起
          left: screen.terminal
            ? 0
            : within(middle(mark.x, mark.w, W) - width / 2, W - width),
          top: within(middle(mark.y, mark.h, H) - height / 2, H - height),
          width: Math.floor(width),
          height: Math.floor(height),
        })
        .flatten({ background: '#e9e6df' })
        .resize(...TILE, { fit: 'fill' })
        .removeAlpha()
        .raw()
        .toBuffer();
    }),
  );
}

if (process.argv[1] === import.meta.filename) {
  const all = await tiles();
  const rows = Math.ceil(all.length / COLUMNS);
  await sharp({
    create: {
      width: TILE[0] * COLUMNS,
      height: TILE[1] * rows,
      channels: 3,
      background: '#f3f1ec',
    },
  })
    .composite(
      all.map((input, i) => ({
        input,
        raw: { width: TILE[0], height: TILE[1], channels: 3 },
        left: (i % COLUMNS) * TILE[0],
        top: Math.floor(i / COLUMNS) * TILE[1],
      })),
    )
    .webp({ quality: 82, effort: 6 })
    .toFile(output);
  console.log(output, all.length);
}
