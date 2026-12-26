'use client';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Wrong } from '../login/auth-fields';
import { RowsSkeleton } from './account-parts';
import { accountErrorText } from '../../_site/central-account-client';
import type { TenantClient, TenantMutation } from './account-tenants';
import { PlatformTenants } from './platform-tenants';
import { PlatformAudit } from './platform-audit';
export type PlatformProps = {
  client: TenantClient;
  capabilities: readonly string[];
  busy: boolean;
  mutate: TenantMutation;
};
export function AccountPlatform({
  client,
  back,
  identity,
  foot,
}: {
  client: TenantClient;
  back: () => void;
  identity: ReactNode;
  foot: ReactNode;
}) {
  const [capabilities, setCapabilities] = useState<string[]>([]),
    [view, setView] = useState('tenants'),
    [revision, setRevision] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const lock = useRef(false),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    client
      .session()
      .then((v) => {
        if (!active) return;
        const next = v.state === 'AUTHENTICATED' ? v.capabilities : [];
        setCapabilities(next);
        setView((current) =>
          next.includes('AUDIT_READ') &&
          (current === 'audit' || !next.some((c) => c.startsWith('TENANT_')))
            ? 'audit'
            : 'tenants',
        );
      })
      .catch((e) => {
        if (active) {
          setCapabilities([]);
          setError(accountErrorText(e));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [client, revision]);
  const mutate: TenantMutation = async (operation, text) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await operation();
      if (alive.current) setMessage(text);
    } catch (e) {
      if (alive.current) setError(accountErrorText(e));
    } finally {
      lock.current = false;
      if (alive.current) {
        setBusy(false);
        setLoading(true);
        setRevision((v) => v + 1);
      }
    }
  };
  const props = { client, capabilities, busy, mutate };
  return (
    <section className="m-account-split" aria-label="平台管理">
      <aside className="m-account-id">
        {identity}
        <div className="m-account-scope">
          <header>
            <h3>平台管理</h3>
            <button
              className="m-account-refresh"
              title="刷新平台状态"
              disabled={busy || loading}
              onClick={() => {
                setLoading(true);
                setRevision((v) => v + 1);
              }}
            >
              <RotateCw
                size={14}
                strokeWidth={1.7}
                aria-hidden="true"
                data-turning={loading || undefined}
              />
              <span className="sr-only">刷新平台状态</span>
            </button>
          </header>
        </div>
        <div className="m-account-links">
          {[
            ['tenants', '租户管理', 'TENANT_'],
            ['audit', '操作记录', 'AUDIT_READ'],
          ]
            .filter(([, , prefix]) =>
              capabilities.some((c) => c.startsWith(prefix)),
            )
            .map(([id, label]) => (
              <button
                key={id}
                disabled={busy || loading}
                aria-pressed={view === id}
                onClick={() => {
                  setView(id);
                  setError('');
                  setMessage('');
                }}
              >
                {label}
              </button>
            ))}
          <button className="m-account-back" disabled={busy} onClick={back}>
            <ArrowLeft size={14} strokeWidth={1.7} aria-hidden="true" />
            返回账号
          </button>
        </div>
      </aside>
      <div className="m-account-main">
        <div className="m-account-news">
          <Wrong>{error}</Wrong>
          <output className="m-auth-ok">{message}</output>
        </div>
        {loading ? (
          <section className="m-account-section">
            <output className="sr-only">正在读取平台状态…</output>
            <RowsSkeleton />
          </section>
        ) : view === 'tenants' ? (
          <PlatformTenants key={revision} {...props} />
        ) : (
          <PlatformAudit key={revision} {...props} />
        )}
        {foot}
      </div>
    </section>
  );
}
