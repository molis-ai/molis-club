import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { matrix } from './content/site/matrix';
      export { places, timeAt } from './app/(site)/molis-link/walk';
      export { alongBridge, FAR_START, NEAR_END, onBridge, reach, SEA, verdict as tone } from './app/(site)/molis-link/coast';
      export { clock as hour, meet } from './app/(site)/molis-link/slots';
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
  places,
  timeAt,
  alongBridge,
  FAR_START,
  NEAR_END,
  onBridge,
  reach,
  SEA,
  tone,
  hour,
  meet,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

void test('今天能用的几幕不提还没做出来的事', () => {
  assert.doesNotMatch(
    JSON.stringify([matrix.link, places]),
    /会议|白板|多人共享|语音|任何网络/,
  );
});

void test('拖太阳：只有天黑又没黑透的一段，三边都成立', () => {
  const all = (t, word) => {
    const v = tone(t, word);
    return v.night && v.legible && v.prints;
  };
  // 下午黑字看得清，但不像晚上。碰到海平线时黑字看不清，换成白的就都成立。
  assert.ok(tone(0.2, 'ink').legible && !tone(0.2, 'ink').night);
  assert.ok(tone(SEA + 0.05, 'ink').swap && !all(SEA + 0.05, 'ink'));
  assert.ok(all(SEA + 0.05, 'cream'));
  // 黑字撑不到天黑，这一步绕不过去。
  for (let t = 0; t <= 1; t += 0.01) assert.ok(!all(t, 'ink'), String(t));
  // 再深，墨量就超了。拖回下午，又该换回黑字。
  assert.ok(!tone(1, 'cream').prints);
  assert.ok(tone(0.1, 'cream').swap);
});

void test('换路：中间一段两边都够得着，才换得成', () => {
  assert.ok(FAR_START < NEAR_END);
  assert.deepEqual(reach(0.4), { near: true, far: false });
  assert.deepEqual(reach(0.6), { near: true, far: true });
  assert.deepEqual(reach(0.8), { near: false, far: true });
  for (const s of [0.36, 0.53, 0.9])
    assert.ok(Math.abs(alongBridge(onBridge(s, 20).x) - s) < 1e-4);
});

void test('首屏的一天从早上走到傍晚，不倒着走', () => {
  assert.equal(timeAt(0), '9:41');
  assert.equal(timeAt(1), '18:36');
  const minutes = Array.from({ length: 41 }, (_, i) =>
    timeAt(i / 40)
      .split(':')
      .reduce((h, m) => Number(h) * 60 + Number(m)),
  );
  assert.ok(minutes.every((m, i) => !i || m > minutes[i - 1]));
});

void test('两家排期：只有对得上的那一格能定，数字和文稿一致', () => {
  // 厅 14:00 空出来，译员 14:45 到场，就从 14:45 讲到 15:30。
  assert.equal(hour(meet(0, 0).start), '14:45');
  assert.match(meet(0, 0).why, /15:30/);
  // 完全错开、对上得太短、超过嘉宾最晚的时间，都定不下来，也各有各的说法。
  assert.deepEqual([meet(0, 2).lit, meet(0, 2).start], [null, null]);
  assert.match(meet(0, 0.75).why, /只对上 30 分钟/);
  assert.match(meet(0, 0.4).why, /嘉宾最晚 15:00 开讲/);
  // 厅往后挪一小时，译员不动，照样定得下来。
  assert.equal(hour(meet(1, 0).start), '15:00');
});
