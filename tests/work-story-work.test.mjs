import test from 'node:test';
import assert from 'node:assert/strict';
import {
  agents,
  clamp,
  homeChapters,
  homeWorkMeta,
  lerp,
  people,
  seg,
  story,
  yuan,
} from '../content/site/work-story/home-work.ts';
import { galleryCards } from '../content/site/work-story/home-gallery.ts';

void test('首页五章顺序固定，每章有名字和一句话', () => {
  assert.deepEqual(
    homeChapters.map((c) => c.id),
    ['arrival', 'ripple', 'builder', 'gallery', 'assistant'],
  );
  for (const chapter of homeChapters) {
    assert.ok(chapter.name.length > 0, `${chapter.id} 有章名`);
    assert.ok(chapter.line.endsWith('。'), `${chapter.id} 的一句话以句号收尾`);
  }
  assert.match(homeWorkMeta.statement, /重新定义/);
  assert.equal(homeWorkMeta.subline, '人和 AI 共用的沉浸式工作空间。');
});

void test('故事事实前后一致：日期、人数、成本和毛利线', () => {
  const day = (text) => Number(text.match(/\/(\d+)/)[1]);
  assert.equal(day(story.launch) - day(story.today), story.daysLeft);
  assert.equal(Object.keys(people).length, 5);
  assert.equal(people.me.name, '我');
  for (const agent of Object.values(agents)) {
    assert.ok(!agent.name.includes('Molis'), `${agent.name} 不带品牌前缀`);
  }
  // 建议价下的毛利高于我定的线
  const net = story.suggestedPrice * (1 - story.platformFee) - story.unitCost - story.shipping;
  assert.ok(net / story.suggestedPrice > story.marginLine);
  assert.equal(story.rippleCount, 8);
  assert.equal(story.corp.boxes, 200);
});

void test('对外文字里不出现仓库名', () => {
  const all = JSON.stringify({ homeChapters, homeWorkMeta, people, agents, story, galleryCards });
  assert.ok(!/molis-club/i.test(all));
});

void test('画廊八件插件各不相同，每件都有当初说的那句话', () => {
  assert.equal(galleryCards.length, 8);
  assert.equal(new Set(galleryCards.map((c) => c.id)).size, 8);
  assert.equal(new Set(galleryCards.map((c) => c.name)).size, 8);
  for (const card of galleryCards) {
    assert.ok(card.prompt.length > 16, `${card.id} 的那句话够具体`);
    assert.ok(!/点击|拖动试试|试试/.test(card.prompt), `${card.id} 不写操作教学`);
  }
});

void test('进度与金额的小工具', () => {
  assert.equal(clamp(1.4), 1);
  assert.equal(clamp(-0.2), 0);
  assert.equal(lerp(10, 20, 0.5), 15);
  assert.equal(seg(0.5, 0.25, 0.75), 0.5);
  assert.equal(seg(0.1, 0.25, 0.75), 0);
  assert.equal(yuan(29078), '¥29,078');
  assert.equal(yuan(58.4, 1), '¥58.4');
});

void test('各章讲的是同一件事：群里的八处、夜里的回信、定制单的预算对得上', async () => {
  const { rippleCase } = await import('../content/site/work-story/home-ripple.ts');
  const { night: nightEvents, knots } = await import('../content/site/work-assistant.ts');
  const { BUDGET, BASE_QTY } = await import('../content/site/work-story/home-builder.ts');
  const { marginOf } = await import('../content/site/work-story/home-project.ts');

  // 群聊里牵连的处数就是故事里的八处，其中有夜里要回头核对的「预售页」
  assert.equal(rippleCase.items.length, story.rippleCount);
  assert.ok(rippleCase.items.some((item) => item.name.includes('预售页')));
  const night = JSON.stringify([nightEvents, knots]);
  assert.ok(night.includes('预售页'), '个人助理回头核对的是预售页');
  assert.ok(night.includes(story.corp.promise), '回信里的到货日和故事一致');

  // 下午那张企业定制单：盒数和预算三章共用
  assert.equal(BUDGET, story.corp.budget);
  assert.equal(BASE_QTY, story.corp.boxes);
  assert.ok(night.includes(`${story.corp.boxes} 盒`));

  // 首页建议的定价在我定的毛利线之上
  assert.ok(marginOf(story.suggestedPrice) > story.marginLine);
});
