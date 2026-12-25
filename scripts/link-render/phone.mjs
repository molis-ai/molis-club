// 手机的静态图：没有 WebGL、没有脚本时用 phone.webp，下面几幕里正面朝前的手机用 phone-front.webp。
// 首屏静态背景 open.webp 也在这里截，要先开着本机预览。
// 用法：TEST_ORIGIN=http://127.0.0.1:3285 PLAYWRIGHT_MODULE=… CHROMIUM_PATH=… node scripts/link-render/phone.mjs
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ?? 'playwright'
);
const out = 'public/site/link/';
const bundle = await build({
  stdin: {
    contents:
      "export { createDevice, handset } from './app/(site)/molis-link/device'; export { loadImage } from './app/(site)/molis-link/gl'; export { holds } from './app/(site)/molis-link/day';",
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
{
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const room =
    'data:image/webp;base64,' +
    (await readFile(out + 'studio-2400.webp')).toString('base64');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const shots = await page.evaluate(async (room) => {
    const { createDevice, handset, loadImage, holds } = globalThis.link;
    const image = await loadImage(room);
    const small = document.createElement('canvas');
    small.width = 512;
    small.height = 320;
    small.getContext('2d').drawImage(image, 0, 0, 512, 320);
    const flat = { yaw: 0, pitch: 0, roll: 0 };
    const phone = [400, 400 / 0.488];
    // 平板横放，笔记本只有上盖。留白按各自的宽高给，样式里照这个比例摆。
    return [
      [holds[0], phone, handset, [1.4, 1.16]],
      [flat, phone, handset, [1.4, 1.16]],
      [
        flat,
        [840, 610],
        { corner: 0.034, frame: 0.005, border: 0.05, keys: false, deep: 0.03 },
        [1.1, 1.1],
      ],
      [
        flat,
        [900, 584],
        {
          corner: 0.021,
          frame: 0.0026,
          border: 0.026,
          keys: false,
          deep: 0.012,
        },
        [1.1, 1.1],
      ],
    ].map(([pose, size, shape, room]) => {
      const canvas = document.createElement('canvas');
      canvas.style.cssText = `width:${size[0] * room[0]}px;height:${size[1] * room[1]}px`;
      document.body.append(canvas);
      const device = createDevice(canvas, 1, shape);
      device.place(0, small);
      device.draw(pose, size, 0, 0, 0, 1);
      return canvas.toDataURL('image/png');
    });
  }, room);
  for (const [i, name] of [
    'phone',
    'phone-front',
    'tablet',
    'laptop',
  ].entries())
    await sharp(Buffer.from(shots[i].split(',')[1], 'base64'))
      .resize(i < 2 ? 960 : 1500)
      .webp({ quality: 88, alphaQuality: 96 })
      .toFile(`${out}${name}.webp`);
}
{
  const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1.5,
  });
  await page.goto(process.env.TEST_ORIGIN + '/molis-link', { timeout: 60000 });
  await page.waitForSelector('.lk-journey[data-live=true]');
  await page.keyboard.press('Shift');
  await page.waitForTimeout(1200);
  await page.addStyleTag({
    content:
      'body *{visibility:hidden!important} .lk-world{visibility:visible!important} .lk-open{height:1000px!important} .lk-journey::after{display:none}',
  });
  await page.waitForTimeout(400);
  await sharp(await page.screenshot())
    .webp({ quality: 82, smartSubsample: true })
    .toFile(out + 'open.webp');
}
await browser.close();
