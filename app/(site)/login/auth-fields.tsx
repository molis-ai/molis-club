'use client';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

// 登录与账号共用的表单部件，只管呈现：不发请求，不判断认证状态。
// 输入框都是原生的，名字、自动填充和取值照旧，外面的样子由 app/_site/auth.css 给。

type InputProps = InputHTMLAttributes<HTMLInputElement>;

/** 一栏：标签、输入框、右端的小动作。wrong 是报错那句话的 id：给了就标红，读屏会连着那句一起念 */
export function Field({
  label,
  wrong,
  aside,
  ...input
}: InputProps & { label: string; wrong?: string; aside?: ReactNode }) {
  const id = useId();
  return (
    <div className="m-field">
      <label htmlFor={id}>{label}</label>
      <div className="m-auth-box">
        <input
          id={id}
          {...input}
          aria-invalid={wrong ? true : undefined}
          aria-describedby={wrong || undefined}
        />
      </div>
      {aside}
    </div>
  );
}

/** 密码栏：眼睛键切换明文，大写锁定时框下多一行；提交时自动遮回去 */
export function PasswordField({
  label,
  wrong,
  aside,
  ...input
}: InputProps & { label: string; wrong?: string; aside?: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const hide = () => setShown(false);
    form.addEventListener('submit', hide);
    form.addEventListener('reset', hide);
    return () => {
      form.removeEventListener('submit', hide);
      form.removeEventListener('reset', hide);
    };
  }, []);
  return (
    <div className="m-field">
      <label htmlFor={id}>{label}</label>
      <div className="m-auth-box">
        <input
          ref={ref}
          id={id}
          {...input}
          type={shown ? 'text' : 'password'}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={wrong ? true : undefined}
          aria-describedby={
            [wrong, caps ? `${id}-caps` : ''].filter(Boolean).join(' ') ||
            undefined
          }
          onKeyDown={(event) => setCaps(event.getModifierState('CapsLock'))}
          onKeyUp={(event) => setCaps(event.getModifierState('CapsLock'))}
          onBlur={() => setCaps(false)}
        />
        <button
          type="button"
          className="m-auth-eye"
          aria-label={shown ? '隐藏密码' : '显示密码'}
          aria-controls={id}
          onClick={() => setShown((value) => !value)}
        >
          {shown ? (
            <EyeOff size={18} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Eye size={18} strokeWidth={1.6} aria-hidden="true" />
          )}
        </button>
      </div>
      {aside}
      {caps ? (
        <p className="m-auth-caps" id={`${id}-caps`}>
          大写锁定已开
        </p>
      ) : null}
    </div>
  );
}

const CELLS = [0, 1, 2, 3, 4, 5];

/**
 * 六格验证码。真正的输入只有一个 name="code" 的输入框，透明地铺在六个格子上面，
 * 短信自动填充、粘贴和表单取值都是它的；格子只照着它的内容和光标画。
 */
export function CodeField({ wrong }: { wrong?: string }) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState({ value: '', at: 0 });
  const mirror = (input: HTMLInputElement) =>
    setTyped({ value: input.value, at: input.selectionStart ?? 0 });
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    // 水合之前就填好的（自动填充、返回上一页）先补画一次
    if (input.value) setTyped({ value: input.value, at: input.value.length });
    const clear = () => setTyped({ value: '', at: 0 });
    const form = input.form;
    form?.addEventListener('reset', clear);
    return () => form?.removeEventListener('reset', clear);
  }, []);
  return (
    <div className="m-field">
      <label htmlFor={id}>六位验证码</label>
      <div className="m-auth-code" data-wrong={wrong ? '' : undefined}>
        <input
          ref={ref}
          id={id}
          name="code"
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          minLength={6}
          maxLength={6}
          required
          aria-invalid={wrong ? true : undefined}
          aria-describedby={wrong || undefined}
          onInput={(event) => mirror(event.currentTarget)}
          onSelect={(event) => mirror(event.currentTarget)}
          onClick={(event) => {
            // 点哪一格就到哪一格；那一格已经有数字时选中它，直接改
            const input = event.currentTarget;
            const box = input.getBoundingClientRect();
            const cell = Math.floor(
              ((event.clientX - box.left) / box.width) * CELLS.length,
            );
            const at = Math.max(0, Math.min(cell, input.value.length));
            input.setSelectionRange(at, Math.min(at + 1, input.value.length));
          }}
        />
        <span className="m-auth-cells" aria-hidden="true">
          {CELLS.map((cell) => (
            <span
              key={cell}
              data-at={
                cell === Math.min(typed.at, CELLS.length - 1) || undefined
              }
              data-filled={typed.value[cell] ? '' : undefined}
            >
              {typed.value[cell]}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

/** 重新发送：倒计时没走完是一枚圆环和一句话，走完就是一颗按钮 */
export function Resend({
  wait,
  disabled,
  onClick,
}: {
  wait: number;
  disabled: boolean;
  onClick: () => void;
}) {
  // 圆环按这一轮最长的等待时间算比例
  const [total, setTotal] = useState(wait);
  if (wait > total) setTotal(wait);
  else if (!wait && total) setTotal(0);
  return (
    <button
      type="button"
      className="m-auth-resend"
      disabled={disabled || wait > 0}
      onClick={onClick}
    >
      {wait ? (
        <>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <circle cx="10" cy="10" r="8" />
            <circle
              cx="10"
              cy="10"
              r="8"
              pathLength="1"
              style={{ strokeDashoffset: 1 - wait / (total || wait) }}
            />
          </svg>
          <span className="num">{wait} 秒后可以重新发送</span>
        </>
      ) : (
        '重新发送'
      )}
    </button>
  );
}

/** 关掉 JavaScript 时的说明。表单走流式输出，要脚本才换得进来，所以占位里也放一份 */
export function NeedsScript({ children }: { children: string }) {
  return (
    <noscript>
      <p className="m-auth-note">
        {children}
        {/* oxlint-disable-next-line next/no-html-link-for-pages -- 没有脚本时站内跳转也用不了，就是一条普通链接 */}
        <a className="m-inline" href="/">
          回到首页
        </a>
      </p>
    </noscript>
  );
}

/** 报错：一枚小图标加一句话。空的时候也留在页面上，读屏才会在出现时念 */
export function Wrong({ id, children }: { id?: string; children?: string }) {
  return (
    <p className="m-auth-error" id={id} role="alert">
      {children ? (
        <>
          <CircleAlert size={15} strokeWidth={1.7} aria-hidden="true" />
          {children}
        </>
      ) : null}
    </p>
  );
}

/** 空状态与读取失败：一枚细线圆环、一句话、至多一颗按钮 */
export function QuietState({
  icon,
  title,
  children,
  action,
  busy = false,
}: {
  icon: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  busy?: boolean;
}) {
  return (
    <div className="m-auth-state" aria-busy={busy}>
      <span className="m-auth-ring" aria-hidden="true">
        <svg viewBox="0 0 56 56" width="56" height="56">
          <circle cx="28" cy="28" r="27" pathLength="1" />
        </svg>
        {icon}
      </span>
      {title}
      {children}
      {action}
    </div>
  );
}

/** 第三方的单色标识 */
export function ProviderMark({
  type,
  size = 18,
}: {
  type: 'GOOGLE' | 'GITHUB';
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      {type === 'GOOGLE' ? (
        <>
          <path d="M21.6 12.23c0-.68-.06-1.34-.17-1.97H12v3.73h5.39a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.98-4.3 2.98-7.29Z" />
          <path
            opacity=".78"
            d="M12 22c2.7 0 4.96-.9 6.62-2.48l-3.23-2.51c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.59A10 10 0 0 0 12 22Z"
          />
          <path
            opacity=".55"
            d="M6.4 13.85a6 6 0 0 1 0-3.7V7.56H3.06a10 10 0 0 0 0 8.88l3.34-2.59Z"
          />
          <path
            opacity=".9"
            d="M12 6.03c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.04 14.7 2 12 2a10 10 0 0 0-8.94 5.56l3.34 2.59C7.19 7.79 9.4 6.03 12 6.03Z"
          />
        </>
      ) : (
        <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
      )}
    </svg>
  );
}

/** 标题跟着阶段走：旧的淡出，新的从低一点的地方浮上来；旧字只在样式里，不进正文 */
export function StageTitle({ text }: { text: string }) {
  const [title, setTitle] = useState({ now: text, was: '' });
  if (title.now !== text) setTitle({ now: text, was: title.now });
  return (
    <span key={text} className="m-auth-title" data-was={title.was || undefined}>
      {text}
    </span>
  );
}

/** 卡片只向下伸缩：内容换了以后，高度从原来的值滑到新的值，标题始终不动 */
export function useStretch<T extends HTMLElement>(stage: string) {
  const ref = useRef<T>(null);
  const last = useRef(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = last.current;
    const to = node.offsetHeight;
    last.current = to;
    if (
      !from ||
      Math.abs(from - to) < 2 ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const motion = node.animate(
      [
        { height: `${from}px`, overflow: 'clip', overflowClipMargin: '8px' },
        { height: `${to}px`, overflow: 'clip', overflowClipMargin: '8px' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)' },
    );
    return () => motion.cancel();
  }, [stage]);
  return ref;
}
