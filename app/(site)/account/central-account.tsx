'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, CloudOff, RotateCw, Settings2 } from 'lucide-react';
import { internalReturnPath } from '../../../lib/account/return-path';
import { useEffect, useState } from 'react';
import {
  createBrowserAccount,
  accountErrorText,
} from '../../_site/central-account-client';
import { AccountProfile } from './account-profile';
import { AccountMethods } from './account-methods';
import { AccountPlatform } from './account-platform';
import { AccountTenants } from './account-tenants';
import { AccountIdentity, AccountSkeleton, RowsSkeleton } from './account-parts';
import { SectionIndex } from '../privacy/section-index';
import { QuietState, Wrong } from '../login/auth-fields';
import { accountCopy } from '../../../content/site/auth';
import type {
  AccountView,
  LoginMethodsView,
} from '../../../lib/account/contracts/types';
export function CentralAccount() {
  const returnTo =
    internalReturnPath(useSearchParams().get('returnTo')) ?? '/account';
  const [client] = useState(createBrowserAccount),
    [platform, setPlatform] = useState(false),
    [view, setView] = useState<AccountView | null>(null),
    [methods, setMethods] = useState<LoginMethodsView | null>(null),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    client
      .session()
      .then(async (v) => {
        if (active) {
          setView(v);
          if (v.state === 'AUTHENTICATED') {
            const m = await client.methods();
            if (active) setMethods(m);
          }
          if (
            v.state === 'AUTHENTICATED' &&
            document.visibilityState === 'visible'
          )
            await client.activity();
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
    };
  }, [client]);
  async function reload() {
    const v = await client.session();
    setView(v);
    setMethods(v.state === 'AUTHENTICATED' ? await client.methods() : null);
  }
  async function logout(scope: 'CURRENT_LOGIN' | 'ALL_MOLIS_PRODUCTS') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await client.logout(scope);
      setMethods(null);
      setView({ state: 'ANONYMOUS' });
      setMessage(
        result.remoteRevocation === 'CONFIRMED'
          ? '已退出登录。'
          : '本次登录已在本地清除，远端撤销尚未确认。',
      );
    } catch (e) {
      setError(accountErrorText(e));
    } finally {
      setBusy(false);
    }
  }
  // ---- 以下只管呈现 ----
  function retry() {
    setBusy(true);
    setError('');
    void reload()
      .catch((e) => setError(accountErrorText(e)))
      .finally(() => setBusy(false));
  }
  const retryButton = (
    <button className="m-btn" type="button" disabled={busy} onClick={retry}>
      {busy ? '请稍候…' : '重试'}
    </button>
  );

  if (!view)
    return error || !busy ? (
      <div className="m-account-empty">
        <QuietState
          icon={<RotateCw size={20} strokeWidth={1.5} />}
          title={<h2>{accountCopy.error.title}</h2>}
          action={retryButton}
        >
          {/* 说得出原因就说原因；说不出（多半是断网）才请人检查网络 */}
          <p role="alert">
            {!error || error === accountErrorText(null)
              ? accountCopy.error.text
              : error}
          </p>
        </QuietState>
      </div>
    ) : (
      <AccountSkeleton />
    );

  if (view.state !== 'AUTHENTICATED' && view.state !== 'OFFLINE_CACHED')
    return (
      <div className="m-account-guest">
        <img
          src="/site/home-sky-poster.webp"
          width={2560}
          height={1440}
          alt=""
          decoding="async"
        />
        <div>
          <header className="m-auth-head">
            <h2>尚未登录</h2>
          </header>
          <output className="m-auth-ok">{message}</output>
          <Wrong>{error}</Wrong>
          <Link
            className="m-btn"
            href={`/login?returnTo=${encodeURIComponent(returnTo)}`}
          >
            登录 / 注册
          </Link>
        </div>
      </div>
    );

  const identity = (editable: boolean) => (
    <AccountIdentity
      user={view.user}
      email={
        methods?.loginMethods.find((method) => method.type === 'EMAIL')
          ?.maskedLabel
      }
      editable={editable}
    />
  );
  const foot = (
    <footer className="m-account-foot">
      {methods || view.state === 'OFFLINE_CACHED' ? <Wrong>{error}</Wrong> : null}
      <div>
        <button
          className="m-auth-text"
          disabled={busy}
          onClick={() => logout('CURRENT_LOGIN')}
        >
          退出登录
        </button>
        <button
          className="m-auth-text m-account-danger"
          disabled={busy}
          onClick={() => logout('ALL_MOLIS_PRODUCTS')}
        >
          退出所有产品和设备
        </button>
      </div>
    </footer>
  );

  if (view.state === 'OFFLINE_CACHED')
    return (
      <div className="m-account-split">
        <aside className="m-account-id">{identity(false)}</aside>
        <div className="m-account-main">
          <div className="m-account-empty">
            <QuietState icon={<CloudOff size={20} strokeWidth={1.5} />}>
              <p>当前离线，账号状态暂不可确认。</p>
            </QuietState>
          </div>
          {foot}
        </div>
      </div>
    );

  if (platform)
    return (
      <AccountPlatform
        client={client}
        back={() => setPlatform(false)}
        identity={identity(false)}
        foot={foot}
      />
    );

  return (
    <AccountTenants
      client={client}
      userId={view.user.userId}
      identity={identity}
      foot={foot}
      links={(personal) => (
        <nav className="m-account-links" aria-label="账号设置">
          {personal ? (
            <SectionIndex
              items={[
                { id: 'profile-title', label: '个人资料' },
                { id: 'methods-title', label: '登录方式与密码' },
              ]}
            />
          ) : null}
          <a
            href="/api/account/management"
            target="_blank"
            rel="noopener noreferrer"
          >
            在账号中心管理订阅与席位
            <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
          </a>
          {view.capabilities.some(
            (c) => c.startsWith('TENANT_') || c === 'AUDIT_READ',
          ) ? (
            <button type="button" onClick={() => setPlatform(true)}>
              平台管理
              <Settings2 size={14} strokeWidth={1.6} aria-hidden="true" />
            </button>
          ) : null}
        </nav>
      )}
    >
      <AccountProfile user={view.user} client={client} onSaved={reload} />
      {methods ? (
        <AccountMethods methods={methods} client={client} onSaved={reload} />
      ) : (
        <section className="m-account-section" aria-labelledby="methods-title">
          <h2 id="methods-title">登录方式与密码</h2>
          {error ? (
            <div className="m-account-empty">
              <QuietState
                icon={<RotateCw size={20} strokeWidth={1.5} />}
                action={retryButton}
              >
                <p role="alert">{error}</p>
              </QuietState>
            </div>
          ) : (
            <RowsSkeleton />
          )}
        </section>
      )}
    </AccountTenants>
  );
}
