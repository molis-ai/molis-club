'use client';

import { X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { LoginForm } from '../(site)/login/login-form';
import type { AccountView } from '../../lib/account/contracts/types';
import type { createBrowserAccount } from './central-account-client';
import { BrandLogo } from './brand-icons';
import './auth.css';

export function LoginDialog({ accountClient, onClose, onAuthenticated }: {
  accountClient: ReturnType<typeof createBrowserAccount>;
  onClose: () => void;
  onAuthenticated: (account: AccountView) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  // 手机键盘弹出来时可见高度变矮，卡片跟着它走
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const fit = () =>
      dialog.style.setProperty('--vvh', `${Math.round(viewport.height * viewport.scale)}px`);
    fit();
    viewport.addEventListener('resize', fit);
    return () => viewport.removeEventListener('resize', fit);
  }, []);
  return (
    <dialog ref={ref} className="m-auth-login m-auth-dialog" aria-label="Molis 账号登录"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}>
      <div className="m-auth-card">
        <p className="m-kicker m-auth-brand" lang="en">
          <BrandLogo size={26} />
          Molis AI
        </p>
        <button type="button" className="m-auth-close" aria-label="关闭登录" onClick={onClose}>
          <X size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <LoginForm accountClient={accountClient} onAuthenticated={onAuthenticated} />
      </div>
    </dialog>
  );
}
