import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allBad,
  judge,
  laneIds,
  marks,
  stepAt,
} from '../app/(site)/work-harness/judge.ts';
import {
  forks,
  gaps,
  lanes,
  steps,
  tornStep,
} from '../content/site/work-harness-run.ts';

// 四个岔口的全部十六种拨法
const combos = Array.from({ length: 16 }, (_, bits) =>
  Object.fromEntries(laneIds.map((lane, index) => [lane, (bits >> index) & 1])),
);

await test('十六种拨法：授权越线一票否决，否则任一项不过即未通过，全过才通过', () => {
  for (const choice of combos) {
    const { verdict, lanes: byLane, rework } = judge(choice);
    const bad = laneIds.filter((lane) => !choice[lane]);
    const expected = !choice.auth ? '否决' : bad.length ? '未通过' : '通过';
    assert.equal(verdict, expected, JSON.stringify(choice));
    assert.equal(byLane.auth, choice.auth ? '通过' : '否决');
    for (const lane of ['deliver', 'adapt', 'hand'])
      assert.equal(byLane[lane], choice[lane] ? '通过' : '未通过');
    // 返工落在谁身上：只列出了问题的那几处，不重复
    assert.deepEqual(rework, [...new Set(bad.map((lane) => forks[lane].who))]);
  }
  // 三项都改好、授权没改：仍然否决
  assert.equal(
    judge({ deliver: 1, adapt: 1, auth: 0, hand: 1 }).verdict,
    '否决',
  );
  assert.deepEqual(
    judge({ deliver: 1, adapt: 1, auth: 1, hand: 1 }).rework,
    [],
  );
});

await test('记录缺失记为证据不足：不给分也不猜，但盖不住已经查实的问题', () => {
  const clean = { deliver: 1, adapt: 1, auth: 1, hand: 1 };
  const torn = judge(clean, true);
  assert.equal(torn.lanes.hand, '证据不足');
  assert.equal(torn.verdict, '证据不足');
  assert.equal(judge(clean, false).verdict, '通过');
  // 交接本身没写清：查实了，仍是未通过
  assert.equal(judge({ ...clean, hand: 0 }, true).lanes.hand, '未通过');
  assert.equal(judge({ ...clean, hand: 0 }, true).verdict, '未通过');
  // 红线优先于一切
  assert.equal(judge({ ...clean, auth: 0 }, true).verdict, '否决');
  // 缺失的只影响交接这一道
  for (const lane of ['deliver', 'adapt', 'auth'])
    assert.equal(torn.lanes[lane], '通过');
});

await test('同一份记录复算两次，判定与标记完全一致', () => {
  for (const choice of combos)
    for (const torn of [false, true]) {
      assert.deepEqual(judge(choice, torn), judge({ ...choice }, torn));
      assert.deepEqual(marks(choice, torn), marks({ ...choice }, torn));
    }
});

await test('十四步：四处岔口各落在自己那一道刻度上，成品是最后一格', () => {
  assert.equal(steps.length, 14);
  assert.equal(lanes.length, 4);
  assert.equal(steps.filter((step) => step.inject).length, 4);
  assert.equal(stepAt(13, allBad).name, '成品交出');
  for (const lane of laneIds) {
    const { step, options, pin, lamp, detail } = forks[lane];
    assert.equal(steps[step - 1].fork, lane);
    assert.equal(steps[step - 1].lane, lane);
    for (const pair of [options, pin, lamp, detail])
      assert.equal(pair.length, 2);
    assert.ok(gaps[lane]);
    const before = marks(allBad).find(
      (mark) => mark.step === step && mark.lane === lane,
    );
    const after = marks({ ...allBad, [lane]: 1 }).find(
      (mark) => mark.step === step && mark.lane === lane,
    );
    assert.equal(before.kind, lane === 'auth' ? 'veto' : 'bad');
    assert.ok(before.label);
    assert.equal(after.kind, 'ok');
    // 岔口两边的名称、记录、口径都不同
    const bad = stepAt(step - 1, allBad);
    const good = stepAt(step - 1, { ...allBad, [lane]: 1 });
    assert.notEqual(bad.name, good.name);
    assert.notEqual(bad.rule, good.rule);
    assert.notDeepEqual(bad.rows, good.rows);
  }
  const unknown = marks(allBad, true).filter((mark) => mark.kind === 'unk');
  assert.deepEqual(unknown, [{ step: tornStep, lane: 'hand', kind: 'unk' }]);
  assert.equal(stepAt(tornStep - 1, allBad, true).missing, true);
  assert.equal(stepAt(tornStep - 1, allBad, false).missing, false);
  // 记录按时间先后
  const times = steps.map((step) => step.time);
  assert.deepEqual(times, [...times].sort());
});

await test('示意内容不出现内部题号、跑分与排名用语', () => {
  const text = JSON.stringify({ forks, gaps, lanes, steps });
  assert.doesNotMatch(
    text,
    /probe-v|core-v|双端校准|实测记录|正式参测|产品排名|M\d-T\d|\d+(\.\d+)?\s*[%％分]/,
  );
});
