import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

// 企业页各屏演示的规则与数据：谁看得见什么、二十四条线、交接带走什么、流程怎么长、谁来批，以及画面上的位置。
// 文案约束见 tests/enterprise-copy.test.mjs。

const data = await import('../content/site/enterprise-studio.ts');
const rules = await import('../app/(site)/enterprise/studio.ts');
const room = await import('../app/(site)/enterprise/views.ts');
const optics = await import('../app/(site)/enterprise/optics.ts');

const inside = ({ x, y }) => x > 0 && x < 100 && y > 0 && y < 100;

void test('五个人，每人五个 Agent，一共二十五个，进度不超过总数', () => {
  assert.equal(data.crew.length, 5);
  assert.equal(data.agents.length, 25);
  for (const person of data.crew)
    assert.equal(rules.agentsOf(person).length, 5, person);
  assert.equal(new Set(data.agents.map((agent) => agent.id)).size, 25);
  for (const agent of data.agents) {
    assert.ok(agent.done > 0 && agent.done <= agent.of, agent.task);
    assert.ok(
      agent.screen < room.screensOf(agent.by),
      `${agent.id} 没有这块屏`,
    );
    assert.ok(
      rules.canSee(agent.by, agent.project),
      `${agent.id} 在主人看不见的项目里干活`,
    );
  }
});

void test('不在项目里的人看不见那个项目的 Agent 和待确认', () => {
  assert.equal(rules.visibleTo('me').length, 25);
  for (const person of ['lin', 'zhou', 'su', 'chen']) {
    const seen = rules.visibleTo(person);
    assert.ok(seen.length < 25, `${person} 不该看见全部`);
    for (const agent of seen) assert.ok(rules.canSee(person, agent.project));
  }
  for (const item of data.waiting)
    assert.ok(rules.canSee(item.to, item.project), item.title);
  assert.equal(rules.canSee('zhou', 'spring'), false);
});

void test('待确认：主理人三件，定下一件少一件', () => {
  assert.equal(rules.waitingFor('me').length, 3);
  assert.deepEqual(
    rules.waitingFor('me', ['price']).map((item) => item.id),
    ['proof', 'stock'],
  );
  assert.equal(rules.waitingFor('me', ['price', 'proof', 'stock']).length, 0);
});

void test('待确认的每一件都从收件人看得见的那个 Agent 手上来', () => {
  for (const item of data.waiting) {
    const agent = rules.agentOf(item.agent);
    assert.ok(agent, `${item.title} 没有来处`);
    assert.equal(agent.project, item.project, item.title);
    // 人交上来的，从他自己那块屏送来；Agent 交上来的，名字对得上
    if (data.people[item.from]) assert.equal(agent.by, item.from);
    else assert.equal(agent.name, item.from, item.title);
  }
});

void test('每个 Agent 都写明过去要专门配的岗位，二十五个不重样', () => {
  const posts = data.agents.map((agent) => agent.was);
  assert.ok(posts.every(Boolean));
  assert.equal(new Set(posts).size, 25);
});

void test('清晨的接力：递的人和接的人不是同一个，纸条上有字', () => {
  for (const relay of data.relays) {
    const from = rules.agentOf(relay.from);
    const to = rules.agentOf(relay.to);
    assert.ok(from && to && from.by !== to.by, relay.slip);
    assert.ok(relay.slip && relay.say && /^\d\d:\d\d$/.test(relay.at));
  }
});

void test('总览：四个项目二十四条线，跨三个月，标题里的数和数据对得上', async () => {
  const { enterprise } = await import('../content/site/enterprise.ts');
  assert.equal(data.lines.length, 24);
  assert.match(enterprise.command.title, /二十四条线.*三件/);
  assert.equal(rules.projectIds.length, 4);
  const { today, days } = data.calendar;
  for (const line of data.lines) {
    assert.ok(line.from < line.to && line.to < days, line.name);
    assert.ok(
      rules.canSee(line.by, line.project),
      `${line.name} 的人不在项目里`,
    );
    // 还没开始的线在今天之后，也没有 Agent；做完的线在今天之前
    if (line.state === 'queue') {
      assert.ok(line.from > today && !line.agent && !line.part, line.name);
    } else {
      assert.ok(line.from <= today && line.agent, line.name);
      assert.ok(
        data.agents.some(
          (agent) => agent.by === line.by && agent.name === line.agent,
        ),
        `${line.by} 没有带着「${line.agent}」`,
      );
    }
    if (line.state === 'done') assert.ok(line.part === 1 && line.to <= today);
  }
  assert.ok(
    data.lines.at(-1).to > 61 && data.lines.some((line) => line.to > 80),
  );
});

void test('总览：停着的线就是主理人的三件待确认；定下一件，那条线接着走', () => {
  const stuck = data.lines.filter((line) => line.state === 'wait');
  assert.deepEqual(
    new Set(stuck.map((line) => line.asks)),
    new Set(rules.waitingFor('me').map((item) => item.id)),
  );
  const before = rules.tally('me');
  const after = rules.tally('me', ['price']);
  assert.equal(before.wait, 3);
  assert.deepEqual([after.wait, after.run], [2, before.run + 1]);
  assert.equal(
    Object.values(before).reduce((a, b) => a + b),
    24,
  );
});

void test('总览：没加入的项目一条线也看不到；做事的人看得到自己定的做法', () => {
  assert.equal(rules.hiddenFrom('me'), 0);
  for (const person of ['zhou', 'su', 'chen']) {
    assert.equal(rules.hiddenFrom(person), 1, person);
    assert.ok(
      rules.linesFor(person).every((line) => line.project !== 'spring'),
    );
  }
  for (const person of data.crew) {
    const craft = rules.craftOf(person);
    assert.ok(craft.length && craft.every((way) => way.by === person), person);
    assert.ok(craft.every((way, i) => !i || way.used <= craft[i - 1].used));
  }
});

void test('交接带走三样：来龙去脉、已定、还没做；权限不跟着走', () => {
  assert.deepEqual(
    data.handoff.groups.map((group) => group.name),
    ['来龙去脉', '已定', '还没做'],
  );
  for (const group of data.handoff.groups)
    for (const [text, source] of group.items) assert.ok(text && source);
  assert.match(data.handoff.access, /登录和权限不带过去/);
});

void test('白板上十二条做法，条条写着谁定的、为什么定，新人用得上五条', () => {
  assert.equal(data.ways.length, 12);
  assert.equal(new Set(data.ways.map((way) => way.at.join())).size, 12);
  for (const way of data.ways) {
    assert.ok(way.why && way.when && way.version > 0, way.name);
    assert.ok(data.people[way.by], way.name);
    assert.ok(inside(room.project('board', room.stickyAt(way.at))), way.name);
  }
  assert.equal(rules.firstWays.length, 5);
});

void test('流程：说一句加一步，加在说的那个位置；写回之前总要先确认', () => {
  const ids = (added) => rules.route(added).map((step) => step.id);
  assert.deepEqual(ids([]), ['read', 'quote', 'plan', 'confirm', 'write']);
  assert.deepEqual(ids(['address']), [
    'read',
    'quote',
    'plan',
    'address',
    'confirm',
    'write',
  ]);
  // 说的先后不影响各自的位置，重复说也只加一次
  assert.deepEqual(
    ids(['address', 'member', 'deposit']),
    ids(['deposit', 'address', 'member', 'address']),
  );
  for (const added of [[], ['member'], ['address', 'member', 'deposit']])
    assert.deepEqual(ids(added).slice(-2), ['confirm', 'write']);
});

void test('报价和三单都算得平', () => {
  assert.equal(rules.costOf(), 58.4);
  assert.match(data.flow.steps.quote.did, /58\.4/);
  assert.ok(data.flow.steps.quote.note.includes(String(data.flow.price)));
  assert.equal(Math.round(200 * 14.8), 2960);
  for (const [, ...cells] of data.payment.rows)
    assert.equal(new Set(cells).size, 1);
});

void test('付款：指定的人没点头就不付，Agent 自己付不出去', () => {
  const start = rules.paymentStart;
  assert.equal(rules.isPaid(start), false);
  assert.equal(rules.waitingOn(start), 'me');
  const tried = rules.force(rules.force(start));
  assert.equal(rules.isPaid(tried), false);
  assert.equal(tried.tries, 2);
  assert.equal(rules.waitingOn(tried), 'me');
  // 不是被指定的人，点头也不算
  assert.equal(rules.approve(start, 'zhou'), start);
  assert.equal(rules.isPaid(rules.approve(start, 'me')), true);
});

void test('付款：要两个人同意时差一票都不付；换审批人要重新来过', () => {
  const both = rules.setPolicy(rules.paymentStart, 'both');
  const one = rules.approve(both, 'me');
  assert.equal(rules.isPaid(one), false);
  assert.equal(rules.waitingOn(one), 'zhou');
  assert.equal(rules.approve(one, 'me'), one);
  assert.equal(rules.isPaid(rules.approve(one, 'zhou')), true);
  const swapped = rules.setPolicy(one, 'zhou');
  assert.deepEqual(swapped.votes, []);
  assert.equal(rules.waitingOn(swapped), 'zhou');
});

void test('付款：退回以后不能再点头付出去，付了也退不回来', () => {
  const back = rules.refuse(rules.paymentStart);
  assert.equal(rules.isPaid(rules.approve(back, 'me')), false);
  assert.equal(rules.waitingOn(back), null);
  const paid = rules.approve(rules.paymentStart, 'me');
  assert.equal(rules.refuse(paid), paid);
});

void test('人、屏幕、便签在每个用到的角度里都落在画面上，底图和遮罩都在', () => {
  const heads = {
    morning: data.crew,
    command: data.crew,
    noon: ['lin', 'zhou'],
    board: ['chen'],
    desk: data.crew,
    dusk: ['me', 'zhou'],
  };
  for (const shape of ['wide', 'tall']) {
    for (const [view, crew] of Object.entries(heads))
      for (const person of crew)
        assert.ok(
          inside(room.project(view, room.headOf(person), shape)),
          `${view} ${person} ${shape}`,
        );
    assert.ok(inside(room.project('board', room.newcomerAt, shape)));
    assert.ok(inside(room.project('dusk', room.glassAt, shape)));
    for (const way of data.ways)
      assert.ok(inside(room.project('board', room.stickyAt(way.at), shape)));
  }
  for (const [id, view] of Object.entries(room.views)) {
    assert.ok(view.alt, id);
    for (const name of [
      `${id}-1328.webp`,
      `${id}-${view.wide.w}.webp`,
      `${id}-tall-${view.tall.w}.webp`,
      `${id}-screens.webp`,
      `${id}-tall-screens.webp`,
    ])
      assert.ok(
        existsSync(
          new URL(`../public/site/enterprise/${name}`, import.meta.url),
        ),
        name,
      );
  }
});

const near = (a, b, slack = 1e-6) =>
  assert.ok(
    Math.abs(a.x - b.x) < slack && Math.abs(a.y - b.y) < slack,
    `${a.x},${a.y} 不在 ${b.x},${b.y}`,
  );

void test('工作台从屏幕上展开：四个角一一对上，展开到底就是原样', () => {
  const quad = room.screenQuad('desk', 'me', 2);
  // matrix3d 把 740×482 的窗口的四个角送到屏幕的四个角
  const m = optics
    .matrix(740, 482, quad)
    .match(/-?[\d.]+(?:e-?\d+)?/g)
    .slice(1)
    .map(Number);
  [
    [0, 0],
    [740, 0],
    [740, 482],
    [0, 482],
  ].forEach(([x, y], index) => {
    const w = m[3] * x + m[7] * y + m[15];
    near(
      {
        x: (m[0] * x + m[4] * y + m[12]) / w,
        y: (m[1] * x + m[5] * y + m[13]) / w,
      },
      quad[index],
      0.01,
    );
  });
  const flat = optics.box(0, 0, 740, 482);
  assert.deepEqual(optics.mix(quad, flat, 1), flat);
});

void test('递东西用到的屏都在画面里，方向没有反，小界面贴得上', () => {
  const used = [
    ['noon', 'lin', 0],
    ['noon', 'zhou', 1],
    ['noon', 'zhou', 2],
    ['desk', 'me', 1],
    ['desk', 'zhou', 0],
    ['desk', 'su', 0],
    ['dusk', 'me', 1],
    ['dusk', 'zhou', 0],
    ['dusk', 'zhou', 1],
    ...data.agents.map((agent) => ['morning', agent.by, agent.screen]),
    ...data.agents.map((agent) => ['command', agent.by, agent.screen]),
  ];
  for (const shape of ['wide', 'tall'])
    for (const [view, person, index] of used) {
      const quad = room.screenQuad(view, person, index, shape);
      const name = `${view} ${person} ${index} ${shape}`;
      for (const corner of quad) assert.ok(inside(corner), `${name} 出画了`);
      assert.ok(quad[0].x < quad[1].x && quad[0].y < quad[3].y, name);
      // 屏里的小界面用仿射变换贴，左上角必须正好落在屏角上
      const at = room
        .screenMatrix(view, person, index, shape)
        .split(' ')
        .map(Number);
      const { w, h } = room.views[view][shape];
      near(
        { x: at[4], y: at[5] },
        { x: (quad[0].x / 100) * w, y: (quad[0].y / 100) * h },
        0.01,
      );
    }
});
