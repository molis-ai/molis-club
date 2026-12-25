import test from 'node:test';
import assert from 'node:assert/strict';
import {
  floristDefault,
  floristNote,
  floristQuote,
  floristSetCount,
  floristStems,
  floristSwapMain,
} from '../content/site/work-story/home-gallery-florist.ts';
import {
  SEATS_PER_TABLE,
  TABLE_COUNT,
  seatGuests,
  seatInitial,
  seatNote,
  seatReport,
  seatSwap,
} from '../content/site/work-story/home-gallery-seating.ts';
import {
  contractBrief,
  contractClauses,
  contractDecide,
  contractInitial,
  contractNextPending,
  contractReport,
  contractUnchanged,
} from '../content/site/work-story/home-gallery-contract.ts';
import {
  findings,
  quotes,
  researchBrief,
  researchInitial,
  researchMove,
  researchReport,
} from '../content/site/work-story/home-gallery-research.ts';

void test('花艺：换主花时枝数跟着花头重配，报价和毛利一起变', () => {
  const base = floristQuote(floristDefault, 6);
  assert.equal(base.perGroup, 272);
  assert.equal(base.total, 1632);
  assert.equal(base.stems, 18);
  assert.equal(base.shortage, null);
  assert.equal(Math.round(base.margin * 1000), 535);

  const rose = floristSwapMain(floristDefault, 'rose');
  assert.equal(rose.mainCount, floristStems.rose.fit);
  assert.deepEqual(rose.extras, floristDefault.extras);
  assert.equal(floristQuote(rose, 6).perGroup, 240);
  assert.equal(floristQuote(rose, 6).stems, 22);
});

void test('花艺：绣球库存不够时标出差几枝，减到每组两枝就够', () => {
  const hyd = floristSwapMain(floristDefault, 'hydrangea');
  const quote = floristQuote(hyd, 6);
  assert.equal(quote.shortage?.id, 'hydrangea');
  assert.equal(quote.shortage?.short, 6);
  assert.equal(quote.shortage?.canPerGroup, 2);
  assert.match(floristNote(hyd, 6), /差 6 枝/);
  const fixed = floristSetCount(hyd, 'hydrangea', 2);
  assert.equal(floristQuote(fixed, 6).shortage, null);
  // 主花至少一枝，配花不超过上限，改不到没选中的主花
  assert.equal(floristSetCount(hyd, 'hydrangea', 0).mainCount, 1);
  assert.equal(floristSetCount(hyd, 'daisy', 99).extras.daisy, floristStems.daisy.max);
  assert.equal(floristSetCount(hyd, 'peony', 3), hyd);
});

void test('排座：四十八位客人坐满六桌，AI 的排法只留一处挨着的冲突', () => {
  assert.equal(seatGuests.length, SEATS_PER_TABLE * TABLE_COUNT);
  assert.equal(new Set(seatGuests.map((g) => g.id)).size, 48);
  assert.equal(new Set(seatGuests.map((g) => g.name)).size, 48);
  const report = seatReport(seatInitial);
  assert.equal(report.conflicts, 1);
  assert.equal(report.lonely.length, 0);
  assert.deepEqual(report.tables[2].conflicts, [[3, 4]]);
  assert.equal(report.kitchen.length, 6);
  assert.match(seatNote(seatInitial), /最好别挨着/);
});

void test('排座：同桌换开就不冲突；换去别桌会有人落单，忌口跟着走', () => {
  const at = (id) => seatInitial.indexOf(id);
  const apart = seatSwap(seatInitial, at('e5'), at('e8'));
  assert.equal(seatReport(apart).conflicts, 0);
  assert.equal(seatReport(apart).lonely.length, 0);

  // 贺南认识设计所的林樾，去 4 桌不落单；换过来的唐果在老同事桌没有熟人
  const away = seatSwap(seatInitial, at('e5'), at('s5'));
  const report = seatReport(away);
  assert.equal(report.conflicts, 0);
  assert.deepEqual(report.lonely, ['s5']);
  assert.ok(report.tables[2].diet.some((d) => d.label === '海鲜过敏' && d.count === 1));
  assert.ok(!report.tables[3].diet.some((d) => d.label === '海鲜过敏'));
  assert.deepEqual(report.tables[3].links.length, 3);
  assert.match(seatNote(away), /唐果/);
});

void test('合同：九处改动的风险分合计一百，三十二条对得上', () => {
  assert.equal(contractClauses.length + contractUnchanged.length, contractBrief.total);
  assert.equal(contractClauses.reduce((sum, c) => sum + c.risk, 0), 100);
  const start = contractReport(contractInitial);
  assert.equal(start.score, 100);
  assert.equal(start.status, 'open');
  assert.equal(contractClauses.filter((c) => c.locked).length, 2);
});

void test('合同：锁着的条款只能转给法务；逐条过完后风险和可签状态跟着变', () => {
  let d = contractInitial;
  assert.equal(contractDecide(d, 'c18', 'accepted'), d);
  assert.equal(contractDecide(d, 'c18', 'rejected'), d);
  assert.equal(contractDecide(d, 'c4', 'legal'), d);
  d = contractDecide(d, 'c4', 'rejected');
  assert.equal(contractReport(d).score, 86);
  assert.equal(contractNextPending(d, 'c4'), 'c7');
  for (const clause of contractClauses) {
    const want =
      clause.advice === 'accept' ? 'accepted' : clause.advice === 'reject' ? 'rejected' : 'legal';
    d = contractDecide(d, clause.id, want);
  }
  const done = contractReport(d);
  assert.equal(done.counts.pending, 0);
  assert.equal(done.score, 19);
  assert.equal(done.status, 'legal');
  assert.equal(contractNextPending(d, 'c27'), null);
  // 把账期也采纳进来，就高过签字线
  const risky = contractReport(contractDecide(d, 'c4', 'accepted'));
  assert.equal(risky.score, 33);
  assert.equal(risky.status, 'risky');
});

void test('访谈：占比按场次算，初始排序与薄弱结论', () => {
  assert.equal(findings.length, 5);
  assert.ok(quotes.every((q) => q.interview >= 1 && q.interview <= researchBrief.interviews));
  const report = researchReport(researchInitial);
  const pct = Object.fromEntries(report.map((r) => [r.id, r.pct]));
  assert.deepEqual(pct, { noshow: 50, entry: 42, forecast: 25, install: 33, price: 8 });
  const rank = Object.fromEntries(report.map((r) => [r.id, r.rank]));
  assert.deepEqual(rank, { noshow: 0, entry: 1, install: 2, forecast: 3, price: 4 });
  assert.equal(report.find((r) => r.id === 'price')?.support, 'thin');
  assert.equal(quotes.filter((q) => q.maybe).length, 2);
});

void test('访谈：挪一句原话，两条结论的占比和排序重算；挪空了会被标出来', () => {
  const a = researchReport(researchMove(researchInitial, 'q10', 'install'));
  assert.equal(a.find((r) => r.id === 'entry')?.pct, 33);
  assert.equal(a.find((r) => r.id === 'install')?.pct, 42);
  assert.ok(a.find((r) => r.id === 'install').rank < a.find((r) => r.id === 'entry').rank);

  const b = researchReport(researchMove(researchInitial, 'q3', 'forecast'));
  assert.equal(b.find((r) => r.id === 'noshow')?.pct, 42);
  assert.equal(b.find((r) => r.id === 'forecast')?.pct, 33);
  assert.ok(b.find((r) => r.id === 'forecast').rank < b.find((r) => r.id === 'install').rank);

  const c = researchReport(researchMove(researchInitial, 'q19', 'noshow'));
  assert.equal(c.find((r) => r.id === 'price')?.support, 'empty');
  // 同一场访谈说两句，只算一场
  assert.equal(c.find((r) => r.id === 'noshow')?.pct, 58);
  assert.equal(researchMove(researchInitial, 'q19', 'price'), researchInitial);
});
