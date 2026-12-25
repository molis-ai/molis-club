// 把 table.py 拍出来的场景一笔一笔画成画。没有滤镜图，没有外来笔刷。
// PLAYWRIGHT_MODULE=… CHROMIUM_PATH=… node paint.mjs <场景目录> <宽> <高> '{"out":"a.png","stop":3}' '{"out":"b.png"}' …
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const [, , dir, W, H, ...jobs] = process.argv;
const meta = JSON.parse(await readFile(dir + '/meta.json', 'utf8'));
const src = await readFile(new URL('./strokes.js', import.meta.url), 'utf8');
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
p.on('console', (m) => console.log(m.text()));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.route('http://paint.local/**', async (r) => {
  const f = new URL(r.request().url()).pathname.slice(1);
  if (!f) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>paint</title>' });
  r.fulfill({ contentType: 'application/octet-stream', body: await readFile(dir + '/' + f) });
});
await p.goto('http://paint.local/');
await p.addScriptTag({ content: src });
for (const j of jobs) {
  const { out, ...o } = JSON.parse(j);
  const url = await p.evaluate((q) => window.paint(q), { meta, W: +W, H: +H, seed: 1, ...o });
  await writeFile(out, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close();
