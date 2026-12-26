// 联系页的几样材料，都是算出来的，不是照片：
//   node "app/(site)/contact/paper.render.mjs" → 同目录的 seal.webp、grain.webp、ink.webp、rays.webp、rays-down.webp
// 先画好再用，不在页面里实时算噪声和模糊：纸条对折的那一刻要重画好几层，实时算会卡住第一拍。
//
// seal 火漆：先算一张高度图（溢出的蜡边、压下去的圆面、一圈细棱），再按左上方来的光（门在左边）逐点上色。
//   圆面是空的，「发送」两个字由页面写上去（contact.css 的 .m-lt-seal），所以换字不用重画。
// grain 纸与墙面的颗粒；ink 印泥没沾匀的缺口（当遮罩）；rays 门里照出来的光（当遮罩，横的给桌面，往下的给手机）。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const N = 1200; // 计算用的边长，最后缩到 OUT
const OUT = 400;
const at = (x, y) => y * N + x;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// 值噪声：固定种子，每次画出来都一样
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const noise = (x, y) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const u = smooth(0, 1, x - ix);
  const v = smooth(0, 1, y - iy);
  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), u),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u),
    v,
  );
};

// 蜡的外缘：几道低频起伏，两处鼓得多一点，像真的被压出来
const bump = (a, at, width, amount) => {
  const d = Math.atan2(Math.sin(a - at), Math.cos(a - at)) / width;
  return amount * Math.exp(-d * d);
};
const edge = (a) =>
  0.8 +
  0.016 * Math.cos(2 * a + 0.7) +
  0.017 * Math.cos(3 * a + 2.1) +
  0.01 * Math.cos(5 * a + 0.4) +
  0.005 * Math.cos(9 * a + 1.2) +
  bump(a, 0.62, 0.3, 0.05) +
  bump(a, 2.75, 0.34, 0.04) +
  bump(a, -1.9, 0.26, 0.028);
const DISC = 0.575; // 印面半径

const height = new Float32Array(N * N);
const inside = new Float32Array(N * N);
for (let y = 0; y < N; y += 1)
  for (let x = 0; x < N; x += 1) {
    const u = (x / (N - 1)) * 2 - 1;
    const v = (y / (N - 1)) * 2 - 1;
    const a = Math.atan2(v, u);
    const r = Math.hypot(u, v);
    const R = edge(a);
    const i = at(x, y);
    inside[i] = clamp((R - r) * N * 0.5 + 0.5);
    if (r > R) continue;
    // 蜡边：外侧圆滚滚地收下去，内侧被印章压出一道陡坡
    const t = (r - DISC) / (R - DISC);
    const crest = 0.15 + 0.02 * noise(a * 2.2 + 9, 3) + (R - 0.8) * 0.35;
    const outer = Math.pow(
      clamp(1 - Math.pow(clamp((t - 0.36) / 0.64), 2.3)),
      0.52,
    );
    const wall = smooth(-0.05, 0.36, t);
    const rim = crest * outer * mix(0.34, 1, wall);
    // 印面：很浅的一只碟子，靠边一圈细棱
    const ring =
      0.02 * Math.exp(-Math.pow((r - 0.485) / 0.013, 2)) -
      0.008 * Math.exp(-Math.pow((r - 0.52) / 0.02, 2));
    const dish = 0.051 + 0.016 * Math.pow(r / DISC, 2) + ring;
    const h = t > -0.05 ? Math.max(rim, dish) : dish;
    height[i] =
      h +
      0.0085 * (noise(u * 4.2 + 5, v * 4.2 + 1) - 0.5) +
      0.0026 * (noise(u * 15 + 2, v * 15 + 8) - 0.5);
  }

// 盒式模糊三遍，近似高斯；抹掉棱角，也用来估算凹处的暗
function blur(source, radius) {
  let from = Float32Array.from(source);
  for (let pass = 0; pass < 3; pass += 1)
    for (const [step, line] of [
      [1, N],
      [N, 1],
    ]) {
      const to = new Float32Array(N * N);
      for (let l = 0; l < N; l += 1) {
        let sum = 0;
        const index = (k) => l * line + clamp(k, 0, N - 1) * step;
        for (let k = -radius; k <= radius; k += 1) sum += from[index(k)];
        for (let k = 0; k < N; k += 1) {
          to[index(k)] = sum / (2 * radius + 1);
          sum += from[index(k + radius + 1)] - from[index(k - radius)];
        }
      }
      from = to;
    }
  return from;
}
const h = blur(height, 4);
const wide = blur(height, 34);

const unit = (x, y, z) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const key = unit(-0.62, -0.5, 0.62);
const half = unit(key[0], key[1], key[2] + 1);
const soft = unit(-0.25, -0.72, 0.9);
// 从暗到亮的四档蜡色：Logo 的杏橙往两头推
const ramp = [
  [0, [112, 42, 18]],
  [0.3, [172, 76, 38]],
  [0.58, [217, 116, 66]],
  [0.82, [238, 152, 104]],
  [1, [252, 196, 156]],
];
const shade = (v) => {
  const t = clamp(v);
  const k = ramp.findIndex(([stop]) => stop >= t);
  if (k <= 0) return ramp[0][1];
  const [a, from] = ramp[k - 1];
  const [b, to] = ramp[k];
  return from.map((c, j) => mix(c, to[j], (t - a) / (b - a)));
};

const pixels = Buffer.alloc(N * N * 4);
for (let y = 1; y < N - 1; y += 1)
  for (let x = 1; x < N - 1; x += 1) {
    const i = at(x, y);
    if (!inside[i]) continue;
    const k = N / 4;
    const n = unit(
      -(h[i + 1] - h[i - 1]) * k,
      -(h[i + N] - h[i - N]) * k,
      1 / 2.1,
    );
    const lit = n[0] * key[0] + n[1] * key[1] + n[2] * key[2];
    const fill = Math.max(0, n[0] * soft[0] + n[1] * soft[1] + n[2] * soft[2]);
    // 蜡是半透的：背光面不会死黑；凹处比周围暗一点
    const wrap = (lit + 0.42) / 1.42;
    const cave = clamp((wide[i] - h[i]) * 7, 0, 0.3);
    const u = (x / (N - 1)) * 2 - 1;
    const v = (y / (N - 1)) * 2 - 1;
    const pressed = 1 - smooth(DISC - 0.05, DISC + 0.03, Math.hypot(u, v));
    const base = shade(0.1 + 0.62 * wrap + 0.16 * fill - cave - 0.2 * pressed);
    const spark = Math.max(0, n[0] * half[0] + n[1] * half[1] + n[2] * half[2]);
    const shine =
      0.42 * Math.pow(spark, 70) * (1 - 0.72 * pressed) +
      0.13 * Math.pow(spark, 14) * (1 - 0.5 * pressed);
    const glow = [255, 240, 222];
    for (let c = 0; c < 3; c += 1)
      pixels[i * 4 + c] = Math.round(
        clamp(mix(base[c], glow[c], clamp(shine)), 0, 255),
      );
    pixels[i * 4 + 3] = Math.round(inside[i] * 255);
  }

const here = path.dirname(fileURLToPath(import.meta.url));
async function save(name, image, options) {
  const { size, width, height } = await image
    .webp({ effort: 6, ...options })
    .toFile(path.join(here, name));
  console.log(`${name} ${width}×${height} ${(size / 1024).toFixed(1)}KB`);
}
const raw = (data, width, height) =>
  sharp(data, { raw: { width, height, channels: 4 } });

await save(
  'seal.webp',
  raw(pixels, N, N).resize(OUT, OUT, { kernel: 'lanczos3' }),
  {
    quality: 86,
    alphaQuality: 92,
  },
);

// 首尾相接的噪声：格点按周期取
const tiled = (x, y, period, seed) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const u = smooth(0, 1, x - ix);
  const v = smooth(0, 1, y - iy);
  const p = (i, j) =>
    hash(
      ((i % period) + period) % period,
      (((j % period) + period) % period) + seed,
    );
  return mix(
    mix(p(ix, iy), p(ix + 1, iy), u),
    mix(p(ix, iy + 1), p(ix + 1, iy + 1), u),
    v,
  );
};
const octaves = (x, y, size, cells, seed) =>
  [0, 1, 2].reduce((sum, i) => {
    const k = cells * 2 ** i;
    return (
      sum + tiled((x / size) * k, (y / size) * k, k, seed + i * 31) / 2 ** i
    );
  }, 0) / 1.75;

const T = 256;
const grain = Buffer.alloc(T * T * 4);
const gaps = Buffer.alloc(T * T * 4);
for (let y = 0; y < T; y += 1)
  for (let x = 0; x < T; x += 1) {
    const i = (y * T + x) * 4;
    const fibre = octaves(x, y, T, 128, 5);
    grain.set(
      [72, 56, 38, Math.round(255 * clamp((fibre - 0.36) * 0.075, 0, 0.034))],
      i,
    );
    // 大处有深有浅，小处漏几个针眼大的白点；不成片，字还得认得出
    const press = octaves(x, y, T, 7, 71);
    const pin =
      tiled((x / T) * 118, (y / T) * 118, 118, 33) * 0.6 +
      tiled((x / T) * 61, (y / T) * 61, 61, 12) * 0.4;
    const hole = smooth(0.2, 0.29, pin);
    gaps.set(
      [
        0,
        0,
        0,
        Math.round(255 * mix(0.2, clamp(0.62 + press * 0.62, 0.7, 1), hole)),
      ],
      i,
    );
  }
await save('grain.webp', raw(grain, T, T), { lossless: true });
await save('ink.webp', raw(gaps, T, T), { quality: 70, alphaQuality: 80 });

// 光：先画出几道边界，再化开；撒一点颗粒，放大到整屏也不起色带（本来就是糊的，画小一点就够）
async function rays(name, width, height, paths, blurX, blurY) {
  const drawn = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none"><filter id="b" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="${blurX} ${blurY}"/></filter><g filter="url(#b)">${paths.map(([d, o]) => `<path d="${d}" fill-opacity="${o}"/>`).join('')}</g></svg>`,
    ),
  )
    .ensureAlpha()
    .raw()
    .toBuffer();
  for (let i = 0; i < width * height; i += 1) {
    const a = drawn[i * 4 + 3];
    if (a)
      drawn[i * 4 + 3] = Math.round(
        clamp(a + (hash(i % width, Math.floor(i / width)) - 0.5) * 2, 0, 255),
      );
  }
  await save(name, raw(drawn, width, height), {
    quality: 60,
    alphaQuality: 82,
  });
}
await rays(
  'rays.webp',
  360,
  220,
  [
    ['M-20 54 120 10V121L-20 91z', 0.5],
    ['M-20 62 120 31v42L-20 80z', 0.62],
    ['M-20 83 120 86v26L-20 90z', 0.4],
  ],
  1.4,
  3.2,
);
await rays(
  'rays-down.webp',
  300,
  300,
  [['M51 1.4 80.1 7.6 116 104H16z', 1]],
  0.5,
  0.4,
);
