// 把 0、2300、5100 三段拼成 8400×1400 的长卷。node stitch.mjs <放三段的目录> <out.png>
import { createRequire } from 'node:module';
const sharp = createRequire(process.cwd() + '/')('sharp');
const [, , dir, out] = process.argv;
const cut = (f, left) => sharp(`${dir}/sc-${f}.png`).extract({ left, top: 0, width: 2800, height: 1400 }).toBuffer();
const parts = await Promise.all([cut(0, 0), cut(2300, 500), cut(5100, 500)]);
await sharp({ create: { width: 8400, height: 1400, channels: 3, background: '#000' } }).composite(parts.map((input, i) => ({ input, left: i * 2800, top: 0 }))).png().toFile(out);
