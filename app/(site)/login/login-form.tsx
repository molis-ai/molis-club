'use client';
import Link from 'next/link';
import { internalReturnPath } from '../../../lib/account/return-path';
import { formText } from '../../../lib/forms';
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import { RotateCw } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  createBrowserAccount,
  accountErrorText,
  AccountRequestError,
} from '../../_site/central-account-client';
import type {
  AccountView,
  LoginCapabilities,
  ProductTransactionView,
  ProductSubmitResult,
} from '../../../lib/account/contracts/types';
import { showLoginToastOnArrival } from '../../_site/login-toast';
import { ACCOUNT, HOME, PRIVACY } from '../../_site/routes';
import {
  CodeField,
  Field,
  NeedsScript,
  PasswordField,
  ProviderMark,
  QuietState,
  Resend,
  StageTitle,
  Wrong,
  useStretch,
} from './auth-fields';

type Mode = 'login' | 'phone' | 'email' | 'reset';
type LoginMethod = LoginCapabilities['methods'][number];
type MetricsFlow = { method: LoginMethod; id: string; expiresAt: number };
function currentMetricsFlow(flow: MetricsFlow | null, method: LoginMethod): MetricsFlow | null {
  if (!globalThis.crypto?.randomUUID) return null;
  const now = Date.now();
  if (flow?.method === method && flow.expiresAt > now) return flow;
  return { method, id: crypto.randomUUID(), expiresAt: now + 30 * 60 * 1000 };
}
const methodsByMode: Record<Mode, LoginMethod> = {
  login: 'ACCOUNT_PASSWORD',
  phone: 'PHONE_OTP',
  email: 'EMAIL_CODE',
  reset: 'EMAIL_CODE',
};
const labels: Record<Mode, string> = {
  login: '账号密码',
  phone: '手机验证',
  email: '邮箱验证',
  reset: '找回密码',
};
// 以下只管呈现：哪句报错说的是当前这一栏，哪句说的是第三方登录。其余的不指认任何一栏。
const MISMATCH = '两次输入的密码不一致。';
const fieldErrors = [
  MISMATCH,
  ...['INVALID_CREDENTIALS', 'CHALLENGE_EXPIRED'].map((code) =>
    accountErrorText(new AccountRequestError(code)),
  ),
];
const socialErrors = [
  '请允许打开授权窗口，然后重试。',
  '第三方登录未完成，请重新发起。',
  '已取消第三方登录。',
];
const modeOrder = ['login', 'email', 'phone'] as const;
const never = () => () => {};
/** 左右方向键在几种登录方式之间走，走到哪一种就选哪一种 */
function walkModes(event: KeyboardEvent<HTMLButtonElement>) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  const here = event.currentTarget;
  const buttons = [...here.parentElement!.querySelectorAll('button')];
  const at = buttons.indexOf(here);
  event.preventDefault();
  const next = buttons[(at + step + buttons.length) % buttons.length];
  next.focus();
  next.click();
}
export function LoginForm({ accountClient, onAuthenticated }: {
  accountClient?: ReturnType<typeof createBrowserAccount>;
  onAuthenticated?: (account: AccountView) => void;
}) {
  const [client] = useState(() => accountClient ?? createBrowserAccount()),
    [mode, setMode] = useState<Mode>('login');
  const [transaction, setTransaction] = useState<ProductTransactionView | null>(
      null,
    ),
    [challenge, setChallenge] = useState<string | null>(null);
  const [methods, setMethods] = useState<LoginCapabilities['methods'] | null>(null);
  const preparation = useRef<Promise<LoginCapabilities['methods'] | null> | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const [account, setAccount] = useState<AccountView | null>(null),
    [resetReady, setResetReady] = useState(false),
    [address, setAddress] = useState('');
  const [wait, setWait] = useState(0);
  const [terminal, setTerminal] = useState<'expired' | 'existing' | null>(null);
  const [setupAttempt, setSetupAttempt] = useState(0);
  const [setupError, setSetupError] = useState('');
  const metricsFlow = useRef<MetricsFlow | null>(null);
  const active = useRef<ProductTransactionView | null>(null),
    generation = useRef(0),
    formRef = useRef<HTMLFormElement>(null);
  const search = useSearchParams();
  const router = useRouter();
  const destination = onAuthenticated ? null : internalReturnPath(search.get('returnTo')) ?? HOME;
  function flowFor(method: LoginMethod) {
    metricsFlow.current = currentMetricsFlow(metricsFlow.current, method);
    return metricsFlow.current?.id;
  }
  function finishLogin(value: AccountView) {
    metricsFlow.current = null;
    if (value.state === 'AUTHENTICATED')
      showLoginToastOnArrival(destination ?? window.location.pathname);
    setAccount(value);
  }
  const providerWindow = useRef<Window | null>(null);
  const keep = (value: ProductTransactionView | null) => {
    active.current = value;
    setTransaction(value);
  };
  useEffect(() => {
    const epoch = generation;
    let alive = true;
    preparation.current = client
      .session()
      .then(async (value) => {
        if (!alive) return null;
        setAccount(value);
        if (value.state === 'AUTHENTICATED') {
          if (document.visibilityState === 'visible')
            void client.activity().catch(() => {});
          return null;
        }
        if (value.state === 'OFFLINE_CACHED') return null;
        const { methods: available } = await client.capabilities();
        if (!alive) return null;
        setMethods(available);
        setMode(current => available.includes(methodsByMode[current]) ? current : 'login');
        return available;
      })
      .catch((reason) => {
        if (alive) setSetupError(accountErrorText(reason));
        return null;
      });
    return () => {
      alive = false;
      epoch.current++;
      providerWindow.current?.close();
      providerWindow.current = null;
      // Effect cleanup also runs during Fast Refresh and Strict Mode replay.
      // Fence late results above; only explicit flow changes cancel transactions.
      // Abandoned transactions remain bounded by Auth's server-side expiry.
    };
  }, [client, setupAttempt]);
  const showsMethod = (method: LoginMethod) => methods?.includes(method) ?? true;
  async function canSubmit(method: LoginMethod, epoch: number) {
    const available = await preparation.current;
    if (!available || epoch !== generation.current) return false;
    if (available.includes(method)) return true;
    setError('此登录方式暂不可用。');
    return false;
  }
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(
      () => setWait((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [wait]);
  function handleFailure(reason: unknown) {
    if (reason instanceof AccountRequestError) {
      if (reason.code === 'IDENTITY_IN_USE') {
        setTerminal('existing');
        setError('该账号已注册，请重新登录或找回密码。');
        return;
      }
      if (['TRANSACTION_EXPIRED', 'PROOF_CONSUMED'].includes(reason.code)) setTerminal('expired');
    }
    setError(accountErrorText(reason));
    if (reason instanceof AccountRequestError && reason.retryAfterSeconds)
      setWait(reason.retryAfterSeconds);
  }
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await task();
    } catch (reason) {
      handleFailure(reason);
    } finally {
      setBusy(false);
    }
  }
  async function switchMode(next: Mode) {
    await run(async () => {
      generation.current++;
      metricsFlow.current = null;
      if (active.current)
        await client.cancel(active.current.handle).catch((reason) => {
          if (
            !(reason instanceof AccountRequestError) ||
            ![
              'TRANSACTION_EXPIRED',
              'PROOF_CONSUMED',
              'VERSION_CONFLICT',
            ].includes(reason.code)
          )
            throw reason;
        });
      keep(null);
      setChallenge(null);
      setResetReady(false);
      setAddress('');
      setWait(0);
      setMode(next);
      setTerminal(null);
      formRef.current?.reset();
    });
  }
  async function complete(handle: string) {
    const epoch = generation.current;
    const result = await client.submit(handle, { step: 'COMPLETE' });
    if (epoch !== generation.current) return;
    if ('account' in result) {
      keep(null);
      finishLogin(result.account);
      formRef.current?.reset();
    } else if ('operationReady' in result) {
      setResetReady(true);
      setChallenge(null);
      formRef.current?.reset();
    } else throw new AccountRequestError('AUTH_UNAVAILABLE');
  }
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (terminal) return;
    const form = new FormData(event.currentTarget),
      epoch = generation.current;
    await run(async () => {
      const password = formText(form, 'password');
      if (form.has('confirm') && password !== form.get('confirm')) {
        setError('两次输入的密码不一致。');
        return;
      }
      if (!await canSubmit(methodsByMode[mode], epoch)) return;
      if (resetReady && transaction) {
        await client.reset(transaction.handle, password);
        keep(null);
        setResetReady(false);
        setMode('login');
        formRef.current?.reset();
        setMessage('密码已重设，请重新登录。');
        return;
      }
      if (mode !== 'reset') {
        if (challenge) {
          const result = await client.loginCode(challenge, formText(form, 'code'));
          if (epoch !== generation.current) return;
          finishLogin(result.account);
          setChallenge(null);
        } else {
          const raw = formText(form, 'address').trim();
          const target = mode === 'phone' || (mode === 'login' && /^1[3-9][0-9]{9}$/.test(raw)) ? '+86' + raw : raw;
          if (mode === 'login') {
            const result = await client.loginPassword(target, password, flowFor('ACCOUNT_PASSWORD'));
            if (epoch !== generation.current) return;
            finishLogin(result.account);
          } else {
            const result = await client.sendVerification(
              mode === 'phone' ? 'SMS' : 'EMAIL', target, flowFor(methodsByMode[mode]),
            );
            setAddress(target);
            setChallenge(result.verificationId);
            setWait(result.retryAfterSeconds);
          }
        }
        formRef.current?.reset();
        return;
      }
      let tx = transaction;
      if (!tx) {
        tx = await client.create(
          { purpose: 'PASSWORD_RESET', method: 'EMAIL_CODE' },
        );
        if (epoch !== generation.current) {
          await client.cancel(tx.handle);
          return;
        }
        keep(tx);
      }
      let result: ProductSubmitResult;
      if (challenge) {
        result = await client.submit(tx.handle, {
          step: 'VERIFY_CHALLENGE',
          challengeHandle: challenge,
          credential: formText(form, 'code'),
        });
        if (!('handle' in result))
          throw new AccountRequestError('AUTH_UNAVAILABLE');
        keep(result);
        setChallenge(null);
        formRef.current?.reset();
        if (result.nextStep === 'COMPLETE') await complete(tx.handle);
        return;
      }
      if (tx.nextStep === 'COMPLETE') {
        await complete(tx.handle);
        return;
      }
      const target = formText(form, 'address').trim();
      setAddress(target);
      {
        result = await client.submit(tx.handle, {
          step: 'REQUEST_CHALLENGE',
          address: target,
        });
        if (!('challengeHandle' in result))
          throw new AccountRequestError('AUTH_UNAVAILABLE');
        setChallenge(result.challengeHandle);
        setWait(result.retryAfterSeconds);

        formRef.current?.reset();
      }
    });
  }
  async function social(method: 'GOOGLE' | 'GITHUB') {
    if (busy || providerWindow.current) return;
    const popup = window.open('about:blank', '_blank');
    if (!popup) {
      setError('请允许打开授权窗口，然后重试。');
      return;
    }
    popup.opener = null;
    providerWindow.current = popup;
    const epoch = ++generation.current;
    let handle: string | undefined;
    let succeeded = false;
    await run(async () => {
      try {
        if (!await canSubmit(method, epoch) || popup.closed) return;
        if (active.current) await client.cancel(active.current.handle);
        metricsFlow.current = null;
        const tx = await client.create({ purpose: 'LOGIN', method }, flowFor(method));
        handle = tx.handle;
        if (epoch !== generation.current) return;
        keep(tx);
        const result = await client.submit(tx.handle, { step: 'START_PROVIDER' });
        if (epoch !== generation.current) return;
        if (!('browserStartUrl' in result))
          throw new AccountRequestError('AUTH_UNAVAILABLE');
        popup.location.replace(result.browserStartUrl);
        setMessage('正在等待授权…');
        while (epoch === generation.current) {
          const status = await client.transaction(tx.handle);
          if (epoch !== generation.current) return;
          if (status.status === 'CONSUMED') {
            const session = await client.session();
            if (epoch !== generation.current) return;
            if (session.state !== 'AUTHENTICATED')
              throw new AccountRequestError('SESSION_EXPIRED');
            succeeded = true;
            keep(null);
            finishLogin(session);
            return;
          }
          if (['CANCELLED', 'EXPIRED'].includes(status.status) || popup.closed) {
            setError('第三方登录未完成，请重新发起。');
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      } catch (reason) {
        if (epoch === generation.current) throw reason;
      } finally {
        popup.close();
        if (providerWindow.current === popup) providerWindow.current = null;
        if (handle && !succeeded) await client.cancel(handle).catch(() => undefined);
        if (epoch === generation.current) {
          keep(null);
          setMessage('');
        }
      }
    });
  }
  useEffect(() => {
    if (account?.state !== 'AUTHENTICATED') return;
    if (onAuthenticated) onAuthenticated(account);
    else if (destination) router.replace(destination);
  }, [account, destination, onAuthenticated, router]);

  // ---- 以下只管呈现：标题、报错贴在哪、收放与焦点 ----
  const errorId = useId();
  const ready = useSyncExternalStore(never, () => true, () => false);
  const passwordStage = resetReady;
  const title = challenge
    ? '输入验证码'
    : passwordStage
      ? '设一个新密码'
      : mode === 'reset'
        ? '找回密码'
        : '欢迎回来';
  const Heading = onAuthenticated ? 'h2' : 'h1';
  // 重试还没有结果时继续停在安静的状态里，不让表单闪一下
  const retrying = setupAttempt > 0 && !methods && !setupError;
  const quiet = !!setupError || retrying;
  const shown =
    error ||
    (onAuthenticated || !search.has('auth')
      ? ''
      : search.get('auth') === 'cancelled'
        ? '已取消第三方登录。'
        : search.get('auth') === 'failed'
          ? '第三方登录未完成，请重新发起。'
          : '');
  const socialError = socialErrors.includes(shown) ? shown : '';
  const formError = socialError ? '' : shown;
  const wrong = fieldErrors.includes(formError) ? errorId : undefined;
  const modes = modeOrder.filter((value) => showsMethod(methodsByMode[value]));
  const choosing = !challenge && !passwordStage && mode !== 'reset';
  const google = showsMethod('GOOGLE');
  const github = showsMethod('GITHUB');
  const stage = useStretch<HTMLDivElement>(
    [title, mode, modes.length, google || github, formError, socialError, message, terminal, wait > 0].join('|'),
  );
  // 换了阶段，原来那颗按钮往往已经不在了：把焦点送到新阶段的第一栏，或「重新开始」
  const focused = useRef({ title, terminal });
  useEffect(() => {
    const was = focused.current;
    focused.current = { title, terminal };
    if (was.title === title && was.terminal === terminal) return;
    formRef.current
      ?.querySelector<HTMLElement>(terminal ? '.m-auth-again' : 'input')
      ?.focus({ preventScroll: true });
  }, [title, terminal]);

  if (account?.state === 'AUTHENTICATED') return <span hidden data-login-complete />;

  if (account?.state === 'OFFLINE_CACHED')
    return (
      <div className="m-auth-done">
        <h1>{account.user.displayName}</h1>
        <p>当前离线，账号状态暂不可确认。</p>
        <Link className="m-btn" href={ACCOUNT}>
          我的账号
        </Link>
      </div>
    );
  return (
    <>
      <header className="m-auth-head" data-quiet={quiet || undefined}>
        <Heading>
          <StageTitle text={title} />
        </Heading>
      </header>
      {quiet ? (
        <QuietState
          busy={retrying}
          icon={<RotateCw size={20} strokeWidth={1.5} />}
          action={
            <button
              type="button"
              className="m-btn m-auth-retry"
              disabled={retrying}
              onClick={() => {
                setSetupError('');
                setSetupAttempt((attempt) => attempt + 1);
              }}
            >
              {retrying ? '请稍候…' : '重试'}
            </button>
          }
        >
          <p role="alert">{setupError || '账号服务暂不可用，当前状态无法确认。'}</p>
        </QuietState>
      ) : null}
      {/* 读取失败时表单只是收起来，已经填的内容还在 */}
      <div
        className="m-auth-stage"
        ref={stage}
        hidden={quiet}
        data-terminal={terminal ?? undefined}
      >
        {choosing && modes.length > 1 ? (
          <fieldset
            className="m-auth-modes"
            aria-label="登录与注册方式"
            style={
              {
                '--n': modes.length,
                '--at': modes.findIndex((value) => value === mode),
              } as CSSProperties
            }
          >
            <i aria-hidden="true" />
            {modes.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                disabled={busy}
                onKeyDown={walkModes}
                onClick={() => switchMode(value)}
              >
                {labels[value]}
              </button>
            ))}
          </fieldset>
        ) : null}
        <form
          className="m-auth-form"
          ref={formRef}
          onSubmit={submit}
          aria-busy={busy}
        >
          {challenge ? (
            <>
              <div className="m-auth-sent">
                <output
                  className="m-auth-note m-auth-recipient"
                  aria-live="polite"
                >
                  {mode === 'phone'
                    ? '验证码已发送至 '
                    : mode === 'reset'
                      ? '若该邮箱已注册，验证邮件将发送至 '
                      : '已将验证邮件发送至 '}
                  <b>
                    {mode === 'phone'
                      ? address.replace(/^(\+86)(\d{3})\d{4}(\d{4})$/, '$1 $2****$3')
                      : address}
                  </b>
                </output>
                <button
                  type="button"
                  className="m-auth-text"
                  disabled={busy}
                  onClick={() => switchMode(mode)}
                >
                  {mode === 'phone' ? '换一个手机号' : '换一个邮箱'}
                </button>
              </div>
              <CodeField wrong={wrong} />
            </>
          ) : passwordStage ? (
            <>
              <PasswordField
                label={mode === 'reset' ? '输入新密码（至少 12 位）' : '输入密码（至少 12 位）'}
                name="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />
              <PasswordField
                label={mode === 'reset' ? '再次输入新密码' : '再次输入密码'}
                name="confirm"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                wrong={wrong}
              />
            </>
          ) : (
            <>
              <Field
                label={
                  mode === 'phone'
                    ? '中国大陆手机号（+86）'
                    : mode === 'login'
                      ? '邮箱或手机号'
                      : '邮箱'
                }
                name="address"
                type={
                  mode === 'phone' ? 'tel' : mode === 'login' ? 'text' : 'email'
                }
                autoComplete={
                  mode === 'phone'
                    ? 'tel-national'
                    : mode === 'login'
                      ? 'username'
                      : 'email'
                }
                autoCapitalize="none"
                spellCheck={false}
                pattern={mode === 'phone' ? '1[3-9][0-9]{9}' : undefined}
                maxLength={mode === 'phone' ? 11 : 254}
                required
                wrong={mode === 'login' ? undefined : wrong}
              />
              {mode === 'login' ? (
                <PasswordField
                  label="密码"
                  name="password"
                  autoComplete="current-password"
                  maxLength={128}
                  required
                  wrong={wrong}
                  aside={
                    showsMethod('EMAIL_CODE') ? (
                      <button
                        type="button"
                        className="m-auth-text m-auth-forgot"
                        disabled={busy}
                        onClick={() => switchMode('reset')}
                      >
                        找回密码
                      </button>
                    ) : null
                  }
                />
              ) : null}
            </>
          )}
          <Wrong id={errorId}>{formError}</Wrong>
          <output className="m-auth-ok" aria-live="polite">
            {message}
          </output>
          {challenge ? (
            <Resend
              wait={wait}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (mode !== 'reset') {
                    const result = await client.sendVerification(
                      mode === 'phone' ? 'SMS' : 'EMAIL', address, flowFor(methodsByMode[mode]),
                    );
                    setChallenge(result.verificationId);
                    setWait(result.retryAfterSeconds);
                  } else if (transaction) {
                    await client.resend(transaction.handle);
                    setWait(60);
                  }

                  setMessage('');
                })
              }
            />
          ) : null}
          {(mode === 'phone' || mode === 'email') && !passwordStage && !challenge ? (
            <p className="m-auth-note">未注册账号验证后将自动注册并登录。</p>
          ) : null}
          {(mode === 'email' || mode === 'phone') && !challenge ? (
            <label className="m-check">
              <input type="checkbox" required />
              <span>
                我已阅读并同意
                <Link className="m-inline" href={PRIVACY}>
                  隐私政策
                </Link>
                。
              </span>
            </label>
          ) : null}
          <NeedsScript>登录需要启用 JavaScript。</NeedsScript>
          {/* 脚本接管之前先按不动：免得没有 JavaScript 时，密码随表单进了地址栏 */}
          <button
            className="m-btn m-auth-submit"
            disabled={busy || !!terminal || !!setupError || !ready}
          >
            {busy ? <i className="m-auth-spin" aria-hidden="true" /> : null}
            {busy
              ? '请稍候…'
              : challenge
                ? '验证并继续'
                : resetReady
                  ? '重设密码'
                  : passwordStage
                    ? '完成注册'
                    : mode === 'login'
                      ? '登录'
                      : '发送验证码'}
          </button>
          {terminal ? (
            <button
              type="button"
              className="m-btn m-auth-again"
              disabled={busy}
              onClick={() => switchMode(terminal === 'existing' ? 'login' : mode)}
            >
              {terminal === 'existing' ? '去登录' : '重新开始'}
            </button>
          ) : null}
          {mode === 'reset' ? (
            <div className="m-auth-account-links">
              <button
                type="button"
                className="m-auth-text"
                disabled={busy}
                onClick={() => switchMode('login')}
              >
                返回登录
              </button>
            </div>
          ) : null}
        </form>
        {google || github ? <p className="m-auth-or">或者</p> : null}
        <div className="m-auth-social">
          {google && (
            <button
              type="button"
              disabled={busy || !!setupError}
              onClick={() => social('GOOGLE')}
            >
              <ProviderMark type="GOOGLE" />
              <span>
                <span className="sr-only">使用 </span>Google
                <span className="sr-only"> 登录</span>
              </span>
            </button>
          )}
          {github && (
            <button
              type="button"
              disabled={busy || !!setupError}
              onClick={() => social('GITHUB')}
            >
              <ProviderMark type="GITHUB" />
              <span>
                <span className="sr-only">使用 </span>GitHub
                <span className="sr-only"> 登录</span>
              </span>
            </button>
          )}
        </div>
        <Wrong>{socialError}</Wrong>
      </div>
    </>
  );
}
