'use client';

import { Minus, Plus } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import { pricing } from '../../../content/site/pricing';
import type { Vars } from '../../_site/ui';
import type { Choice } from './plan';
import { updateChoice } from './use-choice';

// 三件实体控件：游标尺、三档旋钮、两位置拨杆。背后都是原生表单元素，自绘的只是外观。

const { controls, sources } = pricing;
const TICKS = 16;

/** 人数：读数可以直接输入，尺上拖游标，两颗圆钮一次加减一位。 */
export function People({ value }: { value: number | null }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = draft ?? value?.toString() ?? '';
  const invalid =
    !!input && !(Number.isSafeInteger(Number(input)) && Number(input) >= 1);
  const at = Math.min(value ?? 1, TICKS);
  const zone = value === null ? -1 : value === 1 ? 0 : value < TICKS ? 1 : 2;
  return (
    <div className="m-pr-ctl m-pr-people">
      <h3>{controls.people}</h3>
      <div className="m-pr-read">
        <label
          data-value={input || '–'}
          style={{ '--digits': input.length } as Vars}
        >
          <input
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            aria-label="使用人数"
            placeholder="–"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? 'pricing-size-error' : undefined}
            value={input}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              const next = event.target.valueAsNumber;
              setDraft(event.target.value);
              if (event.target.value === '') updateChoice({ people: null });
              else if (Number.isSafeInteger(next) && next >= 1)
                updateChoice({ people: next });
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
          <span>人</span>
        </label>
        <span className="m-pr-steps">
          <button
            type="button"
            aria-label="减少人数"
            disabled={!value || value === 1}
            onClick={() => updateChoice({ people: (value ?? 1) - 1 })}
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="增加人数"
            disabled={value === Number.MAX_SAFE_INTEGER}
            onClick={() => updateChoice({ people: (value ?? 0) + 1 })}
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        </span>
      </div>
      <div
        className="m-pr-rule"
        data-drag={dragging || undefined}
        data-idle={value === null || undefined}
        style={{ '--at': (at - 1) / (TICKS - 1) } as Vars}
      >
        <span className="m-pr-ticks" aria-hidden="true">
          {Array.from({ length: TICKS }, (_, i) => (
            <i
              key={i}
              data-long={i === 0 || (i + 1) % 5 === 0 || undefined}
              data-plus={i === TICKS - 1 || undefined}
            >
              {i === 0 || (i + 1) % 5 === 0
                ? i + 1
                : i === TICKS - 1
                  ? '+'
                  : ''}
            </i>
          ))}
        </span>
        <span className="m-pr-cursor" aria-hidden="true" />
        <input
          type="range"
          min={1}
          max={TICKS}
          step={1}
          value={at}
          aria-label="在尺上拨人数"
          aria-valuetext={
            value === null
              ? '未填写'
              : value >= TICKS
                ? `${value} 人，超过 15 人`
                : `${value} 人`
          }
          onChange={(event) =>
            updateChoice({ people: event.target.valueAsNumber })
          }
          onPointerDown={() => setDragging(true)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onBlur={() => setDragging(false)}
        />
      </div>
      <div className="m-pr-zones" aria-hidden="true">
        {controls.zones.map((name, i) => (
          <span key={name} data-on={zone === i || undefined}>
            {name}
          </span>
        ))}
      </div>
      {invalid && (
        <p role="alert" id="pricing-size-error">
          人数请填正整数
        </p>
      )}
    </div>
  );
}

const stops: Choice['source'][] = sources.map(({ id }) => id);
const angle = { files: -60, read: 0, write: 60 } as const;

/** 数据怎么来：三档旋钮。可以点标签、点旋钮进一档，也可以捏住旋钮转。窄屏换成通栏三段。 */
export function Origin({ value }: { value: Choice['source'] }) {
  const [turning, setTurning] = useState<number | null>(null);
  const grip = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const read = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    return Math.max(-82, Math.min(82, (Math.atan2(dx, -dy) * 180) / Math.PI));
  };
  return (
    <fieldset className="m-pr-ctl m-pr-origin">
      <legend>{controls.source}</legend>
      <div
        className="m-pr-dial"
        data-turning={turning !== null || undefined}
        style={
          {
            '--turn': `${turning ?? angle[value]}deg`,
            '--stop': stops.indexOf(value),
          } as Vars
        }
      >
        <svg viewBox="-75 -60 150 68" aria-hidden="true">
          <path d="M-52 0A52 52 0 0 1 52 0" />
          <path d="M-45 -26l-6 -3.5M0 -52v-7M45 -26l6 -3.5" />
        </svg>
        <button
          type="button"
          className="m-pr-knob"
          tabIndex={-1}
          aria-hidden="true"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            grip.current = { x: event.clientX, y: event.clientY, moved: false };
          }}
          onPointerMove={(event) => {
            const held = grip.current;
            if (!held) return;
            if (
              !held.moved &&
              Math.hypot(event.clientX - held.x, event.clientY - held.y) < 5
            )
              return;
            held.moved = true;
            setTurning(read(event));
          }}
          onPointerUp={(event) => {
            const held = grip.current;
            grip.current = null;
            if (!held) return;
            if (held.moved) {
              const turned = read(event);
              updateChoice({
                source: turned < -30 ? 'files' : turned > 30 ? 'write' : 'read',
              });
            } else
              updateChoice({
                source: stops[(stops.indexOf(value) + 1) % stops.length],
              });
            setTurning(null);
          }}
          onPointerCancel={() => {
            grip.current = null;
            setTurning(null);
          }}
        />
        <i aria-hidden="true" />
        {sources.map(({ id, label }) => (
          <label key={id} data-id={id}>
            <input
              type="radio"
              name="pricing-source"
              value={id}
              checked={value === id}
              onChange={() => updateChoice({ source: id })}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 谁来点头：两位置拨杆。点哪一半就拨到哪一半，键盘上是一个开关。 */
export function Approval({ value }: { value: boolean }) {
  const half = useRef<boolean | null>(null);
  return (
    <div className="m-pr-ctl m-pr-approval">
      <h3>{controls.approval}</h3>
      <label className="m-pr-lever" data-on={value || undefined}>
        <input
          type="checkbox"
          role="switch"
          aria-checked={value}
          aria-label={pricing.custom}
          checked={value}
          onPointerDown={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            half.current = event.clientX > box.left + box.width / 2;
          }}
          onKeyDown={() => (half.current = null)}
          onChange={(event) => {
            updateChoice({ custom: half.current ?? event.target.checked });
            half.current = null;
          }}
        />
        <i aria-hidden="true" />
        <span data-on={!value || undefined}>{controls.self}</span>
        <span data-on={value || undefined}>{controls.flow}</span>
      </label>
    </div>
  );
}
