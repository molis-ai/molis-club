import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialChoice,
  inquiry,
  recommend,
  restoreChoice,
} from '../app/(site)/pricing/plan.ts';
import { enterprise } from '../content/site/enterprise.ts';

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
