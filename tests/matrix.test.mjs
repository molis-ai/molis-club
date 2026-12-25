import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { matrix } from './content/site/matrix';
      export { clean, createCommand, inspect, phrase, tide } from './app/(site)/cli/session';
      export { example, petals } from './app/(site)/drop-agent/samples';
      export { claims, hands } from './app/(site)/drop-agent/story';
      export { invert, multiply, project, toQuad } from './app/(site)/molis-link/homography';
      export { day } from './app/(site)/molis-link/day';
      export { meet, quote, verdict } from './app/(site)/molis-link/next/rules';
      export { hit, petalAt } from './app/(site)/drop-agent/ring';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
});
const {
  matrix,
  clean,
  createCommand,
  inspect,
  phrase,
  tide,
  example,
  petals,
  claims,
  hands,
  invert,
  multiply,
  project,
  toQuad,
  day,
  quote,
  verdict,
  meet,
  hit,
  petalAt,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

void test('复制出去的创建命令，粘贴后仍是访客写的名字', () => {
  assert.match(createCommand('潮汐笔记'), /--name "潮汐笔记" --source/);
  assert.match(createCommand('$(whoami)'), /--name '\$\(whoami\)' --source/);
  assert.match(createCommand("a'b`c"), /--name 'a'\\''b`c' --source/);
  assert.equal(clean('  \n '), '潮汐笔记');
  assert.equal(clean('海\u0007 面\n'), '海 面');
});

void test('示例里的满潮落在放映开场前后', () => {
  const hours = Array.from({ length: 49 }, (_, i) => 12 + i / 4);
  const high = hours.reduce((a, b) => (tide(b) > tide(a) ? b : a));
  assert.ok(Math.abs(high - 19) <= 0.25);
});

void test('轮盘六瓣各归各位，圆心、缝隙和外圈都不承接文件', () => {
  petals.forEach((petal, i) => {
    const { x, y } = petalAt(i);
    assert.equal(hit(x, y), petal);
  });
  assert.equal(hit(0, 0), null);
  assert.equal(hit(48, -83), null);
  assert.equal(hit(0, -160), 'outside');
});

void test('访客拖走的文件与面板里显示的结果一致', async () => {
  for (const action of ['summary', 'extract', 'translate', 'convert']) {
    const { file, text } = example(action);
    const saved = await readFile(`public/site/drop-agent/${file}`, 'utf8');
    assert.equal(saved, text + '\n', file);
  }
  const pdf = await readFile('public/site/drop-agent/by-the-sea.pdf');
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});

void test('pack 对译文的三种判断：缺词、参数对不上、通过', () => {
  assert.equal(inspect(' ').code, 'ui.locale_missing_key');
  assert.equal(inspect('潮が満ちていきます').code, 'ui.locale_args');
  assert.match(inspect('{time} 時').reason, /用 time，/);
  assert.ok(inspect(phrase.ja).ok);
});

void test('纸角对准时，取景框里正好是一张正的纸', () => {
  const quad = [
    { x: 226, y: 62 },
    { x: 474, y: 34 },
    { x: 584, y: 446 },
    { x: 176, y: 500 },
  ];
  const onDesk = toQuad(300, 400, quad);
  [
    [0, 0],
    [300, 0],
    [300, 400],
    [0, 400],
  ].forEach(([x, y], i) => {
    const p = project(onDesk, { x, y });
    assert.ok(Math.hypot(p.x - quad[i].x, p.y - quad[i].y) < 1e-6);
  });
  const p = project(multiply(invert(onDesk), onDesk), { x: 120, y: 260 });
  assert.ok(Math.hypot(p.x - 120, p.y - 260) < 1e-6);
});

void test('没有确认过的隔离如实写未确认，整页不承诺沙箱', () => {
  for (const { name, facts } of hands)
    for (const [term, value, sure] of facts)
      assert.equal(sure, !value.includes('未确认'), name + term);
  assert.doesNotMatch(JSON.stringify([matrix.drop, claims]), /沙箱/);
  assert.match(JSON.stringify(hands[1]), /实际限制由执行器提供/);
});

void test('三页的说法不越过产品边界', () => {
  const said = JSON.stringify(matrix);
  assert.doesNotMatch(said, /任何网络|随时随地|绝对安全|零风险/);
  assert.match(JSON.stringify(matrix.link), /不走服务器中转/);
  for (const id of ['link', 'drop'])
    assert.match(JSON.stringify(matrix[id].plate), /尚未通过 Apple 公证/);
  // Molis Work 还没有公开安装包，CLI 页不写下载。
  assert.doesNotMatch(JSON.stringify(matrix.cli), /下载|npx|brew/);
  assert.match(JSON.stringify(matrix.cli.plate), /还没有公开安装包/);
  // 「延伸」里的设想没有做出来，只能出现在写明设想的那一幕。
  assert.doesNotMatch(
    JSON.stringify([matrix.link, day]),
    /会议|白板|多人共享|语音/,
  );
});

void test('设想几幕的数字和文稿对得上', () => {
  // 初稿和改完都是 23%，两处错正好抵消。换成 450 套才露馅。
  assert.equal(quote(600, 1, false).margin, 23);
  assert.equal(quote(600, 3, false).margin, 19);
  assert.equal(quote(600, 3, true).margin, 23);
  assert.equal(quote(450, 3, true).margin, 19);
  assert.match(verdict(0, 16), /不收货/);
  assert.match(verdict(1, 16), /240 套赶得上/);
  assert.match(verdict(1, 15), /晚了 30 分钟/);
  assert.match(verdict(1, 14), /晚了 1 小时 30 分钟/);
  // 厅 14:00 空出来，译员 14:45 到场，就从 14:45 开讲。
  assert.equal(meet(0, 0), 14.75);
  assert.equal(meet(0, 0.5), null);
  assert.equal(meet(0, 2), null);
});
