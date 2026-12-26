'use client';
import { Camera, KeyRound, Mail, Smartphone } from 'lucide-react';
import { useState } from 'react';
import type {
  LoginMethodType,
  UserView,
} from '../../../lib/account/contracts/types';
import { ProviderMark } from '../login/auth-fields';

// 账号页的展示部件：身份卡、各种登录方式的图标、读取中的骨架。都不发请求。

/** 头像、名字、打码的邮箱。能改资料时，头像右下角的相机键就是「选择图片」 */
export function AccountIdentity({
  user,
  email,
  editable,
}: {
  user: UserView;
  email?: string;
  editable: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <div className="m-account-me">
      <span className="m-account-face">
        {user.avatarUrl && user.avatarUrl !== failed ? (
          <img
            src={user.avatarUrl}
            width={76}
            height={76}
            alt="当前头像"
            referrerPolicy="no-referrer"
            className="m-account-avatar"
            onError={() => setFailed(user.avatarUrl)}
          />
        ) : (
          <span className="m-account-initial" aria-hidden="true">
            {Array.from(user.displayName.trim())[0] || 'M'}
          </span>
        )}
        {editable ? (
          <label htmlFor="account-avatar" className="m-account-camera" title="选择图片">
            <Camera size={14} strokeWidth={1.6} aria-hidden="true" />
          </label>
        ) : null}
      </span>
      <header className="m-auth-head">
        <h2>{user.displayName}</h2>
        {email ? <p>{email}</p> : null}
      </header>
    </div>
  );
}

export function MethodMark({ type }: { type: LoginMethodType | 'PASSWORD' }) {
  return (
    <span className="m-account-mark" aria-hidden="true">
      {type === 'EMAIL' ? (
        <Mail size={17} strokeWidth={1.5} />
      ) : type === 'PHONE' ? (
        <Smartphone size={17} strokeWidth={1.5} />
      ) : type === 'PASSWORD' ? (
        <KeyRound size={17} strokeWidth={1.5} />
      ) : (
        <ProviderMark type={type} size={17} />
      )}
    </span>
  );
}

export function RowsSkeleton() {
  return (
    <div className="m-account-rows m-account-wait" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div className="m-account-row" key={row}>
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}

/** 读取中：先把版式占住，不拿一句「正在读取」当大标题 */
export function AccountSkeleton() {
  return (
    <div className="m-account-split">
      <output className="sr-only">正在读取账号…</output>
      <div className="m-account-id m-account-wait" aria-hidden="true">
        <i className="m-account-initial" />
        <i />
        <i />
      </div>
      <div className="m-account-main">
        <RowsSkeleton />
        <RowsSkeleton />
      </div>
    </div>
  );
}
