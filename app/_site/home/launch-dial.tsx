'use client';

import { Check, Lock, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import { useState } from 'react';
import { builderCase } from '../../../content/site/home-work';

export interface LaunchDialProps {
  /** 是否叠加场景 3a 的 3 位 UI Agent 并行蓝图合表过程（由父级 --b 滚动进度驱动） */
  showBuildLayers?: boolean;
  /** 展开模式或桌面演示区可交互操控 */
  interactive?: boolean;
}

const DAY_LABELS = builderCase.days;
const DAY_MIN = 0; // 4/10
const DAY_MAX = 8; // 4/18

function dayToPct(dayPos: number): number {
  return ((dayPos - DAY_MIN) / (DAY_MAX - DAY_MIN)) * 100;
}

function formatMailDate(dayPos: number): string {
  const whole = Math.floor(dayPos);
  const half = dayPos - whole >= 0.4;
  const dateNum = 10 + whole;
  return `4/${dateNum} ${half ? '16:00' : '10:00'}`;
}

/**
 * Nova 3.0 发布彩排台（Launch Dial & Live Ripple）
 * 去看板化重构：可亲手拖动的实体时间轴推演盘 + 撞期红弧实时感应 + 8 处口径灯 + 右侧阻尼实体发布推子。
 * 在场景 3a 中叠加 3 位 UI Agent 并行搭建并沿轴「合表」成型的过程动画。
 */
export function LaunchDial({
  showBuildLayers = false,
  interactive = true,
}: LaunchDialProps) {
  // 预购邮件默认落在 4/16（dayPos = 6），比客服知识库（4/17, dayPos = 7）早 1 天，触发撞期红弧
  const [mailDay, setMailDay] = useState(6);
  const [launched, setLaunched] = useState(false);
  const [nudgeLock, setNudgeLock] = useState(false);

  const careDay = 7; // 4/17 09:30
  const hasConflict = mailDay < careDay;
  const readiness = launched ? 100 : hasConflict ? 87 : 100;
  const syncedCount = hasConflict ? 7 : 8;

  const mailPct = dayToPct(mailDay);
  const carePct = dayToPct(careDay);

  // SVG 弧线坐标（viewBox 0 0 502 340 与 .m-ld-rails 轨道区真实像素 1:1 匹配：圆点绝不拉伸且精准对齐两枚滑块）
  const mailX = (mailPct / 100) * 502 - 22;
  const careX = (carePct / 100) * 502 - 22;
  const careY = 214;
  const mailY = 304;
  const ctrlX = hasConflict ? Math.min(486, Math.max(careX, mailX) + 52) : (careX + mailX) * 0.5 + 38;
  const ctrlY = (careY + mailY) * 0.5;

  const handleFaderPress = () => {
    if (!interactive) return;
    if (hasConflict) {
      setNudgeLock(true);
      window.setTimeout(() => setNudgeLock(false), 520);
      return;
    }
    setLaunched((v) => !v);
  };

  return (
    <div
      className="m-ld"
      data-conflict={hasConflict || undefined}
      data-launched={launched || undefined}
      data-build={showBuildLayers || undefined}
    >
      {/* ================= 3 位 UI Agent 并行开工蓝图层（仅场景 3a 滚动期展现，合表后淡入成品） ================= */}
      {showBuildLayers ? (
        <div className="m-ld-blueprints" aria-hidden="true">
          <div className="m-ld-bp is-l1">
            <div className="m-ld-bp-tag is-blue">
              <i />
              <b>{builderCase.uiAgents[0].code}</b>
              <span>{builderCase.uiAgents[0].role}</span>
            </div>
            <div className="m-ld-bp-wire">
              <div className="m-ld-bp-ruler">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="m-ld-bp-tracks">
                <span style={{ width: '54%' }} />
                <span style={{ width: '74%' }} />
                <span style={{ width: '86%' }} />
                <span className="is-hot" style={{ width: '72%' }} />
              </div>
            </div>
            <span className="m-ld-bp-cursor is-blue">Agent 01 · 铺轨</span>
          </div>

          <div className="m-ld-bp is-l2">
            <div className="m-ld-bp-tag is-warm">
              <i />
              <b>{builderCase.uiAgents[1].code}</b>
              <span>{builderCase.uiAgents[1].role}</span>
            </div>
            <div className="m-ld-bp-nodes">
              {builderCase.syncCells.map((c) => (
                <em key={c.name} data-s={c.state}>
                  {c.name}
                </em>
              ))}
            </div>
            <svg viewBox="0 0 220 48" className="m-ld-bp-arc">
              <path d="M22 36 Q 110 4 198 32" />
              <circle cx="22" cy="36" r="4" />
              <circle cx="198" cy="32" r="4" />
            </svg>
            <span className="m-ld-bp-cursor is-warm">Agent 02 · 绑数据</span>
          </div>

          <div className="m-ld-bp is-l3">
            <div className="m-ld-bp-tag is-sage">
              <i />
              <b>{builderCase.uiAgents[2].code}</b>
              <span>{builderCase.uiAgents[2].role}</span>
            </div>
            <div className="m-ld-bp-fader">
              <div className="m-ld-bp-slot">
                <span className="m-ld-bp-knob" />
              </div>
              <div className="m-ld-bp-ticks">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            <span className="m-ld-bp-cursor is-sage">Agent 03 · 装闸门</span>
          </div>
        </div>
      ) : null}

      {/* ================= 合表成品：暖陶与阳极石墨实体发布彩排装置 ================= */}
      <div className="m-ld-body">
        {/* 左主盘：物理时间轴推演盘 + 实时冲突弧 + 8 处口径同步灯 */}
        <div className="m-ld-deck">
          <header className="m-ld-head">
            <div className="m-ld-title">
              <span className="m-ld-led" data-state={launched ? 'ok' : hasConflict ? 'warn' : 'ready'} />
              <b>{builderCase.title}</b>
              <em className="m-hw-num">{builderCase.subtitle}</em>
            </div>
            <div className="m-ld-status-pill" data-state={launched ? 'ok' : hasConflict ? 'warn' : 'ready'}>
              {launched
                ? '4/18 14:00 发布已锁仓'
                : hasConflict
                  ? '撞期 · 预购邮件早于客服 1 天'
                  : '时序对齐 · 可推下发布闸'}
            </div>
          </header>

          {/* 物理时间轴推演床 */}
          <div className="m-ld-bed">
            <div className="m-ld-ruler">
              <span className="m-ld-ruler-lbl">渠道时序推演</span>
              <div className="m-ld-days m-hw-num">
                {DAY_LABELS.map((d) => (
                  <span key={d} data-launch={d === '4/18' || undefined}>
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div className="m-ld-rails">
              {/* 背景刻度线 + 4/18 发布参考线 */}
              <div className="m-ld-gridlines" aria-hidden="true">
                {DAY_LABELS.map((d) => (
                  <i key={d} data-launch={d === '4/18' || undefined} />
                ))}
              </div>

              {/* 实时冲突 / 和谐感应弧线（连接第 3 轨「客服知识库」与第 4 轨「预购邮件」） */}
              <svg
                className="m-ld-arc-svg"
                viewBox="0 0 502 340"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  className="m-ld-arc-path"
                  data-conflict={hasConflict || undefined}
                  d={`M ${careX.toFixed(1)} ${careY} Q ${ctrlX.toFixed(1)} ${ctrlY} ${mailX.toFixed(1)} ${mailY}`}
                />
                <circle
                  className="m-ld-arc-dot"
                  data-conflict={hasConflict || undefined}
                  cx={careX}
                  cy={careY}
                  r="4.5"
                />
                <circle
                  className="m-ld-arc-dot"
                  data-conflict={hasConflict || undefined}
                  cx={mailX}
                  cy={mailY}
                  r="5"
                />
              </svg>

              {builderCase.tracks.map((track) => {
                const pos = track.movable ? mailDay : track.dayPos;
                const pct = dayToPct(pos);
                const dateTxt = track.movable ? formatMailDate(mailDay) : track.dateLabel;
                return (
                  <div
                    key={track.id}
                    className="m-ld-row"
                    data-movable={track.movable || undefined}
                    data-conflict={(track.movable && hasConflict) || undefined}
                  >
                    <div className="m-ld-row-meta">
                      <b>{track.name}</b>
                      <span>{track.owner}</span>
                    </div>
                    <div className="m-ld-groove">
                      <span
                        className="m-ld-fill"
                        data-tone={track.movable ? (hasConflict ? 'red' : 'sage') : track.tone}
                        style={{ width: `${pct}%` }}
                      />
                      <span
                        className="m-ld-puck"
                        data-tone={track.movable ? (hasConflict ? 'red' : 'sage') : track.tone}
                        style={{ left: `${pct}%` }}
                      >
                        <i className="m-ld-puck-grip" />
                        <em className="m-hw-num">{dateTxt}</em>
                      </span>
                      {track.movable && interactive ? (
                        <input
                          type="range"
                          className="m-ld-range"
                          min={4}
                          max={8}
                          step={0.5}
                          value={mailDay}
                          aria-label="拖动调整预购邮件发送日期"
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setMailDay(next);
                            if (next < careDay) setLaunched(false);
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 底部单行实时诊断 + 快捷拨动键 */}
            <div className="m-ld-diag">
              <span className="m-ld-diag-msg" data-conflict={hasConflict || undefined}>
                {hasConflict
                  ? '1,240 位预购用户若在 4/16 收到信，客服知识库 4/17 才上线，咨询会扑空。'
                  : '客服知识库先于 4/17 09:30 上线，预购确认信顺延至其后发出，零撞期。'}
              </span>
              {interactive ? (
                <button
                  type="button"
                  className="m-ld-snap-btn"
                  onClick={() => {
                    if (hasConflict) {
                      setMailDay(7.5);
                    } else {
                      setMailDay(6);
                      setLaunched(false);
                    }
                  }}
                >
                  {hasConflict ? (
                    <>
                      <Sparkles size={11} /> 拨到 4/17 16:00 试排
                    </>
                  ) : (
                    <>
                      <RotateCcw size={11} /> 退回 4/16 对比
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>

          {/* 8 处下游口径感应灯（承接场景 2 影响面，零重复列表） */}
          <div className="m-ld-beacons">
            <div className="m-ld-beacons-hd">
              <span>8 处口径实时同步</span>
              <b className="m-hw-num">{syncedCount} / 8</b>
            </div>
            <div className="m-ld-beacon-strip">
              {builderCase.syncCells.map((cell) => {
                const state = cell.state === 'you' ? (hasConflict ? 'you' : 'ok') : 'ok';
                return (
                  <span key={cell.name} className="m-ld-beacon" data-s={state}>
                    <i />
                    {cell.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* 右侧阳极金属发布控制台：实体阻尼推子（Launch Guard Fader） */}
        <aside className="m-ld-console" data-shake={nudgeLock || undefined}>
          <div className="m-ld-con-top">
            <span className="m-ld-con-k">LAUNCH GUARD</span>
            <strong className="m-hw-num">{readiness}%</strong>
            <small>{launched ? '全渠道已锁仓' : hasConflict ? '尚有 1 处撞期' : '全绿待放行'}</small>
          </div>

          <button
            type="button"
            className="m-ld-fader-well"
            aria-pressed={launched}
            aria-label={
              launched
                ? '已锁仓，点击复位发布推子'
                : hasConflict
                  ? '闸门锁定，请先将预购邮件拖过 4/17'
                  : '推下实体发布闸确认发布'
            }
            onClick={handleFaderPress}
          >
            <span className="m-ld-fader-ticks" aria-hidden="true">
              <span>LOCK</span>
              <span>ARMED</span>
              <span>SHIP</span>
            </span>
            <span className="m-ld-fader-track">
              <span className="m-ld-fader-fill" />
              <span className="m-ld-fader-thumb">
                <i />
                <i />
                <i />
              </span>
            </span>
          </button>

          <div className="m-ld-con-foot">
            <span className="m-ld-lock-row">
              {launched ? (
                <>
                  <Check size={12} /> 4/18 14:00 已锁仓
                </>
              ) : hasConflict ? (
                <>
                  <Lock size={12} /> 解决撞期后解锁
                </>
              ) : (
                <>
                  <Unlock size={12} /> 点推子亲手放行
                </>
              )}
            </span>
            <span className="m-ld-con-sub m-hw-num">1,240 位预购 · 8 端同步</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
