'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import {
  breads,
  monthReport,
  reportNotes,
  shopName,
  yuan,
  type ReportSource,
} from '../../../../content/site/work-cases/shop';
import { AgentMark, Glyph, PartTabs } from '../story/kit';
import { Bread, WheatMark } from './shop-bread';

// 成品：十一月经营报告。一张可以打印出来贴在后厨的纸：左边是这个月的一句话和四个数，
// 中间是每天的营业额和助理的三句话（各带出处），右边是卖得最好的面包。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** 柱状图的顶：¥6,000，三等分的格线各是 ¥2,000 */
const TOP = 6000;
const pct = (value: number) => (value * 100).toFixed(1) + '%';
const count = (value: number) => value.toLocaleString('en-US');

export function Report({ onSource }: { onSource: (source: ReportSource) => void }) {
  const report = useMemo(() => monthReport(), []);
  const notes = useMemo(() => reportNotes(), []);
  const [date, setDate] = useState(report.best.date);
  const [by, setBy] = useState<'revenue' | 'units'>('revenue');
  const [part, setPart] = useState(0);
  const day = report.days[date - 1];
  const quiet = report.days.find((item) => item.weekday === 3 && !item.closed)!;
  const firstRest = report.days.find((item) => item.closed)!;
  const top = Math.max(...report.mix.map((row) => row[by]));
  const rank = [...report.mix].sort((a, b) => b[by] - a[by]);

  return (
    <div className="wcs wcs-report" data-part={part}>
      <PartTabs names={['这个月', '每一天', '卖得最好']} at={part} onPick={setPart} />
      <article className="wcs-sheet" aria-label="十一月经营报告">
        <div className="wcs-mast" data-p="0">
          <small>
            <WheatMark size={17} />
            {shopName} · 经营报告
          </small>
          <h4>
            十一月
            <span>
              11 月 1 日 – 30 日 · 营业 {report.open} 天 · 店休 {report.closed} 天
            </span>
          </h4>
          <p className="wcs-lead">
            这个月卖出 <b className="num">{count(report.sold)}</b> 个面包，营业额 <b className="num">{yuan(report.revenue)}</b>，比十月多{' '}
            <b className="num">{pct(report.growth)}</b>。最旺的一天是 {report.best.date} 日{report.best.week}。
          </p>
          <dl className="wcs-facts">
            <div>
              <dt>原料毛利</dt>
              <dd className="num">{pct(report.margin)}</dd>
              <p>只扣面粉、黄油这些原料，按供货商报价单折算</p>
            </div>
            <div>
              <dt>没卖完的</dt>
              <dd className="num">{pct(report.waste)}</dd>
              <p>
                店休前的两个周三是 {pct(report.wasteMidweek)}，其余日子 {pct(report.wasteOther)}
              </p>
            </div>
            <div>
              <dt>老客的预订</dt>
              <dd className="num">{pct(report.returning)}</dd>
              <p>
                {report.orders} 单预订和团购，合计 {yuan(report.preorder)}
              </p>
            </div>
            <div>
              <dt>预订按时做好</dt>
              <dd className="num">{pct(report.onTime)}</dd>
              <p>晚了的每一单，预订看板上都留着记录</p>
            </div>
          </dl>
        </div>

        <div className="wcs-mid" data-p="1">
          <h5>
            每天的营业额
            <small>深色是周末，点一天看那天的账</small>
          </h5>
          <div className="wcs-chart">
            {report.days.map((item) => (
              <button
                type="button"
                className="wcs-bar"
                key={item.date}
                style={{ '--h': Math.min(1, item.revenue / TOP) } as Vars}
                data-weekend={item.weekday === 0 || item.weekday === 6 ? '' : undefined}
                data-closed={item.closed ? '' : undefined}
                aria-pressed={item.date === date}
                aria-label={item.label + item.week + (item.closed ? '，店休' : '，营业额 ' + yuan(item.revenue))}
                onClick={() => setDate(item.date)}
              >
                <i />
                <u className="num">{item.date}</u>
              </button>
            ))}
            {[1, 2, 3].map((n) => (
              <span className="wcs-axis num" key={n} style={{ top: 'calc((100% - 20px) * ' + (3 - n) + ' / 3)' }}>
                {yuan((TOP / 3) * n)}
              </span>
            ))}
            <span className="wcs-mark" style={{ '--x': quiet.date - 1, '--y': quiet.revenue / TOP } as Vars}>
              <b>周三最淡，没卖完的最多</b>
              <i />
            </span>
            <span className="wcs-mark" style={{ '--x': firstRest.date - 1, '--y': 0.46 } as Vars}>
              <b>{firstRest.date} 日起周三店休</b>
              <i />
            </span>
          </div>
          <p className="wcs-day num" aria-live="polite">
            <b>
              {day.label} {day.week}
            </b>
            {day.closed ? (
              <span>店休，不接预订</span>
            ) : (
              <>
                <span>营业额 {yuan(day.revenue)}</span>
                <span>卖出 {day.sold} 个</span>
                <span>没卖完 {day.waste} 个</span>
                <span>预订 {day.orders} 单</span>
              </>
            )}
          </p>
          <ul className="wcs-notes">
            {notes.map((note) => (
              <li key={note.from}>
                <AgentMark size={22} />
                <p>{note.text}</p>
                <button type="button" className="wcs-from" onClick={() => onSource(note.source)}>
                  <Glyph name="link" size={12} />
                  {note.from}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="wcs-shelf" data-p="2">
          <h5>
            卖得最好的
            <span className="wcs-seg">
              <button type="button" aria-pressed={by === 'revenue'} onClick={() => setBy('revenue')}>
                营业额
              </button>
              <button type="button" aria-pressed={by === 'units'} onClick={() => setBy('units')}>
                个数
              </button>
            </span>
          </h5>
          <ol className="wcs-rank">
            {rank.map((row) => (
              <li key={row.id}>
                <Bread id={row.id} size={74} />
                <div>
                  <b>
                    {breads[row.id].name}
                    <small className="num">{by === 'revenue' ? yuan(row.revenue) : count(row.units) + ' 个'}</small>
                  </b>
                  <span>
                    <i style={{ '--v': row[by] / top } as Vars} />
                  </span>
                  <em className="num">
                    {by === 'revenue' ? '占营业额 ' + pct(row.share) : '每个 ' + yuan(breads[row.id].price)}
                  </em>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <p className="wcs-sign">
          <AgentMark size={16} />
          个人助理整理，数字来自订单、库存、对账和收款流水
        </p>
      </article>
    </div>
  );
}
