import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { matrix } from './content/site/matrix';
      export { places, timeAt } from './app/(site)/molis-link/walk';
      export { FAR_START, NEAR_END, onBridge, reach } from './app/(site)/molis-link/coast';
    `,
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
});
const { matrix, places, timeAt, FAR_START, NEAR_END, onBridge, reach } =
  await import(
    'data:text/javascript;base64,' +
      Buffer.from(bundle.outputFiles[0].contents).toString('base64')
  );

void test('今天能用的几幕不提还没做出来的事', () => {
  assert.doesNotMatch(
    JSON.stringify([matrix.link, places]),
    /会议|白板|多人共享|语音|任何网络/,
  );
});

void test('换路：中间一段两边都够得着，才换得成', () => {
  assert.ok(FAR_START < NEAR_END);
  assert.deepEqual(reach(0.4), { near: true, far: false });
  assert.deepEqual(reach(0.6), { near: true, far: true });
  assert.deepEqual(reach(0.8), { near: false, far: true });
  assert.ok(onBridge(0.36, 20).x < onBridge(0.53, 20).x);
  assert.ok(onBridge(0.53, 20).x < onBridge(0.88, 20).x);
});

void test('首屏的一天三站从早上走到傍晚，不倒着走', () => {
  assert.equal(places.length, 3);
  assert.equal(timeAt(0), '9:41');
  assert.equal(timeAt(1), '18:36');
  const minutes = Array.from({ length: 41 }, (_, i) =>
    timeAt(i / 40)
      .split(':')
      .reduce((h, m) => Number(h) * 60 + Number(m)),
  );
  assert.ok(minutes.every((m, i) => !i || m > minutes[i - 1]));
});
