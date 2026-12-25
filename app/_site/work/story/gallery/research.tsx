'use client';
import { useState, type CSSProperties } from 'react';
import {
  findings,
  quotes,
  researchBrief,
  researchInitial,
  researchMove,
  researchNote,
  researchReport,
  type FindingId,
  type FindingReport,
  type Quote,
  type ResearchAssign,
} from '../../../../../content/site/work-story/home-gallery-research';
import { AgentMark, Glyph } from '../kit';
import './research.css';

// 画廊 · 访谈溯源台。每条结论都能点回原话；把一句原话改归到另一条结论下，占比和排序按场次重算。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const two = (n: number) => String(n).padStart(2, '0');
const titleOf = (id: FindingId) => findings.find((f) => f.id === id)?.title ?? '';
const SUPPORT = { solid: '', thin: '提到的场次很少', empty: '没有原话支撑' } as const;

function Dots({ row }: { row: FindingReport }) {
  return (
    <span className="m-wsg-research-dots" aria-hidden="true">
      {Array.from({ length: researchBrief.interviews }, (_, i) => (
        <i key={i} data-on={row.interviews.includes(i + 1) || undefined} />
      ))}
    </span>
  );
}

export function Thumb() {
  const report = researchReport(researchInitial).filter((r) => r.rank < 4);
  return (
    <div className="m-wsg-research-thumb">
      <ul>
        {[...report]
          .sort((a, b) => a.rank - b.rank)
          .map((row) => {
            const vars: Vars = { '--v': row.pct / 100 };
            return (
              <li key={row.id} style={vars}>
                <span>{row.title}</span>
                <b className="num">{row.pct}%</b>
                <i />
              </li>
            );
          })}
      </ul>
      <blockquote>
        <p>{quotes[1].text}</p>
        <cite className="num">访谈 {two(quotes[1].interview)} · 第 {quotes[1].minute} 分钟</cite>
      </blockquote>
    </div>
  );
}

export function Panel() {
  const [assign, setAssign] = useState<ResearchAssign>(researchInitial);
  const [current, setCurrent] = useState<FindingId>('noshow');
  const [moving, setMoving] = useState<string | null>(null);
  const report = researchReport(assign);
  const row = report.find((r) => r.id === current) ?? report[0];
  const changed = quotes.some((q) => assign[q.id] !== q.finding);

  const move = (quote: Quote, to: FindingId) => {
    setAssign((a) => researchMove(a, quote.id, to));
    setMoving(null);
  };

  return (
    <div className="m-wsg-research">
      <div className="m-wsg-research-left">
        <p className="m-wsg-research-title">
          {researchBrief.title}
          <small className="num">
            {researchBrief.interviews} 场 · {researchBrief.hours} 小时录音
          </small>
        </p>
        <ol className="m-wsg-research-list" style={{ '--n': report.length } as Vars}>
          {report.map((r) => {
            const vars: Vars = { '--rank': r.rank, '--v': r.pct / 100 };
            return (
              <li key={r.id} style={vars}>
                <button
                  type="button"
                  aria-pressed={r.id === current}
                  data-support={r.support}
                  onClick={() => {
                    setCurrent(r.id);
                    setMoving(null);
                  }}
                >
                  <span className="m-wsg-research-rank num">{r.rank + 1}</span>
                  <span className="m-wsg-research-name">
                    {r.title}
                    {r.support !== 'solid' && <em>{SUPPORT[r.support]}</em>}
                  </span>
                  <b className="num">
                    {r.pct}
                    <small>%</small>
                  </b>
                  <span className="m-wsg-research-bar">
                    <i />
                  </span>
                  <Dots row={r} />
                  <span className="m-wsg-research-n num">
                    {r.interviews.length} 场 · {r.quotes.length} 句
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="m-wsg-research-note" aria-live="polite">
          <AgentMark size={22} />
          <div>
            <p>{researchNote(assign)}</p>
            {changed && (
              <button
                type="button"
                className="m-ws-btn"
                data-ghost=""
                onClick={() => {
                  setAssign(researchInitial);
                  setMoving(null);
                }}
              >
                回到最初的归类
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="m-wsg-research-right">
        <p className="m-wsg-research-head">
          <b>{row.title}</b>
          <span className="num">
            {row.quotes.length} 句原话，出自 {row.interviews.length} 场
          </span>
        </p>
        {row.quotes.length === 0 ? (
          <p className="m-wsg-research-empty">这条结论下面已经没有原话了。</p>
        ) : (
          <ul className="m-wsg-research-quotes" key={row.id}>
            {row.quotes.map((quote) => {
              const hint = quote.maybe && assign[quote.id] === quote.finding ? quote.maybe : null;
              const open = moving === quote.id;
              return (
                <li key={quote.id} data-hint={hint ? '' : undefined}>
                  <Glyph name="quote" size={15} />
                  <p>{quote.text}</p>
                  <cite className="num">
                    访谈 {two(quote.interview)} · 第 {quote.minute} 分钟
                  </cite>
                  <div className="m-wsg-research-move">
                    {hint && !open && (
                      <button type="button" className="m-wsg-research-hint" onClick={() => move(quote, hint)}>
                        也像在说「{titleOf(hint)}」
                        <Glyph name="arrow-right" size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="m-wsg-research-toggle"
                      aria-expanded={open}
                      onClick={() => setMoving(open ? null : quote.id)}
                    >
                      {open ? '不改了' : '改归'}
                    </button>
                    {open && (
                      <span className="m-wsg-research-targets">
                        {findings
                          .filter((f) => f.id !== row.id)
                          .map((f) => (
                            <button key={f.id} type="button" onClick={() => move(quote, f.id)}>
                              {f.title}
                            </button>
                          ))}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
