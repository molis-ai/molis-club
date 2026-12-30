// 从独立静态 Worker 读取新包，避免直接从开发服务器或 public 读到本来没导出的文件。
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createTestHarness } from 'wrangler';

const server = createTestHarness({
  workers: [{ configPath: 'deploy/site-preview/wrangler.jsonc' }],
});

try {
  const { url } = await server.listen();
  const get = (path) => fetch(new URL(path, url), { redirect: 'manual' });
  for (const path of ['/', '/login', '/contact', '/enterprise']) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/, path);
    assert.match(await response.text(), /id="m-preview-js"/, path);
  }
  const account = await get('/account?returnTo=%2Fwork');
  assert.equal(account.status, 302);
  assert.equal(
    new URL(account.headers.get('location'), url).pathname,
    '/login',
  );
  assert.equal((await get('/api/account/session')).status, 404);
  assert.equal((await get('/__preview-missing__')).status, 404);

  // 独立于导出脚本，按素材目录核对移动版、交互图层和示例下载的原始字节。
  let checked = 0;
  for (const [dir, filter] of [
    ['fonts', /\.woff2?$/],
    ['site/tool', /(?:-map\.png|-s\.webp)$/],
    ['site/link/coast', /^(?:train-|scroll-).*\.webp$/],
    ['site/drop-agent', /\.(?:md|json|pdf)$/],
    ['site/work/valley', /^(?:valley-|code-).*\.webp$/],
  ]) {
    const files = (await readdir('public/' + dir)).filter((file) =>
      filter.test(file),
    );
    assert.ok(files.length, dir);
    for (const file of files) {
      const path = `/${dir}/${file}`;
      const expected = await readFile('public' + path);
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.ok(
        expected.length &&
          expected.equals(Buffer.from(await response.arrayBuffer())),
        path,
      );
      checked++;
    }
  }
  console.log(`静态预览通过，已核对页面、账号跳转、404 和 ${checked} 份资源。`);
} finally {
  await server.close();
}
