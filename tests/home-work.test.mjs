import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BURST_AT,
  agents,
  assistantCase,
  builderCase,
  chapterIndexForProgress,
  chapterLocal,
  cosmosLanes,
  fragments,
  homeChapters,
  imCase,
  typedSlice,
} from '../content/site/home-work.ts';

void test('四段章节连续覆盖 0..1，落点全部落在各自区间内', () => {
  assert.equal(homeChapters.length, 4);
  assert.equal(homeChapters[0].range[0], 0);
  assert.equal(homeChapters.at(-1)?.range[1], 1);
  for (let i = 0; i < homeChapters.length; i++) {
    const [start, end] = homeChapters[i].range;
    assert.ok(start < end, `chapter ${i} range`);
    assert.ok(
      homeChapters[i].settle > start && homeChapters[i].settle < end,
      `chapter ${i} settle inside range`,
    );
    assert.equal(chapterIndexForProgress(homeChapters[i].settle), i);
    if (i > 0) {
      assert.equal(start, homeChapters[i - 1].range[1], `chapter ${i} contiguous`);
    }
  }
  const [bStart, bEnd] = homeChapters[2].range;
  assert.ok(BURST_AT > bStart && BURST_AT < homeChapters[2].settle && homeChapters[2].settle < bEnd);
});

void test('插件宇宙 6 条轨道共 24 座独立工作台，包含中心发布彩排台、破圈提示词且无重复 id', () => {
  assert.equal(cosmosLanes.length, 6);
  const cards = cosmosLanes.flat();
  const ids = cards.map((c) => c.id);
  assert.equal(ids.length, 24);
  assert.equal(new Set(ids).size, 24);
  assert.ok(cosmosLanes[3].some((c) => c.id === 'war'));
  for (const c of cards) {
    assert.ok(c.tag.length > 0, `card ${c.id} has tag`);
    assert.ok(c.prompt.length > 8, `card ${c.id} has creation prompt`);
  }
  assert.equal(builderCase.uiAgents.length, 3);
  assert.equal(builderCase.tracks.length, 4);
});

void test('影响面 7 件自动推进加 1 件人类拍板，窗内角色不带多余品牌前缀', () => {
  assert.equal(imCase.impact.length, 8);
  assert.equal(imCase.impact.filter((n) => 'decision' in n).length, 1);
  for (const a of Object.values(agents)) {
    assert.ok(!a.name.includes('Molis'), `agent ${a.name} should not prefix Molis`);
  }
  assert.equal(fragments.length, 15);
  assert.equal(builderCase.syncCells.length, 8);
  assert.equal(assistantCase.watch.length, 3);
  assert.equal(assistantCase.timeline.length, 3);
  assert.equal(assistantCase.memoryLearn.scopes.length, 2);
  assert.equal(assistantCase.gate.options.length, 3);
  assert.equal(chapterLocal(homeChapters[1].range[0], 1), 0);
  assert.equal(chapterLocal(homeChapters[1].range[1], 1), 1);
  assert.equal(typedSlice(imCase.command, 0), '');
  assert.equal(typedSlice(imCase.command, 1), imCase.command);
});
