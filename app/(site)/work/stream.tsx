'use client';

import {
  useEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ArrowRight } from 'lucide-react';
import { workBreak } from '../../../content/site/work';
import {
  breakCopy,
  demands,
  DESK,
  landings,
  pathOf,
  pending,
  play,
  pointOf,
  settled,
  tally,
  trail,
  windows,
  type Demand,
  type Win,
} from '../../../content/site/work-break';
import { DemoNote, FitStage } from '../../_site/work/story/kit';
import { ProjectHome } from '../../_site/work/story/project-home';

// 破题：一个人下午的整张桌面，全部是通用样式。十二件事轮流冒出来要你的注意力，
// 访客自己点掉，或者放着不管、过一会儿被它拉过去。每处理一件，注意力就挪一次，连起来是一团线。
// 跑完以后一键把这张桌面收进 Molis Work：同样十二件事落到真实工作台的四个控件上。
// 没有脚本、或者系统要求减少动态时，停在跑完的那一帧：线是完整的，四张卡的文字都在。

const { pains } = workBreak;
type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** 窗口里本来就有的内容，只是布景 */
const decor: Record<Win, ReactNode> = {
  doc: (
    <>
      <b>秋季方案</b>
      <i />
      <i />
      <i data-short="" />
    </>
  ),
  sheet: (
    <div className="wk-dw-grid">
      {['报价', '成本', '毛利'].map((name) => (
        <p key={name}>
          <span>{name}</span>
          <i />
          <i />
        </p>
      ))}
    </div>
  ),
  chatA: (
    <>
      <p data-me="">帮我把报价汇总一下。</p>
      <p>好的，已读取 7 份文件……</p>
    </>
  ),
  chatB: (
    <>
      <p>你好！有什么可以帮你？</p>
      <p data-me="">礼盒 10 月 24 号开售，成本要……</p>
    </>
  ),
  group: (
    <>
      <p>
        <b>周远</b>印厂那边怎么说？
      </p>
      <p>
        <b>林夏</b>那就赶不上 24 号了？
      </p>
    </>
  ),
  board: (
    <>
      {['进行中 3', '待确认 5', '失败 1'].map((name) => (
        <div key={name}>
          <small>{name}</small>
          <i />
          <i />
        </div>
      ))}
    </>
  ),
  files: (
    <>
      {['报价汇总_最终.xlsx', '报价汇总_最终(2).xlsx', '方案_v3_改.docx'].map((name) => (
        <p key={name}>{name}</p>
      ))}
    </>
  ),
  bill: (
    <>
      <b>本月已用 87%</b>
      <i />
      <small>重试 2 次，已计费</small>
    </>
  ),
};

/** 收进去以后，四类事落在真实工作台的哪个控件上 */
const targets: Record<(typeof landings)[number]['at'], string> = {
  state: '.m-ws-state',
  things: '.m-ws-tools button[aria-label="项目资料"]',
  project: '.m-ws-rings > button:nth-of-type(2)',
  you: '.m-ws-rings > button:nth-of-type(1)',
};

const noop = () => () => {};

export function Break() {
  const section = useRef<HTMLElement>(null);
  const fold = useRef<HTMLDivElement>(null);
  const ran = useRef(false);
  const [state, dispatch] = useReducer(play, settled);
  const [focus, setFocus] = useState<number | null>(null);
  // 服务端和没有脚本时是 false：那时不画要脚本才能用的按钮
  const live = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const { phase, handled, shown } = state;
  const waiting = pending(state);
  const oldest = waiting[0]?.id;
  const counts = tally(handled);
  const points = trail(handled);
  const eye = points[points.length - 1];

  // 第一次进视口，自己从头跑一遍；系统要求减少动态时不自己动
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || ran.current) return;
        ran.current = true;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) dispatch({ type: 'start' });
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 一件接一件冒出来
  useEffect(() => {
    if (phase !== 'run' || shown >= demands.length) return;
    const timer = window.setTimeout(() => dispatch({ type: 'spawn' }), shown ? 1000 : 500);
    return () => window.clearTimeout(timer);
  }, [phase, shown]);
  // 放着不管，等得最久的那件会把你拉过去
  useEffect(() => {
    if (phase !== 'run' || !oldest) return;
    const timer = window.setTimeout(() => dispatch({ type: 'handle', id: oldest }), 1500);
    return () => window.clearTimeout(timer);
  }, [phase, oldest]);
  useEffect(() => {
    if (phase !== 'run' || handled.length < demands.length) return;
    const timer = window.setTimeout(() => dispatch({ type: 'finish' }), 700);
    return () => window.clearTimeout(timer);
  }, [phase, handled.length]);

  // 收进去以后量出四个真实控件的位置，十二个点各自飞过去
  useEffect(() => {
    const root = fold.current;
    if (phase !== 'calm' || !root) return;
    const frame = window.requestAnimationFrame(() => {
      const box = root.getBoundingClientRect();
      const scale = box.width / DESK.width;
      landings.forEach((landing, pain) => {
        const rect = root.querySelector(targets[landing.at])?.getBoundingClientRect();
        if (!rect) return;
        root.style.setProperty(`--t${pain}x`, String((rect.left + rect.width / 2 - box.left) / scale));
        root.style.setProperty(`--t${pain}y`, String((rect.top + rect.height / 2 - box.top) / scale));
      });
      root.dataset.ready = '';
    });
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  /** 一扇窗现在的状态：有事在等、或者属于正在看的那个痛点 */
  const hot = (win: Win) =>
    phase === 'run'
      ? waiting.some((demand) => demand.win === win)
      : focus !== null && demands.some((demand) => demand.win === win && demand.pain === focus);

  const ask = (demand: Demand) => {
    const at: Vars = { '--ax': demand.at[0], '--ay': demand.at[1] };
    if (handled.includes(demand.id))
      return (
        <span key={demand.id} className="wk-ask" data-state="done" data-pain={demand.pain} style={at}>
          <b>{demand.act}</b>
        </span>
      );
    return (
      <button
        key={demand.id}
        type="button"
        className="wk-ask"
        data-state="live"
        data-pain={demand.pain}
        style={at}
        onClick={() => dispatch({ type: 'handle', id: demand.id })}
      >
        <span>{demand.text}</span>
        <b>{demand.act}</b>
      </button>
    );
  };

  return (
    <section className="wk-break wk-wrap" ref={section} aria-labelledby="wk-break-title">
      <header className="wk-head">
        <h2 id="wk-break-title">{workBreak.title}</h2>
      </header>
      <div className="wk-mess m-ws" data-phase={phase} data-focus={focus ?? undefined}>
        <FitStage width={DESK.width} height={DESK.height}>
          <div className="wk-old" inert={phase === 'calm'}>
            {(Object.keys(windows) as Win[]).map((win) => {
              const [x, y, w, h] = windows[win].box;
              const box: Vars = { '--x': x, '--y': y, '--w': w, '--h': h };
              return (
                <div key={win} className="wk-dw" data-win={win} data-hot={hot(win) || undefined} style={box}>
                  <p className="wk-dw-top">
                    <i aria-hidden="true" />
                    {windows[win].name}
                  </p>
                  <div className="wk-dw-body" aria-hidden="true">
                    {decor[win]}
                  </div>
                  {demands
                    .slice(0, shown)
                    .filter((demand) => demand.win === win)
                    .map(ask)}
                </div>
              );
            })}
            <svg className="wk-trail" viewBox={`0 0 ${DESK.width} ${DESK.height}`} aria-hidden="true">
              <circle className="wk-trail-home" cx={points[0][0]} cy={points[0][1]} r={5} />
              <path d={pathOf(points)} />
              {points.length > 1 && (
                <path
                  // 每多一站，只把新的这一段画出来
                  key={points.length}
                  className="wk-trail-new"
                  d={pathOf(points.slice(-2))}
                  pathLength={1}
                />
              )}
              {points.slice(1).map(([x, y], i) => {
                const demand = demands.find((item) => item.id === handled[i]);
                return (
                  <g key={handled[i]} data-pain={demand?.pain}>
                    <circle cx={x} cy={y} r={9} />
                    <text x={x} y={y + 3.4}>
                      {i + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="wk-eye" style={{ '--x': eye[0], '--y': eye[1] } as Vars} aria-hidden="true">
              <i />
              {breakCopy.focus}
            </p>
          </div>
          {phase === 'calm' && (
            <div className="wk-fold" ref={fold}>
              <div className="wk-fold-win">
                <ProjectHome live />
              </div>
              {demands.map((demand, i) => {
                const [x, y] = pointOf(demand);
                return (
                  <i
                    key={demand.id}
                    className="wk-dot"
                    data-pain={demand.pain}
                    style={{ '--x0': x, '--y0': y, '--i': i } as Vars}
                    aria-hidden="true"
                  />
                );
              })}
              <ul className="wk-lands">
                {landings.map((landing, pain) => (
                  <li key={landing.at} data-pain={pain} data-on={focus === pain || undefined}>
                    <b>{pains[pain].short}</b>
                    <span>{landing.line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="wk-hud">
            <p aria-live="polite">
              {phase === 'run' ? (
                <>
                  <b>
                    {handled.length}/{demands.length}
                  </b>
                  {breakCopy.hint}
                </>
              ) : phase === 'done' ? (
                breakCopy.sum
              ) : (
                breakCopy.calm
              )}
            </p>
            <ol aria-label="四个痛点各被拉走几次">
              {pains.map((pain, i) => (
                // 数字一变就重新弹一下
                <li key={pain.id + counts[i]} data-pain={i} data-zero={counts[i] === 0 || undefined}>
                  {pain.short}
                  <b>{counts[i]}</b>
                </li>
              ))}
            </ol>
            {live && phase === 'done' && (
              <span>
                <button type="button" className="m-ws-btn" onClick={() => dispatch({ type: 'fold' })}>
                  {breakCopy.fold}
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
                <button type="button" className="m-ws-btn" data-ghost="" onClick={() => dispatch({ type: 'start' })}>
                  {breakCopy.again}
                </button>
              </span>
            )}
            {live && phase === 'calm' && (
              <span>
                <button type="button" className="m-ws-btn" data-ghost="" onClick={() => dispatch({ type: 'unfold' })}>
                  {breakCopy.unfold}
                </button>
              </span>
            )}
          </div>
        </FitStage>
      </div>
      <DemoNote />
      <ol className="wk-pains">
        {pains.map((pain, i) => (
          <li key={pain.id} data-on={counts[i] > 0 || undefined} data-pain={i}>
            <button type="button" aria-pressed={focus === i} onClick={() => setFocus(focus === i ? null : i)}>
              <b>
                {pain.name}
                <i>×{counts[i]}</i>
              </b>
              <span>{pain.line}</span>
              <small>{pain.cause}</small>
            </button>
            <a href={pain.href}>
              {pain.answer}
              <ArrowRight size={13} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ol>
      <p className="wk-turn">{workBreak.turn}</p>
    </section>
  );
}
