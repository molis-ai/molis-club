// Identity and organization facts shared by the two product adapters.
import assert from 'node:assert/strict';

export async function exerciseCrossProductManagement({
  authDb,
  workApi,
  club,
  userId,
  preserved,
}) {
  await authDb
    .prepare(
      "INSERT OR IGNORE INTO auth_platform_permission(user_id,permission,status,granted_by,granted_at) VALUES (?,'TENANT_CREATE','ACTIVE',?,?)",
    )
    .bind(userId, userId, Date.now())
    .run();
  const tenant = await workApi('/platform/tenants', {
    name: 'Cross-product management',
    ownerUserId: userId,
    reason: 'Synthetic AUTH-12',
  });
  const root = '/tenants/' + tenant.tenantId;
  assert.deepEqual(await club(root), await workApi(root));
  const members = await club(root + '/members');
  assert.ok(
    members.items.some((m) => m.userId === userId && m.role === 'OWNER'),
  );
  assert.deepEqual(members, await workApi(root + '/members'));
  await preserved();
  console.log(
    'PASS AUTH12-03 shared tenant and membership, local Home retained',
  );
}
