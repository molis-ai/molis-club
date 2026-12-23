'use client';

import {
  BookmarkCheck,
  ChartNoAxesCombined,
  Check,
  MessageSquareText,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { WorkWindow } from '../../_site/work-window';
import {
  enterpriseReport,
  reportSnapshot,
  type ReportScene,
} from '../../../content/site/enterprise-report';

const { scenes, project } = enterpriseReport;
const format = new Intl.NumberFormat('zh-CN');
const max =
  Math.ceil(
    Math.max(
      ...enterpriseReport.stores.flatMap((row) => [
        row.before,
        row.first ?? row.late,
        row.second ?? row.late,
      ]),
    ) / 100,
  ) * 100;

export function WeeklyReport() {
  const [step, setStep] = useState<ReportScene>('alert');
  const scene = scenes[step];
  const { stores, nextWeek, count, previous, current, change, matched } =
    reportSnapshot(step);
  const deciding = step === 'handoff';
  const final = scene.next === 'alert';
  const next = () => setStep(scene.next);
  const showRule = step === 'saved' || deciding;
  const Icon = showRule
    ? BookmarkCheck
    : step === 'alert'
      ? MessageSquareText
      : Check;

  return (
    <WorkWindow
      title={project}
      tab="门店周报"
      prompt={scene.prompt}
      onAction={next}
      attention={step === 'alert' || deciding}
    >
      <div className="m-pilot">
        <div className="m-pilot-data">
          <p className="m-pilot-source">
            <ChartNoAxesCombined size={15} aria-hidden="true" />
            {nextWeek ? '第二周' : '第一周'} ·{' '}
            {matched ? '同店销量' : '已报销量'} · {count}
            {!matched && ` / ${stores.length}`} 家门店
          </p>
          <h2>
            {format.format(current)} <span>杯</span>
            <small key={step}>
              {change === null
                ? '待确认'
                : (change > 0 ? '+' : '−') + Math.abs(change).toFixed(1) + '%'}
            </small>
          </h2>
          <div className="m-pilot-key">
            <span>上周 {format.format(previous)}</span>
            <span>本周 {format.format(current)}</span>
          </div>
          <div className="m-pilot-chart">
            {stores.map(({ name, before, after }) => (
              <div
                key={name}
                data-excluded={(after === null && matched) || undefined}
              >
                <div className="m-pilot-pair" aria-hidden="true">
                  <span style={{ height: (before / max) * 100 + '%' }}>
                    {before}
                  </span>
                  {after !== null ? (
                    <span style={{ height: (after / max) * 100 + '%' }}>
                      {after}
                    </span>
                  ) : (
                    <span className="m-pilot-missing">
                      {matched ? '排除' : '未报'}
                    </span>
                  )}
                </div>
                <span>
                  {name}
                  <span className="sr-only">
                    上周 {before} 杯，
                    {after !== null
                      ? `本周 ${after} 杯`
                      : matched
                        ? '本周未报，暂不计入'
                        : '本周未报'}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="m-pilot-review">
          <div aria-live="polite" aria-atomic="true">
            <div key={step}>
              <p className="m-pilot-source">
                <Icon size={15} aria-hidden="true" />
                {scene.author}
                {showRule && ` · ${enterpriseReport.rule}`}
              </p>
              <h3>{scene.title}</h3>
              <p>{scene.note}</p>
            </div>
          </div>
          <div className="m-pilot-actions">
            <button type="button" onClick={next}>
              {final && <RotateCcw size={14} aria-hidden="true" />}
              {scene.action}
            </button>
            {(deciding || final) && (
              <button
                type="button"
                className="m-pilot-alt"
                onClick={() => setStep(deciding ? 'complete' : 'handoff')}
              >
                {deciding ? '等补报再比' : '换个决定'}
              </button>
            )}
          </div>
        </div>
        <noscript>
          两周都报齐的三家店从 1,200 杯增至 1,240
          杯。下周小林接手，模板沿用这条规则，先提示花园店缺报，等他确认范围再计算涨跌。
        </noscript>
      </div>
    </WorkWindow>
  );
}
