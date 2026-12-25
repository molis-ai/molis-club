'use client';
import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import {
  contractBrief,
  contractClauses,
  contractDecide,
  contractInitial,
  contractNextPending,
  contractOutline,
  contractReport,
  contractUnchanged,
  type ClauseDecision,
  type ClauseLevel,
  type ContractClause,
  type ContractDecisions,
} from '../../../../../content/site/work-story/home-gallery-contract';
import { AgentMark, Glyph, type GlyphName } from '../kit';
import './contract.css';

// 画廊 · 合同审阅台。逐条采纳或退回，风险分、待法务条数和能不能签跟着变；锁着的两条只能转给法务。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const LEVEL: Record<ClauseLevel, string> = { low: '低', mid: '中', high: '高' };
const DECIDED: Record<ClauseDecision, { label: string; icon: GlyphName }> = {
  pending: { label: '没过', icon: 'pending' },
  accepted: { label: '已采纳', icon: 'check' },
  rejected: { label: '已退回', icon: 'undo' },
  legal: { label: '在法务', icon: 'shield' },
};
const ADVICE = { accept: '采纳', reject: '退回', legal: '转给法务' } as const;
const adviceDecision = (clause: ContractClause): ClauseDecision =>
  clause.advice === 'accept' ? 'accepted' : clause.advice === 'reject' ? 'rejected' : 'legal';

function Diff({ clause }: { clause: ContractClause }) {
  return (
    <p className="m-wsg-contract-diff">
      {clause.diff.map(([kind, text], i) =>
        kind === 'same' ? (
          <span key={i}>{text}</span>
        ) : kind === 'del' ? (
          <del key={i}>{text}</del>
        ) : (
          <ins key={i}>{text}</ins>
        ),
      )}
    </p>
  );
}

export function Thumb() {
  const clause = contractClauses[0];
  const high = contractClauses[5];
  return (
    <div className="m-wsg-contract-thumb">
      <div className="m-wsg-contract-thumb-sheet">
        <p className="m-wsg-contract-thumb-no">第 {clause.no} 条 · {clause.title}</p>
        <Diff clause={clause} />
        <p className="m-wsg-contract-thumb-no">第 {high.no} 条 · {high.title}</p>
        <Diff clause={high} />
      </div>
      <div className="m-wsg-contract-thumb-score">
        <small>风险分</small>
        <b className="num">86</b>
        <i />
      </div>
      <div className="m-wsg-contract-thumb-acts" aria-hidden="true">
        <span>采纳</span>
        <span data-ghost="">退回</span>
      </div>
    </div>
  );
}

export function Panel() {
  const [decisions, setDecisions] = useState<ContractDecisions>(contractInitial);
  const [current, setCurrent] = useState(contractClauses[0].id);
  const [showRest, setShowRest] = useState(false);
  const report = contractReport(decisions);
  const clause = contractClauses.find((c) => c.id === current) ?? contractClauses[0];
  const decision = decisions[clause.id];
  const before = contractOutline[clause.no - 2];
  const after = contractOutline[clause.no];

  const decide = (next: ClauseDecision) => {
    const after = contractDecide(decisions, clause.id, next);
    setDecisions(after);
    if (next !== 'pending') {
      const following = contractNextPending(after, clause.id);
      if (following) setCurrent(following);
    }
  };
  const followAdvice = () => {
    let after = decisions;
    for (const c of contractClauses) {
      if (after[c.id] === 'pending') after = contractDecide(after, c.id, adviceDecision(c));
    }
    setDecisions(after);
  };
  const onListKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const at = contractClauses.findIndex((c) => c.id === current);
    const next = contractClauses[(at + (event.key === 'ArrowDown' ? 1 : -1) + contractClauses.length) % contractClauses.length];
    setCurrent(next.id);
    event.currentTarget
      .closest('ul')
      ?.querySelector<HTMLButtonElement>(`[data-clause="${next.id}"]`)
      ?.focus();
  };

  return (
    <div className="m-wsg-contract">
      <div className="m-wsg-contract-list">
        <p className="m-wsg-contract-title">
          {contractBrief.title}
          <small>{contractBrief.from}</small>
        </p>
        <p className="m-wsg-contract-count num">
          {contractBrief.total} 条里改了 {contractClauses.length} 条
        </p>
        <ul>
          {contractClauses.map((c) => {
            const d = decisions[c.id];
            return (
              <li key={c.id}>
                <button
                  type="button"
                  data-clause={c.id}
                  data-level={c.level}
                  data-decision={d}
                  aria-pressed={c.id === current}
                  onClick={() => setCurrent(c.id)}
                  onKeyDown={onListKey}
                >
                  <span className="num">第 {c.no} 条</span>
                  <b>{c.title}</b>
                  {c.locked && d === 'pending' ? (
                    <Glyph name="lock" size={13} />
                  ) : (
                    <span className="m-wsg-contract-state" aria-label={DECIDED[d].label}>
                      <Glyph name={DECIDED[d].icon} size={13} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="m-wsg-contract-rest"
          aria-expanded={showRest}
          onClick={() => setShowRest((v) => !v)}
        >
          <Glyph name={showRest ? 'chevron-down' : 'chevron-right'} size={13} />
          其余 {contractUnchanged.length} 条没有改动
        </button>
        {showRest && <p className="m-wsg-contract-restlist">{contractUnchanged.join(' · ')}</p>}
      </div>

      <div className="m-wsg-contract-view" key={clause.id}>
        <p className="m-wsg-contract-no">
          <span className="num">第 {clause.no} 条</span>
          <i data-level={clause.level}>
            {LEVEL[clause.level]}风险 · <span className="num">{clause.risk}</span> 分
          </i>
        </p>
        <h4>{clause.title}</h4>
        <div className="m-wsg-contract-sheet">
          {before && (
            <p className="m-wsg-contract-near" aria-hidden="true">
              <span className="num">第 {before.no} 条</span>
              {before.title}
              <i />
            </p>
          )}
          <Diff clause={clause} />
          {after && (
            <p className="m-wsg-contract-near" aria-hidden="true">
              <span className="num">第 {after.no} 条</span>
              {after.title}
              <i />
            </p>
          )}
        </div>
        <div className="m-wsg-contract-ai">
          <AgentMark size={22} />
          <p>
            {clause.note}
            <span>建议{ADVICE[clause.advice]}。</span>
          </p>
        </div>
        {clause.locked && (
          <p className="m-wsg-contract-lock">
            <Glyph name="lock" size={14} />
            {clause.locked}
          </p>
        )}
        <div className="m-wsg-contract-acts" aria-live="polite">
          {decision === 'pending' ? (
            clause.locked ? (
              <>
                <button type="button" className="m-ws-btn" onClick={() => decide('legal')}>
                  转给法务
                </button>
                <button type="button" className="m-ws-btn" data-ghost="" disabled>
                  <Glyph name="lock" size={13} />
                  采纳
                </button>
                <button type="button" className="m-ws-btn" data-ghost="" disabled>
                  <Glyph name="lock" size={13} />
                  退回
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="m-ws-btn"
                  data-ghost={clause.advice === 'accept' ? undefined : ''}
                  onClick={() => decide('accepted')}
                >
                  采纳这处改动
                </button>
                <button
                  type="button"
                  className="m-ws-btn"
                  data-ghost={clause.advice === 'reject' ? undefined : ''}
                  onClick={() => decide('rejected')}
                >
                  退回，用原文
                </button>
              </>
            )
          ) : (
            <>
              <span className="m-wsg-contract-done" data-decision={decision}>
                <Glyph name={DECIDED[decision].icon} size={14} />
                {DECIDED[decision].label}
              </span>
              <button type="button" className="m-ws-btn" data-ghost="" onClick={() => decide('pending')}>
                再想想
              </button>
            </>
          )}
        </div>
      </div>

      <div className="m-wsg-contract-side" aria-live="polite">
        <p className="m-wsg-contract-label">现在签下去的风险</p>
        <p className="m-wsg-contract-score">
          <b className="num" key={report.score}>
            {report.score}
          </b>
          <span>分</span>
        </p>
        <div className="m-wsg-contract-bar">
          {contractClauses.map((c) => {
            const vars: Vars = { '--w': c.risk };
            return (
              <i
                key={c.id}
                style={vars}
                data-decision={decisions[c.id]}
                data-current={c.id === current || undefined}
                title={`第 ${c.no} 条 ${c.title}`}
              />
            );
          })}
        </div>
        <p className="m-wsg-contract-line num">你定的签字线 {contractBrief.signLine} 分</p>
        <dl className="m-wsg-contract-counts">
          {(['accepted', 'rejected', 'legal', 'pending'] as const).map((d) => (
            <div key={d} data-decision={d}>
              <dt>{DECIDED[d].label}</dt>
              <dd className="num">{report.counts[d]}</dd>
            </div>
          ))}
        </dl>
        <div className="m-wsg-contract-status" data-status={report.status}>
          <Glyph name={report.status === 'open' || report.status === 'risky' ? 'alert' : report.status === 'ready' ? 'badge' : 'hourglass'} size={15} />
          <p>{report.line}</p>
        </div>
        {report.counts.pending > 0 ? (
          <button type="button" className="m-ws-btn m-wsg-contract-all" data-ghost="" onClick={followAdvice}>
            其余照建议过完
          </button>
        ) : (
          <button
            type="button"
            className="m-ws-btn m-wsg-contract-all"
            data-ghost=""
            onClick={() => {
              setDecisions(contractInitial);
              setCurrent(contractClauses[0].id);
            }}
          >
            从头再过一遍
          </button>
        )}
      </div>
    </div>
  );
}

