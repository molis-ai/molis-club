import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAYS,
  RULE_DAY,
  STOP_MAX,
  advance,
  amountText,
  batchesLeft,
  breads,
  canAdvance,
  closedOn,
  dayAtStop,
  dayInfo,
  decemberPlan,
  decideRestock,
  ledger,
  lowItems,
  missing,
  moments,
  monthReport,
  nextFor,
  orderNo,
  ordersOn,
  reconcileShop,
  receiptsOn,
  reportNotes,
  resolve,
  restockAsks,
  restockPlan,
  sceneAt,
  shopMeta,
  shopStart,
  shopTabs,
  shopWorld,
  shortages,
  stockItems,
  stockOn,
  stopOfDay,
  uses,
} from '../content/site/work-cases/shop.ts';

const today = (who) => shopStart.orders.find((order) => order.who === who);

void test('小店：日子从 9 月 2 日周三排到 11 月 30 日周一，规矩立在一个周三', () => {
  assert.deepEqual([dayInfo(1).label, dayInfo(1).week], ['9 月 2 日', '周三']);
  assert.deepEqual([dayInfo(30).label, dayInfo(61).label], ['10 月 1 日', '11 月 1 日']);
  assert.deepEqual([dayInfo(DAYS).label, dayInfo(DAYS).week], ['11 月 30 日', '周一']);
  assert.equal(dayInfo(RULE_DAY).week, '周三');
  assert.equal(closedOn(RULE_DAY - 7), false);
  assert.equal(closedOn(RULE_DAY), true);
  assert.equal(closedOn(RULE_DAY + 7), true);
});

void test('小店：一张单按配方扣料，还能做几炉跟着变', () => {
  const need = uses([
    { id: 'croissant', n: 12 },
    { id: 'bagel', n: 6 },
  ]);
  assert.deepEqual(need, { flour: 1320, butter: 420, milk: 240, sugar: 102, yeast: 18 });
  assert.equal(batchesLeft(shopStart.stock, 'croissant'), 1, '酵母只剩 20 g，可颂只够一炉');
  assert.equal(batchesLeft({ ...shopStart.stock, yeast: 500 }, 'croissant'), 5, '补了酵母，卡在黄油上');
  assert.deepEqual(missing(shopStart.stock, uses([{ id: 'baguette', n: 12 }])), [{ id: 'yeast', short: 4 }]);
  assert.equal(amountText('butter', 1980), '1.9 kg', '往下取，跌破线的不写成 2.0');
  assert.equal(amountText('milk', 5400), '5.4 L');
  assert.equal(amountText('yeast', 20), '20 g');
});

void test('小店：今天八张单，书店那单缺酵母；做好一张，库存跟着降', () => {
  assert.equal(shopStart.orders.length, 8);
  assert.deepEqual(
    shopStart.orders.map((order) => order.status),
    ['picked', 'picked', 'picked', 'picked', 'ready', 'todo', 'todo', 'todo'],
  );
  const books = today('街角书店');
  assert.deepEqual(shortages(shopStart.orders, shopStart.stock), { [books.key]: [{ id: 'yeast', short: 12 }] });
  assert.equal(canAdvance(shopStart, books.key), false);
  assert.equal(advance(shopStart, books.key, 'me'), shopStart, '缺料的单做不了');

  const wang = today('王老师');
  const made = advance(shopStart, wang.key, 'me');
  assert.equal(made.stock.butter, 1980);
  assert.equal(made.stock.yeast, 12);
  assert.equal(made.orders.find((order) => order.key === wang.key).status, 'ready');
  assert.match(made.log[0].call, /^预订看板\.标记做好\(#\d{4}\)$/);
  assert.deepEqual(lowItems(shopStart.stock), ['yeast']);
  assert.deepEqual(lowItems(made.stock), ['butter', 'yeast'], '黄油跌破 2 kg');

  const picked = advance(made, wang.key, 'su');
  assert.equal(picked.orders.find((order) => order.key === wang.key).status, 'picked');
  assert.equal(picked.receipts.length, shopStart.receipts.length + 1, '到店付的单，取货时记一笔收款');
  assert.equal(picked.log[0].actor, 'su');
  assert.equal(advance(picked, wang.key, 'me'), picked, '取走的单不再动');
});

void test('小店：补货是待确认，同意酵母后书店那单不再缺料', () => {
  assert.deepEqual(restockAsks(shopStart), ['yeast']);
  assert.deepEqual(restockPlan('butter', 2), { id: 'butter', packs: 2, qty: 10000, cost: 860 });
  const agreed = decideRestock(shopStart, 'yeast', true);
  assert.equal(agreed.stock.yeast, 520);
  assert.deepEqual(shortages(agreed.orders, agreed.stock), {});
  assert.deepEqual(restockAsks(agreed), []);
  const refused = decideRestock(shopStart, 'yeast', false);
  assert.equal(refused.stock.yeast, 20);
  assert.deepEqual(restockAsks(refused), [], '拒绝过就不再问');
  assert.equal(decideRestock(refused, 'yeast', true), refused, '一件事只定一次');

  const butter = decideRestock(advance(shopStart, today('王老师').key, 'me'), 'butter', true, 2);
  assert.equal(butter.stock.butter, 1980, '黄油周二才到，库存先不变');
  assert.equal(butter.restock.butter.qty, 10000);
  assert.equal(stockItems.butter.today, false);
});

void test('小店：对账把订单和三路收款对上，差额、无单和未收各自列出来', () => {
  const base = reconcileShop(shopStart.orders, shopStart.receipts);
  assert.deepEqual([base.ok, base.diff, base.orphan, base.unpaid.length], [5, 1, 1, 2]);
  const gap = base.rows.find((row) => row.state === 'diff');
  assert.equal(gap.order.who, '楼上设计工作室');
  assert.equal(gap.diff, -18);
  assert.deepEqual(base.unpaid.map((order) => order.who), ['王老师', '小满妈妈']);

  const grouped = resolve(shopStart, gap.receipt.id, 'group');
  assert.equal(reconcileShop(grouped.orders, grouped.receipts, grouped.solved).diff, 0);
  assert.equal(grouped.orders.find((order) => order.customer === 'studio').amount, 246);
  assert.equal(grouped.learned.length, 1);

  const owed = resolve(shopStart, gap.receipt.id, 'owe');
  const after = reconcileShop(owed.orders, owed.receipts, owed.solved);
  assert.deepEqual([after.diff, after.owed], [0, 1]);

  const orphan = base.rows.find((row) => row.state === 'orphan');
  const recorded = resolve(shopStart, orphan.receipt.id, 'record');
  assert.equal(recorded.orders.length, 9);
  assert.equal(reconcileShop(recorded.orders, recorded.receipts).orphan, 0);
  assert.equal(resolve(shopStart, 'r1', 'group'), shopStart, '对上的不用改');
});

void test('小店：助理从最早的办起，苏禾从最晚的办起，缺料的谁也不碰', () => {
  assert.equal(nextFor(shopStart, 'assistant').who, '楼上设计工作室');
  assert.equal(nextFor(shopStart, 'su').who, '小满妈妈', '书店那单缺料，轮不到');
  let state = shopStart;
  for (let i = 0; i < 20; i++) {
    const order = nextFor(state, 'assistant');
    if (!order) break;
    state = advance(state, order.key, 'assistant');
  }
  assert.deepEqual(
    state.orders.filter((order) => order.status !== 'picked').map((order) => order.who),
    ['街角书店'],
  );
});

void test('小店：过去每一天的订单号连着排，付过的都对得上', () => {
  let last = 0;
  for (let day = 1; day <= DAYS; day++) {
    for (const order of ordersOn(day)) {
      assert.equal(order.no, last + 1);
      last = order.no;
    }
    if (day < DAYS) {
      const recon = reconcileShop(ordersOn(day), receiptsOn(day));
      assert.deepEqual([recon.diff, recon.orphan, recon.unpaid.length], [0, 0, 0], '第 ' + day + ' 天');
      for (const value of Object.values(stockOn(day))) assert.ok(value > 0);
    }
  }
  assert.equal(orderNo(7), '#0007');
  assert.equal(ordersOn(RULE_DAY).length, 0, '店休那天没有单');
  assert.ok(ordersOn(1).length >= 1);
});

void test('小店：桌上的东西只增不减，时间条和天数互相换得回来', () => {
  let size = 0;
  for (let day = 1; day <= DAYS; day++) {
    const scene = sceneAt(day);
    const now = scene.modules.length + scene.files.length + scene.people.length + scene.agents.length + scene.rules.length + scene.customers.length;
    assert.ok(now >= size, '第 ' + day + ' 天');
    size = now;
  }
  assert.deepEqual(sceneAt(1).modules, ['orders']);
  assert.deepEqual(sceneAt(1).files, []);
  assert.deepEqual(sceneAt(DAYS).modules, ['orders', 'stock', 'recon', 'crm', 'board']);
  assert.equal(sceneAt(62).modules.includes('board'), false);
  assert.equal(sceneAt(DAYS).rules.length, 2);
  moments.forEach((moment, i) => {
    assert.equal(dayAtStop(i * 100), moment.day);
    assert.equal(stopOfDay(moment.day), i * 100);
    assert.equal(sceneAt(moment.day).moment.id, moment.id);
  });
  let day = 0;
  for (let stop = 0; stop <= STOP_MAX; stop++) {
    assert.ok(dayAtStop(stop) >= day);
    day = dayAtStop(stop);
  }
  assert.equal(day, DAYS);
});

void test('小店：十一月的报告，每个数都从每天的账里加出来', () => {
  const report = monthReport();
  assert.equal(report.days.length, 30);
  assert.equal(report.revenue, report.days.reduce((sum, day) => sum + day.revenue, 0));
  assert.equal(report.revenue, report.mix.reduce((sum, row) => sum + row.revenue, 0));
  assert.equal(report.sold, report.mix.reduce((sum, row) => sum + row.units, 0));
  assert.ok(Math.abs(report.mix.reduce((sum, row) => sum + row.share, 0) - 1) < 1e-9);
  assert.deepEqual(report.days.filter((day) => day.closed).map((day) => day.date), [18, 25]);
  for (const day of report.days.filter((item) => item.closed)) assert.deepEqual([day.revenue, day.waste, day.orders], [0, 0, 0]);
  assert.equal(report.days.at(-1).preorder, shopStart.orders.reduce((sum, order) => sum + order.amount, 0));
  assert.equal(report.days.at(-1).orders, shopStart.orders.length);
  for (const day of report.days) assert.equal(day.revenue, ledger(day.day).revenue);
  assert.ok(report.wasteAfter < report.wasteBefore, '周三店休后损耗降了');
  assert.ok(report.margin > 0.6 && report.margin < 0.9);
  assert.ok(report.growth > 0);
  assert.equal(report.chenVisits, 9);
  assert.equal(report.studioGap, 90);
  assert.ok(report.returning > 0.4 && report.returning < 1);
  const notes = reportNotes();
  assert.equal(notes.length, 3);
  assert.match(notes[1].text, /¥90/);
  assert.match(notes[2].text, /9 次/);
  assert.ok(shopStart.receipts.some((receipt) => receipt.id === notes[1].source.id));
});

void test('小店：规矩下个月沿用，周三不接预订，满 20 个提前一个营业日备料', () => {
  const plain = decemberPlan(false);
  const ruled = decemberPlan(true);
  assert.equal(plain.filter((day) => day.closed || day.prep).length, 0);
  assert.deepEqual(ruled.filter((day) => day.closed).map((day) => day.date), [2, 9, 16, 23, 30]);
  for (const day of ruled.filter((item) => item.closed)) assert.equal(day.booked, 0);
  assert.deepEqual(ruled.filter((day) => day.prep).map((day) => day.date), [18, 22], '24 日的备料跳过店休的 23 日');
  assert.equal(ruled[0].week, '周二');
});

void test('小店：这一幕的文字和外壳内容齐全', () => {
  assert.equal(shopMeta.cues.length, 4);
  assert.equal(shopMeta.cues[1].stage, '预览');
  assert.equal(shopMeta.tone, 'wheat');
  assert.deepEqual(shopTabs.map((tab) => tab.id), ['desk', 'builder', 'board', 'report']);
  for (const tab of shopTabs) if (tab.id !== 'builder' && tab.id !== 'report') assert.ok(shopWorld.plugins.some((plugin) => plugin.id === tab.id && plugin.added));
  assert.equal(shopWorld.sheet.length, Object.keys(breads).length);
  assert.equal(shopWorld.matters.turn.length, 2);
});
