import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { build } from 'esbuild';
import sharp from 'sharp';

// 走和文档相同的 TypeScript、JSON 和路由引用，不另存第二份目录。
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { guides } from './content/site/handbooks';
      export { default as screens } from './content/site/handbooks/screens.json';
      export { plain } from './content/site/handbooks/types';
      export {
        highlight,
        isAddress,
        locate,
        lookup,
        shelve,
      } from './app/(site)/docs/outline';
      export { tokens } from './app/(site)/docs/shell';
      export * from './app/(site)/docs/focus';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});
const {
  guides,
  screens,
  plain,
  highlight,
  isAddress,
  locate,
  lookup,
  shelve,
  tokens,
  around,
  isNarrow,
  lookOnDesktop,
  lookOnPhone,
  sizeOf,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

const blocksOf = (kind) =>
  guides
    .flatMap((guide) => guide.lessons)
    .flatMap((lesson) => lesson.sections)
    .flatMap((section) => section.blocks)
    .filter((block) => typeof block === 'object' && kind in block);

void test('三个产品锚点直接进入第一课，CLI 锚点归在 Work 内，各课与步骤地址唯一，文中的互相引用有落点', () => {
  assert.deepEqual(
    guides.map((g) => g.id),
    ['work', 'molis-link', 'drop-agent'],
  );
  const anchors = new Set();
  const links = [];
  for (const guide of guides) {
    assert.equal(guide.lessons[0].id, guide.id);
    assert(
      guide.lessons[0].sections.some((s) => s.blocks.some((b) => b.image)),
    );
    assert(guide.lessons.some((l) => l.group === '常见问题'));
    for (const lesson of guide.lessons) {
      links.push(...(lesson.actions ?? []));
      for (const section of lesson.sections) {
        for (const block of section.blocks)
          if (block.links) links.push(...block.links);
      }
      const ids = [
        lesson.id,
        ...lesson.sections.map((s) => lesson.id + '-' + s.key),
      ];
      for (const id of ids) {
        assert(!anchors.has(id), '重复地址 ' + id);
        anchors.add(id);
        assert.equal(locate(id).lesson, lesson);
        assert.equal(locate(id).guide, guide);
      }
    }
  }
  for (const [, href] of links)
    if (href.startsWith('#')) assert(anchors.has(href.slice(1)), href);
  assert.equal(locate('unavailable').lesson.id, 'work');
  // 顶栏用的两个短地址，和手册里没有的锚点（跳到主要内容）
  for (const [alias, id] of [
    ['link', 'molis-link'],
    ['drop', 'drop-agent'],
  ]) {
    assert(!anchors.has(alias));
    assert.equal(locate(alias).lesson.id, id);
  }
  assert(!isAddress('main'));
});

void test('命令和操作可跨手册搜索，结果定位到所在步骤', () => {
  for (const [term, id] of [
    ['  MoLis-work  plugin   dev tide  ', 'cli-run'],
    ['plugin pack tide', 'cli-pack-file'],
    ['Molis Link 辅助功能', 'molis-link-access'],
    ['ocr.md 对照原文', 'drop-agent-ocr-compare'],
    ['Goals 随手备注', 'work-goals-note'],
  ]) {
    const hits = lookup(term);
    assert(
      hits.some((hit) => hit.id === id),
      term + ' 应能找到 ' + id,
    );
    assert.equal(
      new Set(hits.map((h) => locate(h.id).lesson.id)).size,
      hits.length,
    );
  }
  assert.deepEqual(lookup('unavailable-command-no-hit'), []);
  for (const [command, step] of [
    ['plugin create', 'cli-create'],
    ['molis-work plugin dev tide', 'cli-run'],
    ['plugin pack', 'cli-pack-file'],
    ['plugin install', 'cli-pack-install'],
    ['molis-work service status', 'cli-help-host'],
  ])
    assert.equal(lookup(command)[0]?.id, step, command);
  assert.equal(lookup('').length, guides.flatMap((g) => g.lessons).length);
});

void test('搜索结果带着命中的那句话或那条命令，按产品分组', () => {
  const [run] = lookup('molis-work plugin dev tide');
  assert.deepEqual(run.line, {
    text: 'node "$work_cli" plugin dev tide --locale zh > result.json',
    code: true,
  });
  assert.equal(
    lookup('只在工作日开放')[0].line.text,
    '松林书屋只在工作日开放，南街画室周末不开。',
  );
  // 只中了标题时给开头一句，不留空
  for (const hit of lookup('')) assert(hit.line.text.length > 0, hit.id);
  const shelves = shelve(lookup('回访'));
  assert.equal(new Set(shelves.map((s) => s.guide)).size, shelves.length);
  assert.equal(shelves.flatMap((s) => s.hits).length, lookup('回访').length);
  assert.deepEqual(highlight('node plugin dev tide', 'Plugin  dev'), [
    'node ',
    'plugin dev',
    ' tide',
  ]);
  assert.deepEqual(highlight('plugin a.b dev', 'dev a.b'), [
    'plugin ',
    'a.b',
    ' ',
    'dev',
    '',
  ]);
});

void test('命令上色后一字不差，正文里的标记成对，去掉标记不出现在搜索里', () => {
  for (const { copy, shell } of blocksOf('copy')) {
    if (!shell) continue;
    for (const line of copy.split('\n')) {
      assert.equal(
        tokens(line)
          .map(([, text]) => text)
          .join(''),
        line,
      );
      assert.equal(line, line.trim());
    }
  }
  const words = JSON.stringify(
    guides.map(({ lessons }) => lessons),
    (key, value) => (key === 'copy' ? undefined : value),
  );
  for (const text of words.match(/"[^"]*`[^"]*"/g) ?? [])
    assert.equal(text.split('`').length % 2, 1, text);
  assert.equal(plain('把 `tide` 留下'), '把 tide 留下');
  for (const hit of lookup('pdf.md')) assert(!hit.line.text.includes('`'));
});

void test('截图上的橙框都在图内，放大后看得见，目录小图没有过期', async () => {
  for (const screen of blocksOf('image')) {
    const [W, H] = sizeOf(screen);
    assert(screen.focus.length > 0, screen.image + ' 没有标定');
    for (const stop of screen.focus) {
      for (const [x, y, w, h] of stop.boxes) {
        assert(x >= 0 && y >= 0 && w > 0 && h > 0, screen.image);
        assert(x + w <= 100 && y + h <= 100, screen.image);
      }
      // 手机截图本来就能读，不做就地放大
      if (isNarrow(screen)) continue;
      const mark = around(stop.boxes, [W, H]);
      for (const look of [lookOnDesktop, lookOnPhone]) {
        const { x, y, w, h } = look(screen, stop);
        assert(x >= 0 && y >= 0 && x + w <= W + 1 && y + h <= H + 1);
        // 手机上装不下的宽标记允许露出一端，高度必须完整
        assert(y <= mark.y + 1 && y + h >= mark.y + mark.h - 1, screen.image);
        const shown = Math.min(x + w, mark.x + mark.w) - Math.max(x, mark.x);
        assert(shown >= (look === lookOnDesktop ? mark.w - 1 : mark.w * 0.6));
      }
    }
  }
  const { tiles, TILE, COLUMNS } =
    await import('../content/site/handbooks/thumbs.mjs');
  const sheet = sharp('app/(site)/docs/thumbs.webp').removeAlpha();
  const drawn = await tiles();
  const { data, info } = await sheet
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual(
    [info.width, info.height],
    [TILE[0] * COLUMNS, TILE[1] * Math.ceil(drawn.length / COLUMNS)],
  );
  drawn.forEach((tile, i) => {
    let gap = 0;
    for (let y = 0; y < TILE[1]; y++) {
      const row =
        (Math.floor(i / COLUMNS) * TILE[1] + y) * info.width +
        (i % COLUMNS) * TILE[0];
      for (let x = 0; x < TILE[0] * 3; x++)
        gap += Math.abs(data[row * 3 + x] - tile[y * TILE[0] * 3 + x]);
    }
    assert(
      gap / tile.length < 6,
      Object.keys(screens)[i] + ' 的目录小图过期，运行 thumbs.mjs',
    );
  });
});

void test('手册插图都有图注，WebP 尺寸与实物一致，练习材料可读', async () => {
  const pictures = new Set();
  for (const guide of guides) {
    for (const lesson of guide.lessons) {
      for (const section of lesson.sections) {
        for (const block of section.blocks) {
          if (!block.image) continue;
          assert(block.description.trim().length > 0);
          pictures.add(block.image);
        }
      }
    }
  }
  assert.deepEqual(pictures, new Set(Object.keys(screens)));
  for (const file of pictures) {
    const meta = await sharp(
      'public/site/handbooks/' + file + '.webp',
    ).metadata();
    assert.equal(meta.format, 'webp');
    assert.deepEqual([meta.width, meta.height], screens[file], file);
  }
  const venues = await readFile('public/site/handbooks/venues.txt', 'utf8');
  assert.equal(venues.split('周六可用').length - 1, 3);
  const photo = await sharp('public/site/handbooks/work-venues.png').metadata();
  assert.equal(photo.format, 'png');
});
