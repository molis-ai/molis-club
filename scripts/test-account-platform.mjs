// CLUB07-01/02/03: actual Auth + product BFF, isolated D1 and directed invitations.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import { createCentralAccountClient } from '../lib/account/client.ts';
import { createClubSessionManager } from '../lib/account/sessions.ts';
import { createAuthenticationHandler } from '../lib/account/auth-http.ts';
import { createAccountBff } from '../lib/account/bff.ts';
import { browser, configuration } from '../tests/fixtures/account-sessions.mjs';
const source = process.env.MOLIS_AUTH_SOURCE;
assert.ok(source && isAbsolute(source));
const { getRustProxy, initializeLocalRuntime } = await import(
  pathToFileURL(resolve(source, 'worker/scripts/local-runtime.mjs')).href
);
const config = configuration(),
  proxy = await getRustProxy({
    AUTH_ORIGIN: config.client.authOrigin,
    PROVIDER_STATE_KEY: randomBytes(32).toString('base64url'),
    UNIFIED_ACCOUNT_CONFIG: JSON.stringify({
      environmentId: 'unified-local',
      kind: 'LOCAL',
      authOrigin: config.client.authOrigin,
      deliveryMode: 'MOCK',
      providerMode: 'MOCK',
    }),
  });
const db = proxy.env.DB,
  key = randomBytes(32).toString('base64url'),
  client = createCentralAccountClient(config, (request) =>
    proxy.fetch(request),
  );
async function raw(request) {
  const owner = await createClubSessionManager({
    db,
    client,
    encryptionKey: key,
  });
  return new URL(request.url).pathname.includes('/auth/')
    ? createAuthenticationHandler(db, client, owner, key)(request)
    : owner.decorate(
        request,
        await createAccountBff(client, owner.sessions)(request),
      );
}
async function api(
  who,
  path,
  body,
  status = 200,
  method = body === undefined ? 'GET' : 'POST',
  headers = {},
) {
  const response = who.apply(
    await raw(
      who.request(path, {
        body,
        method,
        headers: {
          ...(body ? { 'Idempotency-Key': crypto.randomUUID() } : {}),
          ...headers,
        },
      }),
    ),
  );
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result));
  return result.data;
}
async function login(address) {
  const b = browser();
  await api(b, '/session');
  const t = await api(b, '/auth/transactions', {
      purpose: 'LOGIN',
      method: 'PHONE_OTP',
    }),
    path = '/auth/transactions/' + t.handle + '/submit';
  const challenge = await api(b, path, { step: 'REQUEST_CHALLENGE', address });
  const delivery = await db
    .prepare(
      'SELECT m.credential FROM auth_mock_delivery m JOIN auth_verification_challenge c ON c.delivery_id=m.delivery_id WHERE c.canonical_target=? ORDER BY c.created_at DESC LIMIT 1',
    )
    .bind(address)
    .first();
  await api(b, path, {
    step: 'VERIFY_CHALLENGE',
    challengeHandle: challenge.challengeHandle,
    credential: delivery.credential,
  });
  await api(b, path, { step: 'CODE_LOGIN' });
  const { account } = await api(b, path, { step: 'COMPLETE' });
  return { b, id: account.user.userId };
}
try {
  await initializeLocalRuntime(proxy);
  for (const file of [
    resolve(source, 'worker/unified-account-local-seed.sql'),
    'drizzle/0004_central_account_sessions.sql',
    'drizzle/0005_central_account_transactions.sql',
  ])
    for (const sql of readFileSync(file, 'utf8')
      .replace(/--[^\n]*/g, '')
      .split(';')
      .map((v) => v.trim())
      .filter(Boolean))
      await db.prepare(sql).run();

  const staff = await login('+8613800000701'),
    owner = await login('+8613800000702'),
    member = await login('+8613800000703');
  for (const permission of [
    'TENANT_CREATE',
    'TENANT_READ',
    'TENANT_STATUS',
    'AUDIT_READ',
  ])
    await db
      .prepare(
        "INSERT INTO auth_platform_permission(user_id,permission,status,granted_by,granted_at) VALUES (?,?,'ACTIVE',?,?)",
      )
      .bind(staff.id, permission, staff.id, Date.now())
      .run();
  const reason = 'CLUB07-01 CLUB07-02 CLUB07-03';
  let tenant = await api(staff.b, '/platform/tenants', {
    name: 'Platform tenant',
    ownerUserId: owner.id,
    reason,
  });
  assert.equal(tenant.ownerUserId, owner.id);
  assert.equal((await api(staff.b, '/tenants')).items.length, 0);
  await api(member.b, '/platform/tenants', undefined, 403);
  await api(
    member.b,
    '/platform/tenants',
    { name: 'Forbidden', ownerUserId: member.id, reason },
    403,
  );
  const root = '/tenants/' + tenant.tenantId;
  const path = '/platform' + root;
  const disable = { expectedVersion: tenant.version, reason };
  for (const headers of [
    { 'X-CSRF-Token': 'invalid' },
    { Origin: 'https://untrusted.example' },
  ])
    await api(staff.b, path + '/disable', disable, 403, 'POST', headers);
  tenant = await api(staff.b, path + '/disable', disable);
  assert.equal(tenant.status, 'DISABLED');
  await api(staff.b, path + '/enable', disable, 409);
  await api(
    owner.b,
    root + '/invitations',
    {
      target: { kind: 'USER', value: member.id },
    },
    403,
  );
  tenant = await api(staff.b, path + '/enable', {
    expectedVersion: tenant.version,
    reason,
  });
  assert.equal(tenant.status, 'ACTIVE');
  const audit = await api(staff.b, '/platform/audit-events');
  for (const operation of ['tenant.create', 'tenant.disable', 'tenant.enable'])
    assert.ok(
      audit.items.some(
        (a) =>
          a.operation === operation &&
          a.target.id === tenant.tenantId &&
          a.result === 'SUCCEEDED',
      ),
    );
  await api(owner.b, '/platform/audit-events', undefined, 403);
  await db
    .prepare(
      "UPDATE auth_platform_permission SET status='REVOKED',revoked_at=?,version=version+1 WHERE user_id=? AND permission='TENANT_STATUS'",
    )
    .bind(Date.now(), staff.id)
    .run();
  await api(
    staff.b,
    path + '/disable',
    { expectedVersion: tenant.version, reason },
    403,
  );
  assert.equal((await api(staff.b, path)).status, 'ACTIVE');
  console.log(
    'PASS CLUB-07 platform tenants, audit, permission revocation, CSRF and origin checks',
  );
} finally {
  await proxy.dispose();
}
