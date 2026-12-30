import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { nav, footer, showcase, aboutPhoto } from './content/site/nav';
      export { catalog } from './content/site/catalog';
      export { products } from './content/site/products';
      export { studio } from './content/site/studio';
      export { guides } from './content/site/handbooks';
      export * from './app/_site/shell/links';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});
const {
  nav,
  footer,
  showcase,
  aboutPhoto,
  catalog,
  products,
  studio,
  guides,
  productLinks,
  pageLinks,
  resourceLinks,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

void test('产品面板的介绍逐字取自底稿，每件产品一句', () => {
  const intro = read('docs/studio-intro.md');
  for (const { id, name } of catalog) {
    // 底稿还没写 Molis Tool，先对 products.ts 里那句
    if (id === 'tool') {
      assert.equal(showcase.tool.say, products.tool.what);
      continue;
    }
    // Molis Read 仍在开发中、尚未入底稿
    if (id === 'molis-read') {
      assert.ok(showcase['molis-read'].say.length > 0);
      continue;
    }
    // 底稿里仍写作 Molis Work Desktop，官网对外已统一为 Molis Work
    const heading = id === 'work' ? 'Molis Work Desktop' : name;
    const section = intro.split(`### ${heading}\n\n`)[1];
    assert.ok(section?.startsWith(showcase[id].say), `${name} 的介绍不是原句`);
  }
  assert.equal(footer.vision, '重造人与这个时代的相处方式。');
  assert.equal(studio.vision, '技术，回到人的尺度。');
});

void test('面板与菜单的图都在，尺寸和裁切对得上原图', async () => {
  for (const item of [...Object.values(showcase), aboutPhoto]) {
    const file = new URL(`public${item.src}`, root);
    assert.ok(existsSync(file), item.src);
    const { width, height } = await sharp(readFileSync(file)).metadata();
    assert.deepEqual([item.width, item.height], [width, height], item.src);
  }
  // 取景框 404×194、手机卡片 165×75（深色的铺满 175×85）：图放大裁切以后仍要铺满框，不露底
  for (const [id, { width, height, dark, panel, tile }] of Object.entries(
    showcase,
  ))
    for (const [crop, w, h] of [
      [panel, 404, 194],
      [tile, dark ? 175 : 165, dark ? 85 : 75],
    ]) {
      const left = 1 - (crop.x ?? 0);
      const down = 1 - (crop.y ?? 0);
      assert.ok(crop.zoom * left >= 1, `${id} 右边露底`);
      assert.ok(
        ((crop.zoom * w * height) / width) * down >= h,
        `${id} 下边露底`,
      );
    }
});

void test('导航顺序与分组，社区一类只收起不列出', () => {
  assert.deepEqual(
    [...productLinks, ...pageLinks, ...resourceLinks].map(({ href }) => href),
    [
      '/work',
      '/molis-read',
      '/molis-link',
      '/drop-agent',
      '/tool',
      '/enterprise',
      '/pricing',
      '/work-harness',
      '/changelog',
      '/docs',
      '/about',
    ],
  );
  // 「产品文档」里的直达用产品 ID 当锚点，要和手册一致；没有手册的不出现
  assert.deepEqual(
    guides.map(({ id }) => id),
    productLinks.map(({ id }) => id).filter((id) => showcase[id].chip),
  );
  assert.ok(!guides.some(({ id }) => id === 'tool' || id === 'molis-read'));
  assert.equal(nav.harness, 'Work Harness 评测');
});

void test('更新日志全文、手册正文、配图清单不进每一页的脚本', async () => {
  const { metafile } = await build({
    entryPoints: ['app/_site/shell/header.tsx', 'app/_site/shell/footer.tsx'],
    bundle: true,
    write: false,
    metafile: true,
    outdir: 'unused',
    platform: 'browser',
    format: 'esm',
    packages: 'external',
    loader: { '.css': 'empty' },
    logLevel: 'silent',
  });
  const inputs = Object.keys(metafile.inputs);
  assert.ok(inputs.includes('content/site/nav.ts'));
  for (const heavy of [
    'content/site/resources.ts',
    'content/site/handbooks',
    'content/site/studio.ts',
    'app/_site/media.json',
  ])
    assert.ok(!inputs.some((input) => input.startsWith(heavy)), heavy);
});
