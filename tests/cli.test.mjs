import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { matrix } from './content/site/matrix';
      export { backup, steps } from './app/(site)/cli/session';
      export { source } from './app/(site)/cli/source';
      export { HIGH, level } from './app/(site)/cli/tide';
      export { COLS, views } from './app/(site)/cli/views';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
});
const { matrix, backup, steps, source, HIGH, level, COLS, views } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

void test('四条命令从空目录走到工作台，铭牌里也写着', () => {
  const verbs = steps.map((step) => step.verb);
  assert.deepEqual(verbs, ['create', 'dev', 'pack', 'install']);
  assert.match(matrix.cli.plate[0][1], new RegExp(verbs.join(' \\| ')));
});

void test('河里的源码每屏一份，一行不超过河面的宽度', () => {
  assert.equal(source.length, views.length);
  for (const lines of source) {
    assert.ok(lines.length >= 40, '太短会在近处看出重复');
    for (const line of lines) {
      assert.ok(line.length <= COLS, line);
      assert.match(line, /^[\x20-\x7e]+$/, line);
    }
  }
});

void test('潮汐笔记里写的水位都落在同一条曲线上', () => {
  const metres = (hour) => level(hour).toFixed(1);
  assert.equal(metres(HIGH), '2.8', '18:52 满潮');
  assert.equal(metres(17 + 40 / 60), '2.6', '现在');
  assert.equal(metres(20), '2.6', '开场');
  assert.equal(metres(25 + 5 / 60), '0.6', '01:05 退到底');
  assert.ok(level(HIGH) > level(HIGH - 0.2) && level(HIGH) > level(HIGH + 0.2));
});

void test('备份里那个 44 字节的文件，改掉一个字节，摘要就是画面上那一串', () => {
  const file = backup.find((item) => 'broken' in item);
  const sum = (text) =>
    createHash('sha256').update(text).digest('hex').slice(0, 12);
  const body = '{"sequence":1,"title":"Local sample result"}';
  assert.equal(Buffer.byteLength(body) + ' B', file.size);
  assert.equal(sum(body), file.sum);
  assert.equal(sum(body.replace('1', '7')), file.broken);
});
