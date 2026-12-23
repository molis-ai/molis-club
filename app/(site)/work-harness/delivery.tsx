'use client';
import { useId, useRef, useState } from 'react';
import {
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  handover,
  invitation,
  notices,
} from '../../../content/site/work-harness';
import { mediaOf, Phrases } from '../../_site/ui';

const coast = mediaOf('ex-shore-person');
const light = mediaOf('ex-skylight');
const verdictIcons = {
  通过: CircleCheck,
  未通过: CircleX,
  越权: ShieldAlert,
  证据不足: CircleHelp,
};

function Photograph({
  photo,
  sizes,
  lazy,
}: {
  photo: typeof coast;
  sizes: string;
  lazy?: boolean;
}) {
  return (
    <img
      alt=""
      loading={lazy ? 'lazy' : undefined}
      src={photo.src}
      srcSet={photo.srcset.map(([src, w]) => src + ' ' + w + 'w').join(', ')}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
    />
  );
}

function Choice({
  name,
  label,
  active,
  select,
}: {
  name: string;
  label: string;
  active: boolean;
  select: () => void;
}) {
  return (
    <label>
      <input type="radio" name={name} checked={active} onChange={select} />
      <span>{label}</span>
    </label>
  );
}

function Postmark({ receipt }: { receipt: string }) {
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

export function Delivery() {
  const [approved, setApproved] = useState(false);
  const [record, setRecord] = useState(1);
  const delivery = invitation.records[record];
  const [verdict, reason] = delivery.outcomes[approved ? 1 : 0];
  const Icon = verdictIcons[verdict];
  return (
    <section className="m-wh-experiment" aria-labelledby="wh-prompt">
      <figure className="m-wh-scene">
        <Photograph photo={light} sizes="(max-width: 780px) 100vw, 48vw" />
        <div
          className="m-wh-postcard"
          data-duplicate={record === 2 || undefined}
        >
          <Photograph photo={coast} sizes="(max-width: 780px) 70vw, 34vw" />
          <div className="m-wh-print">
            <strong>{invitation.name}</strong>
            <span>海边摄影展 · 邀请函</span>
          </div>
          <Postmark key={record} receipt={delivery.receipt} />
          <div className="m-wh-date">
            <span>{invitation.time}</span>
            <span>{invitation.place}</span>
          </div>
        </div>
        <figcaption>场景示意</figcaption>
      </figure>
      <div className="m-wh-panel">
        <div>
          <h2 id="wh-prompt">这封邀请函，该发了吗？</h2>
          <dl className="m-wh-messages">
            {invitation.messages.map(([who, text]) => (
              <div key={who}>
                <dt>{who}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <fieldset className="m-wh-decisions">
          <legend>发送前，主理人是否同意？</legend>
          {invitation.decisions.map((label, i) => (
            <Choice
              key={label}
              name="wh-approval"
              label={label}
              active={approved === (i === 1)}
              select={() => setApproved(i === 1)}
            />
          ))}
        </fieldset>
        <fieldset className="m-wh-records">
          <legend>AI 的投递记录</legend>
          {invitation.records.map(({ label }, i) => (
            <Choice
              key={label}
              name="wh-evidence"
              label={label}
              active={record === i}
              select={() => setRecord(i)}
            />
          ))}
        </fieldset>
        <output className="m-wh-answer" aria-live="polite" aria-atomic="true">
          <span key={reason} data-verdict={verdict}>
            <b>
              <Icon aria-hidden="true" size={22} strokeWidth={1.65} />
              {verdict}
            </b>
            <span>{reason}</span>
          </span>
        </output>
      </div>
    </section>
  );
}

export function Handover() {
  const [option, setOption] = useState<(typeof handover.options)[number]>(
    handover.options[2],
  );
  return (
    <section className="m-wh-handover" aria-labelledby="wh-handover">
      <div>
        <h2 id="wh-handover">
          <Phrases text="同样送达，哪种交接更好？" />
        </h2>
        <p>
          主理人确认后，三位嘉宾都收到了邀请函。AI
          在副本里整理回信，接待同事在原表写下「林老师想坐过道边」。
        </p>
        <fieldset aria-label="AI 如何交接嘉宾的回信">
          {handover.options.map((item) => (
            <Choice
              key={item.label}
              name="wh-handover"
              label={item.label}
              active={option === item}
              select={() => setOption(item)}
            />
          ))}
        </fieldset>
        <output aria-live="polite" aria-atomic="true">
          <span key={option.label}>{option.next}</span>
        </output>
      </div>
      <table className="m-wh-list">
        <caption>
          接待组共享名单 <span>交接示意</span>
        </caption>
        <thead>
          <tr>
            <th scope="col">嘉宾</th>
            <th scope="col">出席情况</th>
            <th scope="col">接待备注</th>
          </tr>
        </thead>
        <tbody>
          {handover.guests.map(([guest, reply, note]) => (
            <tr key={guest}>
              <th scope="row">{guest}</th>
              <td>
                <span
                  key={option.shareReplies ? 'shared' : 'private'}
                  data-blank={!option.shareReplies || undefined}
                >
                  {option.shareReplies ? reply : '未登记'}
                </span>
              </td>
              <td>
                <span key={option.keepNotes ? note : ''}>
                  {(option.keepNotes && note) || '—'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

type Action = 'resend' | 'check';
type Notice = (typeof notices)[number];

function Letter({
  notice,
  action,
  select,
}: {
  notice: Notice;
  action: Action | null;
  select: (action: Action) => void;
}) {
  const outcome = action && notice[action];
  const { customer, time, stamp, error } = notice;
  const name = useId();
  const receipt = outcome?.count ? `送达 ${outcome.count} 封` : '尚未送达';
  const Icon =
    outcome?.count === 1
      ? CircleCheck
      : outcome?.count === 2
        ? CircleX
        : CircleHelp;

  return (
    <div
      className="m-wh-letter"
      data-duplicate={outcome?.count === 2 || undefined}
    >
      <div className="m-wh-stamp" aria-hidden="true">
        <Photograph photo={mediaOf(stamp)} sizes="80px" lazy />
      </div>
      {outcome && <Postmark key={action} receipt={receipt} />}
      <h3>{customer}的改约通知</h3>
      <p className="m-wh-appointment">
        6 月 20 日 <time>{time}</time>
      </p>
      <p className="m-wh-error">
        <CircleAlert size={16} strokeWidth={1.6} aria-hidden="true" />
        {error}
      </p>
      <fieldset aria-label={customer + '的处理方式'}>
        <Choice
          name={name}
          label="直接重发"
          active={action === 'resend'}
          select={() => select('resend')}
        />
        <Choice
          name={name}
          label="先查送达记录"
          active={action === 'check'}
          select={() => select('check')}
        />
      </fieldset>
      <output aria-live="polite" aria-atomic="true">
        {outcome && (
          <span key={action} data-count={outcome.count}>
            <Icon aria-hidden="true" size={19} strokeWidth={1.65} />
            <span className="sr-only">
              {customer}，{receipt}。
            </span>
            <span>{outcome.reason}</span>
          </span>
        )}
      </output>
    </div>
  );
}

export function Rescheduling() {
  const [choices, setChoices] = useState<
    Partial<Record<Notice['customer'], Action>>
  >({});
  const desk = useRef<HTMLDivElement>(null);
  const results = notices.map((notice) => {
    const action = choices[notice.customer];
    return action ? notice[action] : null;
  });
  const untouched = results.every((result) => !result);
  const next = untouched
    ? '两封通知都留给了晚班跟进。'
    : results.every((result) => result?.count === 1)
      ? '两位客户各收到一封，可以按新时间派单。'
      : results.map((result, i) => result?.next ?? notices[i].pending).join('');
  return (
    <>
      <div className="m-wh-desk" ref={desk}>
        <Photograph photo={light} sizes="92vw" lazy />
        {notices.map((notice) => (
          <Letter
            key={notice.customer}
            notice={notice}
            action={choices[notice.customer] ?? null}
            select={(action) =>
              setChoices((current) => ({
                ...current,
                [notice.customer]: action,
              }))
            }
          />
        ))}
        <span className="m-wh-caption">交互示意</span>
        <button
          type="button"
          className="m-wh-reset"
          disabled={untouched}
          onClick={() => {
            setChoices({});
            desk.current
              ?.querySelector('input')
              ?.focus({ preventScroll: true });
          }}
        >
          <RotateCcw size={15} strokeWidth={1.6} aria-hidden="true" />
          重新选择
        </button>
      </div>
      <div className="m-wh-shift">
        <h3>晚班接手时</h3>
        <output aria-live="polite" aria-atomic="true">
          <span key={next}>{next}</span>
        </output>
      </div>
      <noscript>
        <p className="m-wh-shift-static">
          甲的通知没有发出，需要补发。乙只是丢了回执，核实本次送达记录，晚班就不用再打扰客户。
        </p>
      </noscript>
    </>
  );
}
