import test from 'node:test';
import assert from 'node:assert/strict';
import { story } from '../content/site/work-story/home-work.ts';
import {
  DELTA_E_LINE,
  PRICE_MAX,
  PRICE_MIN,
  belowMarginLine,
  breakEvenBoxes,
  dayLabel,
  flowOf,
  homeCopy,
  marginFloorPrice,
  marginOf,
  monthlyUnits,
  netPerBox,
  peakProfit,
  priceRemark,
  priceSpoken,
  priceView,
  proofVersions,
  rivals,
  sellDay,
  stockOptions,
  stockView,
} from '../content/site/work-story/home-project.ts';

void test('建议价 ¥128：每盒净赚 55.9、毛利率 43.7%、首月 520 盒、保本 176 盒', () => {
  const v = priceView(story.suggestedPrice);
  assert.equal(story.suggestedPrice, 128);
  assert.equal(v.net.toFixed(1), '55.9');
  assert.equal((v.margin * 100).toFixed(1), '43.7');
  assert.equal(v.units, 520);
  assert.equal(v.unitsLow, 442);
  assert.equal(v.unitsHigh, 608);
  assert.equal(Math.round(v.profit), 29078);
  assert.equal(v.breakEven, 176);
  assert.equal(breakEvenBoxes(128), 176);
  assert.equal(v.low, false);
  assert.deepEqual([v.cheaper, v.pricier, v.same], [5, 4, 0]);
  assert.equal(v.below?.name, '社区烘焙店');
  assert.equal(v.above?.price, 138);
});

void test('毛利线 35%：¥109 还在线下，¥110 起可以定', () => {
  assert.equal(story.marginLine, 0.35);
  assert.equal(marginFloorPrice, 110);
  assert.ok(belowMarginLine(109));
  assert.ok(!belowMarginLine(110));
  assert.equal((marginOf(109) * 100).toFixed(1), '34.9');
  for (let p = PRICE_MIN; p <= PRICE_MAX; p++) {
    assert.equal(belowMarginLine(p), p < marginFloorPrice, `price ${p}`);
    assert.equal(priceView(p).low, p < marginFloorPrice);
  }
});

void test('利润曲线在建议价附近是个平顶，三种说法各有其位', () => {
  assert.equal(Math.round(peakProfit), 29157);
  assert.ok((peakProfit - priceView(128).profit) / peakProfit < 0.03);
  assert.match(priceRemark(102), /走量，但每盒只赚 ¥31\.5，低于你定的 35% 毛利线。/);
  assert.equal(priceRemark(128), '这一段利润相差不到 3%，可以凭感觉定。');
  assert.match(priceRemark(110), /^刚过 35% 毛利线，首月利润比最高点少 \d+%。$/);
  assert.equal(priceRemark(141), `进了精品连锁的价位，销量预计掉到 ${monthlyUnits(141)} 盒。`);
  assert.equal(monthlyUnits(141), 412);
});

void test('竞品 9 款，价位都在价格带内；读屏文字带上紧挨着的两款', () => {
  assert.equal(rivals.length, 9);
  for (const r of rivals) {
    assert.ok(r.price >= PRICE_MIN && r.price <= PRICE_MAX, r.name);
    assert.ok(!/molis/i.test(r.name));
  }
  assert.equal(priceSpoken(128), '¥128，比社区烘焙店贵 ¥2，比精品连锁 · 轻享款便宜 ¥10');
  assert.equal(priceSpoken(126), '¥126，和社区烘焙店同价，比精品连锁 · 轻享款便宜 ¥12');
  assert.equal(priceView(168).above, null);
  assert.equal(priceView(98).below, null);
});

void test('成本和扣点来自故事底稿，不另写一份', () => {
  assert.equal(netPerBox(100), 100 * (1 - story.platformFee) - story.unitCost - story.shipping);
  assert.equal((netPerBox(100)).toFixed(1), '29.6');
});

void test('打样三版：B 版建议，C 版超出色差线，A 版烫金偏右', () => {
  assert.deepEqual(
    proofVersions.map((v) => v.id),
    ['A', 'B', 'C'],
  );
  assert.equal(DELTA_E_LINE, 3);
  const [a, b, c] = proofVersions;
  assert.ok(b.suggested && !a.suggested && !c.suggested);
  assert.ok(a.deltaE < DELTA_E_LINE && b.deltaE < a.deltaE && c.deltaE > DELTA_E_LINE);
  assert.ok(a.shift > 0 && b.shift === 0);
  assert.equal(c.checks.find((k) => k.label === '底色')?.state, 'bad');
  assert.equal(a.checks.find((k) => k.label === '烫金对位')?.state, 'warn');
  assert.ok(b.checks.every((k) => k.state === 'ok'));
  for (const v of proofVersions) {
    assert.equal(v.checks.length, 3);
    for (const m of v.marks) assert.ok(m.x > 0 && m.x < 600 && m.y > 0 && m.y < 330);
  }
});

void test('备货三档的现金占用：300 / 500 / 800 盒', () => {
  assert.deepEqual(
    stockOptions.map((o) => o.size),
    [300, 500, 800],
  );
  assert.equal(stockView(300, 128).cash, 17520);
  assert.equal(stockView(500, 128).cash, 29200);
  assert.equal(stockView(800, 128).cash, 46720);
});

void test('按 ¥128 估：300 盒第二周断货，500 盒月内卖完，800 盒首月后剩 280 盒', () => {
  const s300 = stockView(300, 128);
  assert.ok(s300.early);
  assert.equal(s300.when, '11/5 前后断货');
  assert.equal(s300.risk, '第二周可能断货，补货要 9 天。');
  assert.equal(s300.missed, 220);
  assert.equal(s300.monthNet, Math.round(300 * netPerBox(128)));

  const s500 = stockView(500, 128);
  assert.ok(!s500.early && s500.left === 0);
  assert.equal(s500.when, '11/19 前后卖完');
  assert.equal(s500.missed, 20);

  const s800 = stockView(800, 128);
  assert.equal(s800.left, 280);
  assert.equal(s800.risk, '首月后约剩 280 盒，压着 ¥16,352。');
  assert.equal(s800.monthNet, Math.round(520 * netPerBox(128)));
  assert.equal(s800.missed, 0);
});

void test('日子从开售日 10/24 往后数，跨月不出错', () => {
  assert.equal(dayLabel(0), '10/24');
  assert.equal(dayLabel(7), '10/31');
  assert.equal(dayLabel(8), '11/1');
  assert.equal(dayLabel(35), '11/28');
  assert.equal(dayLabel(69), '1/1');
  assert.equal(sellDay(208, 520), 7);
  assert.equal(sellDay(520, 520), 28);
});

void test('首页文案：三件事各有去处，状态句跟着件数变', () => {
  assert.deepEqual(Object.keys(homeCopy.items), ['pricing', 'proof', 'stock']);
  assert.equal(homeCopy.status(3).join(''), '今天有 3 件事等你拿主意，其余都在往前走。');
  assert.equal(homeCopy.status(0).join(''), '今天等你的事都定了。');
  assert.equal(homeCopy.date, '10/24 周六开售 · 还有 12 天');
  assert.equal(homeCopy.settled.pricing(127)[0], '定价 ¥127');
  assert.equal(homeCopy.settled.stock(500).join(' · '), '首批 500 盒 · 占用 ¥29,200 · 已排进本周烘焙');
  assert.deepEqual(flowOf, { pricing: 'presale', proof: 'art' });
  assert.equal(homeCopy.flow.presale.run(128), '写入 ¥128，生成中');
  assert.equal(homeCopy.weeks.launch - homeCopy.weeks.today, story.daysLeft);
  const text = JSON.stringify(homeCopy);
  assert.ok(!/molis-club/i.test(text));
  assert.ok(!text.includes('！'));
});
