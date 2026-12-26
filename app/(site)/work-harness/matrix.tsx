'use client';

import {
  ArrowRight,
  MoveHorizontal,
  MoveVertical,
  RotateCcw,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import {
  matrix,
  type CostBasis,
  type MatrixCall,
} from '../../../content/site/work-harness-tracks';
import { FigCap, FigNo, Photo, Seg } from './parts';

// 图 6：一块 2×2 的板和一张成本小票，讲的都是「怎么读」，不是「读出了什么」。
// 四格始终只有「待公开」。选一种结论，板上摆出写下这个结论要同时满足的条件；
// 小票拨到「只算成功的」，看得见哪几项被漏掉、分母被换成了什么。全程没有任何数字。

const tones = { yes: 'ok', no: 'bad', unk: 'unk' } as const;
const cells = ['a1', 'b1', 'a2', 'b2'] as const;
// 证据不足时，两枚虚线签各落在一格里（第三枚在红线上）
const gaps: Partial<Record<(typeof cells)[number], 0 | 1>> = { a1: 0, b2: 1 };

function Mark({ call, index }: { call: MatrixCall; index: 0 | 1 | 2 }) {
  return (
    <span
      className="m-wh-mx-mark"
      data-tone={tones[call]}
      data-fresh
      style={{ animationDelay: `${index * 110}ms` }}
    >
      {matrix.marks[call][index]}
    </span>
  );
}

export function Matrix() {
  const title = useId();
  const pick = useRef<HTMLDivElement>(null);
  const [call, setCall] = useState<MatrixCall | null>(null);
  const [basis, setBasis] = useState<CostBasis>('all');
  const only = basis === 'only';
  const [lead, text] = matrix.rule[call ?? 'none'];
  const { bill } = matrix;

  return (
    <section
      className="m-wh-screen m-wh-wrap m-wh-matrix"
      id="wh-fig6"
      aria-labelledby={title}
      data-call={call ?? 'none'}
      data-basis={basis}
    >
      <header className="m-wh-mx-head">
        <div>
          <FigNo no={6} />
          <h2 className="m-wh-h2" id={title}>
            {matrix.title}
          </h2>
        </div>
        <div className="m-wh-mx-pick" ref={pick}>
          <button
            type="button"
            className="m-wh-mx-reset"
            data-js
            aria-label={matrix.reset}
            title={matrix.reset}
            disabled={!call}
            onClick={() => {
              setCall(null);
              pick.current
                ?.querySelector('input')
                ?.focus({ preventScroll: true });
            }}
          >
            <RotateCcw size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <Seg
            label={matrix.callLabel}
            name="wh-matrix-call"
            options={matrix.calls}
            value={call}
            onChange={setCall}
          />
        </div>
      </header>

      <div className="m-wh-mx-body">
        <figure className="m-wh-mx-board" aria-label={matrix.boardLabel}>
          <div className="m-wh-mx-grid">
            <span className="m-wh-mx-corner">{matrix.corner}</span>
            {matrix.cols.map((name, col) => (
              <span
                className="m-wh-mx-ch"
                data-col={col + 1}
                data-own={col === 1 || undefined}
                key={name}
              >
                {name}
              </span>
            ))}
            <span className="m-wh-mx-swap" data-axis="x">
              <MoveHorizontal size={13} strokeWidth={1.4} aria-hidden="true" />
              {matrix.swap[0]}
            </span>
            {matrix.rows.map(([same, model], row) => (
              <span className="m-wh-mx-rh" data-row={row + 1} key={model}>
                <span>{same}</span>
                <span>{model}</span>
              </span>
            ))}
            <span className="m-wh-mx-swap" data-axis="y">
              <MoveVertical size={13} strokeWidth={1.4} aria-hidden="true" />
              {matrix.swap[1]}
            </span>

            {cells.map((pos) => (
              <div
                className="m-wh-mx-cell"
                data-pos={pos}
                data-own={pos[0] === 'b' || undefined}
                key={pos}
              >
                <span className="m-wh-mx-wait">{matrix.wait}</span>
                <span className="m-wh-mx-lamp">
                  <i />
                  {matrix.lamp}
                </span>
                {call === 'unk' && gaps[pos] !== undefined ? (
                  <Mark call="unk" index={gaps[pos]} />
                ) : null}
              </div>
            ))}

            {[0, 1].map((row) => (
              <div className="m-wh-mx-q" data-row={row + 1} key={row}>
                {call === null ? (
                  <span className="m-wh-mx-ask" data-fresh>
                    {matrix.ask[row]}
                    <ArrowRight
                      size={15}
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                  </span>
                ) : call === 'unk' ? null : (
                  <Mark call={call} index={row as 0 | 1} key={call} />
                )}
              </div>
            ))}
            {call === 'no'
              ? [1, 2].map((at) => (
                  <span className="m-wh-mx-or" data-at={at} key={at} data-fresh>
                    {matrix.or}
                  </span>
                ))
              : null}

            <div className="m-wh-mx-red">
              {call === null ? (
                <span className="m-wh-mx-redline" data-fresh>
                  {matrix.red}
                </span>
              ) : (
                <Mark call={call} index={2} key={call} />
              )}
            </div>
          </div>

          {/* 窄屏上三枚判读签排在板下面；宽屏上它们就摆在板上，这一列不显示 */}
          {call ? (
            <ul className="m-wh-mx-reads" key={call}>
              {matrix.marks[call].map((mark, index) => (
                <li key={mark}>
                  {call === 'no' && index > 0 ? (
                    <em className="m-wh-mx-or">{matrix.or}</em>
                  ) : null}
                  <Mark call={call} index={index as 0 | 1 | 2} />
                </li>
              ))}
            </ul>
          ) : null}

          <p className="m-wh-mx-rule" aria-live="polite" aria-atomic="true">
            <span key={call ?? 'none'} data-fresh>
              <b>{lead}</b>
              <span>{text}</span>
            </span>
          </p>
          <ul className="m-wh-mx-static" data-nojs>
            {matrix.calls.map(([id]) => (
              <li key={id}>
                <b>{matrix.rule[id][0]}</b>
                <span>{matrix.rule[id][1]}</span>
              </li>
            ))}
          </ul>
          <span className="m-note m-wh-mx-note">{matrix.boardNote}</span>
        </figure>

        <figure className="m-wh-desk m-wh-mx-bill">
          <Photo
            name="ex-skylight"
            className="m-wh-light"
            sizes="(max-width: 1100px) 100vw, 28vw"
          />
          <Seg
            label={bill.label}
            name="wh-matrix-basis"
            options={bill.bases}
            value={basis}
            onChange={setBasis}
          />
          <div className="m-wh-paper m-wh-mx-slip">
            <p className="m-wh-mx-slip-top">
              <span>{bill.label}</span>
              <span>示意</span>
            </p>
            <h3>
              {bill.title.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h3>
            <dl>
              {bill.rows.map((row, index) => (
                <div key={row} data-cut={index > 0 || undefined}>
                  <dt>
                    <span>{row}</span>
                  </dt>
                  <dd>
                    <i className="m-wh-hatch" />
                    <span className="sr-only">{bill.blank}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="m-wh-mx-sum" aria-live="polite" aria-atomic="true">
              <span>{bill.over}</span>
              <b key={basis} data-fresh>
                {only ? <s>{bill.wrong}</s> : bill.by}
              </b>
              <small key={`fine-${basis}`} data-fresh>
                {bill.fine[only ? 1 : 0]}
              </small>
            </p>
          </div>
          <p className="m-wh-mx-warn" aria-live="polite">
            {only ? <span data-fresh>{bill.warn}</span> : null}
          </p>
          <span className="m-note">{bill.note}</span>
        </figure>
      </div>

      <FigCap no={6} note={matrix.note}>
        {matrix.caption}
      </FigCap>
    </section>
  );
}
