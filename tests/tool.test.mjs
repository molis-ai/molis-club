import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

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

const { fileSize, isEnglish, sentenceAt, sheet, tally, wordAt } =
  await import('../app/(site)/tool/sense.ts');
const {
  letter,
  toolBar,
  toolEnd,
  toolErrand,
  toolHero,
  toolReach,
  translationOf,
  words,
} = await import('../content/site/tool.ts');

const cut = (text, span) => span && text.slice(span.start, span.end);
const paragraph = letter.paragraphs[0].map(([en]) => en).join(' ');

void test('停在哪个字上，就取那个词、那句话', () => {
  const at = paragraph.indexOf('seedlings') + 3;
  assert.equal(cut(paragraph, wordAt(paragraph, at)), 'seedlings');
  assert.equal(
    cut(paragraph, sentenceAt(paragraph, at)),
    letter.paragraphs[0][0][0],
  );
  const gate = paragraph.indexOf('gate');
  assert.equal(
    cut(paragraph, sentenceAt(paragraph, gate)),
    letter.paragraphs[0][1][0],
  );
  // 停在空格和句末，取左边最近的词；没有词就什么都没有
  assert.equal(cut('ten? ', wordAt('ten? ', 4)), 'ten');
  assert.equal(wordAt('。，', 1), null);
  assert.equal(sentenceAt('   ', 1), null);
});

void test('统计和合计都是真算的', () => {
  assert.deepEqual(tally('周六 here'), [7, 6, 2, 1]);
  assert.deepEqual(tally('👍🏽').slice(0, 1), [2]);
  assert.equal(isEnglish('Could you bring the seedlings?'), true);
  assert.equal(isEnglish('光标在哪里，软件就在哪里。'), false);
  const book = sheet(letter.rows);
  assert.equal(book.pots, 36);
  assert.equal(book.sum, '143.00');
  assert.deepEqual(
    book.lines.map((line) => line.sum),
    ['54.00', '24.00', '15.00', '50.00'],
  );
  // 0.1 + 0.2 这样的数也不留误差
  assert.equal(
    sheet([
      { zh: '甲', pots: 1, price: 0.1 },
      { zh: '乙', pots: 1, price: 0.2 },
    ]).sum,
    '0.30',
  );
  assert.equal(fileSize(300), '1 KB');
  assert.equal(fileSize(1_240_000), '1.2 MB');
});

void test('信里每个词、每句话都备好了译文', () => {
  const all = [
    letter.subject[0],
    letter.hello[0],
    paragraph,
    letter.paragraphs[1][0][0],
    ...letter.rows.map((row) => row.en),
    letter.closing[0],
  ];
  for (const word of new Set(
    all
      .join(' ')
      .toLowerCase()
      .match(/[a-z]+/g),
  )) {
    if (word !== 'lin') assert.ok(words[word], word);
  }
  for (const [en, zh] of [...letter.paragraphs.flat(), letter.closing]) {
    assert.equal(translationOf(en), zh);
  }
  assert.match(
    translationOf(
      [paragraph, letter.rows.map((row) => row.en).join(' ')].join(' '),
    ),
    /番茄 12 盆[\s\S]+草莓 10 盆/,
  );
  assert.equal(
    translationOf(paragraph),
    letter.paragraphs[0].map(([, zh]) => zh).join(''),
  );
  assert.equal(translationOf('not in the letter at all'), null);
  assert.equal(
    translationOf('bring the seedlings to the plant'),
    letter.paragraphs[0][0][1],
  );
});

void test('页面不说没做到的事', () => {
  const said = JSON.stringify([
    toolHero,
    toolReach,
    toolErrand,
    toolEnd,
    toolErrand.reply(36, '143.00'),
    toolBar,
  ]);
  assert.doesNotMatch(
    said,
    /下载|github|立即|自动发送|已发送|替你发|记住一切|颠覆|重新定义/i,
  );
  assert.match(said, /还没有公开提供安装包/);
  assert.match(said, /计划成为 Molis Work 的基础能力/);
  assert.match(said, /界面是设计稿/);
});

void test('四幕所需图片齐全且无冗余孤儿资产，首屏图不超过 500 KB', () => {
  const dir = new URL('../public/site/tool/', import.meta.url);
  const size = (name) => statSync(new URL(name, dir)).size;
  for (const name of ['table', 'desk', 'garden']) {
    for (const tail of ['.webp', '-s.webp', '-loose.webp', '-map.png']) {
      assert.ok(existsSync(new URL(`${name}${tail}`, dir)), name + tail);
    }
  }
  assert.ok(size('dusk.webp') < 300_000, 'dusk.webp');
  assert.ok(existsSync(new URL('menu.webp', dir)), 'menu.webp');
  assert.equal(
    readdirSync(dir).filter((f) => !f.startsWith('.')).length,
    14,
    '保留 14 张必要素材（三幕画作各 4 张 + dusk.webp + menu.webp）',
  );
  assert.ok(
    ['table.webp', 'table-s.webp', 'table-loose.webp', 'table-map.png']
      .map(size)
      .reduce((a, b) => a + b) < 500_000,
  );
});
