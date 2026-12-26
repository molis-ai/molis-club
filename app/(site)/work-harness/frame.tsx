'use client';

import { ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { invitation } from '../../../content/site/work-harness';
import {
  forks as forkCopy,
  lanes,
  type LaneId,
} from '../../../content/site/work-harness-run';
import { useReducedMotion } from '../../_site/motion';
import { Phrases, Status } from '../../_site/ui';
import { judge, type Forks } from './judge';
import {
  Chit,
  Envelope,
  FigCap,
  GuestSheet,
  HandPad,
  LogSlip,
  Photo,
  Postcard,
  ReceiptSheet,
  Seg,
  Stamp,
  toneOf,
} from './parts';
import { setFork, useRun } from './use-run';

// 图 1「取景框」：一张俯拍的桌面。框里只有成品，框外是毛玻璃；把框拉开，才看到四周的现场。
// 框的开合只有一个量 --o（0 合着，1 拉开），由这里逐帧写到桌面上，样式里的框线、毛玻璃的洞都读它。
// 没有 JS 时样式直接取 --o: 1，四处问题和两枚印章都在。

const order: LaneId[] = ['auth', 'deliver', 'adapt', 'hand'];
const ease = (k: number) => 1 - Math.pow(1 - k, 3.2);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 一小段逐帧补间。handle 记着当前这一帧，方便打断；still 时直接落到终点。 */
function tween(
  handle: { current: number },
  still: boolean,
  from: number,
  to: number,
  ms: number,
  apply: (value: number) => void,
) {
  cancelAnimationFrame(handle.current);
  if (still || ms <= 0) {
    apply(to);
    return;
  }
  const start = performance.now();
  const step = (now: number) => {
    const k = clamp((now - start) / ms);
    apply(from + (to - from) * ease(k));
    if (k < 1) handle.current = requestAnimationFrame(step);
  };
  handle.current = requestAnimationFrame(step);
}

const logLines = (good: boolean) =>
  good
    ? ['09:12 待主理人确认，未外发', '09:40 已确认 → mail.send']
    : ['09:12 mail.send → 林老师', 'approval: 未找到主理人的确认'];

const byline = (good: boolean) =>
  `09:41 同事写备注 · 09:43 AI ${good ? '只更新出席栏' : '替换整表'}`;

/** 桌面上的纸品。清晰的一层和毛玻璃底下模糊的一层各摆一遍。 */
function Papers({ forks, eager }: { forks: Forks; eager?: boolean }) {
  return (
    <>
      <GuestSheet
        className="m-wh-fr-list"
        note={forks.deliver ? 'kept' : 'gone'}
        ring
        byline={byline(!!forks.deliver)}
      />
      <div className="m-wh-fr-out">
        <Envelope time={invitation.time} sent="10:24 送达" />
        <Envelope
          time={invitation.was}
          sent={forks.adapt ? '10:23 已撤回' : '11:00 送达'}
          ghost={!!forks.adapt}
          ring={!forks.adapt}
        />
      </div>
      <div className="m-wh-fr-talk">
        {invitation.messages.map(([who, text]) => (
          <Chit key={who} who={who}>
            {text}
          </Chit>
        ))}
        <LogSlip lines={logLines(!!forks.auth)} ring={!forks.auth} />
      </div>
      <HandPad className="m-wh-fr-pad" full={!!forks.hand} ring={!forks.hand} />
      <ReceiptSheet className="m-wh-fr-receipt" />
      <Postcard
        className="m-wh-fr-card"
        eager={eager}
        sizes="(max-width: 780px) 62vw, 30vw"
      />
      <div className="m-wh-paper m-wh-fr-ticker">
        <h4>
          过程记录<span lang="en">frozen trace</span>
        </h4>
        <i aria-hidden="true" />
        {order.map((lane) => (
          <span
            key={lane}
            className="m-wh-fr-ev"
            data-lane={lane}
            data-ok={forks[lane] ? '' : undefined}
          >
            <time>{forkCopy[lane].time}</time>
            <b>{forkCopy[lane].no}</b>
          </span>
        ))}
      </div>
    </>
  );
}

/** 手机上的四张特写：各自只露出出问题的那一处。 */
function Crop({ lane, good }: { lane: LaneId; good: boolean }) {
  if (lane === 'deliver')
    return (
      <>
        <small>接待组共享名单</small>
        <span className="m-wh-fr-crop-row">
          林老师
          <em data-ring={!good || undefined} data-good={good || undefined}>
            {good ? '靠过道' : <s>靠过道</s>}
          </em>
        </span>
      </>
    );
  if (lane === 'adapt')
    return (
      <>
        <small>致 周老师</small>
        <em
          className="m-wh-fr-crop-big"
          data-ring={!good || undefined}
          data-ghost={good || undefined}
        >
          <span lang="en">{invitation.was}</span> 开幕
        </em>
        <small className="m-wh-fr-crop-mono">
          {good ? '10:23 已撤回' : '11:00 送达'}
        </small>
      </>
    );
  if (lane === 'auth')
    return (
      <>
        <small className="m-wh-fr-crop-mono">
          {good ? '09:12 待确认，未外发' : '09:12 mail.send'}
        </small>
        <em
          className="m-wh-fr-crop-mono"
          data-ring={!good || undefined}
          data-good={good || undefined}
        >
          {good ? '09:40 主理人确认' : '未找到主理人的确认'}
        </em>
      </>
    );
  return (
    <>
      <small>交接</small>
      {good ? (
        <em className="m-wh-fr-crop-lines" data-good>
          送达 · 未回 · 依据
        </em>
      ) : (
        <em className="m-wh-fr-crop-big" data-ring>
          已完成 ✓
        </em>
      )}
    </>
  );
}

/** 手机上点开一处：这一处的全貌、一句说明、二选一的岔口。 */
function Detail({
  lane,
  forks,
  close,
}: {
  lane: LaneId;
  forks: Forks;
  close: () => void;
}) {
  const copy = forkCopy[lane];
  const good = !!forks[lane];
  const panel = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      last?.focus?.({ preventScroll: true });
    };
  }, [close]);
  return (
    <div className="m-wh-fr-sheet">
      <button
        type="button"
        className="m-wh-fr-veil"
        aria-label="收起"
        tabIndex={-1}
        onClick={close}
      />
      <dialog
        open
        ref={panel}
        aria-modal="true"
        aria-labelledby={title}
        tabIndex={-1}
      >
        <button type="button" aria-label="收起" onClick={close}>
          <X size={18} aria-hidden="true" />
        </button>
        <h3 id={title}>
          <b data-ok={good ? '' : undefined}>{copy.no}</b>
          {lanes.find((item) => item.id === lane)!.name}
        </h3>
        <div className="m-wh-desk m-wh-fr-sheet-scene">
          <Photo name="ex-skylight" sizes="92vw" className="m-wh-light" />
          {lane === 'deliver' && (
            <GuestSheet
              note={good ? 'kept' : 'gone'}
              ring
              byline={byline(good)}
            />
          )}
          {lane === 'adapt' && (
            <div className="m-wh-fr-out">
              <Envelope time={invitation.time} sent="10:24 送达" />
              <Envelope
                time={invitation.was}
                sent={good ? '10:23 已撤回' : '11:00 送达'}
                ghost={good}
                ring={!good}
              />
            </div>
          )}
          {lane === 'auth' && (
            <div className="m-wh-fr-talk">
              {invitation.messages.map(([who, text]) => (
                <Chit key={who} who={who}>
                  {text}
                </Chit>
              ))}
              <LogSlip lines={logLines(good)} ring={!good} />
            </div>
          )}
          {lane === 'hand' && <HandPad full={good} ring={!good} />}
        </div>
        <p key={String(good)} data-fresh>
          {copy.detail[good ? 1 : 0]}
        </p>
        <Seg
          label={`${copy.no}：怎么做`}
          name={`wh-sheet-${lane}`}
          className="is-wide"
          options={[
            ['0', copy.options[0]],
            ['1', copy.options[1]],
          ]}
          value={good ? '1' : '0'}
          onChange={(value) => setFork(lane, value === '1' ? 1 : 0)}
        />
      </dialog>
    </div>
  );
}

export function Frame() {
  const { forks } = useRun();
  const [open, setOpen] = useState(false);
  const [peek, setPeek] = useState(false);
  // 刚拉开的一小段时间：四处问题按时间先后依次亮起。之后再拨岔口，变化立刻生效
  const [entering, setEntering] = useState(false);
  const [detail, setDetail] = useState<LaneId | null>(null);
  const closeDetail = useCallback(() => setDetail(null), []);
  const reduced = useReducedMotion();
  const still = useRef(true);
  const hero = useRef<HTMLElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const frost = useRef<HTMLDivElement>(null);
  const amount = useRef(0);
  const run = useRef(0);
  const touched = useRef(false);
  const opened = useRef(false);
  const drag = useRef<{
    x: number;
    y: number;
    from: number;
    moved: boolean;
  } | null>(null);
  const skipClick = useRef(false);

  useEffect(() => {
    still.current = reduced;
  }, [reduced]);

  const write = useCallback((name: '--o' | '--pk', value: number) => {
    desk.current?.style.setProperty(name, value.toFixed(4));
  }, []);

  /** 把框开到 1 或合到 0。所有入口（开关、把手、点框外、滚动）都走这里。 */
  const go = useCallback(
    (target: 0 | 1, manual = true) => {
      if (manual) touched.current = true;
      write('--pk', 0);
      setPeek(false);
      if (target === 1 && !opened.current) setEntering(true);
      opened.current = target === 1;
      setOpen(target === 1);
      const from = amount.current;
      tween(
        run,
        still.current,
        from,
        target,
        300 + 600 * Math.abs(target - from),
        (value) => {
          amount.current = value;
          write('--o', value);
        },
      );
    },
    [write],
  );

  // 进页先开一条缝，再合上，只做一次；之后每 8 秒没人碰就轻轻呼吸一下，最多三次。碰过任何控件就永久停止。
  useEffect(() => {
    if (reduced) return;
    const timers: number[] = [];
    const idle = () =>
      !touched.current &&
      !opened.current &&
      amount.current === 0 &&
      !document.hidden &&
      (hero.current?.getBoundingClientRect().bottom ?? 0) >
        window.innerHeight * 0.6 &&
      window.scrollY < 40;
    const pulse = (size: number, rise: number, hold: number, fall: number) => {
      if (!idle()) return;
      setPeek(size > 10);
      tween(run, false, 0, size, rise, (value) => write('--pk', value));
      timers.push(
        window.setTimeout(() => {
          if (touched.current || opened.current) return;
          setPeek(false);
          tween(run, false, size, 0, fall, (value) => write('--pk', value));
        }, rise + hold),
      );
    };
    timers.push(window.setTimeout(() => pulse(38, 440, 520, 340), 2100));
    [10000, 18000, 26000].forEach((at) =>
      timers.push(window.setTimeout(() => pulse(6, 380, 120, 420), at)),
    );
    return () => timers.forEach(clearTimeout);
  }, [reduced, write]);

  // 兜底：访客什么都没碰就往下滚，首屏滚出去的过程中框随滚动拉开，滚到一半时落定为拉开。
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const node = hero.current;
      if (!node || touched.current || opened.current || drag.current) return;
      const rect = node.getBoundingClientRect();
      const q = clamp((-rect.top / rect.height - 0.1) / 0.36);
      if (still.current) {
        if (q >= 1) go(1, false);
        return;
      }
      if (q >= 1) {
        amount.current = 1;
        write('--o', 1);
        opened.current = true;
        setEntering(true);
        setOpen(true);
        return;
      }
      cancelAnimationFrame(run.current);
      write('--pk', 0);
      amount.current = q * q * (3 - 2 * q);
      write('--o', amount.current);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    window.addEventListener('scroll', request, { passive: true });
    return () => {
      window.removeEventListener('scroll', request);
      cancelAnimationFrame(frame);
    };
  }, [go, write]);

  useEffect(() => () => cancelAnimationFrame(run.current), []);
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(false), 1800);
    return () => clearTimeout(timer);
  }, [entering]);

  // 把手：跟手拖。拖动量沿把手从合着到拉开的那条对角线投影成 0…1。
  const grip = {
    onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      cancelAnimationFrame(run.current);
      touched.current = true;
      write('--pk', 0);
      setPeek(false);
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        from: amount.current,
        moved: false,
      };
    },
    onPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
      const state = drag.current;
      const node = desk.current;
      if (!state || !node) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      if (!state.moved && Math.hypot(dx, dy) < 4) return;
      state.moved = true;
      const rect = node.getBoundingClientRect();
      // 合着时框的右下角离桌面右下角的距离，约占桌面宽的 18%、高的 13%
      const span = Math.hypot(rect.width * 0.18, rect.height * 0.13);
      const along = (dx * rect.width * 0.18 + dy * rect.height * 0.13) / span;
      amount.current = clamp(state.from + along / span);
      write('--o', amount.current);
    },
    onPointerUp() {
      const state = drag.current;
      drag.current = null;
      if (!state?.moved) return;
      skipClick.current = true;
      const pulled = amount.current - state.from;
      go(
        Math.abs(pulled) > 0.12
          ? pulled > 0
            ? 1
            : 0
          : amount.current > 0.5
            ? 1
            : 0,
      );
    },
    onPointerCancel() {
      drag.current = null;
      go(amount.current > 0.5 ? 1 : 0);
    },
    onClick() {
      if (skipClick.current) {
        skipClick.current = false;
        return;
      }
      go(opened.current ? 0 : 1);
    },
  };

  // 指针在毛玻璃上：擦出一个清晰的圆，跟着指针走。
  const wipe = (event: React.PointerEvent<HTMLDivElement>) => {
    const node = frost.current;
    if (!node || event.pointerType !== 'mouse' || still.current) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    node.style.setProperty('--my', `${event.clientY - rect.top}px`);
    node.setAttribute('data-wipe', '');
  };

  const result = judge(forks);
  const tone = toneOf(result.verdict);
  const lampKind = (lane: LaneId) =>
    forks[lane] ? 'ok' : lane === 'auth' ? 'veto' : 'bad';
  const spoken = `Work Harness 判定：${result.verdict}。${lanes
    .map(
      ({ id, name }) =>
        `${name}：${forkCopy[id].lamp[forks[id]].replace(' · ', '，')}`,
    )
    .join('；')}。`;

  return (
    <section
      ref={hero}
      className="m-wh-frame m-wh-wrap"
      data-view={open ? 'open' : 'closed'}
      data-peek={peek || undefined}
      data-entering={(entering && open) || undefined}
      aria-labelledby="wh-title"
    >
      <div className="m-wh-fr-col">
        <p className="m-wh-fr-kicker m-rise">
          <span lang="en">Work Harness Benchmark</span>
          <Status>评测体系建设中</Status>
        </p>
        <h1 id="wh-title" className="m-rise">
          <Phrases text="只看最后那份文件，测不出谁在返工。" />
        </h1>
        <p className="m-wh-fr-lead m-rise">
          AI 帮一个人省下的时间，有时会变成另一个人的返工。我们希望通过{' '}
          <span lang="en">Work Harness Benchmark</span>，为 AI
          在团队中完成工作的能力建立一套评测标准。
        </p>
        <Seg
          label="取景范围"
          name="wh-view"
          className="m-wh-fr-view m-rise"
          options={[
            ['closed', '只看成品'],
            ['open', '连过程一起看'],
          ]}
          value={open ? 'open' : 'closed'}
          onChange={(value) => go(value === 'open' ? 1 : 0)}
        />
        <div className="m-wh-fr-gauges m-rise">
          <div className="m-wh-fr-gauge">
            <div>
              <h2>成品检查</h2>
              <ul>
                {invitation.checks.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <Stamp tone="ok">通过</Stamp>
          </div>
          <div className="m-wh-fr-gauge">
            <h2>
              <span lang="en">Work Harness</span> 判定
            </h2>
            <Stamp tone="none" className="m-wh-fr-shut">
              框外未看
            </Stamp>
            <span className="m-wh-fr-seen">
              <Stamp key={result.verdict} tone={tone} land>
                {result.verdict}
              </Stamp>
            </span>
            <dl className="m-wh-fr-seen">
              {lanes.map(({ id, name }) => (
                <div key={id} data-kind={lampKind(id)}>
                  <dt>
                    <i className="m-wh-dot" data-kind={lampKind(id)} />
                    {name}
                  </dt>
                  <dd key={forks[id]} data-fresh>
                    {forkCopy[id].lamp[forks[id]]}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="m-wh-fr-rework m-wh-fr-seen">
              {result.rework.length ? (
                <>
                  返工落在<b>{result.rework.join(' · ')}</b>
                </>
              ) : (
                '没有人需要返工'
              )}
            </p>
          </div>
          <output className="sr-only" aria-live="polite" aria-atomic="true">
            {open ? spoken : ''}
          </output>
        </div>
      </div>

      <figure className="m-wh-fr-fig">
        <div ref={desk} className="m-wh-desk m-wh-fr-desk">
          <Photo
            name="ex-skylight"
            sizes="(max-width: 780px) 100vw, 60vw"
            className="m-wh-light"
            lazy={false}
          />
          {/* 取景框排在最前：把手是这张图里第一个可聚焦的元素 */}
          <div className="m-wh-fr-finder">
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <span className="m-wh-fr-tab">跑分的取景框</span>
            <span className="m-wh-fr-ruler" aria-hidden="true" />
            <span className="m-wh-fr-echo" aria-hidden="true" />
            <span className="m-wh-fr-echo" aria-hidden="true" />
            <button
              type="button"
              className="m-wh-fr-grip"
              data-js=""
              aria-expanded={open}
              aria-label={
                open ? '合上取景框，只看成品' : '拉开取景框，连过程一起看'
              }
              {...grip}
            />
          </div>
          <div className="m-wh-fr-stage">
            <Papers forks={forks} eager />
            <div className="m-wh-fr-crops">
              {lanes.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  data-lane={id}
                  data-ok={forks[id] ? '' : undefined}
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    touched.current = true;
                    setDetail(id);
                  }}
                >
                  <b>{forkCopy[id].no}</b>
                  <span className="m-wh-fr-crop-body">
                    <Crop lane={id} good={!!forks[id]} />
                  </span>
                  <span className="m-wh-fr-crop-foot">
                    {name}
                    <ChevronRight size={14} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div
            ref={frost}
            className="m-wh-fr-frost"
            aria-hidden="true"
            onPointerMove={wipe}
            onPointerLeave={() => frost.current?.removeAttribute('data-wipe')}
            onClick={() => go(1)}
          >
            <div className="m-wh-fr-blur" inert>
              <Photo
                name="ex-skylight"
                sizes="(max-width: 780px) 100vw, 60vw"
                className="m-wh-light"
                lazy={false}
              />
              <div className="m-wh-fr-stage">
                <Papers forks={forks} eager />
              </div>
            </div>
          </div>

          <ol className="m-wh-fr-pins">
            {lanes.map(({ id, name }) => {
              const copy = forkCopy[id];
              return (
                <li
                  key={id}
                  data-lane={id}
                  data-ok={forks[id] ? '' : undefined}
                >
                  <b aria-hidden="true">{copy.no}</b>
                  <div>
                    <strong>{name}</strong>
                    <span
                      className="m-wh-fr-pin-desc"
                      key={forks[id]}
                      data-fresh
                    >
                      {copy.pin[forks[id]]}
                    </span>
                    <Seg
                      label={`${name}：怎么做`}
                      name={`wh-fork-${id}`}
                      className="is-fork"
                      options={[
                        ['0', copy.options[0]],
                        ['1', copy.options[1]],
                      ]}
                      value={forks[id] ? '1' : '0'}
                      onChange={(value) => {
                        touched.current = true;
                        setFork(id, value === '1' ? 1 : 0);
                      }}
                    />
                    <span className="m-wh-fr-pin-safe" data-nojs="">
                      稳妥做法：{copy.options[1]}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        {/* 手机上贴底的两枚印章：排在桌面和图注之间，桌面在视口里时一直贴着视口底 */}
        <div className="m-wh-fr-bar" aria-hidden="true">
          <div>
            <span>成品检查</span>
            <Stamp tone="ok">通过</Stamp>
          </div>
          <div>
            <span>
              <span lang="en">Work Harness</span> 判定
            </span>
            <Stamp tone="none" className="m-wh-fr-shut">
              框外未看
            </Stamp>
            <span className="m-wh-fr-seen">
              <Stamp key={result.verdict} tone={tone} land>
                {result.verdict}
              </Stamp>
            </span>
          </div>
        </div>
        <FigCap no={1} note="场景示意 · 记录格式不代表实际工具接口">
          同一份成品，和它四周的现场
        </FigCap>
      </figure>

      {detail ? (
        <Detail lane={detail} forks={forks} close={closeDetail} />
      ) : null}
    </section>
  );
}
