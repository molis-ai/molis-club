// 把海边那张画排成放映单：英文原件、中文副本、画到一半、只打了铅笔稿，四张贴图。
// node poster.mjs <海边目录> <输出目录>；版式和页面里的 .dp-paper 一致
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const [, , sea, out] = process.argv;
await mkdir(out, { recursive: true });
const root = new URL('../../../../', import.meta.url);
const b64 = async (u) => (await readFile(u)).toString('base64');
const img = async (n) => `data:image/png;base64,${await b64(`${sea}/${n}.png`)}`;
const font = async (n) => `url(data:font/woff2;base64,${await b64(new URL(`public/fonts/${n}`, root))})`;
const [full, loose] = [await img('full'), await img('loose')];
const css = `@font-face{font-family:J;src:${`url(data:font/woff2;base64,${await b64(process.env.JOST)})`};font-weight:300 500}
@font-face{font-family:R;src:${await font('resource-han-rounded-cn-300.woff2')};font-weight:300}@font-face{font-family:R;src:${await font('resource-han-rounded-cn-500.woff2')};font-weight:500}@font-face{font-family:R;src:${await font('resource-han-rounded-cn-400.woff2')};font-weight:400}
*{margin:0;box-sizing:border-box}body{width:1160px;height:1368px}
.p{width:1160px;height:1368px;padding:60px 60px 0;background:#fdf9ee;color:#1e1d1b;font-family:J,R}
img{display:block;width:100%;aspect-ratio:1.42;object-fit:cover}b{display:block;margin:66px 0 26px;font:300 139px/1.12 J,R;letter-spacing:-.02em}strong{display:block;font:500 53px/1.4 J,R}span{display:block;margin-top:24px;font:400 50px/1.5 J,R;color:#55534d}
.zh b{font-size:118px;letter-spacing:.01em}
.half b,.half strong,.half span{color:#c9bfae}.ink{filter:url(#e)}`;
const en = (i, c = '') => `<div class="p ${c}"><img src="${i}"><b>By the Sea</b><strong>Saturday · West Lighthouse</strong><span>Meet on the lawn at 18:30. Two short films start at 19:00. Bring a blanket.</span></div>`;
const zh = (i, c = '') => `<div class="p zh ${c}"><img src="${i}"><b>海边放映会</b><strong>周六 · 西岸灯塔</strong><span>18:30 在草坪集合，19:00 开始放映两部短片。记得带一条毯子。</span></div>`;
const edge = `<svg width="0" height="0"><filter id="e" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.2"/><feConvolveMatrix order="3" kernelMatrix="1 1 1 1 -8 1 1 1 1" preserveAlpha="true"/><feColorMatrix values="-3 -3 -3 0 1  -3 -3 -3 0 .985  -3 -3 -3 0 .94  0 0 0 1 0"/></filter></svg>`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const p = await b.newPage({ viewport: { width: 1160, height: 1368 } });
for (const [n, h] of [['en', en(full)], ['zh', zh(full)], ['half', zh(loose, 'half')], ['pencil', edge + en(full, 'ink')]]) {
  await p.setContent(`<style>${css}</style>${h}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(250);
  await p.screenshot({ path: `${out}/${n}.png` });
}
await b.close();
