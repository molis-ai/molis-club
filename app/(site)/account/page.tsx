import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AccountSkeleton } from './account-parts';
import { CentralAccount } from './central-account';
import { NeedsScript } from '../login/auth-fields';
import '../../_site/auth.css';
import './account.css';

export const metadata: Metadata = {
  title: '我的账号',
  robots: { index: false, follow: false },
};

// 账号：左边一张身份卡，右边一行一项的设置。预留的几块能力上线前不显示。
export default function AccountPage() {
  return (
    <div className="m-auth m-top">
      <div className="m-auth-card m-account-card">
        <h1 className="sr-only">我的账号</h1>
        <NeedsScript>账号页需要启用 JavaScript。</NeedsScript>
        <Suspense fallback={<AccountSkeleton />}>
          <CentralAccount />
        </Suspense>
      </div>
    </div>
  );
}
