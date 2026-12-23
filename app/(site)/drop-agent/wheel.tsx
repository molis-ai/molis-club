'use client';

import { useRef, useState, type ReactNode, type PointerEvent } from 'react';
import {
  ArrowDown,
  BatteryFull,
  Check,
  ChevronLeft,
  FileText,
  MousePointer2,
  Wifi,
} from 'lucide-react';
import {
  actions,
  petals,
  program,
  screening,
  type Petal,
  type Result,
} from './samples';
import './wheel.css';

export function Programme({ cover }: { cover: ReactNode }) {
  return (
    <div className="m-da-paper" lang="en">
      <div>
        <span>FIELD NOTES</span>
        <span>SUMMER　08</span>
      </div>
      {cover}
      <strong>{program.title}</strong>
      <b>{program.when}</b>
      <p>{program.body}</p>
    </div>
  );
}

// 对应 DropAgent 的 EdgePlacement.tilePath。每瓣是半径 96、笔宽 64 的圆头弧线。
// 圆心与花瓣之间的空隙都不承接文件。越过外沿 18 点后，回来也不会误投。
function hit(x: number, y: number, size: number) {
  const radius = (Math.hypot(x, y) * 256) / size;
  if (radius > 146) return 'outside';
  if (radius < 64 || radius > 128) return null;
  const degree = Math.PI / 180;
  const angle = (Math.atan2(y, x) / degree + 480) % 360;
  const arcHalf = 26 * degree - Math.atan(32 / 96);
  const endAngle = Math.max(0, Math.abs((angle % 60) - 30) * degree - arcHalf);
  const distance = Math.hypot(
    radius * Math.cos(endAngle) - 96,
    radius * Math.sin(endAngle),
  );
  return distance <= 32 ? petals[Math.floor(angle / 60)] : null;
}

type WheelProps = {
  cover: ReactNode;
  background: ReactNode;
  onDrop: (target: Petal) => Result | null;
};

export function Wheel({ cover, background, onDrop }: WheelProps) {
  const wheel = useRef<HTMLFieldSetElement>(null);
  const cargo = useRef<HTMLButtonElement>(null);
  const ignoreClick = useRef(false);
  const drag = useRef<{
    id: number;
    cx: number;
    cy: number;
    size: number;
    startX: number;
    startY: number;
    cancelled: boolean;
  } | null>(null);
  const [hot, setHot] = useState<Petal | null>(null);
  const [hidden, setHidden] = useState(false);
  const [selection, setSelection] = useState<Petal | null>(null);
  const [output, setOutput] = useState<Result | null>(null);

  function open(action: Petal) {
    setSelection(action);
    setOutput(onDrop(action));
  }
  function start(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0 || !wheel.current || drag.current)
      return;
    const rect = wheel.current.getBoundingClientRect();
    let cx = rect.x + rect.width / 2,
      cy = rect.y + rect.height / 2;
    if (e.currentTarget !== cargo.current) {
      if (e.pointerType === 'touch') return;
      const stage = e.currentTarget.closest('figure')?.getBoundingClientRect();
      if (!stage) return;
      const margin = rect.width / 2 + 6;
      const left = Math.max(
        stage.left + margin,
        Math.min(e.clientX, stage.right - margin),
      );
      const top = Math.max(
        stage.top + 32 + margin,
        Math.min(e.clientY, stage.bottom - margin - 44),
      );
      wheel.current.style.translate = left - cx + 'px ' + (top - cy) + 'px';
      cx = left;
      cy = top;
    }
    ignoreClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      cx,
      cy,
      startX: e.clientX,
      startY: e.clientY,
      size: rect.width,
      cancelled: false,
    };
    setHidden(false);
  }
  function hover(e: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || e.pointerId !== active.id || active.cancelled) return;
    const dx = e.clientX - active.cx,
      dy = e.clientY - active.cy;
    if (Math.hypot(dx, dy) > active.size / 4) ignoreClick.current = true;
    const action = hit(dx, dy, active.size);
    if (action === 'outside') {
      active.cancelled = true;
      setHot(null);
      setHidden(true);
      return;
    }
    // 命中后让文件缩回内圈，留出位置看清即将执行的动作。
    const offset = action ? 0.46 : 1;
    if (cargo.current)
      cargo.current.style.translate = dx * offset + 'px ' + dy * offset + 'px';
    setHot(action);
  }
  function release(e: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || active.id !== e.pointerId) return;
    drag.current = null;
    cargo.current?.style.removeProperty('translate');
    wheel.current?.style.removeProperty('translate');
    setHot(null);
    setHidden(false);
    if (
      e.type !== 'pointerup' ||
      active.cancelled ||
      Math.hypot(e.clientX - active.startX, e.clientY - active.startY) < 4
    )
      return;
    const action = hit(
      e.clientX - active.cx,
      e.clientY - active.cy,
      active.size,
    );
    if (action && action !== 'outside') {
      ignoreClick.current = true;
      open(action);
    }
  }
  const gestures = {
    onPointerDown: start,
    onPointerMove: hover,
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  };
  return (
    <figure
      className="m-instrument m-da-stage"
      aria-label="Drop Agent 拖放轮盘示意"
    >
      {background}
      <div className="m-da-menubar" aria-hidden="true">
        <b>访达</b> 文件　编辑　显示　窗口
        <span>
          <i>D</i>
          <Wifi />
          <BatteryFull /> 9:41
        </span>
      </div>
      <div className="m-da-stage-inner">
        <div className="m-da-sheet" aria-live="polite">
          {selection ? (
            <div className="m-da-delivery m-matrix-enter" key={selection}>
              <button type="button" onClick={() => setSelection(null)}>
                <ChevronLeft size={15} />
                {program.file}
              </button>
              <div>
                <strong>
                  {output?.file ??
                    (selection === 'shelf' ? '已加入材料' : '发给终端')}
                </strong>
                {output?.action === 'extract' ? (
                  <p>
                    地点　{screening.venue}
                    <br />
                    集合　{screening.meet}
                    <br />
                    开映　{screening.start} · {screening.films} 部短片
                  </p>
                ) : (
                  <p>
                    {output?.text?.replace(/^# /, '') ??
                      (selection === 'shelf'
                        ? '放映单已在文件架上。还没有调用 Agent，可以等场地通知到了再一起处理。'
                        : '把材料交到正在用的终端会话。它沿用 Agent 自身的权限，不会自动生成结果文件。')}
                  </p>
                )}
              </div>
              {selection !== 'send' && (
                <a href="#drop-shelf" onClick={() => open(selection)}>
                  查看文件架 <ArrowDown size={15} />
                </a>
              )}
            </div>
          ) : (
            <div className="m-da-pickup" {...gestures}>
              <Programme cover={cover} />
            </div>
          )}
        </div>
        <fieldset
          className="m-da-wheel"
          ref={wheel}
          data-away={hidden}
          aria-label="拖动放映单或点选动作"
        >
          {petals.map((target, index) => {
            const { icon: Icon, label } = actions[target];
            return (
              <div
                key={target}
                className="m-da-sector"
                style={{ rotate: index * 60 + 'deg' }}
              >
                <button
                  type="button"
                  data-hot={hot === target}
                  data-action={target}
                  aria-pressed={selection === target}
                  onClick={() => open(target)}
                >
                  <span style={{ rotate: -index * 60 + 'deg' }}>
                    <Icon />
                    {label}
                  </span>
                </button>
              </div>
            );
          })}
          <button
            type="button"
            className="m-da-cargo"
            aria-label="拖动示例 PDF 到轮盘，点按查看原件"
            ref={cargo}
            {...gestures}
            onClick={(e) => {
              if (e.detail === 0 || !ignoreClick.current) setSelection(null);
            }}
          >
            <span>
              <FileText />
              <b>PDF</b>
              <MousePointer2 />
            </span>
            <span>{program.file}</span>
          </button>
        </fieldset>
      </div>
      <output className="m-da-wheel-caption">
        {hidden ? (
          '已移出轮盘，松手取消'
        ) : hot ? (
          actions[hot].label
        ) : selection ? (
          <>
            <Check size={15} />
            {actions[selection].label}
          </>
        ) : (
          '拖动中间的 PDF，或点选动作'
        )}
      </output>
      <figcaption>界面示意</figcaption>
    </figure>
  );
}
