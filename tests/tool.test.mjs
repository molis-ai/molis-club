import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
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

const {
  csv,
  evaluate,
  expressionIn,
  fileSize,
  isEnglish,
  sentenceAt,
  sheet,
  tally,
  tallyCells,
  tidy,
  toBeijing,
  toCm,
  wordAt,
} = await import('../app/(site)/tool/sense.ts');
const { peaks, RATE, record, SECONDS, wav } =
  await import('../app/(site)/tool/sound.ts');
const {
  goods,
  letter,
  ownWords,
  toolBar,
  toolDesk,
  toolEnd,
  toolErrand,
  toolHero,
  toolPlug,
  toolReach,
  toolResume,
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

void test('统计、整理空白、合计都是真算的', () => {
  assert.deepEqual(tally('周六 here'), [7, 6, 2, 1]);
  assert.deepEqual(tally('👍🏽').slice(0, 1), [2]);
  assert.equal(
    tidy('会议改到   周四  下午三点，  地点：  二楼'),
    '会议改到周四下午三点，地点：二楼',
  );
  assert.equal(tidy('two   words'), 'two words');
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
  assert.equal(
    csv([
      ['a', 'b,c'],
      ['"x"', 1],
    ]),
    'a,"b,c"\r\n"""x""",1',
  );
  assert.equal(fileSize(300), '1 KB');
  assert.equal(fileSize(1_240_000), '1.2 MB');
});

void test('算式只认真的算式，算得对', () => {
  for (const [text, sum, value] of [
    ['一共 12 + 8 + 6 + 10 盆。', '12 + 8 + 6 + 10', 36],
    ['一盆 143 ÷ 36 元', '143 ÷ 36', 3.97],
    ['要 3 × 4.5 元', '3 × 4.5', 13.5],
    ['先乘除 2 + 3 * 4 - 6 / 2', '2 + 3 * 4 - 6 / 2', 11],
  ]) {
    assert.equal(expressionIn(text), sum);
    assert.equal(evaluate(sum), value);
  }
  // 日期、编号、单个数字都不算
  for (const text of ['2026-12-25', '12/25', '36 盆', 'A4+B5', ''])
    assert.equal(expressionIn(text), '', text);
  assert.equal(expressionIn(toolPlug.note.sum), toolPlug.note.sum);
  assert.equal(evaluate(toolPlug.note.sum), 143);
  assert.equal(toCm(toolPlug.web.sum), '45.72 cm');
  // 五月的伦敦是夏令时，差七个小时
  assert.equal(toBeijing(toolPlug.mail.sum), '21:00');
});

void test('账本选到哪几格，就算那几格', () => {
  const { rows } = goods.ledger;
  assert.deepEqual(
    tallyCells(rows, [
      [0, 2],
      [4, 2],
    ]),
    { cells: 5, sum: 510.5, average: 102.1 },
  );
  // 倒着拖也一样；月份不是数，不算进去
  assert.deepEqual(
    tallyCells(rows, [
      [1, 2],
      [0, 0],
    ]),
    { cells: 4, sum: 316.5, average: 79.125 },
  );
});

void test('截下来的声音是一段真的 WAV', async () => {
  const sound = record();
  assert.equal(sound.length, RATE * SECONDS);
  assert.ok(sound.every((v) => Math.abs(v) <= 1));
  const loud = peaks(sound, 96);
  assert.ok(Math.max(...loud) > 0.4 && Math.min(...loud) < 0.05);
  const clip = Buffer.from(await wav(sound, 1, 2.5).arrayBuffer());
  assert.equal(clip.toString('latin1', 0, 4), 'RIFF');
  assert.equal(clip.toString('latin1', 8, 12), 'WAVE');
  assert.equal(clip.readUInt32LE(24), RATE);
  assert.equal(clip.readUInt32LE(40), 1.5 * RATE * 2);
  assert.equal(clip.length, 44 + 1.5 * RATE * 2);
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
  ))
    if (word !== 'lin') assert.ok(words[word], word);
  for (const [en, zh] of [...letter.paragraphs.flat(), letter.closing])
    assert.equal(translationOf(en), zh);
  // 整封信的译文里，那张清单不能丢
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
  for (const [zh, en] of Object.entries(ownWords)) {
    assert.ok(!isEnglish(zh) && isEnglish(en), zh);
    assert.equal(translationOf(zh), en);
  }
});

void test('页面不说没做到的事', () => {
  const said = JSON.stringify([
    toolHero,
    toolReach,
    toolErrand,
    toolEnd,
    toolErrand.reply(36, '143.00'),
    toolErrand.walked(90),
    toolDesk,
    toolResume,
    toolPlug,
    toolBar,
    goods,
  ]);
  assert.doesNotMatch(
    said,
    /下载|github|立即|自动发送|已发送|替你发|记住一切|颠覆|重新定义/i,
  );
  assert.match(said, /还没有公开提供安装包/);
  assert.match(said, /计划成为 Molis Work 的基础能力/);
  assert.match(said, /界面是设计稿/);
});

void test('画都在，首屏的图不超过 500 KB', () => {
  const size = (name) =>
    statSync(new URL(`../public/site/tool/${name}`, import.meta.url)).size;
  for (const name of ['table', 'desk', 'garden', 'bench', 'pots'])
    for (const tail of ['.webp', '-s.webp', '-loose.webp', '-map.png'])
      assert.ok(
        existsSync(
          new URL(`../public/site/tool/${name}${tail}`, import.meta.url),
        ),
        name + tail,
      );
  for (const name of [
    'lamp.webp',
    'lamp-s.webp',
    'lamp-off.webp',
    'lamp-map.png',
    'postcard.webp',
    'dusk.webp',
    'dusk-s.webp',
    'dusk-off.webp',
    'dusk-map.png',
  ])
    assert.ok(size(name) < 300_000, name);
  assert.ok(
    ['table.webp', 'table-s.webp', 'table-loose.webp', 'table-map.png']
      .map(size)
      .reduce((a, b) => a + b) < 500_000,
  );
});
