import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// 内容模块之间用不带扩展名的相对路径互相引用（给打包器用）；在 Node 里补上 .ts 再找
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier))
        return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { studio } = await import('../content/site/studio.ts');
const { knot } = await import('../content/site/about.ts');
const { alongGroups } = await import('../content/site/along.ts');
const {
  authorOf,
  essays,
  essaysTitle,
  excerpts,
  findEssay,
  hooks,
  neighbours,
  sectionCount,
  splitTitle,
} = await import('../content/site/essays.ts');
const about = '../app/(site)/about';
const plan = await import(`${about}/knot-plan.ts`);
const feel = await import(`${about}/feel.ts`);
const desk = await import(`${about}/desk-plan.ts`);

void test('工作室的话逐句都在底稿里', () => {
  const script = read('docs/studio-intro.md').replace(/\*\*|^> /gm, '');
  const { keywords: _keywords, voice, ...lines } = studio;
  for (const line of [...voice, ...Object.values(lines)])
    assert.ok(script.includes(line), `底稿里没有：${line}`);
});

void test('「线结」一屏的问题和四句话，都出自《隐形的工作》正文', () => {
  const { body } = findEssay('hidden-work');
  for (const line of [knot.title.join(''), knot.lead, ...knot.vows])
    assert.ok(body.includes(line), `正文里没有：${line}`);
  assert.equal(knot.ais.length, 5);
  // 清单的四栏，各有一件隐形的工作落进去
  assert.deepEqual(
    knot.chores
      .filter(({ home }) => home !== undefined)
      .map(({ home }) => knot.homes[home]),
    knot.homes,
  );
});

void test('三篇文章：新的一篇合并进来，stories.json 仍是原来两篇', () => {
  const stories = JSON.parse(read('content/stories.json'));
  assert.deepEqual(
    stories.map((story) => story.slug),
    ['human-scale', 'idealism'],
  );
  assert.deepEqual(
    essays.map((story) => story.slug),
    ['hidden-work', 'human-scale', 'idealism'],
  );
  for (const story of stories) assert.deepEqual(findEssay(story.slug), story);
  assert.deepEqual(splitTitle(findEssay('hidden-work').title), {
    main: '隐形的工作',
    sub: '我们为什么做 Molis Work',
  });
  assert.deepEqual(
    essays.map((story) => sectionCount(story.body)),
    [9, 7, 8],
  );
  // 署名未定的那篇先写工作室，不写人名
  assert.deepEqual(authorOf('hidden-work'), { name: 'Molis AI', studio: true });
  assert.equal(authorOf('idealism').name, '一骏');
  for (const story of essays) {
    assert.ok(hooks[story.slug] && excerpts[story.slug], story.slug);
    assert.ok(
      story.body.includes(excerpts[story.slug].slice(0, 16)),
      `${story.slug} 的摘句出自正文`,
    );
  }
  assert.ok(essaysTitle.includes('选择做什么、为什么做'));
});

void test('上一篇、下一篇按桌上的顺序接好，两头不绕回去', () => {
  const slug = (story) => story?.slug;
  const chain = essays.map((story) => {
    const { prev, next } = neighbours(story.slug);
    return [slug(prev), slug(next)];
  });
  assert.deepEqual(chain, [
    [undefined, 'human-scale'],
    ['hidden-work', 'idealism'],
    ['human-scale', undefined],
  ]);
});

void test('三只开关的手感：第 1 稿没有行程，第 4 稿冲过头又抢先提示，定稿落定了才说话', () => {
  const [first, fourth, final] = feel.drafts;
  const peak = (draft) =>
    Math.max(
      ...Array.from({ length: 90 }, (_, i) => feel.position(draft, i * 10)),
    );
  assert.equal(feel.position(first, 0), 1);
  assert.equal(feel.toastAt(first), 0);
  assert.ok(peak(fourth) > 1.1, '第 4 稿冲过头');
  assert.ok(feel.toastAt(fourth) < fourth.travel, '第 4 稿的提示在路上就出来');
  assert.ok(peak(final) <= 1, '定稿不过头');
  assert.ok(feel.toastAt(final) > feel.landing(final), '定稿落定以后才提示');
  for (const draft of feel.drafts) {
    assert.equal(feel.position(draft, -1), 0);
    assert.equal(feel.position(draft, feel.WINDOW), 1);
    // 曲线图上的杏色点落在图里
    const { dot } = feel.trace(draft, 132, 40);
    assert.ok(dot.x > 0 && dot.x < 132 && dot.y > 0 && dot.y < 40);
  }
});

void test('线结：缠着时线都到人身上，松开后都接到清单两边；宽屏和手机都成立', () => {
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [390, 844],
    [390, 664],
  ]) {
    const scene = plan.plan(width, height);
    const { man, sheet, floor } = scene;
    assert.equal(scene.tall, width < height);
    assert.ok(floor < height, '地面在屏里');
    for (let i = 0; i < plan.strandCount; i += 1) {
      const knotted = plan.strandAt(scene, i, 0).at(-1);
      assert.ok(Math.abs(knotted.x - man.from) < man.h * 0.6, '缠在人身上');
      assert.ok(knotted.y > floor - man.h * 1.2 && knotted.y < floor);
      const loose = plan.strandAt(scene, i, 1).at(-1);
      assert.ok(
        Math.min(
          Math.abs(loose.x - sheet.x),
          Math.abs(loose.x - sheet.x - sheet.w),
        ) < 0.5,
        '接到清单边上',
      );
      assert.ok(loose.y > sheet.y && loose.y < sheet.y + sheet.h);
    }
    // 松开以后小卡不压着清单，也不出屏
    for (const { to } of scene.cards) {
      const half = scene.card.w / 2;
      assert.ok(to.x - half >= 0 && to.x + half <= width, '小卡在屏里');
      assert.ok(to.x + half <= sheet.x || to.x - half >= sheet.x + sheet.w);
    }
  }
});

void test('54 张卡都在桌上，收拢时一张不少、互不重叠', () => {
  const names = alongGroups
    .flatMap((group) => group.items)
    .map((item) => item.name);
  assert.equal(names.length, 54);
  assert.equal(new Set(names).size, 54);
  for (const columns of [desk.WIDE, desk.NARROW]) {
    const spots = desk.scatter(names, columns);
    assert.equal(spots.length, 54);
    for (const { x, y } of spots)
      assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1);
  }
  for (const count of [2, 3, 4, 5, 32])
    for (const narrow of [false, true]) {
      const spots = desk.gather(count, desk.gatherColumns(count, narrow));
      assert.equal(new Set(spots.map(({ x, y }) => `${x},${y}`)).size, count);
    }
});
