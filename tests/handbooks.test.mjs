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
      export { locate, lookup } from './app/(site)/docs/outline';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});
const { guides, screens, locate, lookup } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

void test('四个产品锚点直接进入第一课，各课与步骤地址唯一，文中的互相引用有落点', () => {
  assert.deepEqual(
    guides.map((g) => g.id),
    ['work', 'cli', 'molis-link', 'drop-agent'],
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
