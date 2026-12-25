import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { matrix } from './content/site/matrix';
      export { example, petals } from './app/(site)/drop-agent/samples';
      export { invert, multiply, project, toQuad } from './app/(site)/molis-link/homography';
      export { day } from './app/(site)/molis-link/day';
      export { meet, quote, verdict } from './app/(site)/molis-link/next/rules';
      export { band, petalAt, turn } from './app/(site)/drop-agent/wheel';
      export { contents, edits, widthAt } from './app/(site)/drop-agent/ink';
      export { signups, wishes } from './app/(site)/drop-agent/wishes';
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
  example,
  petals,
  invert,
  multiply,
  project,
  toQuad,
  day,
  band,
  petalAt,
  turn,
  contents,
  edits,
  widthAt,
  signups,
  wishes,
  meet,
  quote,
  verdict,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

void test('轮盘和 DropAgent 同一组几何：六瓣、空心、缝隙、离开', () => {
  petals.forEach((_, index) => {
    const { x, y } = petalAt(index);
    assert.equal(band(x, y), index);
  });
  assert.deepEqual(
    petals.map(({ label }) => label),
    ['加入材料', '发给终端', '总结', '提取信息', '翻译', '转 MD'],
  );
  assert.equal(band(0, 0), 'hole');
  assert.equal(band(48, -83), 'gap');
  // 外沿 128，再出去 18 才算离开。
  assert.notEqual(band(0, -145), 'outside');
  assert.equal(band(0, -147), 'outside');
  // 往右拖时，右边两瓣先开，左边两瓣最后。
  assert.equal(Math.min(...petals.map((_, i) => turn(i, 0))), turn(1, 0));
  assert.equal(Math.max(...petals.map((_, i) => turn(i, 0))), turn(4, 0));
});

void test('副本没画过就和原件一字不差，画一笔内容就变', async () => {
  const file = new Uint8Array(
    await readFile('public/site/drop-agent/by-the-sea.pdf'),
  );
  assert.deepEqual(contents(file, []), file);
  const once = contents(file, [[{ x: 0.2, y: 0.3, w: 0.01 }]]);
  assert.equal(once.length, file.length + 12);
  assert.deepEqual(once.subarray(0, file.length), file);
});

void test('笔走得快就细，Agent 改的几笔都落在纸上', () => {
  assert.ok(widthAt(4) < widthAt(0.2));
  const box = (y, width, height) => ({ x: 0.05, y, width, height });
  const paths = edits(
    box(0.74, 0.55, 0.13),
    box(0.9, 0.6, 0.06),
    box(0.98, 0.88, 0.13),
  );
  assert.equal(paths.length, 3);
  for (const { x, y } of paths.flat())
    assert.ok(x > -0.05 && x < 1 && y > 0.7 && y < 1.2);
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

void test('五件麻烦各配一个真动作，文件名和写法照 DropAgent', () => {
  assert.deepEqual(
    wishes.map(({ action, makes }) => [action, makes]),
    [
      ['翻译', 'translated.md'],
      ['总结', 'summary.md'],
      ['脱敏', 'redacted.md'],
      ['整合', 'brief.md'],
      ['转为 Markdown', 'converted.md'],
    ],
  );
  const text = (id) =>
    JSON.stringify(wishes.find((wish) => wish.id === id).result);
  // 脱敏后，姓名和电话一个都不能剩。
  assert.match(text('redact'), /\[REDACTED\]/);
  for (const [name, phone] of signups) {
    assert.ok(
      !text('redact').includes(name) && !text('redact').includes(phone),
    );
    // 号码是编的，中间四位都是零。
    assert.match(phone, /^1\d\d 0000 \d{4}$/);
  }
  // 说法冲突时两种都留着，标明出处，不替人拍板。
  assert.match(text('brief'), /草坪（放映单\.pdf）/);
  assert.match(text('brief'), /灯塔二楼.*（场地通知\.png）/);
});

void test('Drop Agent 的纸放在画里留好的位置', async () => {
  const { views } = JSON.parse(
    await readFile('specs/drop-agent-rebuild/unify/painter/views.json', 'utf8'),
  );
  const sheet = (file) => readFile(`app/(site)/drop-agent/${file}.css`, 'utf8');
  const [desk, acts, wish] = await Promise.all(
    ['desk', 'acts', 'wish'].map(sheet),
  );
  const at = (css, selector, limit) => {
    const from = limit ? css.lastIndexOf(`@media (max-width: ${limit}px)`) : 0;
    const rule = css.slice(css.indexOf(`${selector} {\n`, from));
    return ['x', 'y', 'w'].map((name) =>
      Number(new RegExp(`--${name}: (-?\\d+);`).exec(rule)[1]),
    );
  };
  for (const [size, limit] of [
    ['', 0],
    ['-m', 1080],
    ['-s', 600],
  ]) {
    const { [`hero${size}`]: hero, [`copy${size}`]: noon } = views;
    assert.deepEqual(at(desk, '.dp-original', limit), hero.orig);
    assert.deepEqual(at(desk, '.dp-easel', limit), hero.copy);
    assert.deepEqual(at(acts, '.dp-one', limit), noon.orig);
    assert.deepEqual(at(acts, '.dp-two', limit), noon.copy);
    assert.deepEqual(at(wish, '.dp-turned', limit), views[`turn${size}`].copy);
  }
});

void test('Drop Agent 页先说清是什么，不承诺沙箱，也不比较几家 Agent', () => {
  assert.match(matrix.drop.line, /拖给 Agent.*拿回一份新的/);
  assert.match(matrix.drop.lead, /菜单栏里的小工具.*已经装好的 Agent/);
  assert.doesNotMatch(
    JSON.stringify(matrix.drop),
    /沙箱|锁死|整页截图|写入范围|其他 Agent/,
  );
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
