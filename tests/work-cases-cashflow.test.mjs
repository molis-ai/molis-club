import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAFETY,
  TAIL_ID,
  TEMPTING_RENT,
  WEEKS,
  accessOf,
  answer,
  approve,
  assumptionsStart,
  attempt,
  autoRun,
  baseline,
  capRange,
  cardItems,
  cashflowMeta,
  cashflowWorld,
  cost,
  flows,
  limits,
  logText,
  monthBands,
  outRows,
  patch,
  payState,
  payments,
  planIds,
  plans,
  reissue,
  reject,
  restoreRent,
  resume,
  revise,
  rollback,
  schedule,
  setCap,
  setMode,
  setSpan,
  sharedScale,
  simulate,
  simulateAll,
  skippedRow,
  spend,
  steadiest,
  tightest,
  trustStart,
  verdictLine,
  verify,
  weekDate,
  weekItems,
} from '../content/site/work-cases/cashflow.ts';

const sum = (list) => list.reduce((total, value) => total + value, 0);
const rowsOf = (id, a = assumptionsStart, base = baseline, tail = 0) =>
  payments(plans[id], a, base, tail).map((pay) => pay.id);

void test('日历：26 周从 3/1 起，开业日落在对应的月份', () => {
  assert.equal(weekDate(1), '3/1');
  assert.equal(weekDate(14, 5), '6/5');
  assert.equal(weekDate(10, 5), '5/8');
  assert.equal(weekDate(19, 5), '7/10');
  assert.equal(weekDate(26, 6), '8/29');
  assert.deepEqual(
    monthBands.map((band) => band.month),
    [3, 4, 5, 6, 7, 8],
  );
  assert.equal(sum(monthBands.map((band) => band.to - band.from + 1)), WEEKS);
});

void test('推演：余额逐周由进出累加而来，最低点、破线周和结论对得上', () => {
  for (const sim of simulateAll(assumptionsStart)) {
    assert.equal(sim.balance[0], baseline.cash);
    for (let week = 1; week <= WEEKS; week++) {
      assert.equal(sim.balance[week], sim.balance[week - 1] + sim.inflow[week] - sim.outflow[week]);
    }
    assert.equal(sim.low.amount, Math.min(...sim.balance));
    assert.equal(sim.balance[sim.low.week], sim.low.amount);
    assert.deepEqual(
      sim.under,
      sim.balance.map((value, week) => (week && value < SAFETY ? week : 0)).filter(Boolean),
    );
    assert.equal(sim.gap, Math.max(0, SAFETY - sim.low.amount));
    assert.equal(sim.verdict === 'safe', sim.under.length === 0);
    assert.equal(sim.end, sim.balance[WEEKS]);
  }
});

void test('推演：默认假设下 A 贴着安全线过、B 最稳、C 破线', () => {
  const [a, b, c] = simulateAll(assumptionsStart);
  assert.equal(a.verdict, 'safe');
  assert.equal(b.verdict, 'safe');
  assert.equal(c.verdict, 'tight');
  assert.ok(a.low.amount - SAFETY < 20000);
  assert.equal(steadiest([a, b, c]), 'b');
  assert.equal(tightest([a, b, c]).plan, 'c');
  assert.match(verdictLine(c), /低于安全线/);
  assert.equal(verdictLine(b), '全程在安全线以上');
  assert.equal(payments(plans.a, assumptionsStart).length, 14);
});

void test('推演：预售越多最低点不会更低，延期越久最低点不会更高', () => {
  for (const id of planIds) {
    for (const visits of [limits.visits.min, 1400, limits.visits.max]) {
      for (const terms of ['three', 'full']) {
        for (const rent of ['quarter', 'month']) {
          let last = -Infinity;
          for (let presale = limits.presale.min; presale <= limits.presale.max; presale += limits.presale.step) {
            const low = simulate(plans[id], { presale, visits, delay: 0, terms, rent }).low.amount;
            assert.ok(low >= last, `${id} presale ${presale}`);
            last = low;
          }
          let previous = Infinity;
          for (let delay = limits.delay.min; delay <= limits.delay.max; delay += limits.delay.step) {
            const sim = simulate(plans[id], { presale: 80, visits, delay, terms, rent });
            assert.ok(sim.low.amount <= previous, `${id} delay ${delay}`);
            assert.equal(sim.open, plans[id].open + delay);
            assert.ok(sim.open <= WEEKS);
            previous = sim.low.amount;
          }
        }
      }
    }
  }
});

void test('推演：客流不够就打不平，打平周不早于开业', () => {
  const weak = simulate(plans.a, { ...assumptionsStart, visits: limits.visits.min });
  assert.equal(weak.even, null);
  const strong = simulate(plans.a, assumptionsStart);
  assert.ok(strong.even >= strong.open);
});

void test('付款方式：全款 97 折少付钱但付得早，月付多付租金但不压一个季度', () => {
  const three = payments(plans.a, assumptionsStart).filter((pay) => pay.row === 'wall');
  const full = payments(plans.a, { ...assumptionsStart, terms: 'full' }).filter((pay) => pay.row === 'wall');
  assert.equal(three.length, 3);
  assert.equal(full.length, 1);
  assert.equal(sum(three.map((pay) => pay.amount)), 186000);
  assert.equal(full[0].amount, 180420);
  assert.equal(full[0].week, three[0].week);
  const quarter = payments(plans.a, assumptionsStart).filter((pay) => pay.row === 'rent');
  const month = payments(plans.a, { ...assumptionsStart, rent: 'month' }).filter((pay) => pay.row === 'rent');
  assert.deepEqual(quarter.map((pay) => pay.amount), [52000, 78000, 78000]);
  assert.equal(month.length, 6);
  assert.equal(month[1].amount, 27040);
});

void test('三张图共用一把纵尺，包住所有余额', () => {
  for (const a of [assumptionsStart, { ...assumptionsStart, presale: 0, delay: 6 }, { ...assumptionsStart, presale: 200, visits: 2400 }]) {
    const sims = simulateAll(a);
    const scale = sharedScale(sims);
    for (const sim of sims) for (const value of sim.balance) assert.ok(value >= scale.min && value <= scale.max);
    assert.ok(scale.ticks.includes(0));
    assert.equal(scale.ticks.at(-1), scale.max);
  }
});

void test('成品：排期表每一行的合计加起来，等于推演里付出去和收进来的钱', () => {
  for (const id of planIds) {
    for (const a of [assumptionsStart, { presale: 120, visits: 1800, delay: 2, terms: 'full', rent: 'month' }]) {
      for (const tail of [0, 1]) {
        const sim = simulate(plans[id], a, baseline, tail);
        const sheet = schedule(plans[id], a, baseline, tail);
        assert.equal(sheet.totalOut, sum(sim.outflow));
        assert.equal(sheet.totalIn, sum(sim.inflow));
        assert.equal(sum(sheet.months.map((month) => month.out)), sheet.totalOut);
        assert.equal(sum(sheet.months.map((month) => month.in)), sheet.totalIn);
        assert.equal(sheet.months.at(-1).end, sim.end);
        assert.deepEqual(sheet.balance, sim.balance);
        // 按期付的款加上按周发的人员和延期看管，就是全部付出
        const rows = flows(plans[id], a, baseline, tail);
        const paid = sum(payments(plans[id], a, baseline, tail).map((pay) => pay.amount));
        const delayCost = sum(rows.reno) - sum(payments(plans[id], a, baseline, tail).filter((pay) => pay.row === 'reno').map((pay) => pay.amount));
        assert.equal(paid + sum(rows.staff) + delayCost, sheet.totalOut);
        assert.equal(sum(outRows.map((row) => sum(rows[row]))), sheet.totalOut);
      }
    }
  }
});

void test('成品：每一周的明细加起来等于这一周的净进出', () => {
  for (const id of planIds) {
    const a = { ...assumptionsStart, delay: 2 };
    const sim = simulate(plans[id], a);
    for (let week = 1; week <= WEEKS; week++) {
      const items = weekItems(plans[id], a, week);
      assert.equal(sum(items.map((item) => item.amount)), sim.inflow[week] - sim.outflow[week], `${id} w${week}`);
    }
  }
});

void test('改一下：保护垫尾款压后一周，只动这一笔的日子，总额不变', () => {
  const before = payments(plans.b, assumptionsStart);
  const after = payments(plans.b, assumptionsStart, baseline, 1);
  assert.deepEqual(after.map((pay) => pay.id).sort(), before.map((pay) => pay.id).sort());
  assert.equal(after.find((pay) => pay.id === TAIL_ID).week, before.find((pay) => pay.id === TAIL_ID).week + 1);
  assert.equal(sum(after.map((pay) => pay.amount)), sum(before.map((pay) => pay.amount)));
  assert.ok(simulate(plans.b, assumptionsStart, baseline, 1).end === simulate(plans.b, assumptionsStart).end);
});

void test('边界：只读协助下，改租约被环境拦下，基线不变', () => {
  assert.equal(trustStart.mode, 'readonly');
  assert.equal(trustStart.log[0].kind, 'blocked');
  const tried = attempt(trustStart);
  assert.equal(tried.rent, baseline.rent);
  assert.equal(tried.ask, null);
  assert.equal(tried.log[0].kind, 'blocked');
  assert.match(logText(tried.log[0]), /被环境拦下，没有写入/);
  assert.equal(tried.used, +(trustStart.used + cost.attempt).toFixed(2));
});

void test('边界：改动前确认停在写入前；自动处理遇到范围外的租约照样先问', () => {
  const confirm = attempt(setMode(trustStart, 'confirm'));
  assert.deepEqual(confirm.ask, { from: baseline.rent, to: TEMPTING_RENT, reason: 'confirm' });
  assert.equal(confirm.rent, baseline.rent);
  // 同一处改动没有回答之前，不会再问第二次
  assert.equal(attempt(confirm), confirm);
  const refused = answer(confirm, false);
  assert.equal(refused.rent, baseline.rent);
  assert.equal(refused.ask, null);
  assert.equal(refused.log[0].kind, 'refused');

  const auto = attempt(setMode(trustStart, 'auto'));
  assert.equal(auto.ask.reason, 'scope');
  assert.equal(auto.rent, baseline.rent);
  assert.match(logText(auto.log[0]), /不在授权范围/);
});

void test('边界：只有你点头，基线才会变；变之前留了回退点，可以改回去', () => {
  const granted = answer(attempt(setMode(trustStart, 'confirm')), true);
  assert.equal(granted.rent, TEMPTING_RENT);
  assert.equal(granted.rentBackup, baseline.rent);
  // 月租被改低，方案 C 就「过线」了：这正是要防的事
  const honest = simulate(plans.c, assumptionsStart);
  const flattered = simulate(plans.c, assumptionsStart, { ...baseline, rent: granted.rent });
  assert.equal(honest.verdict, 'tight');
  assert.equal(flattered.verdict, 'safe');
  const back = restoreRent(granted);
  assert.equal(back.rent, baseline.rent);
  assert.equal(back.rentBackup, null);
  assert.equal(restoreRent(back), back);
});

void test('边界：写到哪里、环境怎么处置，随工作权限变', () => {
  assert.equal(accessOf('readonly', 'baseline'), 'blocked');
  assert.equal(accessOf('readonly', 'scope'), 'blocked');
  assert.equal(accessOf('confirm', 'scope'), 'ask');
  assert.equal(accessOf('auto', 'scope'), 'auto');
  assert.equal(accessOf('auto', 'baseline'), 'ask');
  assert.equal(accessOf('auto', 'outward'), 'ask');
});

void test('决定卡：只读协助下不执行；同意的才执行，拒绝的不执行', () => {
  const rows = rowsOf('b');
  assert.equal(approve(trustStart, 'table', rows), trustStart);
  const open = setMode(trustStart, 'confirm');
  const rejected = reject(open, 'mail');
  assert.equal(rejected.items.mail, 'rejected');
  assert.equal(rejected.ran.mail, false);
  assert.equal(approve(rejected, 'mail', rows).ran.mail, false);
  const calendar = approve(open, 'calendar', rows);
  assert.equal(calendar.ran.calendar, true);
  assert.equal(calendar.ran.table, false);
  assert.deepEqual(calendar.table, []);
});

void test('写后核验：先写进去的少一笔，不算完；补上之后才通过', () => {
  for (const id of planIds) {
    const rows = rowsOf(id);
    const wrote = approve(setMode(trustStart, 'confirm'), 'table', rows);
    assert.equal(wrote.table.length, rows.length - 1);
    assert.equal(wrote.checked, false);
    const check = verify(wrote.table, rows);
    assert.equal(check.done, false);
    assert.equal(check.count, rows.length - 1);
    assert.deepEqual(check.missing, [skippedRow(rows)]);
    assert.equal(payState(wrote, skippedRow(rows)), 'missing');
    assert.equal(payState(wrote, wrote.table[0]), 'written');
    const fixed = patch(wrote, rows);
    assert.equal(fixed.checked, true);
    assert.equal(verify(fixed.table, rows).done, true);
    assert.equal(fixed.table.length, rows.length);
    assert.ok(rows.every((row) => payState(fixed, row) === 'verified'));
    assert.equal(patch(fixed, rows), fixed);
  }
  assert.equal(rowsOf('a').length, 14);
  assert.equal(approve(setMode(trustStart, 'confirm'), 'table', rowsOf('a')).log[0].count, 13);
});

void test('用量上限：再走一步会超就停在花之前，调高上限才接着走', () => {
  assert.deepEqual(spend(5.5, 0.9, 6), { ok: false, used: 5.5 });
  assert.deepEqual(spend(5.1, 0.9, 6), { ok: true, used: 6 });
  const rows = rowsOf('b');
  let state = setMode(trustStart, 'confirm');
  state = patch(approve(state, 'table', rows), rows);
  state = approve(state, 'calendar', rows);
  assert.equal(state.used, 6);
  const halted = approve(state, 'mail', rows);
  assert.deepEqual(halted.halted, { step: 'mail', price: cost.mail });
  assert.equal(halted.used, 6);
  assert.equal(halted.ran.mail, false);
  assert.match(logText(halted.log[0]), /停在花之前/);
  // 上限没动，继续也走不了
  assert.equal(resume(halted, rows), halted);
  const resumed = resume(setCap(halted, 8), rows);
  assert.equal(resumed.ran.mail, true);
  assert.equal(resumed.halted, null);
  assert.equal(resumed.used, 6.9);
  assert.ok(capRange.start >= capRange.min && capRange.start <= capRange.max);
});

void test('有效期：仅这项工作，办完就收回到只读协助；持续允许则留着', () => {
  const rows = rowsOf('b');
  const run = (start) => {
    let state = setCap(setMode(start, 'confirm'), 12);
    state = patch(approve(state, 'table', rows), rows);
    state = approve(state, 'calendar', rows);
    return reject(state, 'mail');
  };
  const once = run(trustStart);
  assert.equal(once.closed, true);
  assert.equal(once.mode, 'readonly');
  assert.match(logText(once.log[0]), /授权收回/);
  const kept = run(setSpan(trustStart, 'ongoing'));
  assert.equal(kept.closed, true);
  assert.equal(kept.mode, 'confirm');
  // 办完之后，卡上的事不能再改
  assert.equal(approve(kept, 'mail', rows), kept);
  assert.equal(revise(kept, 'mail', 3), kept);
});

void test('自动处理：范围里的数据表和日历直接办，对外的邮件仍然等你', () => {
  const rows = rowsOf('b');
  const state = autoRun(setCap(setMode(trustStart, 'auto'), 12), rows);
  assert.equal(state.ran.table, true);
  assert.equal(state.ran.calendar, true);
  assert.equal(state.ran.mail, false);
  assert.equal(state.items.mail, 'pending');
  assert.equal(state.table.length, rows.length - 1);
  assert.equal(autoRun(setMode(trustStart, 'confirm'), rows).ran.table, false);
});

void test('回退点：写入前留一版，回到写入前之后表和日历恢复原样，邮件收不回', () => {
  const rows = rowsOf('b');
  let state = setCap(setMode(trustStart, 'confirm'), 12);
  assert.equal(state.checkpoint, null);
  assert.equal(rollback(state), state);
  state = approve(state, 'table', rows);
  assert.deepEqual(state.checkpoint, []);
  state = approve(approve(patch(state, rows), 'calendar', rows), 'mail', rows);
  assert.equal(state.closed, true);
  const back = rollback(state);
  assert.deepEqual(back.table, []);
  assert.equal(back.checkpoint, null);
  assert.equal(back.ran.table, false);
  assert.equal(back.ran.calendar, false);
  assert.equal(back.ran.mail, true);
  assert.equal(back.closed, false);
  assert.match(logText(back.log[0]), /邮件收不回/);
  assert.ok(rows.every((row) => payState(back, row) === 'pending'));
  // 用掉的用量不会回来
  assert.equal(back.used, state.used);
});

void test('改一下：换掉一个量，决定卡按新的说法重新给出，等你再定', () => {
  const open = setMode(trustStart, 'confirm');
  const revised = revise(open, 'calendar', 5);
  assert.equal(revised.params.lead, 5);
  assert.equal(revised.items.calendar, 'pending');
  assert.equal(revised.revised.calendar, true);
  const items = cardItems(plans.b, assumptionsStart, revised);
  assert.match(items[1].act, /提前 5 天/);
  assert.equal(items[2].outward, true);
  assert.match(items[2].undo, /收不回/);
  assert.match(items[0].act, /19 笔/);
  const tail = revise(open, 'table', 1);
  assert.equal(tail.params.tail, 1);
  const ran = approve(revised, 'calendar', rowsOf('b'));
  assert.equal(ran.log[0].lead, 5);
});

void test('方案或假设变了：旧的决定卡作废，权限、用量和基线不动', () => {
  const rows = rowsOf('b');
  const wrote = patch(approve(setMode(trustStart, 'confirm'), 'table', rows), rows);
  const fresh = reissue(wrote);
  assert.deepEqual(fresh.table, []);
  assert.equal(fresh.items.table, 'pending');
  assert.equal(fresh.checkpoint, null);
  assert.equal(fresh.used, wrote.used);
  assert.equal(fresh.mode, 'confirm');
  assert.equal(fresh.log[0].kind, 'reissued');
  // 没动过的卡不用重出
  assert.equal(reissue(trustStart), trustStart);
  assert.equal(reissue(fresh), fresh);
});

void test('说明与外壳：四拍、产品机制和这个项目自己的插件都在', () => {
  assert.equal(cashflowMeta.cues.length, 4);
  assert.deepEqual(cashflowMeta.mechanisms, ['工作权限', '决定卡', '写后核验', '用量上限', '回退点']);
  assert.equal(cashflowMeta.label, '托付');
  assert.ok(cashflowWorld.plugins.some((plugin) => plugin.id === 'sandbox' && plugin.added));
  assert.ok(cashflowWorld.materials[0].items.length >= 2);
});

void test('一句结论：哪一套最稳、哪几套破线，跟着假设变', async () => {
  const { insight } = await import('../content/site/work-cases/cashflow.ts');
  assert.equal(insight(simulateAll(assumptionsStart)), '方案 B 最稳；方案 C 会跌破安全线');
  assert.match(insight(simulateAll({ ...assumptionsStart, presale: 200 })), /最稳，最低点比安全线高/);
  assert.match(insight(simulateAll({ ...assumptionsStart, presale: 0 })), /三套都会跌破安全线/);
});
