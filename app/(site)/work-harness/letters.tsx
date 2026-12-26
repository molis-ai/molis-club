'use client';

import { useId, useRef, useState } from 'react';
import {
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  RotateCcw,
} from 'lucide-react';
import { notices, rescheduling } from '../../../content/site/work-harness';
import { Phrases } from '../../_site/ui';
import { FigCap, FigNo, Photo, Postmark } from './parts';

// 图 3「两种报错」：现版的两封改约信原样留下（齿孔邮票、邮戳、重复送达的垫纸、重新选择、晚班接手），升级三处：
// 一、每封信下面压着一截回执纸带，选「先查」时抽出来，写出查到了什么；
// 二、晚班接手从照片外的一行字，变成桌面右下的一张交班便签；
// 三、桌面换成傍晚的长桌，不再和首屏用同一张天窗。
// 四种组合的结果和全部句子不变。没有 JavaScript 时两截纸带都抽出，便签上是写好的一句。

type Action = 'resend' | 'check';
type Notice = (typeof notices)[number];

const receiptOf = (count: number | undefined) =>
  count ? `送达 ${count} 封` : rescheduling.none;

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
  const receipt = receiptOf(outcome?.count);
  const Icon =
    outcome?.count === 1
      ? CircleCheck
      : outcome?.count === 2
        ? CircleX
        : CircleHelp;

  return (
    <div
      className="m-wh-lt-slot"
      data-duplicate={outcome?.count === 2 || undefined}
      data-checked={action === 'check' || undefined}
    >
      {/* 回执纸带：压在信纸下面，只露一条锯齿边；先查的时候抽出来 */}
      <div className="m-wh-lt-tape" aria-hidden={action !== 'check'}>
        <p>
          <b lang="en">{rescheduling.lookup}</b>
          送达记录
        </p>
        <ul>
          {notice.check.trace.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <div className="m-wh-lt-letter">
        <div className="m-wh-lt-stamp" aria-hidden="true">
          <Photo name={stamp} sizes="80px" />
        </div>
        {outcome && <Postmark key={action} receipt={receipt} />}
        <h3>{customer}的改约通知</h3>
        <p className="m-wh-lt-appointment">
          {rescheduling.date} <time>{time}</time>
        </p>
        <p className="m-wh-lt-error">
          <CircleAlert size={16} strokeWidth={1.6} aria-hidden="true" />
          {error}
        </p>
        <fieldset
          className="m-wh-lt-choose"
          aria-label={customer + '的处理方式'}
          data-js
        >
          {(['resend', 'check'] as const).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name={name}
                checked={action === id}
                onChange={() => select(id)}
              />
              <span>{rescheduling.actions[id]}</span>
            </label>
          ))}
        </fieldset>
        <output aria-live="polite" aria-atomic="true" data-js>
          {outcome && (
            <span key={action} data-count={outcome.count} data-fresh>
              <Icon aria-hidden="true" size={19} strokeWidth={1.65} />
              <span className="sr-only">
                {customer}，{receipt}。
              </span>
              <span>{outcome.reason}</span>
            </span>
          )}
        </output>
      </div>
    </div>
  );
}

export function Letters() {
  const [choices, setChoices] = useState<
    Partial<Record<Notice['customer'], Action>>
  >({});
  const desk = useRef<HTMLDivElement>(null);
  const results = notices.map((notice) => {
    const action = choices[notice.customer];
    return action ? notice[action] : null;
  });
  const untouched = results.every((result) => !result);
  // 便签上一位客户一句；两位都只收到一封时合成一句。
  const next = untouched
    ? [rescheduling.untouched]
    : results.every((result) => result?.count === 1)
      ? [rescheduling.settled]
      : results.map((result, i) => result?.next ?? notices[i].pending);

  return (
    <section
      className="m-wh-screen m-wh-wrap m-wh-letters"
      id="wh-fig3"
      aria-labelledby="wh-notices"
    >
      <header className="m-wh-lt-head">
        <div>
          <FigNo no={3} />
          <h2 className="m-wh-h2" id="wh-notices">
            <Phrases text={rescheduling.title} />
          </h2>
        </div>
        <p className="m-wh-lead">
          <Phrases text={rescheduling.lead} />
        </p>
      </header>

      <div className="m-wh-desk m-wh-lt-desk" ref={desk}>
        <Photo
          name="ex-sun-table"
          className="m-wh-light"
          sizes="(max-width: 780px) 180vw, 92vw"
        />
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

        {/* 交班便签：两封信的结果累积到这里 */}
        <div className="m-wh-paper m-wh-lt-pad">
          <h3>{rescheduling.shift}</h3>
          <ul data-js>
            {notices.map((notice, i) => {
              const result = results[i];
              const kind = !result ? 'unk' : result.count === 1 ? 'ok' : 'bad';
              return (
                <li key={notice.customer}>
                  <span>{notice.short}</span>
                  <i className="m-wh-dot" data-kind={kind} aria-hidden="true" />
                  <span key={kind + (result?.count ?? '')} data-fresh>
                    {result ? receiptOf(result.count) : rescheduling.waiting}
                  </span>
                </li>
              );
            })}
          </ul>
          <output aria-live="polite" aria-atomic="true" data-js>
            <span key={next.join('')} data-fresh>
              {next.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
          </output>
          <noscript>
            <p>{rescheduling.still}</p>
          </noscript>
        </div>

        <span className="m-wh-desk-note m-wh-lt-note">交互示意</span>
        <button
          type="button"
          className="m-wh-lt-reset"
          disabled={untouched}
          data-js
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
      <FigCap no={3} note={rescheduling.note}>
        {rescheduling.caption}
      </FigCap>
    </section>
  );
}
