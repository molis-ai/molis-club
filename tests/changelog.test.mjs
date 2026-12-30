import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { build } from 'esbuild';

// 走和页面相同的数据、分周与画面，不另存第二份。
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { changes } from './content/site/resources';
      export { guides } from './content/site/handbooks';
      export { weeks, releases, pickProduct } from './app/(site)/changelog/weeks';
      export { scenes } from './app/(site)/changelog/figures';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
});
const { changes, guides, weeks, releases, pickProduct, scenes } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

const progress = changes.filter((c) => !c.version);
const COMMIT =
  /^https:\/\/github\.com\/molis-ai\/(molis-work|DropAgent)\/commit\/[0-9a-f]{40}$/;

void test('日志从新到旧，日期真实且不晚于今天，锚点唯一', () => {
  const today = new Date().toISOString().slice(0, 10);
  const ids = new Set();
  for (const [i, entry] of changes.entries()) {
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/, entry.id);
    assert.equal(
      new Date(entry.date).toISOString().slice(0, 10),
      entry.date,
      entry.id,
    );
    assert(entry.date <= today, `${entry.id} 的日期晚于今天`);
    if (i) assert(entry.date <= changes[i - 1].date, `${entry.id} 的顺序不对`);
    assert.match(entry.id, /^[a-z][a-z0-9.-]*$/);
    assert(!ids.has(entry.id), '重复锚点 ' + entry.id);
    ids.add(entry.id);
    for (const key of ['title', 'summary', 'product'])
      assert(entry[key], `${entry.id} 缺 ${key}`);
    assert(entry.links.length, `${entry.id} 没有出处`);
  }
});

void test('可以下载的版本有版本号和对应的发布页', () => {
  assert(releases.length);
  for (const { id, version, links } of releases) {
    assert.match(version, /^v\d+\.\d+\.\d+$/, id);
    assert(
      links.some(
        ([, href]) =>
          href.startsWith('https://github.com/molis-ai/') &&
          href.endsWith('/releases/tag/' + version),
      ),
      `${id} 没有 ${version} 的发布页`,
    );
  }
});

void test('开发中的条目有真实提交可核对，不许诺已经能下载', () => {
  assert(progress.length);
  for (const { id, title, summary, links, guide } of progress) {
    assert(
      links.some(([, href]) => COMMIT.test(href)),
      `${id} 没有提交链接`,
    );
    for (const [, href] of links) assert.match(href, COMMIT, id);
    for (const word of ['发布', '上线', '正式版', '可以下载', '主线', '合入'])
      assert(!(title + summary).includes(word), `${id} 出现「${word}」`);
    if (guide) {
      const anchor = guide[1].replace('/docs#', '');
      const known = guides.flatMap((g) =>
        g.lessons.flatMap((l) => [
          l.id,
          ...l.sections.map((s) => `${l.id}-${s.key}`),
        ]),
      );
      assert(known.includes(anchor), `${id} 的文档地址 ${anchor} 不存在`);
    }
  }
});

void test('按周分组不丢条目，周一开头，最近一周不写还没到的日子', () => {
  assert.deepEqual(
    weeks.flatMap((w) => w.entries.map((e) => e.id)),
    progress.map((e) => e.id),
  );
  for (const { start, end, entries } of weeks) {
    assert.equal(new Date(start).getUTCDay(), 1, start);
    for (const { date } of entries) assert(start <= date && date <= end, date);
  }
  assert.equal(weeks[0].end, progress[0].date);
});

void test('每条都有画面：截图用真实文件，其余都带说明', () => {
  const pictured = [...progress, ...releases.slice(1)].map((e) => e.id);
  assert.deepEqual(new Set(Object.keys(scenes)), new Set(pictured));
  for (const [id, scene] of Object.entries(scenes)) {
    assert(scene.alt.length > 10, id);
    assert('shot' in scene || scene.node, id);
    if ('shot' in scene)
      assert(existsSync(`public/site/handbooks/${scene.shot}.webp`), id);
  }
});

void test('地址里只认能筛选的产品，旧 cli 参数归入 work', () => {
  assert.equal(pickProduct('work'), 'work');
  assert.equal(pickProduct('cli'), 'work');
  assert.equal(pickProduct('drop-agent'), 'drop-agent');
  for (const value of ['molis-link', 'x', '', undefined, ['cli', 'work']])
    assert.equal(pickProduct(value), null);
});
