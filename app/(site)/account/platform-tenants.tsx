'use client';
import { useEffect, useState } from 'react';
import { accountItems } from '../../_site/tenant-account-client';
import { accountErrorText } from '../../_site/central-account-client';
import type { PlatformTenantView } from '../../../lib/account/contracts/types';
import type { PlatformProps } from './account-platform';
import { Building2, Plus } from 'lucide-react';
import { Field, QuietState, Wrong } from '../login/auth-fields';
import { RowsSkeleton } from './account-parts';
export function PlatformTenants({
  client,
  capabilities,
  busy,
  mutate,
}: PlatformProps) {
  const [rows, setRows] = useState<PlatformTenantView[] | null>(null),
    [error, setError] = useState(''),
    [editing, setEditing] = useState<PlatformTenantView | 'create' | null>(
      null,
    );
  useEffect(() => {
    let active = true;
    if (capabilities.includes('TENANT_READ'))
      accountItems(client.platformTenants)
        .then((v) => {
          if (active) setRows(v);
        })
        .catch((e) => {
          if (active) setError(accountErrorText(e));
        });
    return () => {
      active = false;
    };
  }, [client, capabilities]);
  return (
    <section className="m-account-section">
      <header className="m-account-title">
        <h4>租户管理</h4>
        {!editing && capabilities.includes('TENANT_CREATE') ? (
          <button
            className="m-link"
            disabled={busy}
            onClick={() => setEditing('create')}
          >
            <Plus size={14} strokeWidth={1.7} aria-hidden="true" />
            创建并分配租户
          </button>
        ) : null}
      </header>
      <Wrong>{error}</Wrong>
      {editing ? (
        <form
          className="m-auth-form m-account-flow"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget),
              reason = formText(data, 'reason').trim();
            if (
              !window.confirm(
                editing === 'create'
                  ? '确认创建租户并分配给该账号？'
                  : '确认变更租户状态？',
              )
            )
              return;
            void mutate(
              () =>
                editing === 'create'
                  ? client.createTenant({
                      name: formText(data, 'name').trim(),
                      ownerUserId: formText(data, 'ownerUserId').trim(),
                      reason,
                    })
                  : client.tenantStatus(
                      editing.tenantId,
                      editing.status === 'ACTIVE' ? 'disable' : 'enable',
                      { expectedVersion: editing.version, reason },
                    ),
              '租户已更新。',
            );
          }}
        >
          <h4>
            {editing === 'create'
              ? '创建并分配租户'
              : editing.status === 'ACTIVE'
                ? '停用租户'
                : '恢复租户'}
          </h4>
          {editing === 'create' ? (
            <>
              <Field
                label="租户名称"
                name="name"
                maxLength={100}
                required
                disabled={busy}
              />
              <Field
                label="所有者账号 ID"
                name="ownerUserId"
                maxLength={128}
                required
                disabled={busy}
              />
            </>
          ) : (
            <p>{editing.name} · 停用后成员无法访问，记录保留，订阅继续计时。</p>
          )}
          <Field
            label="操作原因"
            name="reason"
            maxLength={500}
            required
            disabled={busy}
          />
          <div className="m-account-actions">
            <button className="m-btn" disabled={busy}>
              确认租户操作
            </button>
            <button
              className="m-auth-text"
              type="button"
              disabled={busy}
              onClick={() => setEditing(null)}
            >
              取消
            </button>
          </div>
        </form>
      ) : capabilities.includes('TENANT_READ') ? (
        rows ? (
          rows.length ? (
            <ul className="m-account-rows m-account-tenants">
              {rows.map((t) => (
                <li key={t.tenantId} className="m-account-row">
                  <div>
                    <strong>{t.name}</strong>
                    <code>{t.tenantId}</code>
                  </div>
                  <div>
                    <span
                      className="m-account-dot"
                      data-on={t.status === 'ACTIVE' || undefined}
                    >
                      {t.status === 'ACTIVE' ? '正常启用' : '已停用'}
                    </span>
                    <small>
                      所有者：<code>{t.ownerUserId}</code>
                    </small>
                  </div>
                  {capabilities.includes('TENANT_STATUS') ? (
                    <div className="m-account-actions">
                      <button
                        className={
                          t.status === 'ACTIVE'
                            ? 'm-link m-account-danger'
                            : 'm-link'
                        }
                        disabled={busy}
                        onClick={() => setEditing(t)}
                      >
                        {t.status === 'ACTIVE' ? '停用租户' : '恢复租户'}
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="m-account-empty">
              <QuietState icon={<Building2 size={20} strokeWidth={1.5} />}>
                <p>暂无租户。</p>
              </QuietState>
            </div>
          )
        ) : !error ? (
          <>
            <output className="sr-only">正在读取租户…</output>
            <RowsSkeleton />
          </>
        ) : null
      ) : (
        <p>没有租户查看权限。</p>
      )}
    </section>
  );
}

function formText(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
}
