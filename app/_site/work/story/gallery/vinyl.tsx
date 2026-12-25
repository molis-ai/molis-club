'use client';
import { useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  bands,
  energy,
  feel,
  layer,
  mmss,
  sameLevels,
  vinylDefault,
  vinylDemo,
  vinylTakes,
  vinylTracks,
  waveform,
  type Levels,
  type Take,
  type TrackId,
} from '../../../../../content/site/work-story/home-gallery-vinyl';
import { Glyph } from '../kit';
import { useReducedMotion, useVisible } from '../motion';
import './vinyl.css';

// 画廊 · 三轨唱片。唱片是 420×420 的 SVG：三圈纹带的宽度就是三条音轨的占比。没有声音，只是示意。

const TINT: Record<TrackId, string> = {
  voice: 'var(--rose)',
  guitar: 'var(--gold)',
  rain: 'var(--blue)',
};
const C = 210;

/** 一圈纹带里的细纹：人声是连续的细线，吉他是一段一段的拨弦，雨声是点 */
function Grooves({ id, outer, inner }: { id: TrackId; outer: number; inner: number }) {
  const width = outer - inner;
  if (width < 1.5) return null;
  const count = Math.max(1, Math.floor(width / 3.6));
  const gap = width / (count + 1);
  const rings = Array.from({ length: count }, (_, i) => inner + gap * (i + 1));
  return (
    <g stroke={TINT[id]} fill="none">
      <circle cx={C} cy={C} r={(outer + inner) / 2} strokeWidth={width} opacity="0.16" />
      {rings.map((r, i) =>
        id === 'voice' ? (
          <circle key={i} cx={C} cy={C} r={r} strokeWidth="0.9" opacity="0.62" />
        ) : id === 'guitar' ? (
          <circle
            key={i}
            cx={C}
            cy={C}
            r={r}
            strokeWidth="1.3"
            strokeDasharray={`${9 + (i % 3) * 4} ${5 + (i % 2) * 3}`}
            strokeDashoffset={i * 7}
            opacity="0.78"
          />
        ) : (
          <circle
            key={i}
            cx={C}
            cy={C}
            r={r}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeDasharray={`0.1 ${4.6 + (i % 3) * 1.7}`}
            strokeDashoffset={i * 3}
            opacity="0.8"
          />
        ),
      )}
    </g>
  );
}

function Disc({ levels, mark, plain = false }: { levels: Levels; mark?: string; plain?: boolean }) {
  const rings = bands(levels);
  const arcId = `${useId().replace(/:/g, '')}a`;
  return (
    <>
      <circle cx={C} cy={C} r="204" fill="#e9dcc4" />
      <circle cx={C} cy={C} r="203" fill="none" stroke="#cbb994" strokeWidth="2" />
      <circle cx={C} cy={C} r="199" fill="#f3e9d5" />
      {rings.map((band) =>
        plain ? (
          <circle
            key={band.id}
            cx={C}
            cy={C}
            r={(band.outer + band.inner) / 2}
            fill="none"
            stroke={TINT[band.id]}
            strokeWidth={Math.max(0, band.outer - band.inner)}
            opacity="0.55"
          />
        ) : (
          <Grooves key={band.id} id={band.id} outer={band.outer} inner={band.inner} />
        ),
      )}
      <circle cx={C} cy={C} r="57" fill="#fbf7ee" />
      <circle cx={C} cy={C} r="57" fill="none" stroke="#d9c9a8" strokeWidth="1.2" />
      {!plain && (
        <>
          <path id={arcId} d={`M${C - 40} ${C}a40 40 0 0 1 80 0`} fill="none" />
          <text fontSize="9.5" letterSpacing="3" fill="#8a7b62">
            <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
              {vinylDemo.title}
            </textPath>
          </text>
          <text x={C} y={C + 34} fontSize="15" fontWeight="300" textAnchor="middle" fill="#6d6253">
            {mark}
          </text>
        </>
      )}
      <circle cx={C} cy={C} r="6.5" fill="#d9c9a8" />
      <circle cx={C} cy={C} r="3" fill="#8a7b62" />
    </>
  );
}

function polar(r: number, deg: number, c = 48): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [c + r * Math.sin(a), c - r * Math.cos(a)];
}
function arc(r: number, from: number, to: number): string {
  const [x1, y1] = polar(r, from);
  const [x2, y2] = polar(r, to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function Knob({
  id,
  name,
  hint,
  value,
  onChange,
}: {
  id: TrackId;
  name: string;
  hint: string;
  value: number;
  onChange: (id: TrackId, value: number) => void;
}) {
  const dragging = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const angle = -135 + (value / 100) * 270;
  const [px, py] = polar(22, angle);
  const [qx, qy] = polar(12, angle);

  const read = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.querySelector('svg')?.getBoundingClientRect();
    if (!box) return;
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    if (Math.hypot(dx, dy) < box.width * 0.08) return;
    const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    const next = Math.round(((Math.min(135, Math.max(-135, deg)) + 135) / 270) * 100);
    // 指针从底部缺口扫过去时不让数值从一头跳到另一头
    if (dragging.current && Math.abs(next - value) > 55) return;
    onChange(id, next);
  };
  return (
    <div
      className="m-wsg-vinyl-knob"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.current?.focus({ preventScroll: true });
        read(e);
        dragging.current = true;
      }}
      onPointerMove={(e) => {
        if (dragging.current) read(e);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
    >
      <svg viewBox="0 0 96 96" aria-hidden="true">
        <path d={arc(41, -135, 135)} className="m-wsg-vinyl-rail" />
        {value > 0 && <path d={arc(41, -135, angle)} stroke={TINT[id]} className="m-wsg-vinyl-fill" />}
        <circle cx="48" cy="48" r="30" className="m-wsg-vinyl-cap" />
        <path d={`M${qx.toFixed(2)} ${qy.toFixed(2)}L${px.toFixed(2)} ${py.toFixed(2)}`} stroke={TINT[id]} className="m-wsg-vinyl-hand" />
      </svg>
      <input
        ref={input}
        type="range"
        min={0}
        max={100}
        step={2}
        value={value}
        aria-label={name}
        onChange={(e) => onChange(id, Number(e.target.value))}
      />
      <p>
        <b>{name}</b>
        <span className="num">{value}</span>
      </p>
      <small>{hint}</small>
    </div>
  );
}

const W = 600;
const line = (values: number[], mid: number, amp: number) =>
  values
    .map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * W).toFixed(1)} ${(mid - v * amp).toFixed(1)}`)
    .join('');

export function Thumb() {
  const wave = line(waveform(vinylDefault, 70), 0, 15);
  return (
    <svg className="m-wsg-vinyl-thumb" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill="#f5efe4" />
      <ellipse cx="150" cy="264" rx="112" ry="10" fill="rgb(60 40 20 / 0.1)" />
      <g transform="translate(34 34) scale(0.552)">
        <Disc levels={vinylDefault} mark="A" />
      </g>
      {vinylTracks.map((t, i) => {
        const a = -135 + (vinylDefault[t.id] / 100) * 270;
        const [x, y] = polar(11, a, 0);
        return (
          <g key={t.id} transform={`translate(326 ${72 + i * 70})`}>
            <circle r="24" fill="none" stroke="#e6ddcc" strokeWidth="4" />
            <circle r="17" fill="#fff" stroke="rgb(34 30 24 / 0.1)" />
            <path d={`M0 0L${x.toFixed(1)} ${y.toFixed(1)}`} stroke={TINT[t.id]} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      })}
      <g transform="translate(262 276) scale(0.2 1)">
        <path d={wave} fill="none" stroke="#44413c" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}

export function Panel() {
  const root = useRef<HTMLDivElement>(null);
  const [levels, setLevels] = useState<Levels>(vinylDefault);
  const [takes, setTakes] = useState<readonly Take[]>(vinylTakes);
  const reduced = useReducedMotion();
  const visible = useVisible(root);

  const active = takes.find((t) => sameLevels(levels, t.levels));
  const sum = useMemo(() => waveform(levels), [levels]);
  const parts = useMemo(
    () => vinylTracks.map((t) => ({ id: t.id, path: line(layer(t.id, levels[t.id]), 85, 60) })),
    [levels],
  );
  const flow = useMemo(() => energy(levels), [levels]);
  const flowLine = line(flow, 62, 54);
  const turn = (id: TrackId, value: number) => setLevels((now) => ({ ...now, [id]: value }));
  const save = (id: string) =>
    setTakes((now) => now.map((t) => (t.id === id ? { ...t, note: '刚存的', levels: { ...levels } } : t)));

  return (
    <div className="m-wsg-vinyl" ref={root}>
      <div className="m-wsg-vinyl-deck">
        <svg viewBox="0 0 420 420" className="m-wsg-vinyl-record">
          <title>{`唱片：${vinylDemo.title}`}</title>
          <g className="m-wsg-vinyl-spin" data-on={(visible && !reduced) || undefined}>
            <Disc levels={levels} mark={active ? active.id : '·'} />
          </g>
          <path d="M108 78A168 168 0 0 1 210 42" className="m-wsg-vinyl-sheen" />
          <path d="M312 342A168 168 0 0 1 210 378" className="m-wsg-vinyl-sheen" />
        </svg>
        <svg viewBox="0 0 120 260" className="m-wsg-vinyl-arm" aria-hidden="true">
          <circle cx="86" cy="34" r="17" fill="#efe6d5" stroke="#d3c3a2" />
          <circle cx="86" cy="34" r="6" fill="#b9a57f" />
          <path d="M86 34L44 206" stroke="#c9b68f" strokeWidth="5" strokeLinecap="round" />
          <path d="M48 198L28 238" stroke="#b9a57f" strokeWidth="11" strokeLinecap="round" />
          <path d="M88 20L96 -4" stroke="#c9b68f" strokeWidth="9" strokeLinecap="round" />
        </svg>
        <p className="m-wsg-vinyl-silent">{vinylDemo.silent}</p>
      </div>

      <div className="m-wsg-vinyl-desk">
        <p className="m-wsg-vinyl-feel" aria-live="polite">
          {feel(levels)}
        </p>

        <svg viewBox={`0 0 ${W} 170`} className="m-wsg-vinyl-wave" preserveAspectRatio="none">
          <title>三条音轨叠合的波形</title>
          <path d={`M0 85H${W}`} className="m-wsg-vinyl-axis" />
          {parts.map((p) => (
            <path key={p.id} d={p.path} stroke={TINT[p.id]} className="m-wsg-vinyl-part" />
          ))}
          <path d={line(sum, 85, 72)} className="m-wsg-vinyl-sum" />
        </svg>

        <div className="m-wsg-vinyl-knobs">
          {vinylTracks.map((t) => (
            <Knob key={t.id} id={t.id} name={t.name} hint={t.hint} value={levels[t.id]} onChange={turn} />
          ))}
        </div>

        <div className="m-wsg-vinyl-foot">
          <div className="m-wsg-vinyl-energy">
            <svg viewBox={`0 0 ${W} 66`} preserveAspectRatio="none" aria-hidden="true">
              <path d={`${flowLine}L${W} 66L0 66Z`} className="m-wsg-vinyl-area" />
              <path d={flowLine} className="m-wsg-vinyl-curve" />
            </svg>
            <p className="num">
              <span>0:00</span>
              <span>{vinylDemo.energy}</span>
              <span>{mmss(vinylDemo.length)}</span>
            </p>
          </div>
          <ul className="m-wsg-vinyl-takes">
            {takes.map((take) => (
              <li key={take.id} data-on={take === active || undefined}>
                <button
                  type="button"
                  className="m-wsg-vinyl-take"
                  disabled={!take.levels}
                  aria-label={take.levels ? `回到小样 ${take.id}` : `小样 ${take.id} ${vinylDemo.empty}`}
                  onClick={() => take.levels && setLevels({ ...take.levels })}
                >
                  <svg viewBox="0 0 420 420" aria-hidden="true">
                    {take.levels ? (
                      <Disc levels={take.levels} plain />
                    ) : (
                      <circle cx={C} cy={C} r="196" className="m-wsg-vinyl-blank" />
                    )}
                  </svg>
                  <span>
                    <b>{take.id}</b>
                    <small className="num">
                      {take.levels
                        ? `${take.levels.voice} · ${take.levels.guitar} · ${take.levels.rain}`
                        : vinylDemo.empty}
                    </small>
                  </span>
                </button>
                <button
                  type="button"
                  className="m-wsg-vinyl-save"
                  disabled={take === active}
                  aria-label={`把现在这版${vinylDemo.save}：小样 ${take.id}`}
                  onClick={() => save(take.id)}
                >
                  <Glyph name="plus" size={12} />
                  {take === active ? take.note : vinylDemo.save}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
