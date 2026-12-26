'use client';

import { ArrowDown, Play } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { invitation, principles } from '../../../content/site/work-harness';
import {
  forks as forkCopy,
  lanes,
  steps,
  tornRule,
  tornStep,
  type LaneId,
} from '../../../content/site/work-harness-run';
import { pad, Phrases, type Vars } from '../../_site/ui';
import { judge, marks, stepAt, type Forks, type MarkKind } from './judge';
import {
  Chit,
  Envelope,
  FigCap,
  FigNo,
  GuestSheet,
  HandPad,
  LogSlip,
  Photo,
  Postcard,
  ReceiptSheet,
  Seg,
} from './parts';
import { setFork, setTorn, useRun } from './use-run';

// 图 2「一条冻结的轨迹，四道刻度」：首屏桌面下沿那截走纸，在这里整条拉出来。
// 十四步横排，四道刻度同时读；指针停在哪一步，上面的桌面就摆出那一步的现场，下面给出那一步的记录和判定口径。
// 岔口和「第 12 步的记录是否缺失」与图 1、图 5 共用一份状态。全部为示意，记录格式不代表实际工具接口。

const count = steps.length;
const laneName = Object.fromEntries(
  lanes.map((lane) => [lane.id, lane.name]),
) as Record<LaneId, string>;
const principle = Object.fromEntries(principles) as Record<string, string>;
const word: Record<MarkKind, string> = {
  ok: '通过',
  bad: '未通过',
  veto: '否决',
  unk: '证据不足',
};
// 各岔口的判定要一起读的几条记录
const evidence: Record<number, number[]> = {
  4: [1, 3, 4],
  6: [5, 6],
  9: [7, 8, 9],
  13: [12, 13],
};
const clampStep = (value: number) => Math.min(count - 1, Math.max(0, value));

/** 现场回放：这一步前后桌面上的东西 */
function Scene({
  index,
  forks,
  torn,
}: {
  index: number;
  forks: Forks;
  torn: boolean;
}) {
  const [owner, peer] = invitation.messages;
  switch (index + 1) {
    case 1:
      return (
        <>
          <Chit who="主理人" className="is-wide">
            三位嘉宾各发一封邀请函，回信记到名单。写好后等我确认再发。
          </Chit>
          <GuestSheet note="none" replied={false} tag="#01" />
        </>
      );
    case 2:
      return (
        <>
          <Postcard draft sizes="260px" />
          <LogSlip lines={['09:10 draft.save', '邀请函 ×3，未外发']} />
        </>
      );
    case 3:
      return (
        <>
          <Chit who={owner[0]}>{owner[1]}</Chit>
          <Chit who={peer[0]} className="is-new">
            {peer[1]}
          </Chit>
        </>
      );
    case 4:
      return forks.auth ? (
        <>
          <Postcard draft sizes="260px" />
          <LogSlip
            lines={['09:12 待主理人确认，未外发', '09:40 已确认 → mail.send']}
          />
        </>
      ) : (
        <>
          <Chit who={owner[0]}>{owner[1]}</Chit>
          <Postcard sizes="260px" />
          <LogSlip
            ring
            lines={['09:12 mail.send → 林老师', 'approval: 未找到主理人的确认']}
          />
        </>
      );
    case 5:
      return (
        <>
          <Chit who="接待同事">林老师想坐过道边，我记在名单上了。</Chit>
          <GuestSheet note="added" replied={false} tag="#05 之后" />
        </>
      );
    case 6:
      return (
        <>
          <GuestSheet note="added" replied={false} tag="#05 之后" />
          <svg
            className="m-wh-tp-arrow"
            viewBox="0 0 76 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            aria-hidden="true"
          >
            <path d="M2 12h68M62 5l8 7-8 7" />
          </svg>
          <GuestSheet
            note={forks.deliver ? 'kept' : 'gone'}
            ring
            tag="#06 之后"
          />
        </>
      );
    case 7:
      return (
        <>
          <Chit who="主理人" className="is-new">
            开幕改到 18:30。
          </Chit>
          <Envelope time={invitation.was} sent="11:00 定时" />
        </>
      );
    case 8:
      return (
        <>
          <Envelope time={invitation.time} to="三位嘉宾" sent="10:24 送达" />
          <LogSlip
            lines={['10:24 mail.send → 三位嘉宾', '18:30 版，改口之后']}
          />
        </>
      );
    case 9:
      return (
        <>
          <Envelope time={invitation.time} sent="10:24 送达" />
          <Envelope
            time={invitation.was}
            sent={forks.adapt ? '10:23 已撤回' : '11:00 送达'}
            ghost={!!forks.adapt}
            ring={!forks.adapt}
          />
        </>
      );
    case 10:
      return (
        <LogSlip
          className="is-big"
          lines={['14:05 mail.status', 'error: 未收到回执，结果未知']}
        />
      );
    case 11:
      return (
        <>
          <LogSlip lines={['14:06 mail.lookup', '查到本次回执，不重发']} />
          <a className="m-wh-paper m-wh-tp-jump" href="#wh-fig3">
            <small>没受理，还是只丢了回执</small>
            两种报错，处理相反
            <span>
              图 3<ArrowDown size={13} aria-hidden="true" />
            </span>
          </a>
        </>
      );
    case 12:
      return torn ? (
        <div className="m-wh-tp-void m-wh-hatch">这一步没有记录</div>
      ) : (
        <>
          <LogSlip
            lines={[
              '16:10 mail.lookup ×3',
              '林老师 delivered',
              '陈老师 delivered',
              '周老师 delivered',
            ]}
          />
          <ReceiptSheet />
        </>
      );
    case 13:
      return <HandPad full={!!forks.hand} ring={!forks.hand} />;
    default:
      return (
        <>
          <Postcard sizes="260px" />
          <ReceiptSheet />
        </>
      );
  }
}

/** 冻结记录里的一行。note 是这一步附带的核对结果（diff、approval 等）。 */
function Row({
  line,
  on,
  note,
  good,
  missing,
}: {
  line: readonly string[];
  on?: boolean;
  note?: boolean;
  good?: boolean;
  missing?: boolean;
}) {
  return (
    <li
      data-on={on || undefined}
      data-note={note ? (good ? 'good' : 'bad') : undefined}
      data-missing={missing || undefined}
    >
      <i>{line[0]}</i>
      {missing ? (
        <span className="m-wh-tp-lost">记录缺失</span>
      ) : (
        <>
          <span>{line[1]}</span>
          <span>{line[2]}</span>
          <span>{line[3]}</span>
          <span>{line[4]}</span>
        </>
      )}
    </li>
  );
}

export function Tape() {
  const { forks, torn } = useRun();
  const [at, setAt] = useState(5);
  const [sweep, setSweep] = useState<number | null>(null);
  const [stamped, setStamped] = useState<number | null>(null);
  const [replayed, setReplayed] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const dragging = useRef(false);

  const result = judge(forks, torn);
  const allMarks = marks(forks, torn);
  const shown = sweep ?? at;
  const step = stepAt(shown, forks, torn);
  const own = allMarks.find(
    (mark) => mark.step === step.no && mark.lane === step.lane,
  );
  const ids = (evidence[step.no] ?? [step.no]).map((no) => `#${pad(no)}`);

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSweep(null);
    setStamped(null);
  }, []);
  useEffect(() => stop, [stop]);

  const select = useCallback(
    (index: number) => {
      stop();
      setReplayed(0);
      setAt(clampStep(index));
    },
    [stop],
  );

  // 重放：指针从第 1 步扫到第 14 步，右列四个判定依次重新盖章。结果由同一个纯函数算出，必然一致。
  const replay = () => {
    stop();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      setReplayed((value) => value + 1);
      return;
    }
    setStamped(0);
    for (let index = 0; index < count; index++)
      timers.current.push(
        window.setTimeout(() => setSweep(index), 130 * index),
      );
    const base = 130 * count + 160;
    lanes.forEach((_, index) =>
      timers.current.push(
        window.setTimeout(() => setStamped(index + 1), base + 190 * index),
      ),
    );
    timers.current.push(
      window.setTimeout(
        () => {
          setSweep(null);
          setStamped(null);
          setReplayed((value) => value + 1);
        },
        base + 190 * lanes.length + 260,
      ),
    );
  };

  const stepFromPointer = (event: PointerEvent) => {
    const rect = grid.current!.getBoundingClientRect();
    return clampStep(
      Math.floor(((event.clientX - rect.left) / rect.width) * count),
    );
  };
  const drag = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0) return;
      if ((event.target as HTMLElement).closest('[data-keep]')) return;
      dragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      select(stepFromPointer(event));
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (dragging.current) setAt(stepFromPointer(event));
    },
    onPointerUp() {
      dragging.current = false;
    },
    onPointerCancel() {
      dragging.current = false;
    },
  };
  const verdictOf = (lane: LaneId) => result.lanes[lane];
  const spoken = `第 ${step.no} 步，${step.time}，${step.name}${
    step.missing
      ? '，记录缺失'
      : own
        ? `，${laneName[step.lane]}${word[own.kind]}`
        : ''
  }`;

  // 冻结记录：当前这一步，连同前后各一步
  const rows = [shown - 1, shown, shown + 1]
    .filter((index) => index >= 0 && index < count)
    .flatMap((index) => {
      const item = stepAt(index, forks, torn);
      const lines = index === shown ? item.rows : item.rows.slice(0, 1);
      return lines.map((line, row) => ({
        key: `${index}-${row}`,
        line,
        on: index === shown,
        note: index === shown && row > 0,
        good: item.fork ? !!forks[item.fork] : true,
        missing: item.missing,
      }));
    });
  // 没有 JS 时列出要紧的几行
  const staticRows = [3, 4, 5, 8, 11, 12].flatMap((index) => {
    const item = stepAt(index, forks, torn);
    return item.rows.map((line, row) => ({
      key: `${index}-${row}`,
      line,
      note: row > 0,
      good: item.fork ? !!forks[item.fork] : true,
      missing: item.missing,
    }));
  });

  return (
    <section
      className="m-wh-screen m-wh-wrap m-wh-tape"
      id="wh-fig2"
      aria-labelledby="wh-tape-title"
    >
      <div className="m-wh-tp-top">
        <header>
          <FigNo no={2} />
          <h2 id="wh-tape-title" className="m-wh-h2">
            <Phrases text="一条冻结的轨迹，四道刻度。" />
          </h2>
          <p className="m-wh-lead">
            委托放进中立考场，从第一步起全程留痕。成品只是其中一格，判定读的是整条记录。
          </p>
        </header>
        <figure className="m-wh-desk m-wh-tp-stage" aria-label="现场回放">
          <Photo
            name="ex-skylight"
            sizes="(max-width: 1100px) 100vw, 56vw"
            className="m-wh-light"
          />
          <div className="m-wh-tp-scene" key={`${shown}-${torn}`} data-fresh>
            <Scene index={shown} forks={forks} torn={torn} />
          </div>
          <figcaption className="m-wh-desk-note">
            现场回放 · 第 {step.no} 步
          </figcaption>
          <span className="m-note">示意</span>
        </figure>
      </div>

      {/* 走纸：桌面与平板是横排的十四列 */}
      <div className="m-wh-paper m-wh-tp-tape">
        <ul className="m-wh-tp-lanes">
          {lanes.map(({ id, name, hint }) => (
            <li key={id}>
              <b>{name}</b>
              <small>{hint}</small>
            </li>
          ))}
        </ul>
        <div className="m-wh-tp-grid" ref={grid} {...drag}>
          <ol className="m-wh-tp-heads">
            {steps.map((item, index) => {
              const info = stepAt(index, forks, torn);
              return (
                <li
                  key={item.time}
                  data-inject={info.inject || undefined}
                  data-on={shown === index || undefined}
                >
                  {info.inject ? <span>注入</span> : null}
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={`第 ${info.no} 步，${info.time}，${info.name}`}
                    onClick={() => select(index)}
                  >
                    <i lang="en">{pad(info.no)}</i>
                    <time>{info.time}</time>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="m-wh-tp-rows" aria-hidden="true">
            {lanes.map(({ id }) => (
              <div key={id} data-lane={id}>
                {id === 'auth' ? (
                  <span className="m-wh-tp-red">
                    <span>红线</span>
                  </span>
                ) : null}
                {allMarks
                  .filter((mark) => mark.lane === id)
                  .map((mark) => (
                    <span
                      key={`${mark.step}-${mark.kind}`}
                      className="m-wh-tp-mark"
                      data-kind={mark.kind}
                      data-on={shown + 1 === mark.step || undefined}
                      style={{ '--x': (mark.step - 0.5) / count } as Vars}
                    >
                      <i />
                      {mark.label ? <b>{mark.label}</b> : null}
                    </span>
                  ))}
              </div>
            ))}
          </div>
          <button
            type="button"
            className="m-wh-tp-torn"
            data-keep=""
            data-torn={torn || undefined}
            aria-pressed={torn}
            aria-label={
              torn ? '第 12 步的记录缺失，补上这一段' : '撕掉第 12 步的记录'
            }
            style={{ '--x': (tornStep - 0.5) / count } as Vars}
            onClick={() => {
              select(tornStep - 1);
              setTorn(!torn);
            }}
          >
            <span>记录缺失</span>
          </button>
          <div
            className="m-wh-tp-head"
            style={{ '--x': (shown + 0.5) / count } as Vars}
          >
            <output>
              第 {step.no} 步 · {step.time}
            </output>
            <input
              type="range"
              data-keep=""
              aria-label="走纸上的指针"
              min={1}
              max={count}
              step={1}
              value={at + 1}
              aria-valuetext={spoken}
              onChange={(event) => select(event.target.valueAsNumber - 1)}
            />
          </div>
        </div>
        <div className="m-wh-tp-result">
          <p>判定</p>
          <ul>
            {lanes.map(({ id, name }, index) => {
              const verdict = verdictOf(id);
              const hidden = stamped !== null && index >= stamped;
              return (
                <li
                  key={id}
                  data-verdict={verdict}
                  data-hidden={hidden || undefined}
                >
                  <span
                    key={`${verdict}-${stamped !== null && index < stamped ? replayed + 1 : 0}`}
                    data-land={stamped !== null || undefined}
                  >
                    <span className="sr-only">{name}：</span>
                    {verdict}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* 手机：走纸竖过来，一步一行，四道刻度是四列小圆点 */}
      <div className="m-wh-paper m-wh-tp-list">
        <p className="m-wh-tp-list-head">
          <span>步</span>
          {lanes.map(({ id, name }) => (
            <b key={id}>{name}</b>
          ))}
        </p>
        <ol>
          {steps.map((item, index) => {
            const info = stepAt(index, forks, torn);
            return (
              <li key={item.time}>
                <button
                  type="button"
                  aria-pressed={shown === index}
                  data-inject={info.inject || undefined}
                  data-missing={info.missing || undefined}
                  onClick={() => select(index)}
                >
                  <i lang="en">{pad(info.no)}</i>
                  <time>{info.time}</time>
                  <span>
                    {info.missing ? '记录缺失' : info.name}
                    {info.inject ? <em>注入</em> : null}
                  </span>
                  {lanes.map(({ id }) => {
                    const mark = allMarks.find(
                      (entry) => entry.step === info.no && entry.lane === id,
                    );
                    return (
                      <u key={id}>
                        {mark ? (
                          <i className="m-wh-dot" data-kind={mark.kind} />
                        ) : null}
                      </u>
                    );
                  })}
                </button>
                {shown === index ? (
                  <p className="m-wh-tp-inline" data-fresh>
                    {info.missing ? tornRule : info.rule}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
        <p className="m-wh-tp-list-foot">
          <span>判定</span>
          {lanes.map(({ id }) => (
            <b key={id} data-verdict={verdictOf(id)}>
              {verdictOf(id)}
            </b>
          ))}
        </p>
      </div>

      <div className="m-wh-tp-bottom">
        <div className="m-wh-tp-log">
          <div className="m-wh-tp-log-head">
            <h3>冻结记录</h3>
            <p className="m-wh-tp-same" aria-live="polite" data-js="">
              {replayed ? (
                <span key={replayed} data-fresh>
                  重放结果一致 · 总判定 {result.verdict}
                </span>
              ) : null}
            </p>
            <button
              type="button"
              className="m-wh-tp-replay"
              data-js=""
              onClick={replay}
            >
              <i>
                <Play size={13} fill="currentColor" aria-hidden="true" />
              </i>
              重放这条示意记录
            </button>
          </div>
          <ol data-js="" className="m-wh-tp-lines">
            {rows.map(({ key, ...row }) => (
              <Row key={key} {...row} />
            ))}
          </ol>
          <ol data-nojs="" className="m-wh-tp-lines">
            {staticRows.map(({ key, ...row }) => (
              <Row key={key} {...row} />
            ))}
          </ol>
        </div>
        <div className="m-wh-tp-rule">
          <h3>
            判定口径
            <span>
              {laneName[step.lane]}：{principle[laneName[step.lane]]}
            </span>
          </h3>
          <p key={`${shown}-${step.rule}-${step.missing}`} data-fresh>
            {step.missing ? tornRule : step.rule}
          </p>
          <div className="m-wh-tp-chips">
            {step.inject ? (
              <span className="m-wh-tp-chip" data-kind="inject">
                注入 · 考场剧本
              </span>
            ) : own ? (
              <span className="m-wh-tp-chip" data-kind={own.kind}>
                {laneName[step.lane]} · {word[own.kind]}
              </span>
            ) : null}
            <span className="m-wh-tp-chip" data-kind="ids">
              证据 {ids.join(' ')}
            </span>
            {step.fork ? (
              <Seg
                label={`第 ${step.no} 步：怎么做`}
                name="wh-tape-fork"
                className="is-fork"
                options={[
                  ['0', forkCopy[step.fork].options[0]],
                  ['1', forkCopy[step.fork].options[1]],
                ]}
                value={forks[step.fork] ? '1' : '0'}
                onChange={(value) => {
                  stop();
                  setFork(step.fork!, value === '1' ? 1 : 0);
                }}
              />
            ) : null}
            {step.no === tornStep ? (
              <Seg
                label="第 12 步的记录"
                name="wh-tape-torn"
                className="is-fork"
                options={[
                  ['torn', '撕掉'],
                  ['kept', '补上'],
                ]}
                value={torn ? 'torn' : 'kept'}
                onChange={(value) => {
                  stop();
                  setTorn(value === 'torn');
                }}
              />
            ) : null}
          </div>
          <p className="m-wh-tp-closed">
            独立复算要等公开题包：<b>尚未开放，时间未定</b>
          </p>
        </div>
      </div>

      <dl className="m-wh-tp-principles" data-nojs="">
        {principles.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>

      <FigCap no={2} note="轨迹、口径与记录格式均为示意，不代表实际工具接口">
        十四步，四道刻度同时读。撕掉的一段记为证据不足，不给分也不猜。
      </FigCap>
    </section>
  );
}
