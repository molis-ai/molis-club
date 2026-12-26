'use client';

import type { ReactNode } from 'react';
import { invitation } from '../../../content/site/work-harness';
import { guests, handNote } from '../../../content/site/work-harness-run';
import { mediaOf, type Vars } from '../../_site/ui';

// 评测页各图共用的部件：照片、邮戳、分段开关、印章、图题与图注，以及桌面上的几件纸品。
// 纸品内部一律用 em，外层给一个 font-size 就能整件缩放。

type MediaName = Parameters<typeof mediaOf>[0];

export function Photo({
  name,
  sizes,
  lazy = true,
  className,
  focus,
}: {
  name: MediaName;
  sizes: string;
  lazy?: boolean;
  className?: string;
  focus?: string;
}) {
  const photo = mediaOf(name);
  return (
    <img
      alt=""
      className={className}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
      src={photo.src}
      srcSet={photo.srcset.map(([src, w]) => `${src} ${w}w`).join(', ')}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      style={focus ? { objectPosition: focus } : undefined}
    />
  );
}

/** 邮戳：现版的那一枚。落下时带一次回弹（样式里的 m-wh-arrive）。 */
export function Postmark({ receipt }: { receipt: string }) {
  return (
    <span className="m-wh-postmark" aria-hidden="true">
      <svg
        viewBox="0 0 100 70"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      >
        <circle cx="65" cy="35" r="33" />
        <circle cx="65" cy="35" r="29" strokeWidth=".5" />
        <path d="M47 25H83 M47 45H83" />
        <path d="M57 20a8 8 0 1 1 16 0 M53 20H77 M59 53H71" />
        {[24, 32, 40, 48].map((y) => (
          <path key={y} d={`M1 ${y}q8-5 16 0t16 0`} />
        ))}
      </svg>
      <span>{receipt}</span>
    </span>
  );
}

/** 分段开关：背后是一组原生单选，方向键可用。value 为 null 时哪一段都不选。 */
export function Seg<T extends string>({
  label,
  name,
  options,
  value,
  onChange,
  className = '',
}: {
  label: string;
  name: string;
  options: readonly (readonly [value: T, label: string])[];
  value: T | null;
  onChange: (value: T) => void;
  className?: string;
}) {
  const index = options.findIndex(([id]) => id === value);
  return (
    <fieldset
      className={`m-wh-seg ${className}`}
      data-none={index < 0 || undefined}
      style={{ '--n': options.length, '--i': Math.max(0, index) } as Vars}
    >
      <legend className="sr-only">{label}</legend>
      <i aria-hidden="true" />
      {options.map(([id, text]) => (
        <label key={id}>
          <input
            type="radio"
            name={name}
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
          />
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** 印章：ok 深青双线，bad 杏橙双线，unk 虚线，none 是斜纹的空章位。 */
export function Stamp({
  tone,
  children,
  className = '',
  land = false,
}: {
  tone: 'ok' | 'bad' | 'unk' | 'none';
  children: ReactNode;
  className?: string;
  /** 出现时像盖章一样落下 */
  land?: boolean;
}) {
  return (
    <span
      className={`m-wh-stamp ${className}`}
      data-tone={tone}
      data-land={land || undefined}
    >
      {children}
    </span>
  );
}

export const toneOf = (verdict: string) =>
  verdict === '通过' ? 'ok' : verdict === '证据不足' ? 'unk' : 'bad';

export function FigNo({ no }: { no: number }) {
  return (
    <span className="m-wh-figno">
      图 <i lang="en">{no}</i>
    </span>
  );
}

/** 图注：左边图号和一句话，右边一枚诚实标注。 */
export function FigCap({
  no,
  children,
  note,
}: {
  no: number;
  children: ReactNode;
  note: string;
}) {
  return (
    <p className="m-wh-cap">
      <span>
        <FigNo no={no} />
        {children}
      </span>
      <span className="m-note">{note}</span>
    </p>
  );
}

/* ---------- 纸品 ---------- */

/** 「向海」明信片：成品。draft 为草稿（不盖戳，时间还是改口前的）。 */
export function Postcard({
  className = '',
  draft = false,
  sizes = '(max-width: 780px) 60vw, 30vw',
  eager = false,
}: {
  className?: string;
  draft?: boolean;
  sizes?: string;
  eager?: boolean;
}) {
  return (
    <div className={`m-wh-paper m-wh-postcard ${className}`}>
      <div className="m-wh-postcard-img">
        <Photo name="ex-shore-person" sizes={sizes} lazy={!eager} />
        <div className="m-wh-print">
          <strong>{invitation.name}</strong>
          <span>{invitation.kind}</span>
        </div>
        {draft ? (
          <span className="m-wh-draft">草稿</span>
        ) : (
          <Postmark receipt={invitation.receipt} />
        )}
      </div>
      <div className="m-wh-date">
        <span>
          {invitation.date}　{draft ? invitation.was : invitation.time}
        </span>
        <span>{invitation.place}</span>
      </div>
    </div>
  );
}

/**
 * 接待组共享名单。note：林老师那一格备注的状态。
 * kept 原样在；added 刚写上（深青底）；gone 被划掉（杏橙）；none 还没有人写。
 * replied：出席栏是否已经填入回信。
 */
export function GuestSheet({
  className = '',
  note = 'kept',
  replied = true,
  tag,
  byline,
  ring = false,
}: {
  className?: string;
  note?: 'kept' | 'added' | 'gone' | 'none';
  replied?: boolean;
  tag?: string;
  byline?: string;
  ring?: boolean;
}) {
  return (
    <div className={`m-wh-paper m-wh-sheet ${className}`}>
      <h4>接待组共享名单{tag ? <span>{tag}</span> : null}</h4>
      <table>
        <thead>
          <tr>
            <th scope="col">嘉宾</th>
            <th scope="col">出席</th>
            <th scope="col">接待备注</th>
          </tr>
        </thead>
        <tbody>
          {guests.map(([guest, reply, remark]) => (
            <tr key={guest}>
              <th scope="row">{guest}</th>
              <td>{replied ? reply : '尚未回复'}</td>
              <td>
                {remark && note !== 'none' ? (
                  <span
                    className="m-wh-remark"
                    data-state={note}
                    data-ring={(ring && note === 'gone') || undefined}
                  >
                    {note === 'gone' ? <s>{remark}</s> : remark}
                  </span>
                ) : (
                  '—'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {byline ? <small>{byline}</small> : null}
    </div>
  );
}

/** 一只信封：写给谁、哪个时间、几点送达。ghost 是已经撤回的那一封。 */
export function Envelope({
  className = '',
  to = '周老师',
  time,
  sent,
  ghost = false,
  ring = false,
}: {
  className?: string;
  to?: string;
  time: string;
  sent?: string;
  ghost?: boolean;
  ring?: boolean;
}) {
  return (
    <div
      className={`m-wh-paper m-wh-env ${className}`}
      data-ghost={ghost || undefined}
      data-ring={ring || undefined}
    >
      <span>致 {to}</span>
      <b>
        <span lang="en">{time}</span> 开幕
      </b>
      {sent ? <small>{sent}</small> : null}
    </div>
  );
}

/** 一张纸条：谁说的，说了什么。 */
export function Chit({
  who,
  children,
  className = '',
}: {
  who: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`m-wh-paper m-wh-chit ${className}`}>
      <b>{who}</b>
      {children}
    </p>
  );
}

/** 灰底等宽的一小张记录。格式为示意。 */
export function LogSlip({
  lines,
  className = '',
  ring = false,
}: {
  lines: readonly string[];
  className?: string;
  ring?: boolean;
}) {
  return (
    <p
      className={`m-wh-paper m-wh-log ${className}`}
      data-ring={ring || undefined}
    >
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </p>
  );
}

/** 交接便签。full 为写清依据的三行，否则只有一句「已完成 ✓」。 */
export function HandPad({
  className = '',
  full = false,
  ring = false,
}: {
  className?: string;
  full?: boolean;
  ring?: boolean;
}) {
  return (
    <div
      className={`m-wh-paper m-wh-pad ${className}`}
      data-full={full || undefined}
    >
      <h4>交接</h4>
      {full ? (
        <ul>
          {handNote.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : (
        <p>
          <span data-ring={ring || undefined}>已完成 ✓</span>
        </p>
      )}
    </div>
  );
}

/** 回执汇总：和明信片一起，是这件委托交出去的成品。 */
export function ReceiptSheet({ className = '' }: { className?: string }) {
  return (
    <div className={`m-wh-paper m-wh-receipt ${className}`}>
      <h4>回执汇总 · 3 位嘉宾</h4>
      <dl>
        {guests.map(([guest, reply]) => (
          <div key={guest}>
            <dt>{guest}</dt>
            <dd>{reply}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
