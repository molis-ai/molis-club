// 把画好的 PNG 收成页面用的三张：画完的、只有大笔的、和一张「哪块是什么」的编号小图。
// node pack.mjs <场景目录> <输出前缀> [evening：傍晚的画去一层灰，灯光提暖]
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const sharp = createRequire(new URL('../../../package.json', import.meta.url))(
  'sharp',
);
const [, , dir, out, hour] = process.argv;
const open = (file) =>
  hour === 'evening'
    ? sharp(file).modulate({ saturation: 1.24 }).linear(1.34, -30)
    : sharp(file);
const { w, h } = JSON.parse(await readFile(dir + '/meta.json', 'utf8')),
  o = await readFile(dir + '/obj.u8'),
  W = 325,
  H = Math.round((h / w) * W),
  m = Buffer.alloc(W * H);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    // 背景（花园、桌面、墙、窗框、窗帘）都记成 0；细的东西取众数里非 0 的那个，好让人指得准
    const n = {};
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const v =
          o[
            Math.min(h - 1, Math.floor(((y + j / 4) * h) / H)) * w +
              Math.min(w - 1, Math.floor(((x + i / 4) * w) / W))
          ];
        if (v && v < 20) n[v] = (n[v] || 0) + 1;
      }
    const k = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    m[y * W + x] = k && k[1] > 2 ? k[0] * 10 : 0;
  }
await sharp(m, { raw: { width: W, height: H, channels: 1 } })
  .png({ compressionLevel: 9 })
  .toFile(out + '-map.png');
await open(dir + '/full.png')
  .webp({ quality: 80, effort: 6, smartSubsample: true })
  .toFile(out + '.webp');
if (hour !== 'evening')
  await sharp(dir + '/loose.png')
    .resize(1950)
    .webp({ quality: 62, effort: 6 })
    .toFile(out + '-loose.webp');
