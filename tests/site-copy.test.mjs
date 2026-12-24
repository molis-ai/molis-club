import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// 内容模块之间用不带扩展名的相对路径互相引用（给打包器用）；在 Node 里补上 .ts 再找
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier))
        return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});

const { alongGroups } = await import('../content/site/along.ts');
const { pieces, rooms } = await import('../content/site/exhibit.ts');
const media = JSON.parse(
  readFileSync(new URL('../app/_site/media.json', import.meta.url), 'utf8'),
);

void test('「关于」四间展厅：每件照片都有署名和压缩图，展厅名就是顶栏里的名字', () => {
  for (const [key, piece] of Object.entries(pieces)) {
    if (piece.medium === 'photo' || piece.medium === 'ai') {
      assert.ok(media[key], `展品 ${key} 在 media.json 里没有压缩图`);
      assert.ok(piece.alt, `展品 ${key} 没有替代文字`);
    }
    if (piece.medium === 'photo')
      assert.ok(piece.by, `照片 ${key} 没有写摄影者（Unsplash 署名）`);
  }
  // 挑来的照片（ex- 开头）都挂进了展厅
  for (const key of Object.keys(media).filter((name) => name.startsWith('ex-')))
    assert.ok(key in pieces, `${key} 压缩了，却没有展签`);
  assert.deepEqual(
    rooms.map((room) => room.name),
    ['认识我们', '我们相信什么', '文章', '沿途'],
  );
});

void test('沿途目录：每件有示意图、英文名和一句白话，每组挂着一件展品', () => {
  const read = (path) =>
    readFileSync(
      new URL(`../app/(site)/along-the-way/${path}`, import.meta.url),
      'utf8',
    );
  // glyphs.tsx 是 TSX，Node 读不了，按键名核对：每件尝试都画了一个
  const drawn = new Set(
    [
      ...read('glyphs.tsx').matchAll(/^ {2}(?:'([^']+)'|([^\s:'(]+)): \(/gm),
    ].map((match) => match[1] ?? match[2]),
  );
  for (const group of alongGroups)
    for (const item of group.items) {
      assert.ok(drawn.has(item.name), `${item.name} 没有示意图`);
      assert.ok(item.plain, `${item.name} 没有一句白话`);
      if (/[一-鿿]/.test(item.name))
        assert.ok(item.en, `${item.name} 只有中文名，缺英文名`);
    }
  // 页面里按组号挂图：八组各一件，都有展签
  const hung = Object.fromEntries(
    [...read('page.tsx').matchAll(/'(A\.\d)': \{ name: '([\w-]+)'/g)].map(
      (match) => [match[1], match[2]],
    ),
  );
  assert.deepEqual(
    Object.keys(hung),
    alongGroups.map((group) => group.no),
  );
  for (const name of Object.values(hung))
    assert.ok(name in pieces, `${name} 挂在目录里，却没有展签`);
});
