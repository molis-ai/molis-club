// 把定稿收进页面：大屏 2600 宽，窄屏 1560 宽，外加编号小图。
// node ship.mjs <场景目录> <public/site/tool 里的名字> [灯灭着的那张的场景目录]
// 给了第三个参数就是傍晚：底下垫的不是大笔，是灯灭着、同样画完的那一张（<名字>-off.webp）。
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(new URL('../../../package.json', import.meta.url))(
  'sharp',
);
const [, , dir, name, off] = process.argv;
const out = fileURLToPath(
  new URL(`../../../public/site/tool/${name}`, import.meta.url),
);
const open = (file) =>
  off
    ? sharp(file).modulate({ saturation: 1.24 }).linear(1.34, -30)
    : sharp(file);
execFileSync(process.execPath, [
  fileURLToPath(new URL('./pack.mjs', import.meta.url)),
  dir,
  out,
  off ? 'evening' : 'morning',
]);
await open(dir + '/full.png')
  .resize(1560)
  .webp({ quality: 78, effort: 6, smartSubsample: true })
  .toFile(out + '-s.webp');
if (off)
  await open(off + '/full.png')
    .resize(1950)
    .webp({ quality: 74, effort: 6, smartSubsample: true })
    .toFile(out + '-off.webp');
