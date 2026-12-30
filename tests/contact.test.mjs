import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  contactPage,
  followIdea,
  form,
  intents,
  letter,
  topics,
} from '../content/site/contact.ts';

const source = (file) =>
  readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

await test('五种来意仍映射到后端认识的角色，纸条只换叫法', () => {
  assert.deepEqual(
    Object.fromEntries(intents.map(({ id, role }) => [id, role])),
    {
      enterprise: '企业合作',
      follow: '早期体验者',
      share: '创造者',
      feedback: '早期体验者',
      other: '早期体验者',
    },
  );
  assert.deepEqual(
    Object.keys(letter.stamps),
    intents.map(({ id }) => id),
  );
  assert.equal(letter.send, '发送');
});

await test('每个入口都预选得上来意，评测页过来带着一句话', () => {
  const known = new Set(intents.map(({ id }) => id));
  for (const [topic, { intent, idea }] of Object.entries(topics)) {
    assert(known.has(intent), topic);
    assert.match(topic, /^[a-z0-9][a-z0-9-]{0,39}$/, topic);
    // 后端要求留言至少五个字：预填的话直接发出去也要过得了
    if (idea) assert(idea.length >= 5 && idea.length <= 1200, topic);
  }
  assert.deepEqual(topics.harness, {
    intent: 'other',
    idea: '我想聊聊 Work Harness Benchmark。',
  });
  assert.equal(topics.work.idea, '我想报名参加 Molis Work 内测。');
  assert.equal(topics.cli.product, 'work');
  assert.equal(topics.read.product, 'molis-read');
  assert.equal(followIdea('Molis Link'), '想关注 Molis Link 的进展。');
});

await test('处理方式的原句一个字不动', () => {
  assert.equal(
    form.handling,
    '表单内容存入团队私密收件箱，不公开展示，目前不会自动回信。',
  );
  assert.deepEqual(contactPage.handling, [
    '只收你填写的称呼、邮箱、来意和内容，以及你从哪个入口过来。',
    '只用来了解你的想法、联系你；不出售，也不用于广告。',
  ]);
  assert.equal(form.consent, '同意 Molis AI 用这些信息联系我。');
});

await test('没收到服务端的成功，就画不出回执', () => {
  const page = source('app/(site)/contact/letter.tsx');
  // 「收到了」只在回执里，回执只在 done 里，done 只在 sent.ok 之后
  assert.equal(page.match(/setPhase\('done'\)/g)?.length, 1);
  assert.match(
    page,
    /if \(sent\.ok\) \{[\s\S]*?await trip\?\.land\(\);[\s\S]*?setPhase\('done'\);\s*\} else \{/,
  );
  assert.match(page, /phase === 'done' && received \? \(\s*<Receipt/);
  assert(!source('app/(site)/contact/flight.ts').includes('success'));
});

await test('嵌在企业页和定价页里的表单不换样子', () => {
  assert.match(source('app/(site)/enterprise/night.tsx'), /<ContactForm\b/);
  for (const file of [
    'app/(site)/enterprise/night.tsx',
    'app/(site)/pricing/compare.tsx',
  ])
    assert.doesNotMatch(
      source(file).match(/<ContactForm[\s\S]*?\/>/)?.[0] ?? '',
      /view=/,
      file,
    );
});
