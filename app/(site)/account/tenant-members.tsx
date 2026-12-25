'use client';
import { useEffect, useState } from 'react';
import { accountErrorText } from '../../_site/central-account-client';
import { accountItems } from '../../_site/tenant-account-client';
import type {
  Invitation,
  InvitationTarget,
  Membership,
  TenantView,
} from '../../../lib/account/contracts/types';
import {
  roleName,
  type TenantClient,
  type TenantMutation,
} from './account-tenants';
import { RotateCw } from 'lucide-react';
import { QuietState } from '../login/auth-fields';
import { RowsSkeleton } from './account-parts';
export function TenantMembers({
  tenant,
  client,
  userId,
  disabled,
  mutate,
  refresh,
}: {
  tenant: TenantView;
  client: TenantClient;
  userId: string;
  disabled: boolean;
  mutate: TenantMutation;
  refresh: () => void;
}) {
  const [view, setView] = useState<TenantView | null>(null),
    [members, setMembers] = useState<Membership[]>([]),
    [invitations, setInvitations] = useState<Invitation[]>([]),
    [error, setError] = useState(''),
    [name, setName] = useState(tenant.name),
    [targetKind, setTargetKind] = useState<InvitationTarget['kind']>('EMAIL'),
    [target, setTarget] = useState(''),
    [nextOwner, setNextOwner] = useState('');
  useEffect(() => {
    let active = true;
    async function read() {
      const current = await client.tenant(tenant.tenantId);
      const [m, i] = await Promise.all([
        accountItems((cursor) => client.members(tenant.tenantId, cursor)),
        current.myRole === 'MEMBER'
          ? []
          : accountItems((cursor) =>
              client.tenantInvitations(tenant.tenantId, cursor),
            ),
      ]);
      if (active) {
        setView(current);
        setName(current.name);
        setMembers(m);
        setInvitations(i);
      }
    }
    read().catch((e) => {
      if (active) setError(accountErrorText(e));
    });
    return () => {
      active = false;
    };
  }, [client, tenant.tenantId]);
  if (!view)
    return error ? (
      <div className="m-account-empty">
        <QuietState
          icon={<RotateCw size={20} strokeWidth={1.5} />}
          action={
            <button className="m-btn" onClick={refresh}>
              刷新租户状态
            </button>
          }
        >
          <p role="alert">{error}</p>
        </QuietState>
      </div>
    ) : (
      <section className="m-account-section">
        <output className="sr-only">正在读取成员…</output>
        <RowsSkeleton />
      </section>
    );
  const owner = view.myRole === 'OWNER',
    manager = view.myRole !== 'MEMBER',
    current = members.find((m) => m.userId === userId && m.status === 'ACTIVE');
  return (
    <section className="m-account-section" aria-label="租户管理">
      <header className="m-account-title">
        <h3>{view.name}</h3>
        <p className="m-account-tag">{roleName[view.myRole]}</p>
      </header>
      {manager ? (
        <form
          className="m-auth-form m-account-rows"
          onSubmit={(e) => {
            e.preventDefault();
            void mutate(
              () =>
                client.updateTenant(view.tenantId, {
                  name: name.trim(),
                  expectedVersion: view.version,
                }),
              '租户资料已保存。',
            );
          }}
        >
          <fieldset className="m-account-fields" disabled={disabled}>
            <div className="m-account-row">
              <label htmlFor="tenant-name">租户名称</label>
              <div className="m-auth-box">
                <input
                  id="tenant-name"
                  required
                  name="tenantName"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="m-account-actions">
                <button
                  className={name === view.name ? 'm-btn m-btn-line' : 'm-btn'}
                  type="submit"
                >
                  保存租户资料
                </button>
              </div>
            </div>
          </fieldset>
        </form>
      ) : null}
      <section className="m-account-section">
        <h3>成员</h3>
        <ul className="m-account-rows m-account-people">
          {members
            .filter((m) => m.status === 'ACTIVE')
            .map((m) => (
              <li key={m.membershipId} className="m-account-row">
                <div>
                  <strong data-me={m.userId === userId || undefined}>
                    {m.userId === userId ? '我' : m.userId}
                  </strong>
                  <p className="m-account-tag">{roleName[m.role]}</p>
                </div>
                <div className="m-account-actions">
                  {owner && m.role !== 'OWNER' ? (
                    <button
                      className="m-link"
                      disabled={disabled}
                      onClick={() =>
                        mutate(
                          () =>
                            client.role(view.tenantId, m.membershipId, {
                              role: m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN',
                              expectedVersion: m.version,
                            }),
                          '成员角色已更新。',
                        )
                      }
                    >
                      {m.role === 'ADMIN' ? '设为成员' : '设为管理员'}
                    </button>
                  ) : null}
                  {manager &&
                  m.userId !== userId &&
                  m.role !== 'OWNER' &&
                  (owner || m.role === 'MEMBER') ? (
                    <button
                      className="m-link m-account-danger"
                      disabled={disabled}
                      onClick={() => {
                        if (
                          window.confirm(
                            '确认移除此成员？其在本租户的席位会同时释放。',
                          )
                        )
                          void mutate(
                            () =>
                              client.removeMember(
                                view.tenantId,
                                m.membershipId,
                                { expectedVersion: m.version },
                              ),
                            '已移除成员并释放其租户席位。',
                          );
                      }}
                    >
                      移除成员
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
        </ul>
      </section>
      {manager ? (
        <section className="m-account-section">
          <h3>邀请成员</h3>
          <div className="m-account-rows">
            <form
              className="m-auth-form"
              onSubmit={(e) => {
                e.preventDefault();
                void mutate(
                  () =>
                    client.invite(view.tenantId, {
                      target: { kind: targetKind, value: target.trim() },
                    }),
                  '邀请已创建，受邀者登录后可确认加入。',
                );
              }}
            >
              <fieldset
                className="m-account-fields m-account-invite"
                disabled={disabled}
              >
                <label className="m-field">
                  <span>邀请方式</span>
                  <select
                    name="inviteKind"
                    value={targetKind}
                    onChange={(e) => {
                      setTargetKind(e.target.value as InvitationTarget['kind']);
                      setTarget('');
                    }}
                  >
                    <option value="EMAIL">邮箱</option>
                    <option value="PHONE">手机号</option>
                    <option value="USER">Molis 账号 ID</option>
                  </select>
                </label>
                <label className="m-field">
                  <span>
                    {targetKind === 'EMAIL'
                      ? '受邀邮箱'
                      : targetKind === 'PHONE'
                        ? '受邀手机号（+86）'
                        : '受邀账号 ID'}
                  </span>
                  <span className="m-auth-box">
                    <input
                      required
                      type={targetKind === 'EMAIL' ? 'email' : 'text'}
                      maxLength={254}
                      pattern={
                        targetKind === 'PHONE'
                          ? '\\+861[3-9][0-9]{9}'
                          : undefined
                      }
                      name="inviteTarget"
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    />
                  </span>
                </label>
                <button className="m-btn" type="submit">
                  发送邀请
                </button>
              </fieldset>
            </form>
            {invitations.some((i) => i.status === 'PENDING') ? (
              <ul>
                {invitations
                  .filter((i) => i.status === 'PENDING')
                  .map((i) => (
                    <li key={i.invitationId} className="m-account-row">
                      <div>
                        <strong>{i.targetSummary}</strong>
                        <small>
                          等待确认 · {new Date(i.expiresAt).toLocaleString()}{' '}
                          到期
                        </small>
                      </div>
                      <div className="m-account-actions">
                        <button
                          className="m-link"
                          disabled={disabled}
                          onClick={() =>
                            mutate(
                              () =>
                                client.revokeInvitation(
                                  view.tenantId,
                                  i.invitationId,
                                  { expectedVersion: i.version },
                                ),
                              '邀请已撤销。',
                            )
                          }
                        >
                          撤销邀请
                        </button>
                      </div>
                    </li>
                  ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}
      {owner ? (
        <section className="m-account-section">
          <h3>所有权交接</h3>
          <form
            className="m-auth-form m-account-rows"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                window.confirm(
                  '确认发起交接？对方接收后，你将变为普通成员，已有席位保留。',
                )
              )
                void mutate(
                  () =>
                    client.transfer(view.tenantId, {
                      targetMembershipId: nextOwner,
                      expectedVersion: view.version,
                    }),
                  '交接已发起，等待对方确认。',
                );
            }}
          >
            <fieldset className="m-account-fields" disabled={disabled}>
              <div className="m-account-row">
                <label htmlFor="tenant-next">新所有者</label>
                <select
                  id="tenant-next"
                  required
                  name="nextOwner"
                  value={nextOwner}
                  onChange={(e) => setNextOwner(e.target.value)}
                >
                  <option value="">选择现有成员</option>
                  {members
                    .filter((m) => m.status === 'ACTIVE' && m.role !== 'OWNER')
                    .map((m) => (
                      <option key={m.membershipId} value={m.membershipId}>
                        {m.userId}
                      </option>
                    ))}
                </select>
                <div className="m-account-actions">
                  <button className="m-btn m-btn-line" type="submit">
                    发起交接
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
          <p className="m-auth-note">交接完成后才可退出租户。</p>
        </section>
      ) : current ? (
        <button
          className="m-auth-text m-account-danger"
          disabled={disabled}
          onClick={() => {
            if (window.confirm('确认退出租户？你在本租户的席位会同时释放。'))
              void mutate(
                () =>
                  client.leaveTenant(view.tenantId, {
                    expectedVersion: current.version,
                  }),
                '已退出租户并释放租户席位。',
              );
          }}
        >
          退出租户
        </button>
      ) : null}
    </section>
  );
}
