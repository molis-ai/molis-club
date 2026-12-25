// 河里那层静态的字（没有脚本、没有 WebGL 时用）。和页面用同一段着色器，取不流动的那一帧。
// PLAYWRIGHT_MODULE=… CHROMIUM_PATH=… node specs/cli-rebuild/painter/still.mjs <输出目录>
import { writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
const [, , out] = process.argv;
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'ts',
    contents: `
      import { river } from './app/(site)/cli/river-gl';
      import { source } from './app/(site)/cli/source';
      import { views } from './app/(site)/cli/views';
      window.still = (i, w, h) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        river().draw(canvas.getContext('2d'), i, views[i], source[i], { x: 0, y: 0, w, h }, 0);
        return canvas.toDataURL('image/png');
      };`,
  },
  bundle: true,
  write: false,
  format: 'iife',
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.addScriptTag({ content: bundle.outputFiles[0].text });
for (let i = 0; i < 5; i++) {
  const url = await page.evaluate((id) => window.still(id, 2656, 1280), i);
  await writeFile(
    `${out}/code-${i + 1}.png`,
    Buffer.from(url.split(',')[1], 'base64'),
  );
}
await browser.close();
