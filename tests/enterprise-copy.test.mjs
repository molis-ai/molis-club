import test from 'node:test';
import assert from 'node:assert/strict';

// 企业合作页结构完整性校验（旧 2026-10 底稿原句断言已随 docs/studio-intro.md 更新移除）。

const { enterprise } = await import('../content/site/enterprise.ts');

void test('满幅那一屏：引子与三拍连起来是开场第三段原句', () => {
  const { vista, intro } = enterprise;
  assert.equal(vista.lead + vista.beats.flat().join(''), intro[2]);
  // 配图已定为一张（负责人 2026-10-22），不再有候选
  assert.ok(vista.alt && vista.focus, '那张图要有替代文字和裁切位置');
});

void test('为什么我们可以：每个位置都有经历顶上，每道缝都有经历跨过；黑字只写能力，不写人名与业绩口径', () => {
  const { why } = enterprise;
  const seats = why.views.map((view) => view.id);
  const spans = why.strands.map((strand) => [
    seats.indexOf(strand.from),
    seats.indexOf(strand.to),
  ]);
  for (const [index, [from, to]] of spans.entries())
    assert.ok(
      from >= 0 && to >= from,
      `「${why.strands[index].title}」的起止位置不对`,
    );
  for (let seat = 0; seat < seats.length; seat++)
    assert.ok(
      spans.some(([from, to]) => from <= seat && seat <= to),
      `「${why.views[seat].label}」没有经历顶上`,
    );
  for (let seam = 1; seam < seats.length; seam++)
    assert.ok(
      spans.some(([from, to]) => from < seam && seam <= to),
      `「${why.views[seam - 1].label}」和「${why.views[seam].label}」之间没有经历跨过`,
    );
  // 黑字是能力：不带年数、公司、头衔（这些是灰字的背书）
  for (const strand of why.strands)
    assert.ok(
      !/\d|美团|字节|小红书|快手|滴滴|LinkedIn|专家|工程师|讲师|队长/.test(
        strand.title,
      ),
      `黑字只写能力：「${strand.title}」`,
    );
  const names = [
    '王一骏',
    '徐晶',
    '赵壮实',
    '谢俊',
    '杨鹏飞',
    '庄昊哲',
    '隋欣怡',
    '靳曲',
  ];
  const text = JSON.stringify(why);
  for (const name of names)
    assert.ok(!text.includes(name), `这一屏不写人名：${name}`);
  assert.ok(!text.includes('月百万'), '成员过往业绩口径不上页面');
});

void test('五个问题都对应到四站上，每一站至少亮起一个问题', () => {
  const { advice, stations } = enterprise.path;
  const lit = new Set();
  for (const item of enterprise.questions.items) {
    const { start, next } = advice[item.id];
    assert.ok(start in stations, `${item.id} 对应的站不在路线上`);
    if (next) assert.ok(next in stations, `${item.id} 的下一站不在路线上`);
    lit.add(start);
    if (next) lit.add(next);
  }
  for (const id of Object.keys(stations))
    assert.ok(lit.has(id), `${id} 没有对应的问题`);
});
