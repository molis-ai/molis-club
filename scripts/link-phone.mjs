// Molis Link 页里正面朝前的手机。机身和首屏用的是同一个着色器，边框上的反光取自长卷。
// 用法：PLAYWRIGHT_MODULE=… CHROMIUM_PATH=… node scripts/link-phone.mjs [输出文件]
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ?? 'playwright'
);
const out = process.argv[2] ?? 'public/site/link/phone-front.webp';
const bundle = await build({
  stdin: {
    contents:
      "export { createDevice, handset } from './app/(site)/molis-link/device'; export { loadImage } from './app/(site)/molis-link/gl';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'link',
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ deviceScaleFactor: 2 });
const scroll =
  'data:image/webp;base64,' +
  (await readFile('public/site/link/coast/scroll-small.webp')).toString(
    'base64',
  );
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const shot = await page.evaluate(async (scroll) => {
  const { createDevice, handset, loadImage } = globalThis.link;
  const image = await loadImage(scroll);
  const small = document.createElement('canvas');
  small.width = 512;
  small.height = 320;
  small.getContext('2d').drawImage(image, 0, 0, 512, 320, 0, 0, 512, 320);
  const size = [400, 400 / 0.488];
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `width:${size[0] * 1.4}px;height:${size[1] * 1.16}px`;
  document.body.append(canvas);
  const device = createDevice(canvas, 1, handset);
  device.place(0, small);
  device.draw({ yaw: 0, pitch: 0, roll: 0 }, size, 0, 0, 0, 1);
  return canvas.toDataURL('image/png');
}, scroll);
await sharp(Buffer.from(shot.split(',')[1], 'base64'))
  .resize(960)
  .webp({ quality: 88, alphaQuality: 96 })
  .toFile(out);
await browser.close();
