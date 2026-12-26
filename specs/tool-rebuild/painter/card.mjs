// 从画好的花园里取一块，印到桌上那张明信片上。node card.mjs <garden 的 full.png> <out.raw>
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
const sharp = createRequire(new URL('../../../package.json', import.meta.url))('sharp');
const [, , from, to] = process.argv;
await writeFile(to, await sharp(from).extract({ left: 560, top: 120, width: 1500, height: 900 }).resize(220, 132).removeAlpha().raw().toBuffer());
