// 从画里量两件事，填进 app/(site)/molis-link/coast.ts：标题背后那片天的平均色，整张画要用多少墨。
// 在仓库根目录跑：node specs/matrix-products/link-unify/painter/measure.mjs
import sharp from 'sharp';
const at = (name) => `public/site/link/coast/${name}.webp`;
async function look(name, [x, y, w, h]) {
  const { width, height } = await sharp(at(name)).metadata();
  const box = { left: x * width, top: y * height, width: w * width, height: h * height };
  for (const k in box) box[k] = Math.round(box[k]);
  const { data } = await sharp(at(name)).extract(box).resize(60).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = data.length / 3, sum = [0, 0, 0], ink = [];
  for (let i = 0; i < data.length; i += 3) {
    const cmy = [0, 1, 2].map((k) => { sum[k] += data[i + k]; return 1 - data[i + k] / 255; });
    ink.push(cmy[0] + cmy[1] + cmy[2] - 0.5 * Math.min(...cmy)); // 一半的灰交给黑版
  }
  ink.sort((a, b) => a - b);
  return { color: sum.map((s) => Math.round(s / n)), ink: Math.round(ink[Math.floor(n * 0.9)] * 100) };
}
for (const hour of ['day', 'dusk', 'blue', 'night']) {
  const sky = await look(`poster-${hour}`, [0.08, 0.08, 0.42, 0.3]);
  const art = await look(`wide-${hour}`, [0.02, 0.12, 0.62, 0.72]);
  console.log(hour, '标题背后', sky.color.join(' '), '墨量', art.ink);
}
