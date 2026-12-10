import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
const bundle = await build({
  entryPoints: ['app/_site/central-account-client.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { AccountRequestError, accountErrorText, createBrowserAccount } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].text).toString('base64')
);

await test('CLUB-LIVE-02: verification refusal stays distinct from provider outage', () => {
  assert.equal(
    accountErrorText(new AccountRequestError('INVALID_CREDENTIALS')),
    '邮箱、密码或验证码不正确，请重试。',
  );
  assert.equal(
    accountErrorText(new AccountRequestError('UPSTREAM_UNAVAILABLE')),
    '验证码或第三方登录服务暂时无法连接，请稍后再试。',
  );
  assert.equal(
    accountErrorText(new AccountRequestError('PROVIDER_CANCELLED')),
    '已取消第三方登录。',
  );
  assert.equal(
    accountErrorText(new Error('private upstream response')),
    '暂时无法完成，请重试或重新开始。',
  );
});

await test('idle login renews the anonymous cookie and CSRF before the first write only', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (path, init) => {
    calls.push(path);
    if (path.endsWith('/session')) return Response.json({ data: { state: 'ANONYMOUS' } }, {
      headers: { 'X-CSRF-Token': calls.length === 1 ? 'expired' : 'fresh' },
    });
    assert.equal(init.headers['X-CSRF-Token'], 'fresh');
    return Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });
  });
  const client = createBrowserAccount();
  await client.session();
  await assert.rejects(client.loginPassword('alice@example.test', 'fixture'), /FORBIDDEN/);
  assert.deepEqual(calls, ['/api/account/session', '/api/account/session', '/api/account/auth/login/password']);
});

await test('another tab signed in while idle prevents a second login write', async t => {
  t.mock.method(globalThis, 'fetch', async path => {
    assert.equal(path, '/api/account/session');
    return Response.json({ data: { state: 'AUTHENTICATED' } });
  });
  await assert.rejects(createBrowserAccount().sendVerification('EMAIL', 'alice@example.test'), /VERSION_CONFLICT/);
});

await test('authenticated binding and code submission never restart anonymous login', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async path => {
    calls.push(path);
    return Response.json({ data: {}, }, { headers: { 'X-CSRF-Token': 'current' } });
  });
  const client = createBrowserAccount();
  await client.session();
  await client.create({ purpose: 'REPLACE' });
  await client.loginCode('issued', '123456');
  assert.deepEqual(calls, ['/api/account/session', '/api/account/auth/transactions', '/api/account/auth/login/code']);
});
