'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Phrases } from '../../_site/ui';
import { at, hours } from './coast';

export { at };

/** 每一幕的两句话：前句说好处，后句说怎么回事。 */
export function Say({
  title,
  rest,
  as: Tag = 'h2',
}: {
  title: string;
  rest: string;
  as?: 'h2' | 'h3';
}) {
  return (
    <Tag className="co-say">
      <span>
        <Phrases text={title} />
      </span>{' '}
      <span>
        <Phrases text={rest} />
      </span>
    </Tag>
  );
}

/** 会变天的一幅画：四个时辰叠着，露多少由 --h1 到 --h3 定。 */
export function Sky({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span className={`co-sky ${className}`} aria-hidden="true">
      {hours.map((hour) => (
        <img
          key={hour}
          src={at(`${name}-${hour}`)}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      ))}
    </span>
  );
}

export function Win({
  title,
  dark = false,
  left = false,
  className = '',
  note,
  children,
}: {
  title: string;
  dark?: boolean;
  left?: boolean;
  className?: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      className={`co-win ${className}`}
      data-dark={dark || undefined}
      data-left={left || undefined}
    >
      <header>
        <span>{title}</span>
        {note}
      </header>
      {children}
    </div>
  );
}

const dock = [
  ['窗口', 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 12h18M12 4v16'],
  ['回到桌面', 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 21h8M12 17v4M7 7h1M7 11h1'],
  ['键盘', 'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M7 15h10'],
  ['按键', 'M8 8V5a3 3 0 1 0-3 3h14a3 3 0 1 0-3-3v14a3 3 0 1 0 3-3H5a3 3 0 1 0 3 3Z'],
  ['操作', 'M6 4h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6ZM6 14h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6ZM7 7h.1M17 17h.1'],
] as const;

export const says = {
  near: '近控',
  far: '远控',
  switch: '切换中',
  resume: '恢复中',
} as const;
export type Link = keyof typeof says;

/** 手机里 0.5.7 的控制页：上面两排，下面一排，中间是 Mac 的画面。按真实界面画。 */
export function Control({
  link,
  quality,
  clock,
  signal,
  app,
  scope,
  focus = '只看窗口',
  menu,
  children,
}: {
  link: Link;
  quality: string;
  clock: string;
  signal: string;
  app: string;
  scope: string;
  focus?: string;
  menu?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="co-ui" data-link={link}>
      <div className="co-clock" aria-hidden="true">
        <span data-clock>{clock}</span>
        <i />
        <span data-signal>{signal}</span>
      </div>
      <div className="co-bar">
        <output>
          <span>
            <i />
            <b data-mode>{says[link]}</b> · <b data-quality>{quality}</b>
          </span>
          <small data-rate>↓ 1.2 MB/s</small>
        </output>
        <span aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7" />
          </svg>
          旋转
        </span>
        <span aria-hidden="true">{focus}</span>
        <span aria-hidden="true">小工具</span>
      </div>
      <div className="co-switch" aria-hidden="true">
        <span>
          <svg viewBox="0 0 20 20">
            <path d="m12 5-5 5 5 5" />
          </svg>
          上一个
        </span>
        <b>
          <span data-app>{app}</span>
          <small data-scope>{scope}</small>
        </b>
        <span>
          下一个
          <svg viewBox="0 0 20 20">
            <path d="m8 5 5 5-5 5" />
          </svg>
        </span>
      </div>
      <div className="co-view">{children}</div>
      {menu}
      <div className="co-dock" aria-hidden="true">
        {dock.map(([label, d]) => (
          <span key={label}>
            <svg viewBox="0 0 24 24">
              <path d={d} />
            </svg>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 正面朝前的手机。机身和玻璃是渲染好的图，屏幕留空给界面。 */
export function Phone({
  className = '',
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`co-phone ${className}`}>
      <div className="co-glass">{children}</div>
      <img
        className="co-body"
        src="/site/link/phone-front.webp"
        alt=""
        width={960}
        height={1630}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </div>
  );
}

/** 服务端先给一幅静态画面，脚本接手以后才能动。 */
export function useScene(setup: (root: HTMLDivElement) => () => void) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return setup(root.current);
  }, [setup]);
  return root;
}

export function Stage({
  mark,
  children,
}: {
  mark: '示意' | '概念';
  children: ReactNode;
}) {
  return (
    <div className="co-stage">
      <div className="co-scene">{children}</div>
      <span className="mx-sample co-mark">
        {mark === '概念' ? '概念，还没有上线' : mark}
      </span>
    </div>
  );
}

/** 长卷里的一处，铺满舞台。 */
export function Plate({ name, alt = '' }: { name: string; alt?: string }) {
  return (
    <img
      className="co-fill co-plate-bg"
      src={at(name)}
      alt={alt}
      width={2600}
      height={1360}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}

/** 舞台下面：左边几个名字，右边一句话。 */
export function Under({
  label,
  names,
  say,
}: {
  label: string;
  names: readonly string[];
  say: string;
}) {
  return (
    <div className="co-under">
      <fieldset className="co-stops" aria-label={label}>
        {names.map((name, i) => (
          <button key={name} type="button" aria-pressed={i === 0}>
            {name}
          </button>
        ))}
        <i aria-hidden="true" />
      </fieldset>
      <p aria-live="polite" data-say>
        {say}
      </p>
    </div>
  );
}

/** 正在剪的那部片子，灯塔的光一直在转。 */
export function Film() {
  return (
    <div className="co-film">
      <img src={at('film')} alt="" loading="lazy" draggable={false} />
      <i data-beam />
      <span>
        <b data-code>00:42:17</b>
        <i>
          <i data-play />
        </i>
        <small>01:31:05</small>
      </span>
    </div>
  );
}
