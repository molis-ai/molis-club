import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enterpriseReport,
  reportSnapshot,
} from '../content/site/enterprise-report.ts';
import {
  initialChoice,
  inquiry,
  recommend,
  restoreChoice,
} from '../app/(site)/pricing/plan.ts';
import { enterprise } from '../content/site/enterprise.ts';

await test('同店比较只算两周都报齐的门店，补报不改写当时的周报', () => {
  const first = reportSnapshot('alert');
  assert.equal(first.stores.find((row) => row.name === '车站店').after, null);
  assert.equal(first.previous, 1480);
  assert.equal(first.current, 1240);
  assert.equal(first.change.toFixed(1), '-16.2');

  const revised = reportSnapshot('revised');
  assert.equal(revised.previous, 1200);
  assert.equal(revised.current, first.current);
  assert.equal(revised.change.toFixed(1), '3.3');
  assert.deepEqual(reportSnapshot('saved'), revised);

  const next = reportSnapshot('handoff');
  assert.equal(next.stores.find((row) => row.name === '车站店').before, 300);
  assert.equal(next.stores.find((row) => row.name === '花园店').after, null);
  assert.equal(next.current, 1230);
  assert.equal(next.change, null);
  for (const [scene, count, previous, current, rate] of [
    ['matched', 3, 1194, 1230, '3.0'],
    ['complete', 4, 1540, 1588, '3.1'],
  ]) {
    const result = reportSnapshot(scene);
    assert.equal(result.count, count);
    assert.equal(result.previous, previous);
    assert.equal(result.current, current);
    assert.equal(result.change.toFixed(1), rate);
  }
  for (const scene of ['alert', 'revised', 'matched', 'complete']) {
    const { current, previous } = reportSnapshot(scene);
    assert(
      enterpriseReport.scenes[scene].title.includes(
        `${Math.abs(current - previous)} 杯`,
      ),
    );
  }
  assert.deepEqual(reportSnapshot('alert'), first);
  assert.deepEqual(reportSnapshot('handoff'), next);
});

await test('用现有文件时按协作人数建议，直接取数、写回或定制审批都需单独评估', () => {
  for (const people of [1, 2, 12, 100, 1000]) {
    const choice = { ...initialChoice, people };
    assert.equal(recommend(choice).plan, people === 1 ? 'personal' : 'team');
    assert.equal(recommend({ ...choice, custom: true }).plan, 'enterprise');
    for (const source of ['read', 'write']) {
      assert.equal(recommend({ ...choice, source }).plan, 'enterprise');
    }
  }
  assert.match(recommend({ ...initialChoice, source: 'read' }).reason, /读/);
  assert.match(recommend({ ...initialChoice, source: 'write' }).reason, /撤回/);
});

await test('选过的业务问题提供起点，不虚构人数，明确的系统需求优先', () => {
  const plans = {
    where: 'personal',
    busy: 'team',
    knowledge: 'team',
    product: 'enterprise',
    team: 'team',
  };
  for (const { id, title } of enterprise.questions.items) {
    const choice = { ...initialChoice, question: id };
    assert.equal(recommend(choice).plan, plans[id]);
    assert.equal(inquiry(choice), title);
    assert.equal(recommend({ ...choice, source: 'read' }).plan, 'enterprise');
  }
  assert.equal(
    recommend({ ...initialChoice, question: 'team', people: 1 }).plan,
    'personal',
  );
  assert.equal(
    recommend({ ...initialChoice, question: 'product', people: 1 }).plan,
    'enterprise',
  );
});

await test('咨询按实际点击的方案预填，区分读写，不混入未选项', () => {
  assert.equal(inquiry(initialChoice), '');
  assert.match(inquiry(initialChoice, 'personal'), /内测/);
  const choice = {
    ...initialChoice,
    people: 12,
    source: 'read',
    question: 'knowledge',
  };
  const team = inquiry(choice, 'team');
  assert.match(team, /团队方案/);
  assert.match(team, /12 人/);
  assert.match(team, /只读取/);
  assert.match(team, /资料、经验/);
  assert.doesNotMatch(team, /企业共建|写回|定制审批/);
  const project = inquiry(
    { ...choice, source: 'write', custom: true },
    'enterprise',
  );
  assert.match(project, /企业共建/);
  assert.match(project, /写回/);
  assert.match(project, /定制审批/);
  assert.doesNotMatch(project, /只读取/);
});

await test('只还原当前标签页中的有效人数和固定选项', () => {
  const choice = {
    people: 12,
    source: 'write',
    custom: true,
    question: 'team',
  };
  assert.deepEqual(
    restoreChoice(
      JSON.stringify({ ...choice, email: 'ignored', note: 'ignored' }),
    ),
    choice,
  );
  for (const bad of [
    null,
    '{',
    'null',
    '42',
    '[]',
    '{"people":1.5}',
    '{"people":0}',
    '{"people":"12"}',
    '{"people":1e30}',
    '{"people":-1,"custom":"true","question":"x","source":"x"}',
  ]) {
    assert.deepEqual(restoreChoice(bad), initialChoice);
  }
});
