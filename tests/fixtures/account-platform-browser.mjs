// CLUB07-01 CLUB07-02 CLUB07-03: production platform UI, real BFF/Auth, isolated mock identities.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createClubSessionManager } from '../../lib/account/sessions.ts';
export async function exercisePlatformAccountUi({
  page,
  browser,
  db,
  client,
  key,
  origin,
  evidence,
}) {
  const click = async (text, selector = 'document') => {
    await page.command('Page.bringToFront');
    await page.wait(
      `Boolean(${selector}) && [...(${selector}).querySelectorAll('button')].some(b => b.textContent===${JSON.stringify(text)} && !b.disabled)`,
    );
    await page.evaluate(
      `{const root=${selector},b=[...root.querySelectorAll('button')].find(b=>b.textContent===${JSON.stringify(text)});if(!b||b.disabled)throw Error('Unavailable '+${JSON.stringify(text)});document.querySelectorAll('[data-platform-click]').forEach(b=>b.removeAttribute('data-platform-click'));b.dataset.platformClick='';}`,
    );
    await page.click('[data-platform-click]');
  };
  const confirmed = async (text) => {
    const opened = browser.event('Page.javascriptDialogOpening'),
      clicked = click(text);
    await opened;
    await page.command('Page.handleJavaScriptDialog', { accept: true });
    await clicked;
  };
  const me = await page.evaluate(
      "fetch('/api/account/session').then(r=>r.json()).then(v=>v.data)",
    ),
    cookies = await page.command('Network.getCookies', { urls: [origin] });
  const manager = await createClubSessionManager({
      db,
      client,
      encryptionKey: key,
    }),
    binding = await manager.sessions.read(
      new Request(origin + '/api/account/session', {
        headers: {
          Cookie: cookies.cookies.map((c) => c.name + '=' + c.value).join('; '),
        },
      }),
    );
  const central = async (id, body, path) =>
    (
      await client.call(
        id,
        {
          ...(body ? { body, idempotencyKey: crypto.randomUUID() } : {}),
          path,
        },
        { session: binding },
      )
    ).data;
  await db
    .prepare(
      "INSERT INTO auth_platform_permission(user_id,permission,status,granted_by,granted_at) VALUES (?,'AUDIT_READ','ACTIVE',?,?)",
    )
    .bind(me.user.userId, me.user.userId, Date.now())
    .run();
  const foreignOwner = (
    await db
      .prepare('SELECT id AS user_id FROM auth_user WHERE id<>? LIMIT 1')
      .bind(me.user.userId)
      .first()
  ).user_id;
  await Promise.all([
    browser.event('Page.domContentEventFired'),
    page.command('Page.navigate', { url: origin + '/account' }),
  ]);
  await page.wait(
    "[...document.querySelectorAll('button')].some(b=>b.textContent==='平台管理')",
  );
  await click('平台管理');
  await page.wait(
    "[...document.querySelectorAll('button')].some(b=>b.textContent==='创建并分配租户')",
  );
  await click('创建并分配租户');
  await page.fill('input[name=name]', 'Platform managed team');
  await page.fill('input[name=ownerUserId]', foreignOwner);
  await page.fill('input[name=reason]', 'CLUB-07 browser');
  await confirmed('确认租户操作');
  const done = async (text) =>
    page.wait(
      '!document.querySelector("form.m-auth-form")&&document.querySelector("[aria-label=平台管理]")?.textContent.includes(' +
        JSON.stringify(text) +
        ')',
    );
  await done('Platform managed team');
  const tenant = (await central('listPlatformTenants')).items.find(
    (t) => t.name === 'Platform managed team',
  );
  assert.equal(tenant.ownerUserId, foreignOwner);
  assert.ok(
    !(await central('listMyTenants')).items.some(
      (t) => t.tenantId === tenant.tenantId,
    ),
  );
  const tenantRow =
    '[...document.querySelectorAll("[aria-label=平台管理] li")].find(e=>e.textContent.includes("Platform managed team"))';
  await click('停用租户', tenantRow);
  await page.fill('input[name=reason]', 'CLUB-07 disable');
  await confirmed('确认租户操作');
  await done('Platform managed team');
  assert.equal(
    (
      await central('getPlatformTenant', undefined, {
        tenantId: tenant.tenantId,
      })
    ).status,
    'DISABLED',
  );
  await click('恢复租户', tenantRow);
  await page.fill('input[name=reason]', 'CLUB-07 restore');
  await confirmed('确认租户操作');
  await done('Platform managed team');
  assert.equal(
    (
      await central('getPlatformTenant', undefined, {
        tenantId: tenant.tenantId,
      })
    ).status,
    'ACTIVE',
  );
  await click('操作记录');
  await page.wait("document.body.textContent.includes('tenant.create')");
  await page.screenshot(join(evidence, 'platform-audit.png'));
  await db
    .prepare(
      "UPDATE auth_platform_permission SET status='REVOKED',revoked_at=?,version=version+1 WHERE user_id=? AND permission='AUDIT_READ'",
    )
    .bind(Date.now(), me.user.userId)
    .run();
  assert.equal(
    await page.evaluate(
      "fetch('/api/account/platform/audit-events').then(r=>r.status)",
    ),
    403,
  );
  await click('刷新平台状态');
  await page.wait(
    "![...document.querySelectorAll('button')].some(b=>b.textContent==='操作记录')",
  );
  await click('返回账号');
  await page.wait(
    "Boolean(document.querySelector('select[aria-label=当前空间]'))",
  );
  console.log(
    'PASS CLUB-07 Chrome platform tenant lifecycle, audit and permission revocation',
  );
}
