// 把 coast.py 拍出来的场景一笔一笔画成画。没有滤镜图，没有外来笔刷，笔触都在下面算出来。
// node paint.mjs <场景目录> <out.png> <宽> <高> [hour=scroll|morning|day|dusk|night] [seed]
// 需要 PLAYWRIGHT_MODULE（playwright-core 的路径）和 CHROMIUM_PATH。
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const [, , dir, out, W, H, hour = 'scroll', seed = '1', extra = '{}'] = process.argv;
const meta = JSON.parse(await readFile(dir + '/meta.json', 'utf8'));
const src = await readFile(new URL('./strokes.js', import.meta.url), 'utf8');
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
p.on('console', (m) => console.log(m.text()));
p.on('pageerror', (e) => console.log('ERR', e.message));
// 场景数据有上百兆，走本机的临时服务，不走调试通道
const files = new Set(['aux.f32', 'kind.u8', ...meta.hours.map((h) => h + '.f16')]);
const server = createServer(async (q, r) => {
  const f = new URL(q.url, 'http://x').pathname.slice(1);
  if (!f) return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>paint</title>');
  if (!files.has(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': 'application/octet-stream' }).end(await readFile(dir + '/' + f));
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
await p.goto(`http://127.0.0.1:${server.address().port}/`);
await p.addScriptTag({ content: src });
const url = await p.evaluate((o) => window.paint(o), { meta, W: +W, H: +H, hour, seed: +seed, ...JSON.parse(extra) }); // extra 里给 {"tile":[起点,宽]} 就只画那一段
await writeFile(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
server.close();
