// node pack.mjs <画好的 PNG 所在目录>：收成页面用的 webp，放进 public/site/drop-agent/。没画好的跳过。
import { createRequire } from 'node:module';
import { access } from 'node:fs/promises';
const sharp = createRequire(new URL('../../../../package.json', import.meta.url))('sharp');
const dir = process.argv[2];
const out = decodeURIComponent(new URL('../../../../public/site/drop-agent/', import.meta.url).pathname);
const names = { hero: 'morning', turn: 'forenoon', copy: 'noon', away: 'dusk', night: 'night' };
let total = 0;
const save = async (from, to, width, quality) => {
  if (!(await access(from).then(() => 1, () => 0))) return console.log('还没有', to);
  const { size } = await sharp(from).resize(width).webp({ quality, effort: 6, smartSubsample: true }).toFile(`${out}${to}.webp`);
  total += size;
  console.log(to, size);
};
for (const [view, hour] of Object.entries(names)) for (const size of ['', '-m', '-s']) if (hour !== 'night' || size !== '-m') await save(`${dir}/art-${view}${size}.png`, hour + size, null, 82);
await save(`${dir}/sea/full.png`, 'sea', 960, 84);
await save(`${dir}/coast.png`, 'coast', 960, 82);
console.log('合计', total);
