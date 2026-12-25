import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enterpriseReport,
  reportSnapshot,
} from '../content/site/enterprise-report.ts';
import {
  agreements,
  initialChoice,
  inquiry,
  recommend,
  restoreChoice,
} from '../app/(site)/pricing/plan.ts';
import {
  describeRoom,
  layout,
  roomPose,
  roomScene,
  roomTarget,
  SEATS,
} from '../app/(site)/pricing/room-geometry.ts';
import { enterprise } from '../content/site/enterprise.ts';
import { pricing } from '../content/site/pricing.ts';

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

await test('「先约定」按选择列出：用现有文件按路径给一条，读、写、审批各加各的', () => {
  const { agree } = pricing;
  assert.deepEqual(agreements(initialChoice), [agree.solo]);
  assert.deepEqual(agreements({ ...initialChoice, people: 5 }), [agree.team]);
  assert.deepEqual(agreements({ ...initialChoice, source: 'read' }), [
    agree.readable,
    agree.trail,
  ]);
  assert.deepEqual(agreements({ ...initialChoice, source: 'write' }), [
    agree.readable,
    agree.writable,
    agree.undo,
    agree.trail,
  ]);
  assert.deepEqual(agreements({ ...initialChoice, people: 12, custom: true }), [
    agree.approver,
    agree.exception,
    agree.trail,
  ]);
  assert.deepEqual(
    agreements({ ...initialChoice, source: 'write', custom: true }),
    [
      agree.readable,
      agree.writable,
      agree.undo,
      agree.approver,
      agree.exception,
      agree.trail,
    ],
  );
  // 企业页带来的问题只换第一条，不凭空加系统或审批的条目
  assert.deepEqual(agreements({ ...initialChoice, question: 'product' }), [
    agree.product,
  ]);
  assert.deepEqual(agreements({ ...initialChoice, question: 'busy' }), [
    agree.team,
  ]);
  assert.deepEqual(agreements({ ...initialChoice, question: 'where' }), [
    agree.solo,
  ]);
  // 人数再多，也不会多出企业才有的条目
  assert.deepEqual(
    agreements({ ...initialChoice, people: 1000 }),
    agreements({ ...initialChoice, people: 2 }),
  );
  // 每一种组合列出的都是登记过的条目，且不重复
  const known = new Set(Object.values(agree));
  for (const source of ['files', 'read', 'write'])
    for (const custom of [false, true])
      for (const people of [null, 1, 8, 40]) {
        const items = agreements({ ...initialChoice, people, source, custom });
        assert(items.length >= 1);
        assert.equal(new Set(items).size, items.length);
        for (const item of items) assert(known.has(item), item);
      }
});

await test('模型的终态：棋子跟人数走，十五位以上桌子不再变长；窗、门、审批台各归各位', () => {
  for (const people of [1, 2, 5, 15, 16, 400]) {
    const pose = roomTarget({ people, source: 'files', approval: false });
    const seated = Array.from({ length: SEATS }, (_, j) => pose[`t${j}`]);
    assert.equal(seated.filter(Boolean).length, Math.min(people, SEATS));
    assert.equal(pose.more, +(people > SEATS));
    assert.equal(pose.shelf, +(people > 1));
  }
  assert.equal(layout(SEATS).L, layout(400).L);
  assert(layout(6).L > layout(3).L);

  // 只读是窗：有窗台，有玻璃，不落地。写回是门：落地，门扇推开。
  const read = roomTarget({ people: 3, source: 'read', approval: false });
  assert.deepEqual([read.glass, read.leaf, read.sys], [1, 0, 1]);
  assert(read.mid > 0);
  const write = roomTarget({ people: 3, source: 'write', approval: true });
  assert.deepEqual([write.glass, write.leaf, write.mid], [0, 1, 0]);
  // 审批台：写回时守在门口，否则守在出口
  assert.deepEqual([write.deskDoor, write.deskExit], [1, 0]);
  const files = roomTarget({ people: 12, source: 'files', approval: true });
  assert.deepEqual([files.sys, files.deskDoor, files.deskExit], [0, 0, 1]);
  assert.equal(
    roomTarget({ people: 12, source: 'files', approval: false }).deskExit,
    0,
  );

  // 桌子始终在屋里，也不压门口和出口的审批台
  for (const people of [1, 2, 5, 8, 12, 15, 40])
    for (const source of ['files', 'read', 'write'])
      for (const approval of [false, true]) {
        const pose = roomTarget({ people, source, approval });
        const [x0, x1] = [pose.cx - pose.L / 2, pose.cx + pose.L / 2];
        assert(x0 >= 0.7 && x1 <= 6, `${people} ${source} ${approval}`);
        if (approval && source === 'write') assert(x0 >= 1.85);
        if (approval && source !== 'write') assert(x1 <= 4.96);
      }
});

await test('模型的画面：标注随状态换，过渡中间帧也画得出来，全页不出现金额', () => {
  const state = { people: 8, source: 'write', approval: true };
  const scene = roomScene(roomPose(state), state);
  const texts = scene.labels.map((label) => label.text);
  for (const text of [
    pricing.room.system,
    pricing.room.door,
    pricing.room.approvers,
    '一间工作室 · 8 人',
  ])
    assert(texts.includes(text), text);
  assert(!texts.includes(pricing.room.window));
  assert.match(describeRoom(state), /8 个人.*门.*审批台/);
  assert.match(
    describeRoom({ people: 1, source: 'files', approval: false }),
    /一张书桌.*导出的文件.*本人复核/,
  );
  assert.match(
    describeRoom({ people: 40, source: 'read', approval: false }),
    /40 个人.*坐满 15 位.*窗.*只读/,
  );
  // 没填人数时，尺寸线上不替访客写一个数
  const blank = { people: 2, source: 'files', approval: false, counted: false };
  const dims = roomScene(roomPose(blank), blank).labels.filter((l) => l.turn);
  assert.deepEqual(
    dims.map((l) => l.text),
    [pricing.room.studio],
  );
  // 十五位以上：桌边十五颗棋子，旁边标出其余的人数
  const many = { people: 40, source: 'files', approval: false };
  assert(roomScene(roomPose(many), many).labels.some((l) => l.text === '+25'));

  // 任意两种状态之间取一帧：几何里没有算不出来的数
  const states = [];
  for (const people of [1, 3, 9, 15, 40])
    for (const source of ['files', 'read', 'write'])
      for (const approval of [false, true])
        states.push({ people, source, approval });
  for (let i = 0; i < states.length; i++) {
    const from = roomPose(states[i]);
    const to = roomPose(states[(i * 7 + 5) % states.length]);
    for (const k of [0, 0.33, 0.5, 0.9, 1]) {
      const pose = {};
      for (const key in from)
        pose[key] = from[key] + ((to[key] ?? from[key]) - from[key]) * k;
      const drawn = JSON.stringify(roomScene(pose, states[i]));
      assert(!/NaN|undefined|Infinity/.test(drawn), JSON.stringify(states[i]));
      assert(drawn.length > 4000);
    }
  }

  // 价格和权益尚未确定：文案里没有金额、折扣和催单
  assert.equal(pricing.slip.blank, '尚未确定');
  assert.doesNotMatch(
    JSON.stringify(pricing),
    /[¥￥$]|\d\s*元|折|限时|倒计时|立减|优惠/,
  );
});
