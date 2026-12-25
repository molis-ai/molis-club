import test from 'node:test';
import assert from 'node:assert/strict';
import { agents, people, story } from '../content/site/work-story/home-work.ts';
import {
  rippleCase,
  rippleCount,
  rippleDecided,
  rippleOwnerName,
} from '../content/site/work-story/home-ripple.ts';

const strings = (value) =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(strings)
      : [];

void test('牵连八处：七处在办，恰好一处停下等我，预售页文案在其中', () => {
  const { items } = rippleCase;
  assert.equal(items.length, story.rippleCount);
  assert.equal(new Set(items.map((item) => item.id)).size, items.length);
  const gates = items.filter((item) => item.gate);
  assert.equal(gates.length, 1);
  assert.equal(items.at(-1), gates[0], '等我的那一处排在最后');
  assert.deepEqual(gates[0].owner, { kind: 'person', id: 'me' });
  assert.ok(items.some((item) => item.name === '预售页文案'), '后面个人助理一章要接着说预售页');
  for (const item of items) {
    const known = item.owner.kind === 'agent' ? agents : people;
    assert.ok(item.owner.id in known, `${item.name} 的负责人在故事里`);
    assert.ok(rippleOwnerName(item.owner).length > 0);
    assert.ok(item.action.length > 0, `${item.name} 写了在做什么`);
  }
  assert.equal(
    items.filter((item) => !item.gate && item.owner.kind === 'agent').length,
    6,
    '六处交给 Agent，一处转给同事',
  );
});

void test('群里的话和故事底稿对得上', () => {
  const { messages, command, ack, gate } = rippleCase;
  assert.deepEqual(
    messages.map((m) => m.who),
    ['zhou', 'lin'],
  );
  assert.match(messages[0].text, /烫金版要多等五天/);
  assert.match(messages[1].text, /24 号开售/);
  assert.match(command.text, /压凹/);
  assert.match(command.text, /24 号开售不动/);
  assert.ok(command.mention.startsWith('@'));
  assert.match(ack.text, /查到 8 处。7 处已经分下去开工/);
  assert.match(gate.note, new RegExp(`^${story.reservations} 位老客`));
  assert.equal(story.craftDelayDays, 5);
});

void test('等我定的那一处：三个选项各带后果，定了之后三步接续', () => {
  const { options, followUps } = rippleCase.gate;
  assert.equal(options.length, 3);
  assert.equal(new Set(options.map((o) => o.id)).size, 3);
  for (const option of options) {
    assert.ok(option.label.length > 0 && option.effect.length > 0);
    assert.equal(rippleDecided(option), `已按「${option.label}」办`);
  }
  assert.equal(followUps.length, 3);
  assert.match(followUps[0], new RegExp(`^${story.reservations} 条说明`));
  assert.match(followUps[2], new RegExp(people.su.name));
  assert.equal(rippleCount(false), '7 处在办 · 1 处等你');
  assert.equal(rippleCount(true), '8 处都在办');
});

void test('窗内文字不带品牌前缀，也不出现仓库名', () => {
  for (const text of strings(rippleCase)) {
    assert.ok(!/molis/i.test(text), `不带品牌或仓库名：${text}`);
  }
});
