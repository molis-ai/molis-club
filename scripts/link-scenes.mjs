// Molis Link 首屏五处场景的底图。镜头对在手机上，所以背景统一做一层浅景深，存成 2400 宽。
// 用法：node scripts/link-scenes.mjs [studio client road shop sea any walk home things]，不写就全做
// 工作室的桌子和路上的车厢是渲染图（scripts/link-render/）。
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const W = 2400;
const H = 1500;
const out = 'public/site/link/';
await mkdir(out, { recursive: true });
const names = process.argv.slice(2);
const wanted = (name) => !names.length || names.includes(name);

const linear = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
/** 圆盘模糊，在线性光里算，亮处才会像镜头那样化开。 */
function defocus(data, channels, r) {
  const rows = Array.from({ length: 2 * r + 1 }, (_, i) =>
    Math.floor(Math.sqrt(r * r + r - (i - r) ** 2)),
  );
  const area = rows.reduce((s, x) => s + 2 * x + 1, 0);
  const result = Buffer.alloc(data.length);
  const sums = new Float64Array((W + 1) * H);
  for (let c = 0; c < channels; c++) {
    for (let y = 0; y < H; y++)
      for (let x = 0, s = 0; x < W; x++) {
        const v = data[(y * W + x) * channels + c];
        s += c < 3 ? linear[v] : v / 255;
        sums[y * (W + 1) + x + 1] = s;
      }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let sum = 0;
        for (let i = 0; i < rows.length; i++) {
          const yy = Math.min(H - 1, Math.max(0, y + i - r)) * (W + 1);
          const a = Math.max(0, x - rows[i]);
          const b = Math.min(W, x + rows[i] + 1);
          sum += ((sums[yy + b] - sums[yy + a]) * (2 * rows[i] + 1)) / (b - a);
        }
        const v = sum / area;
        result[(y * W + x) * channels + c] = Math.round(
          255 * (c < 3 ? v ** (1 / 2.2) : v),
        );
      }
  }
  return result;
}
const raw = async (image) => {
  const { data, info } = await image
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, channels: info.channels };
};
async function save(name, data, channels, quality = 82, small = false) {
  const image = sharp(data, { raw: { width: W, height: H, channels } });
  for (const width of small ? [W, 1200] : [W])
    await image
      .clone()
      .resize(width)
      .webp({ quality, alphaQuality: 90, smartSubsample: true })
      .toFile(`${out}${name}-${width}.webp`);
}
/** 从原图取一块 16:10，放到统一尺寸。 */
const crop = (file, [left, top, width], flip = false) =>
  sharp(file)
    .extract({ left, top, width, height: Math.round((width * H) / W) })
    .flop(flip)
    .resize(W, H, { kernel: 'lanczos3' })
    .removeAlpha();

// 工作室
if (wanted('studio')) {
  const { data, channels } = await raw(
    crop('public/images/library/light-03.jpg', [0, 60, 3072]),
  );
  const room = defocus(data, channels, 7);
  const scene = await raw(
    sharp(room, { raw: { width: W, height: H, channels } })
      .composite([{ input: 'scripts/link-render/desk.webp' }])
      .removeAlpha(),
  );
  await save('studio', scene.data, scene.channels);
  // 「一路走过去」要让近处的桌子走得比房间快，两层分开存。
  await save('studio-room', room, channels);
  const near = await raw(sharp('scripts/link-render/desk.webp').ensureAlpha());
  await save('studio-desk', near.data, near.channels, 86);
}
// 客户家
if (wanted('client')) {
  const { data, channels } = await raw(
    crop('public/r8-materials-mist-v1/images/contact-a.png', [100, 0, 1505]),
  );
  await save('client', defocus(data, channels, 5), channels);
}
// 作坊
if (wanted('shop')) {
  const { data, channels } = await raw(
    crop('public/images/library/human-03.jpg', [0, 60, 2400]),
  );
  await save('shop', defocus(data, channels, 5), channels);
}
// 海边
if (wanted('sea')) {
  const { data, channels } = await raw(
    crop('public/images/r8/seaside-hero.jpg', [0, 60, 2200]),
  );
  await save('sea', defocus(data, channels, 3), channels);
}
// 路上：车厢是渲染图，窗户透明；窗外另存一条可以循环的长景，才能往后退。
if (wanted('road')) {
  const cabin = await raw(
    sharp('scripts/link-render/train.webp').ensureAlpha(),
  );
  await save('road', cabin.data, cabin.channels, 86);
  const strip = await sharp(
    'public/images/r8/picks/unsplash-photo-1488204900407-c88697235ac5-2400.jpg',
  )
    .extract({ left: 560, top: 262, width: 1780, height: 800 })
    .resize(W, 1079, { kernel: 'lanczos3' })
    .extend({ bottom: H - 1079, extendWith: 'copy' })
    .removeAlpha()
    .raw()
    .toBuffer();
  await save('road-out', defocus(strip, 3, 3), 3, 82, true);
}
// 首屏以下几幕的底图：背景用官网现成的照片，桌子是渲染图。
const files = {
  window: 'about-window-1672.webp',
  garden: 'home-garden-1672.webp',
  table: 'team-table-1672.webp',
};
const site = (name) =>
  sharp(`public/site/${name}`)
    .resize(W, H, { fit: 'cover', kernel: 'lanczos3' })
    .removeAlpha();
async function onto(name, room, layer, radius, tune = (x) => x, flip = false) {
  const back = await raw(tune(room));
  const { data, channels } = await raw(
    sharp(defocus(back.data, back.channels, radius), {
      raw: { width: W, height: H, channels: back.channels },
    })
      .composite([
        {
          input: await sharp(`scripts/link-render/${layer}.webp`)
            .flop(flip)
            .toBuffer(),
        },
      ])
      .removeAlpha(),
  );
  await save(name, data, channels);
}
if (wanted('any')) await onto('any', site(files.window), 'table', 6);
// 桌子翻到左边，右边留给花园。
if (wanted('walk'))
  await onto('walk', site(files.garden), 'bench', 2, undefined, true);
// 夜里的家：同一个机位，照片压暗，偏蓝。
if (wanted('home'))
  await onto('home', site(files.table), 'home', 6, (image) =>
    image.modulate({ brightness: 0.42, saturation: 0.7 }).tint('#9aa9cc'),
  );
// 单件：裁掉四周的空白。木头桌面从工作室那张渲染里取没放东西的一截。
if (wanted('things')) {
  for (const [name, width] of [
    ['truck', 1100],
    ['gift', 260],
    ['teapot', 1107],
  ]) {
    const { data, info } = await sharp(`scripts/link-render/${name}.webp`)
      .trim({ threshold: 1 })
      .toBuffer({ resolveWithObject: true });
    await sharp(data)
      .resize(Math.min(width, info.width))
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(`${out}${name}.webp`);
  }
  await sharp('scripts/link-render/desk.webp')
    .extract({ left: 830, top: 1225, width: 740, height: 180 })
    .flatten({ background: '#c9a675' })
    .resize(1800, 440)
    .webp({ quality: 80 })
    .toFile(out + 'wood.webp');
}
