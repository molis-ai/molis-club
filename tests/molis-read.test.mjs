import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
  INITIAL_HERO_STATE,
  MOLIS_READ,
  assistantAct,
  canvasAct,
  contactHref,
  heroBook,
  heroEditions,
  heroPhrases,
  judgePractice,
  judgeQuiz,
  promoteBesideToTab,
  readMeta,
  readPaintings,
  readPlate,
  readingModeOf,
  returnToHeroSource,
  selectHeroPhrase,
  shelfAct,
  switchReadingMode,
} = mod;

void test('路由、油画资产与诚实边界：标明开发中与示意，不放私仓或假下载链', () => {
  assert.equal(MOLIS_READ, '/molis-read');
  assert.equal(contactHref('read'), '/contact?topic=read');
  assert.match(readMeta.lead, /开发中/);
  assert.match(readMeta.lead, /花园与陶器/);
  assert.match(readMeta.lead, /示意/);

  for (const { src } of Object.values(readPaintings)) {
    const file = new URL(`../public${src}`, import.meta.url);
    assert.ok(existsSync(file), `缺少油画文件 ${src}`);
  }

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
    heroEditions,
    shelfAct,
    canvasAct,
    assistantAct,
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

void test('首屏原句交互与四种读法切换：展开签页、切换读法与返回原句均成立', () => {
  const ids = heroBook.paragraphs
    .flat()
    .filter((seg) => seg.kind === 'phrase')
    .map((seg) => seg.id);
  assert.deepEqual(ids, ['gap', 'countdown', 'earphone']);
  for (const id of ids) {
    assert.ok(heroPhrases[id], `缺少词条 ${id}`);
    assert.ok(heroPhrases[id].tab.paragraphs.length >= 2);
  }

  // 默认态：原文 + 右侧「白色的耳机线」句旁短答
  assert.deepEqual(INITIAL_HERO_STATE, {
    screen: 'source',
    reading: 'original',
    beside: 'earphone',
    flash: null,
  });

  // 再次点击「白色的耳机线」对称收起；升级为签页后返回并短暂照亮
  const closed = selectHeroPhrase(INITIAL_HERO_STATE, 'earphone');
  assert.deepEqual(closed, {
    screen: 'source',
    reading: 'original',
    beside: null,
    flash: null,
  });
  const reopened = selectHeroPhrase(closed, 'earphone');
  const promoted = promoteBesideToTab(reopened);
  assert.deepEqual(promoted, {
    screen: 'tab',
    phrase: 'earphone',
    reading: 'original',
  });
  assert.deepEqual(returnToHeroSource(promoted), {
    screen: 'source',
    reading: 'original',
    beside: null,
    flash: 'earphone',
  });

  // 点击「信息差」直接打开延展签页，返回原文照亮「信息差」
  const gapTab = selectHeroPhrase(closed, 'gap');
  assert.deepEqual(gapTab, {
    screen: 'tab',
    phrase: 'gap',
    reading: 'original',
  });
  assert.deepEqual(returnToHeroSource(gapTab), {
    screen: 'source',
    reading: 'original',
    beside: null,
    flash: 'gap',
  });

  // 四种读法映射与切换
  assert.equal(readingModeOf(false, false), 'full');
  assert.equal(readingModeOf(false, true), 'writer');
  assert.equal(readingModeOf(true, false), 'quick');
  assert.equal(readingModeOf(true, true), 'writer-quick');

  for (const mode of ['full', 'writer', 'quick', 'writer-quick']) {
    assert.ok(heroEditions[mode], `缺少读法 ${mode}`);
    const switched = switchReadingMode(gapTab, mode);
    assert.equal(switched.screen, 'source');
    assert.equal(switched.reading, mode);
    assert.equal(switched.beside, null);
    assert.deepEqual(returnToHeroSource(switched), {
      screen: 'source',
      reading: 'original',
      beside: null,
      flash: null,
    });
  }
});

void test('正文下练习与快学小测：首次答错先给线索，答对后给出依据', () => {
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
  assert.equal(hit.message, assistantAct.practice.fullExplanation);

  // 拆解方法快学题：正确答案为 0
  const wq = heroEditions['writer-quick'].quiz;
  const wqMiss = judgeQuiz(start, 1, wq.correct, wq.clue, wq.explanation);
  assert.equal(wqMiss.verdict, 'clue');
  const wqHit = judgeQuiz(wqMiss.next, 0, wq.correct, wq.clue, wq.explanation);
  assert.equal(wqHit.verdict, 'correct');
  assert.equal(wqHit.message, wq.explanation);
});

void test('花园与陶器皮肤、动效与可访问性守恒', () => {
  const css = readFileSync(
    new URL('../app/(site)/molis-read/read.css', import.meta.url),
    'utf8',
  );
  // 验证真实 garden 皮肤色板
  assert.match(css, /--rd-paper:\s*#f7f0e6/i);
  assert.match(css, /--rd-panel:\s*#fffaf3/i);
  assert.match(css, /--rd-accent:\s*#a44f27/i);
  assert.match(css, /--rd-action:\s*#30251f/i);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(css, /transition:\s*all\b/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)/);
});
