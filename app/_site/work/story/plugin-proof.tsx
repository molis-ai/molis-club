'use client';
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import {
  DELTA_E_LINE,
  DELTA_E_SCALE,
  proofCopy,
  proofOf,
  proofVersions,
  type CheckState,
  type ProofId,
  type ProofVersion,
} from '../../../../content/site/work-story/home-project';
import { Glyph, type GlyphName } from './kit';
import { AiLine, Crumb, HomeButton, RedoButton, Settled, Steps, SuggestedPill } from './plugin-parts';

// 插件二：包装打样。进来就是三版实拍并排，设计 Agent 已逐版对色、核过烫金和裁切。
// 人做两件事：点一版，拖分界对着设计稿看；看准了就定。

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** 盒面按 600×330 画，缩略和大图都靠外层容器宽度等比缩放 */
const ART_W = 600;
const ART_H = 330;
const SPLIT_MIN = 0.06;
const SPLIT_MAX = 0.94;

/** 一只盒面。flat 是设计稿，shot 是带光影和偏色的实拍 */
function BoxArt({ version, mode }: { version: ProofVersion; mode: 'flat' | 'shot' }) {
  const shot = mode === 'shot';
  const vars: Vars = { '--lid': shot ? version.shot : version.flat };
  return (
    <span className="m-wsp-artfit" aria-hidden="true">
      <span className="m-wsp-art" data-mode={mode} style={vars}>
        <span className="m-wsp-lid">
          <span
            className="m-wsp-foil"
            style={shot && version.shift ? { transform: `translateX(${version.shift}px)` } : undefined}
          >
            <i className="m-wsp-leaf" />
            <span className="m-wsp-foil-t">{proofCopy.lidTitle}</span>
          </span>
          <span className="m-wsp-lid-s">{proofCopy.lidSub}</span>
        </span>
        {shot && <i className="m-wsp-grain" />}
      </span>
    </span>
  );
}

function Gauge({ deltaE }: { deltaE: number }) {
  return (
    <span className="m-wsp-gauge" data-over={deltaE > DELTA_E_LINE || undefined} aria-hidden="true">
      <i style={{ width: `${Math.min(100, (deltaE / DELTA_E_SCALE) * 100)}%` }} />
      <b style={{ left: `${(DELTA_E_LINE / DELTA_E_SCALE) * 100}%` }} />
    </span>
  );
}

const CHECK_ICON: Record<CheckState, GlyphName> = { ok: 'check', warn: 'alert', bad: 'x' };

export function ProofPlugin({
  pick,
  decided,
  onPick,
  onDecide,
  onRedo,
  onHome,
}: {
  pick: ProofId;
  decided: boolean;
  onPick: (id: ProofId) => void;
  onDecide: () => void;
  onRedo: () => void;
  onHome: () => void;
}) {
  const cmp = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const dragging = useRef(false);
  const [split, setSplit] = useState(0.5);
  const [fresh, setFresh] = useState(false);
  const version = proofOf(pick);
  const copy = proofCopy;

  const move = (ratio: number) => setSplit(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, ratio)));
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = cmp.current?.getBoundingClientRect();
    if (rect?.width) move((e.clientX - rect.left) / rect.width);
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    e.preventDefault();
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    range.current?.focus({ preventScroll: true });
    fromPointer(e);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) fromPointer(e);
  };
  const onUp = () => {
    dragging.current = false;
  };

  const cmpVars: Vars = { '--split': `${(split * 100).toFixed(2)}%` };

  return (
    <div className="m-wsp-plug m-wsp-proofing">
      <Crumb name={copy.name} source={copy.source} onHome={onHome} />

      <div className="m-wsp-vers">
        {proofVersions.map((v) => (
          <button
            key={v.id}
            type="button"
            className="m-wsp-ver"
            data-on={v.id === pick || undefined}
            aria-pressed={v.id === pick}
            disabled={decided}
            onClick={() => onPick(v.id)}
          >
            <span className="m-wsp-ver-art">
              <BoxArt version={v} mode="shot" />
            </span>
            <span className="m-wsp-ver-m">
              <span className="m-wsp-ver-n">
                <b>{v.id}</b>
                {v.name}
                {v.suggested && <SuggestedPill>{copy.suggested}</SuggestedPill>}
              </span>
              <span className="m-wsp-ver-de">
                <span className="num">ΔE {v.deltaE.toFixed(1)}</span>
                <Gauge deltaE={v.deltaE} />
              </span>
              <span className="m-wsp-ver-note">{v.note}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="m-wsp-proof-main">
        <div
          ref={cmp}
          className="m-wsp-cmp"
          style={cmpVars}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <BoxArt version={version} mode="shot" />
          <span className="m-wsp-cmp-flat">
            <BoxArt version={version} mode="flat" />
          </span>
          <span className="m-wsp-cmp-l">{copy.flat}</span>
          <span className="m-wsp-cmp-r">{copy.shot}</span>
          {/* 圈注在最上面一层：圈还没完全露在实拍一侧时整枚淡出，不会被分界切成半截 */}
          {version.marks.map((m) => (
            <span
              key={m.text}
              className="m-wsp-mark"
              data-off={(m.x - m.r) / ART_W < split + 0.01 || undefined}
              data-far={m.x > 400 || undefined}
              style={{
                left: `${((m.x - m.r) / ART_W) * 100}%`,
                top: `${((m.y - m.r) / ART_H) * 100}%`,
                width: `${((m.r * 2) / ART_W) * 100}%`,
              }}
            >
              <span className="m-wsp-mark-t num">{m.text}</span>
            </span>
          ))}
          {/* 分界是一只看不见的原生滑杆，方向键每次挪 4% */}
          <input
            ref={range}
            className="m-wsp-range"
            type="range"
            min={Math.round(SPLIT_MIN * 100)}
            max={Math.round(SPLIT_MAX * 100)}
            step={4}
            value={Math.round(split * 100)}
            aria-label={copy.divider}
            onChange={(e) => move(Number(e.target.value) / 100)}
          />
          <span className="m-wsp-div" aria-hidden="true">
            <i />
          </span>
        </div>

        <div className="m-wsp-proof-side">
          <p className="m-wsp-proof-h">
            {version.id} 版<span>{version.name}</span>
            {version.suggested && <SuggestedPill>{copy.suggested}</SuggestedPill>}
          </p>
          <div className="m-wsp-proof-de">
            <span className="m-wsp-m-l">{copy.deltaLabel}</span>
            <span className="m-wsp-m-v">
              <span className="num">ΔE {version.deltaE.toFixed(1)}</span>
            </span>
            <Gauge deltaE={version.deltaE} />
            <span className="m-wsp-m-sub num">{copy.deltaLine}</span>
          </div>
          <ul className="m-wsp-checks">
            {version.checks.map((check) => (
              <li key={check.label} data-state={check.state}>
                <Glyph name={CHECK_ICON[check.state]} size={13} />
                <span>{check.label}</span>
                <span className="num">{check.text}</span>
              </li>
            ))}
          </ul>
          <AiLine>{version.say}</AiLine>
          <span className="m-wsp-gap" />
          {decided ? (
            <>
              <Settled>{copy.settled(version)}</Settled>
              <Steps items={copy.after(version.id)} play={fresh} />
              <div className="m-wsp-proof-b">
                <RedoButton
                  onRedo={() => {
                    setFresh(false);
                    onRedo();
                  }}
                />
                <HomeButton onHome={onHome} />
              </div>
            </>
          ) : (
            <div className="m-wsp-proof-b">
              <button
                type="button"
                className="m-ws-btn"
                onClick={() => {
                  setFresh(true);
                  onDecide();
                }}
              >
                {copy.decide(version.id)}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
