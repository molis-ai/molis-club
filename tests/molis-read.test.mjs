import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './content/site/molis-read';
      export { MOLIS_READ, contactHref } from './app/_site/routes';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});

const mod = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

const {
  INITIAL_HERO_VIEW,
  MOLIS_READ,
  canvasAct,
  contactHref,
  heroBook,
  heroPhrases,
  judgePractice,
  pathAct,
  promoteBesideToTab,
  quietAct,
  readMeta,
  readPlate,
  returnToHeroSource,
  selectHeroPhrase,
} = mod;

void test('路由、入口与诚实边界：标明开发中与示意，不放私仓或假下载链', () => {
  assert.equal(MOLIS_READ, '/molis-read');
  assert.equal(contactHref('read'), '/contact?topic=read');
  assert.match(readMeta.lead, /开发中/);
  assert.match(readMeta.lead, /示意/);

  const pageSrc = readFileSync(
    new URL('../app/(site)/molis-read/page.tsx', import.meta.url),
    'utf8',
  );
  const plateSrc = readFileSync(
    new URL('../app/(site)/molis-read/plate.tsx', import.meta.url),
    'utf8',
  );
  const allCopy = JSON.stringify([
    readMeta,
    heroBook,
    heroPhrases,
    canvasAct,
    quietAct,
    pathAct,
    readPlate,
  ]);
  assert.doesNotMatch(
    allCopy + pageSrc + plateSrc,
    /github\.com\/molis-ai\/molis-read|\.dmg|\.pkg|立即下载|下载安装包/,
  );
  assert.match(pageSrc, /contactHref\('read'\)/);
  assert.match(plateSrc, /contactHref\('read'\)/);

  const dates = JSON.parse(
    readFileSync(
      new URL('../content/site/page-dates.json', import.meta.url),
      'utf8',
    ),
  );
  assert.match(dates['/molis-read'], /^\d{4}-\d{2}-\d{2}$/);
});

void test('首屏原句交互：句旁短答可展开成签页，返回原句并照亮原词', () => {
  // 正文里标记的每个词都有对应内容
  const ids = heroBook.paragraphs
    .flat()
    .filter((seg) => seg.kind === 'phrase')
    .map((seg) => seg.id);
  assert.deepEqual(ids, ['gap', 'countdown', 'earphone']);
  for (const id of ids) {
    assert.ok(heroPhrases[id], `缺少词条 ${id}`);
    assert.ok(heroPhrases[id].tab.paragraphs.length >= 2);
  }

  // 默认状态停在原文，右侧展示「白色的耳机线」句旁短答
  assert.deepEqual(INITIAL_HERO_VIEW, {
    mode: 'source',
    beside: 'earphone',
    flash: null,
  });

  // 再次点击「白色的耳机线」对称收起
  const closed = selectHeroPhrase(INITIAL_HERO_VIEW, 'earphone');
  assert.deepEqual(closed, { mode: 'source', beside: null, flash: null });

  // 重新打开并升级为完整签页
  const reopened = selectHeroPhrase(closed, 'earphone');
  assert.deepEqual(reopened, { mode: 'source', beside: 'earphone', flash: null });
  const promoted = promoteBesideToTab(reopened);
  assert.deepEqual(promoted, { mode: 'tab', phrase: 'earphone' });

  // 点击「信息差」直接打开延展签页，返回原文后短暂照亮「信息差」
  const tab = selectHeroPhrase(closed, 'gap');
  assert.deepEqual(tab, { mode: 'tab', phrase: 'gap' });
  const back = returnToHeroSource(tab);
  assert.deepEqual(back, { mode: 'source', beside: null, flash: 'gap' });
});

void test('正文下练习：第一次答错先给线索，答对后给出依据并推进步骤', () => {
  const start = { selected: null, attempts: 0 };

  const miss1 = judgePractice(start, 0);
  assert.equal(miss1.verdict, 'clue');
  assert.match(miss1.message, /^线索：/);
  assert.equal(miss1.next.attempts, 1);

  const miss2 = judgePractice(miss1.next, 0);
  assert.equal(miss2.verdict, 'clue');
  assert.match(miss2.message, /插头掉了/);
  assert.equal(miss2.next.attempts, 2);

  const hit = judgePractice(miss1.next, 1);
  assert.equal(hit.verdict, 'correct');
  assert.equal(hit.message, pathAct.quiz.fullExplanation);
});

void test('动效与可访问性守恒：CSS 尊重 prefers-reduced-motion 且不含 transition: all', () => {
  const css = readFileSync(
    new URL('../app/(site)/molis-read/read.css', import.meta.url),
    'utf8',
  );
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(css, /transition:\s*all\b/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)/);
});
