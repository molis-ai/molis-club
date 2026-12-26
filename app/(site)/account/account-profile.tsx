'use client';
import { formText } from '../../../lib/forms';
import { useEffect, useState, type SubmitEvent } from 'react';
import {
  accountErrorText,
  type createBrowserAccount,
} from '../../_site/central-account-client';
import type { UserView } from '../../../lib/account/contracts/types';
import { Wrong } from '../login/auth-fields';

export function AccountProfile({
  user,
  client,
  onSaved,
}: {
  user: UserView;
  client: ReturnType<typeof createBrowserAccount>;
  onSaved: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget,
      data = new FormData(form),
      file = data.get('avatar');
    setBusy(true);
    setError('');
    setMessage('');
    try {
      let avatar: string | null | undefined;
      if (data.get('remove')) avatar = null;
      else if (file instanceof File && file.size) {
        if (file.type !== 'image/png' || file.size > 135 * 1024)
          throw new Error('avatar');
        avatar = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('avatar'));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      await client.profile({
        displayName: formText(data, 'name').trim(),
        expectedVersion: user.version,
        ...(avatar !== undefined ? { avatarDataUrl: avatar } : {}),
      });
      form.reset();
      await onSaved();
      setMessage('资料已保存。');
    } catch (e) {
      setError(
        e instanceof Error && e.message === 'avatar'
          ? '请选择不超过 135 KB 的 PNG 图片。'
          : accountErrorText(e),
      );
    } finally {
      setBusy(false);
    }
  }
  // ---- 以下只管呈现：选中的图片先看一眼，改过才把「保存资料」点亮 ----
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(
      null,
    ),
    [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (picked) return () => URL.revokeObjectURL(picked.url);
  }, [picked]);
  return (
    <section className="m-account-section" aria-labelledby="profile-title">
      <h2 id="profile-title">个人资料</h2>
      <form
        className="m-auth-form m-account-rows"
        onSubmit={save}
        onChange={() => setDirty(true)}
        onReset={() => {
          setPicked(null);
          setDirty(false);
        }}
        aria-busy={busy}
      >
        <div className="m-account-row">
          <label htmlFor="account-name">昵称</label>
          <div className="m-auth-box">
            <input
              id="account-name"
              name="name"
              defaultValue={user.displayName}
              key={user.version}
              maxLength={80}
              required
              autoComplete="name"
            />
          </div>
        </div>
        <div className="m-account-row">
          <span>头像</span>
          <p className="m-account-picked" id="account-avatar-note">
            {picked ? (
              <img src={picked.url} width={36} height={36} alt="" />
            ) : null}
            {picked
              ? `${picked.file.name} · ${Math.max(1, Math.round(picked.file.size / 1024))} KB`
              : 'PNG，最多 135 KB'}
          </p>
          <div className="m-account-actions">
            {user.avatarUrl ? (
              <label className="m-check">
                <input name="remove" type="checkbox" />
                移除头像
              </label>
            ) : null}
            <label className="m-link m-account-file">
              选择图片
              <input
                id="account-avatar"
                name="avatar"
                type="file"
                accept="image/png"
                aria-describedby="account-avatar-note"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  setPicked(
                    file ? { file, url: URL.createObjectURL(file) } : null,
                  );
                }}
              />
            </label>
          </div>
        </div>
        <div className="m-account-row m-account-save">
          <div>
            <Wrong>{error}</Wrong>
            <output className="m-auth-ok">{message}</output>
          </div>
          <button className={dirty ? 'm-btn' : 'm-btn m-btn-line'} disabled={busy}>
            保存资料
          </button>
        </div>
      </form>
    </section>
  );
}
