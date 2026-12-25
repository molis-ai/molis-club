'use client';
import { useEffect, useRef, useState } from 'react';
import { accountErrorText } from '../../_site/central-account-client';
import type { AuditEvent } from '../../../lib/account/contracts/types';
import type { PlatformProps } from './account-platform';
import { ScrollText } from 'lucide-react';
import { QuietState, Wrong } from '../login/auth-fields';
import { RowsSkeleton } from './account-parts';
export function PlatformAudit({ client, capabilities }: PlatformProps) {
  const [rows, setRows] = useState<AuditEvent[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [busy, setBusy] = useState(true),
    [error, setError] = useState('');
  const alive = useRef(true),
    lock = useRef(false);
  useEffect(() => {
    alive.current = true;
    let active = true;
    if (capabilities.includes('AUDIT_READ'))
      client
        .platformAudit()
        .then((v) => {
          if (active) {
            setRows(v.items);
            setCursor(v.nextCursor);
          }
        })
        .catch((e) => {
          if (active) setError(accountErrorText(e));
        })
        .finally(() => {
          if (active) setBusy(false);
        });

    return () => {
      active = false;
      alive.current = false;
    };
  }, [client, capabilities]);
  async function next() {
    if (lock.current || !cursor) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const v = await client.platformAudit(cursor);
      if (alive.current) {
        setRows((r) => [...r, ...v.items]);
        setCursor(v.nextCursor);
      }
    } catch (e) {
      if (alive.current) setError(accountErrorText(e));
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  if (!capabilities.includes('AUDIT_READ'))
    return <p>没有操作记录查看权限。</p>;
  return (
    <section className="m-account-section">
      <header className="m-account-title">
        <h4>操作记录</h4>
      </header>
      <Wrong>{error}</Wrong>
      {rows.length ? (
        <ul className="m-account-rows m-account-audit">
          {rows.map((a) => (
            <li key={a.auditEventId} className="m-account-row">
              <time dateTime={a.occurredAt}>
                {new Date(a.occurredAt).toLocaleString()}
              </time>
              <div>
                <strong>{a.operation}</strong>
                <code>{a.target.id}</code>
                {a.changes?.map((c, i) => (
                  <p key={i}>
                    {c.field}: {c.before ?? '—'} → {c.after ?? '—'}
                  </p>
                ))}
              </div>
              <div>
                <span
                  className="m-account-dot"
                  data-on={a.result === 'SUCCEEDED' || undefined}
                  data-off={a.result !== 'SUCCEEDED' || undefined}
                >
                  {a.result === 'SUCCEEDED' ? '成功' : '已拒绝'}
                </span>
                <small>
                  <code>{a.actorUserId}</code>
                </small>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {busy ? (
        <>
          <output className="sr-only">正在读取操作记录…</output>
          {rows.length ? null : <RowsSkeleton />}
        </>
      ) : !rows.length && !error ? (
        <div className="m-account-empty">
          <QuietState icon={<ScrollText size={20} strokeWidth={1.5} />}>
            <p>暂无操作记录。</p>
          </QuietState>
        </div>
      ) : null}
      {cursor ? (
        <button className="m-link" disabled={busy} onClick={() => void next()}>
          加载更多
        </button>
      ) : null}
    </section>
  );
}
