import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Molis Work 团队与企业版（/enterprise）的文案约束：负责人确认的宣言、诚实红线、产品状态。
// 演示里的规则见 tests/enterprise-studio.test.mjs，方案推荐与咨询预填见 tests/enterprise-pricing.test.mjs。

const { enterprise } = await import('../content/site/enterprise.ts');
const studio = await import('../content/site/enterprise-studio.ts');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

/** 页面上会出现的全部文字：两份内容文件里的字符串，函数用示例参数算一遍。五个业务问题只给 /pricing，不算 */
function words(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (typeof value === 'function') out.push(String(value('甲', 3, 2)));
  else if (value && typeof value === 'object')
    for (const item of Object.values(value)) words(item, out);
  return out;
}
const { questions, ...page } = enterprise;
const copy = words(page)
  .concat(words({ ...studio }))
  .join('\n');

void test('开屏是负责人写下的两句宣言', () => {
  assert.equal(
    enterprise.morning.title,
    '下一代最能打的公司，可能只有 5 个人。',
  );
  assert.equal(enterprise.morning.line, '5 人团队，30 人战力。');
});

void test('每个核心亮点都说清过去要靠哪些人手，治理那屏列出六条边界', () => {
  for (const id of ['command', 'noon', 'board', 'desk'])
    assert.match(enterprise[id].line, /^过去/, id);
  assert.equal(enterprise.dusk.bounds.length, 6);
  assert.equal(enterprise.command.seats.length, 2);
});

void test('诚实红线：不写内部黑话、引导语、客户背书和仓库名', () => {
  for (const banned of [
    'molis-club',
    '80/20',
    '微调',
    '往下滑',
    '试试看',
    '已服务',
    '客户案例',
    '客户好评',
    '行业领先',
  ])
    assert.ok(!copy.includes(banned), `页面文案里出现了「${banned}」`);
  assert.ok(!/(提升|节省|提高|效率)\s*\d/.test(copy), '不写量化成效');
  assert.match(enterprise.night.logos, /还没有客户名单/);
});

void test('产品里没有依据的能力不写', () => {
  for (const banned of ['训练', '上限', '撤回', '回滚', '逐级', '分级'])
    assert.ok(!copy.includes(banned), `页面文案里出现了「${banned}」`);
});

void test('产品状态照实写：整页开发中，人对人的交接单独标规划中，演示标示意', () => {
  assert.match(enterprise.morning.stage, /开发中/);
  assert.match(enterprise.noon.stage, /规划中/);
  for (const word of [/按项目共享/, /开发/, /尚未验收/, /示意/, /虚构/])
    assert.match(enterprise.night.honest, word);
  assert.equal(enterprise.note, '示意');
  // 六屏都用同一个 Scene，标注写在它里面；付款和写回只说模拟
  assert.match(read('../app/(site)/enterprise/room.tsx'), /enterprise\.note/);
  for (const file of ['morning', 'command', 'noon', 'board', 'desk', 'dusk'])
    assert.match(read(`../app/(site)/enterprise/${file}.tsx`), /<Scene\b/);
  assert.match(studio.payment.paid, /模拟/);
  assert.match(studio.flow.written, /模拟/);
});

void test('需要人拍板的事只有「待确认」这一个叫法，与 /work 一致', () => {
  assert.equal(studio.overview.waiting, '待确认');
  for (const word of ['等你定', '风险账', '活档案', '置物架'])
    assert.ok(!copy.includes(word), `还在用旧叫法「${word}」`);
});

void test('报名：人数写进留言第一句，三步写清报名以后怎么走', () => {
  assert.equal(enterprise.night.count('3–5'), '我们有 3–5 个人。');
  assert.equal(enterprise.night.count('更多'), '我们超过 15 个人。');
  assert.equal(enterprise.night.steps.length, 3);
});

void test('/pricing 仍在用的五个业务问题原样保留', () => {
  assert.deepEqual(
    questions.items.map((item) => item.id),
    ['where', 'busy', 'knowledge', 'product', 'team'],
  );
  for (const item of questions.items)
    assert.ok(item.short && item.title, `${item.id} 缺短说法或原句`);
});
