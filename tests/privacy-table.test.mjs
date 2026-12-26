import test from 'node:test';
import assert from 'node:assert/strict';
import { privacy, privacyTable } from '../content/site/privacy.ts';

void test('隐私对照表的三列就是标题里的三个问题', () => {
  assert.equal(`${privacyTable.columns.join('，')}。`, privacy.title);
});

void test('隐私对照表每一格都是对应段落里的原话', () => {
  for (const { name, section, cells } of privacyTable.rows) {
    assert(privacy.sections[section - 1], name);
    assert.equal(cells.length, 3, name);
    for (const quotes of cells) {
      assert(quotes.length > 0, name);
      for (const { from, text } of quotes)
        assert(
          privacy.sections[from - 1].paragraphs.some((paragraph) =>
            paragraph.includes(text),
          ),
          `${name}：第 ${from} 节里没有这句原话「${text}」`,
        );
    }
  }
});
