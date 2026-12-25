'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  adoptJob,
  applyNote,
  BOOK_LEAVES,
  BOOK_VIEWS,
  brewSteps,
  captions,
  colophon,
  commit,
  contents,
  coverLines,
  craft,
  cupShots,
  diffSpread,
  dispatchJob,
  facts,
  factsIn,
  feature,
  finishIssue,
  flipTo,
  foreword,
  historyStart,
  jobAgent,
  jobLine,
  jobName,
  jobProgress,
  jobShot,
  jobStart,
  jobStep,
  latest,
  leafParts,
  leafTurned,
  noteDone,
  notes,
  paras,
  pickDays,
  quarterlyIssue as issueInfo,
  quarterlyMeta,
  quarterlyPrompts,
  quarterlyTabs,
  quarterlyWorld,
  redoJob,
  resolveFact,
  restoreVersion,
  rewrite,
  shownVersion,
  sources,
  spreadIndex,
  spreadOfFact,
  spreadOfPara,
  spreads,
  teas,
  tickJob,
  toneUndo,
  tones,
  viewVersion,
  ware,
  type FactId,
  type History,
  type Issue,
  type Job,
  type NoteId,
  type ParaId,
  type QuarterlyCue,
  type Segment,
  type Source,
  type SourceLine,
  type Tone,
} from '../../../../content/site/work-cases/quarterly';
import { AgentMark, Avatar, Glyph, Workbench, type GlyphName } from '../story/kit';
import { CaseAct } from './frame';
import './quarterly.css';

// 第一幕「专注」：季刊《山野》春季号的出版台。
// 版面上的每一页是同一个 <Page>：排版台里能点（改写、看出处、交办），缩略图和成品里是静态的。
// 约定：可改写的段带 data-para，事实带 data-fact，茶席那张图的画框带 data-cup。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type Panel = 'notes' | 'source' | 'versions';
type DeskCue = Exclude<QuarterlyCue, 'book'>;

const pad = (n: number) => String(n).padStart(2, '0');
const yuan = (n: number) => '¥' + n;

const ART = {
  cover: { file: 'cover', w: 880, h: 1173, alt: '封面插画：日出时的茶山，山腰一间小屋' },
  pano: { file: 'pano', w: 1600, h: 500, alt: '全景插画：茶垄一层层往远处退，几个戴斗笠的人在采茶' },
  leaf: { file: 'leaf', w: 640, h: 800, alt: '一枝茶：顶上一个芽，下面三片叶' },
  wok: { file: 'wok', w: 720, h: 900, alt: '俯看的一口铁锅，一只手在翻炒鲜叶' },
  tins: { file: 'tins', w: 1000, h: 667, alt: '三只茶罐：茶绿、靛蓝和朱砂' },
  back: { file: 'back', w: 880, h: 1173, alt: '封底插画：茶绿色的夜山和一轮小太阳' },
} as const;

function Art({ name, className }: { name: keyof typeof ART; className?: string }) {
  const art = ART[name];
  return (
    <img
      className={className}
      src={`/site/work/cases/quarterly-${art.file}.webp`}
      width={art.w}
      height={art.h}
      alt={art.alt}
      loading="lazy"
      decoding="async"
    />
  );
}

/** 排版台里的一页多出来的东西：选中的段、点开的出处、在办的配图 */
interface Live {
  /** 右栏的锚点：没有脚本时，点一个事实就跳到那里 */
  anchor: string;
  picked: ParaId | null;
  fact: FactId | null;
  locked: boolean;
  job: Job;
  onPick: (id: ParaId) => void;
  onFact: (id: FactId) => void;
  onDispatch: () => void;
  onAdopt: () => void;
  onRedo: () => void;
}

/** 版面上的一个事实：排版台里点它看出处，成品里就是普通文字 */
function Mark({ id, live, text }: { id: FactId; live?: Live; text?: string }) {
  const label = text ?? facts[id].text;
  if (!live) return <>{label}</>;
  // 出处是一条指回原件的链接：行内可以折行，键盘也走得到
  return (
    <a
      className="wcq-fact"
      data-fact={id}
      href={'#' + live.anchor}
      aria-current={live.fact === id || undefined}
      title="看出处"
      onClick={(event) => {
        event.preventDefault();
        live.onFact(id);
      }}
    >
      {label}
    </a>
  );
}

const inline = (segments: readonly Segment[], live?: Live) =>
  segments.map((segment, i) =>
    typeof segment === 'string' ? segment : <Mark key={i} id={segment.f} live={live} />,
  );

/** 一段可以就地改写的正文 */
function Passage({ id, issue, live, drop, lift }: { id: ParaId; issue: Issue; live?: Live; drop?: boolean; lift?: number }) {
  const tone = issue.tones[id];
  const picked = live?.picked === id;
  return (
    <p
      key={tone}
      className="wcq-body"
      data-drop={drop || undefined}
      data-para={live ? id : undefined}
      data-picked={picked || undefined}
      data-lift={lift || undefined}
    >
      {inline(paras[id].tones[tone], live)}
      {live && (
        <button
          type="button"
          className="wcq-para-key"
          aria-label="改写这一段"
          aria-pressed={picked}
          onClick={() => live.onPick(id)}
        >
          <Glyph name="pencil" size={10} />
        </button>
      )}
    </p>
  );
}

const maxKg = Math.max(...pickDays.map((row) => row.kg));

function DayBars() {
  return (
    <div className="wcq-bars" aria-hidden="true">
      {pickDays.map((row) => (
        <i key={row.day} data-top={row.kg === maxKg || undefined} style={{ '--v': row.kg / maxKg } as Vars} />
      ))}
    </div>
  );
}

/** 茶席那张图的画框：原片、在办、待确认、定稿 */
function CupFrame({ issue, live }: { issue: Issue; live?: Live }) {
  const job = live?.job;
  const state =
    !job || !live ? 'print' : job.state === 'running' ? 'running' : job.state === 'review' ? 'review' : issue.cup === 'raw' ? 'raw' : 'set';
  const shot = job && state === 'review' ? jobShot(job) : issue.cup;
  const art = cupShots[shot];
  return (
    <div className="wcq-cup" data-cup="" data-state={state}>
      <img key={shot} src={art.src} alt={art.alt} width={760} height={760} loading="lazy" decoding="async" />
      {live && job && state !== 'set' && state !== 'print' && (
        <>
          <span className="wcq-cup-tag">{art.label}</span>
          {state === 'raw' && !live.locked && (
            <button type="button" className="wcq-cup-go" onClick={live.onDispatch}>
              <AgentMark size={20} />
              交给{jobAgent}
            </button>
          )}
          {state === 'running' && (
            <output className="wcq-cup-run">
              <AgentMark size={16} />
              {jobAgent} · {jobStep(job)}
              <i style={{ '--v': jobProgress(job) } as Vars} />
            </output>
          )}
          {state === 'review' && (
            <>
              <figure className="wcq-cup-was">
                <img src={cupShots.raw.src} alt="" width={760} height={760} loading="lazy" decoding="async" />
                <figcaption>原片</figcaption>
              </figure>
              <div className="wcq-cup-ask">
                <b>待确认</b>
                <span>第 {job.take} 版</span>
                <button type="button" data-main="" onClick={live.onAdopt}>
                  采用
                </button>
                <button type="button" onClick={live.onRedo}>
                  再来一版
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/** 一页。n 是页码：1 封面，10 封底 */
function Page({ n, issue, live }: { n: number; issue: Issue; live?: Live }) {
  const side = n % 2 === 0 ? 'left' : 'right';
  const flags: Record<string, string | undefined> = {};
  let body: ReactNode;
  switch (n) {
    case 1:
      body = (
        <>
          <Art name="cover" className="wcq-bleed" />
          <h3 className="wcq-masthead">
            {issueInfo.name}
            <small>{issueInfo.latin}</small>
          </h3>
          <p className="wcq-issue">
            <b>{pad(issueInfo.no)}</b>
            <span>{issueInfo.season}</span>
          </p>
          <p className="wcq-theme">{issueInfo.theme}</p>
          <ul className="wcq-coverlines">
            {coverLines.map((line, i) => (
              <li key={line}>
                <i>{pad(4 + i * 2)}</i>
                {line}
              </li>
            ))}
          </ul>
          <p className="wcq-imprint">{issueInfo.brand}</p>
        </>
      );
      break;
    case 2:
      body = (
        <>
          <p className="wcq-kicker">卷首语</p>
          <h3 className="wcq-h1" style={{ top: 56 }}>
            {foreword.title}
          </h3>
          <i className="wcq-rule" style={{ left: 30, top: 108, width: 36 }} />
          <i className="wcq-dot" style={{ right: 34, top: 60, width: 30, height: 30 }} />
          <div className="wcq-fore">
            {foreword.body.map((text, i) => (
              <p className="wcq-body" data-drop={i === 0 || undefined} key={text}>
                {text}
              </p>
            ))}
            <p className="wcq-sign">— {foreword.sign}</p>
          </div>
          <dl className="wcq-colophon">
            {colophon.map(([role, name]) => (
              <div key={role} style={{ display: 'contents' }}>
                <dt>{role}</dt>
                <dd>{name}</dd>
              </div>
            ))}
          </dl>
        </>
      );
      break;
    case 3:
      body = (
        <>
          <p className="wcq-kicker">目录</p>
          <ol className="wcq-toc">
            {contents.map((item) => (
              <li key={item.page}>
                <b>{item.page}</b>
                <small>{item.kind}</small>
                <span>{item.title}</span>
              </li>
            ))}
          </ol>
          <div className="wcq-daybars">
            <p>
              <span>采摘九天</span>
              <span>3/28 — 4/5</span>
            </p>
            <DayBars />
          </div>
          <Art name="leaf" className="wcq-plate-leaf" />
        </>
      );
      break;
    case 4:
      flags['data-wide'] = issue.wide ? '' : undefined;
      flags['data-flat'] = issue.title === 'flat' ? '' : undefined;
      body = (
        <>
          <div className="wcq-pano">
            <Art name="pano" />
          </div>
          {issue.title === 'upright' ? (
            <div className="wcq-label">
              <h3>{feature.title}</h3>
              <p>{feature.sub}</p>
            </div>
          ) : (
            <div className="wcq-flat">
              <h3>{feature.title}</h3>
              <p>{feature.sub}</p>
            </div>
          )}
          <p className="wcq-deck" key={issue.wide ? 'wide' : 'page'}>
            {feature.deck}
          </p>
          <p className="wcq-byline">{feature.byline}</p>
          <div className="wcq-cols">
            <Passage id="lead" issue={issue} live={live} drop lift={issue.wide ? 50 : 0} />
            <Passage id="road" issue={issue} live={live} />
          </div>
        </>
      );
      break;
    case 5:
      flags['data-sidebar'] = issue.sidebar ? '' : undefined;
      body = (
        <>
          <div className="wcq-pano">
            <Art name="pano" />
          </div>
          <p className="wcq-caption" key={String(issue.caption)}>
            {issue.caption ? inline(captions.full, live) : captions.short}
          </p>
          <div className="wcq-pick">
            <Passage id="pick" issue={issue} live={live} />
          </div>
          <div className="wcq-chart">
            <p>
              <span>逐日鲜叶（公斤）</span>
              <span>最多一天 {maxKg}</span>
            </p>
            <DayBars />
            <p>
              <span>3/28</span>
              <span>4/5</span>
            </p>
          </div>
          {issue.sidebar && (
            <aside className="wcq-stats">
              <h4>这一季</h4>
              <dl>
                <div>
                  <dt>开采</dt>
                  <dd>
                    <Mark id="start" live={live} />
                  </dd>
                </div>
                <div>
                  <dt>采摘</dt>
                  <dd>
                    <Mark id="days" live={live} />
                  </dd>
                </div>
                <div>
                  <dt>鲜叶</dt>
                  <dd>
                    <Mark id="fresh" live={live} />
                  </dd>
                </div>
                <div>
                  <dt>海拔</dt>
                  <dd>
                    <Mark id="alt" live={live} text="820 米" />
                  </dd>
                </div>
              </dl>
            </aside>
          )}
        </>
      );
      break;
    case 6:
      body = (
        <>
          <p className="wcq-kicker">手艺</p>
          <h3 className="wcq-h1" style={{ top: 52 }}>
            {craft.title}
          </h3>
          <p className="wcq-pull">
            「<Mark id="slow" live={live} text={facts.slow.text.replace('。', '')} />」<small>{craft.who}</small>
          </p>
          <Art name="wok" className="wcq-wok" />
          <div className="wcq-fire">
            <Passage id="fire" issue={issue} live={live} />
          </div>
          <p className="wcq-fire-cap">{craft.caption}</p>
        </>
      );
      break;
    case 7:
      body = (
        <>
          <p className="wcq-kicker">图解</p>
          <h3 className="wcq-h1" style={{ top: 52, left: 26 }}>
            {craft.parts}
          </h3>
          <div className="wcq-specimen">
            <Art name="leaf" />
            {leafParts.map((part, i) => (
              <i key={part.name} style={{ left: part.at[0] + '%', top: part.at[1] + '%' }}>
                {i + 1}
              </i>
            ))}
          </div>
          <ol className="wcq-parts">
            {leafParts.map((part, i) => (
              <li key={part.name}>
                <i>{i + 1}</i>
                <span>{part.name}</span>
                <small>{part.note}</small>
              </li>
            ))}
          </ol>
          <section className="wcq-season">
            <h4>{craft.season}</h4>
            <dl>
              <div>
                <dt>鲜叶</dt>
                <dd>
                  <Mark id="fresh" live={live} text={facts.fresh.text.replace(' 公斤', '')} />
                  <small>公斤</small>
                </dd>
              </div>
              <div>
                <dt>干茶</dt>
                <dd>
                  <Mark id="dry" live={live} text={facts.dry.text.replace(' 公斤', '')} />
                  <small>公斤</small>
                </dd>
              </div>
              <div>
                <dt>鲜叶比干茶</dt>
                <dd>
                  <Mark id="ratio" live={live} text={facts.ratio.text.split(' ')[0]} />
                  <small>: 1</small>
                </dd>
              </div>
            </dl>
            <p>
              {sources.make.lines
                .slice(0, 3)
                .map((line) => `${line.at} ${line.cells[0]} → ${line.cells[1]}`)
                .join('　')}
              （鲜叶 → 干茶，公斤）
            </p>
          </section>
        </>
      );
      break;
    case 8:
      body = (
        <>
          <p className="wcq-kicker">器物</p>
          <CupFrame issue={issue} live={live} />
          <div className="wcq-ware">
            <h3>{ware.title}</h3>
            <p className="wcq-body">{ware.body}</p>
          </div>
          <ol className="wcq-steps">
            {brewSteps.map(([name, note], i) => (
              <li key={name}>
                <i>{pad(i + 1)}</i>
                {name}
                <small>{note}</small>
              </li>
            ))}
          </ol>
        </>
      );
      break;
    case 9:
      body = (
        <>
          <Art name="tins" className="wcq-tins" />
          <p className="wcq-kicker" style={{ top: 268, left: 26, right: 'auto' }}>
            上新
          </p>
          <h3 className="wcq-h1" style={{ top: 284, left: 26, fontSize: 24 }}>
            {ware.shelf}
          </h3>
          <ul className="wcq-teas">
            {teas.map((tea) => (
              <li key={tea.name}>
                <b>{tea.name}</b>
                <span>
                  {tea.spec} · {yuan(tea.price)}
                </span>
                <small>{tea.taste}</small>
              </li>
            ))}
          </ul>
          <p className="wcq-fine">
            头采绿茶已送检，
            <Mark id="clean" live={live} />。{ware.fine}
          </p>
        </>
      );
      break;
    default:
      body = (
        <>
          <Art name="back" className="wcq-bleed" />
          <p className="wcq-backline">{facts.slow.text}</p>
          <p className="wcq-backfoot">
            <span>
              {issueInfo.name} · 第 {issueInfo.no} 期 · {issueInfo.season}
            </span>
            <span>
              印 {issueInfo.print} 册 · 下一期：{issueInfo.next}
            </span>
          </p>
        </>
      );
  }
  return (
    <div className="wcq-page" data-side={side} data-n={n} data-live={live ? '' : undefined} {...flags}>
      {body}
      {n > 1 && n < issueInfo.pages && (
        <p className="wcq-folio">
          <b>{pad(n)}</b>
          <span>
            {issueInfo.name} · {issueInfo.season}
          </span>
        </p>
      )}
    </div>
  );
}

const Sheet = ({ n, issue, live }: { n: number; issue: Issue; live?: Live }) => (
  <div className="wcq-fit">
    <Page n={n} issue={issue} live={live} />
  </div>
);

// ---------------------------------------------------------------------------
// 排版台的状态
// ---------------------------------------------------------------------------

const FEATURE = spreadIndex('feature');
const WARE = spreadIndex('ware');
const cupNote = notes.find((note) => note.id === 'cup')!;

function useDesk(start: { wide?: boolean; picked?: ParaId | null }) {
  const [history, setHistory] = useState<History>(() =>
    start.wide ? commit(historyStart, applyNote(latest(historyStart).issue, 'wide'), '我', notes[0].what) : historyStart,
  );
  const [job, setJob] = useState<Job>(jobStart);
  const [at, setAt] = useState(FEATURE);
  const [picked, setPicked] = useState<ParaId | null>(start.picked ?? null);
  const [fact, setFact] = useState<FactId | null>(null);
  const [panel, setPanel] = useState<Panel>('notes');
  const [note, setNote] = useState<NoteId | null>(null);
  const [beat, setBeat] = useState<DeskCue | null>(null);

  // 交出去的配图在后台自己往前走，不占着别的操作
  useEffect(() => {
    if (job.state !== 'running') return;
    const timer = setInterval(() => setJob((old) => tickJob(old, 0.25)), 250);
    return () => clearInterval(timer);
  }, [job.state]);

  const locked = history.viewing !== null;
  const go = (index: number) => {
    const next = Math.min(spreads.length - 1, Math.max(0, index));
    setAt(next);
    setPicked((old) => (old && spreadOfPara(old) === spreads[next] ? old : null));
    setFact((old) => (old && spreads[next].facts.includes(old) ? old : null));
  };
  const dispatch = () => {
    setJob(dispatchJob);
    setBeat('hand');
  };

  return {
    history,
    job,
    at,
    picked,
    fact,
    panel,
    note,
    beat,
    locked,
    go,
    setPanel,
    setNote,
    pick(id: ParaId) {
      if (locked) return;
      setPicked(id);
      setBeat('rewrite');
    },
    unpick: () => setPicked(null),
    retone(tone: Tone) {
      if (picked) setHistory((old) => rewrite(old, picked, tone));
    },
    openFact(id: FactId) {
      setFact(id);
      setPanel('source');
      setBeat('source');
      const home = spreadIndex(spreadOfFact(id).id);
      if (!spreads[at].facts.includes(id)) go(home);
    },
    closeFact: () => setFact(null),
    actOnNote(id: NoteId) {
      const item = notes.find((entry) => entry.id === id)!;
      setNote(id);
      go(spreadIndex(item.spread));
      if (id === 'cup') return dispatch();
      setHistory((old) => commit(old, applyNote(latest(old).issue, id), '我', item.what));
    },
    dispatch,
    adopt() {
      setHistory((old) => {
        const now = viewVersion(old, null);
        return commit(now, { ...latest(now).issue, cup: jobShot(job) }, jobAgent, `${cupNote.what}（第 ${job.take} 版）`);
      });
      setJob(adoptJob);
    },
    redo: () => setJob(redoJob),
    view(n: number | null) {
      const target = history.versions.find((version) => version.n === n);
      const where = target && diffSpread(target.issue, latest(history).issue);
      setHistory((old) => viewVersion(old, n));
      setPicked(null);
      if (where) go(spreadIndex(where));
    },
    restore(n: number) {
      setHistory((old) => restoreVersion(old, n));
    },
    /** 页面上的几拍：把窗口摆到那一段 */
    play(cue: DeskCue) {
      setBeat(cue);
      setHistory((old) => viewVersion(old, null));
      if (cue === 'rewrite') {
        setAt(FEATURE);
        setPicked('lead');
        setFact(null);
        setPanel('notes');
      } else if (cue === 'source') {
        setAt(FEATURE);
        setPicked(null);
        setFact('late');
        setPanel('source');
      } else {
        setAt(WARE);
        setPicked(null);
        setFact(null);
        setPanel('notes');
        setNote('cup');
        // 这一拍就是把图交出去：没在办、也没有等确认的时候，替访客交一次
        if (job.state === 'idle' || job.state === 'adopted') setJob(dispatchJob);
      }
    },
  };
}

type DeskState = ReturnType<typeof useDesk>;

/** 把改写工具条摆到选中那一段的上面（或下面）。位置直接写到元素上，不进状态 */
function placeTools(spread: HTMLElement | null, bar: HTMLElement | null) {
  if (!spread || !bar) return;
  const para = spread.querySelector<HTMLElement>('[data-picked]');
  if (!para) return;
  const box = spread.getBoundingClientRect();
  const k = box.width / spread.offsetWidth || 1;
  const rects = para.getClientRects();
  const first = rects[0] ?? para.getBoundingClientRect();
  const x = (first.left - box.left) / k;
  // data-lift：这一段上面压着一行引言时，工具条再往上让一让，别盖住它
  const above = (first.top - box.top) / k - bar.offsetHeight - 9 - Number(para.dataset.lift ?? 0);
  const below = (first.bottom - box.top) / k + 9;
  const left = Math.min(Math.max(6, x - 6), spread.offsetWidth - bar.offsetWidth - 6);
  bar.style.left = left + 'px';
  bar.style.top = (above < 4 ? below : above) + 'px';
}

const sourceIcon: Record<Source['kind'], GlyphName> = { audio: 'mic', sheet: 'table', doc: 'doc', report: 'shield' };

/** 把一行里对得上的原话标出来 */
function proofIn(text: string, proof: string | null) {
  const index = proof ? text.indexOf(proof) : -1;
  if (index < 0 || !proof) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{proof}</mark>
      {text.slice(index + proof.length)}
    </>
  );
}

const seconds = (at: string) => {
  const [minute, second] = at.split(':').map(Number);
  return minute * 60 + second;
};
const WAVE = Array.from({ length: 64 }, (_, i) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return 0.22 + (v - Math.floor(v)) * 0.78;
});

function SourceBody({ source, hit, proof }: { source: Source; hit: SourceLine; proof: string }) {
  if (source.kind === 'audio') {
    const where = Math.round((seconds(hit.at) / (18 * 60)) * WAVE.length);
    return (
      <>
        <div className="wcq-wave" aria-hidden="true">
          {WAVE.map((v, i) => (
            <i key={i} data-on={Math.abs(i - where) <= 1 || undefined} style={{ '--v': v } as Vars} />
          ))}
        </div>
        <ol className="wcq-lines">
          {source.lines.map((line) => (
            <li key={line.id} data-hit={line === hit || undefined}>
              <time>{line.at}</time>
              <span>
                <b>{line.cells[0]}</b>
                {proofIn(line.cells[1], line === hit ? proof : null)}
              </span>
            </li>
          ))}
        </ol>
      </>
    );
  }
  if (source.kind === 'doc')
    return (
      <ul className="wcq-lines">
        {source.lines.map((line) => (
          <li key={line.id} data-doc="" data-hit={line === hit || undefined}>
            <i>{line.at}</i>
            <span>{proofIn(line.cells[0], line === hit ? proof : null)}</span>
          </li>
        ))}
      </ul>
    );
  const head = source.head ?? [];
  // 原话落在这一行的哪一格：先看行名，再看各格
  const cellOf = (line: SourceLine) => (line.at.includes(proof) ? -1 : line.cells.findIndex((cell) => cell.includes(proof)));
  return (
    <table className="wcq-grid">
      <thead>
        <tr>
          {head.map((name) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {source.lines.map((line) => {
          const on = line === hit;
          const cell = on ? cellOf(line) : -2;
          return (
            <tr key={line.id} data-hit={on || undefined}>
              <th scope="row">{proofIn(line.at, cell === -1 ? proof : null)}</th>
              {line.cells.map((text, i) => (
                <td key={i} colSpan={line.cells.length === 1 ? head.length - 1 : undefined}>
                  {proofIn(text, cell === i ? proof : null)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function SourcePane({ desk }: { desk: DeskState }) {
  const pane = useRef<HTMLDivElement>(null);
  const spread = spreads[desk.at];
  const found = desk.fact ? resolveFact(desk.fact) : null;
  // 原件里对上的那一行滚到看得见的地方（只滚这一栏，不动页面）
  useEffect(() => {
    const box = pane.current;
    const line = box?.querySelector<HTMLElement>('[data-hit]');
    if (!box || !line) return;
    const k = box.getBoundingClientRect().height / box.offsetHeight || 1;
    const top = (line.getBoundingClientRect().top - box.getBoundingClientRect().top) / k + box.scrollTop;
    const seen = top > box.scrollTop + 70 && top + line.offsetHeight < box.scrollTop + box.clientHeight - 12;
    if (!seen) box.scrollTop = Math.max(0, top - 150);
  }, [desk.fact]);
  const list = (
    <ul className="wcq-facts">
      {spread.facts.map((id) => (
        <li key={id}>
          <button type="button" aria-pressed={desk.fact === id} onClick={() => desk.openFact(id)}>
            <span>{facts[id].text}</span>
            <small>{sources[facts[id].source].name}</small>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="wcq-pane" ref={pane} role="tabpanel" aria-label="出处">
      {found ? (
        <>
          <div className="wcq-src-head">
            <span>
              <Glyph name={sourceIcon[found.source.kind]} size={15} />
            </span>
            <b>{found.source.name}</b>
            <small>项目资料 · {found.source.note}</small>
          </div>
          <SourceBody source={found.source} hit={found.line} proof={found.fact.proof} />
          <h5>这个跨页的出处 · {spread.facts.length} 处</h5>
          {list}
        </>
      ) : spread.facts.length ? (
        <>
          <p className="wcq-empty">这个跨页有 {spread.facts.length} 处数字和引文，每一处都指回项目资料里的一行。</p>
          {list}
        </>
      ) : (
        <p className="wcq-empty">这个跨页没有需要出处的数字。</p>
      )}
    </div>
  );
}

function NotesPane({ desk, issue, onAct }: { desk: DeskState; issue: Issue; onAct: (id: NoteId) => void }) {
  return (
    <div className="wcq-pane" role="tabpanel" aria-label="批注">
      <ul className="wcq-notes">
        {notes.map((item) => {
          const done = noteDone(issue, item.id);
          const busy = item.id === 'cup' && (desk.job.state === 'running' || desk.job.state === 'review');
          return (
            <li className="wcq-note" key={item.id} data-on={desk.note === item.id || undefined}>
              <header>
                <Avatar id={item.who} size={22} />
                <b>{item.name}</b>
                <span>{item.role}</span>
                <button
                  type="button"
                  aria-label={`去第 ${item.page} 页看这条批注`}
                  onClick={() => {
                    desk.setNote(item.id);
                    desk.go(spreadIndex(item.spread));
                  }}
                >
                  {pad(item.page)} 页
                </button>
              </header>
              <p>{item.text}</p>
              {done ? (
                <footer>
                  <Glyph name="check" size={13} />
                  {item.done}
                </footer>
              ) : busy ? (
                <footer data-wait="">
                  {desk.job.state === 'running'
                    ? `${jobAgent}在办 · ${Math.round(jobProgress(desk.job) * 100)}%`
                    : '办完了，等你在版面上看一眼'}
                </footer>
              ) : (
                <footer>
                  <button type="button" className="wcq-act" disabled={desk.locked} onClick={() => onAct(item.id)}>
                    {item.action}
                  </button>
                </footer>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function VersionsPane({ desk }: { desk: DeskState }) {
  const now = latest(desk.history);
  return (
    <div className="wcq-pane" role="tabpanel" aria-label="版本">
      <ol className="wcq-vers">
        {desk.history.versions.toReversed().map((version) => {
          const current = version.n === now.n;
          const on = desk.history.viewing === version.n || (current && !desk.locked);
          return (
            <li className="wcq-ver" key={version.n} data-on={on || undefined}>
              <button type="button" aria-pressed={on} onClick={() => desk.view(current ? null : version.n)}>
                <i>v{version.n}</i>
                <span>
                  {version.what}
                  {current && <em>现在</em>}
                </span>
                <small>
                  {version.who} · {version.when}
                </small>
              </button>
              {desk.history.viewing === version.n && (
                <div>
                  <button type="button" className="wcq-act" onClick={() => desk.restore(version.n)}>
                    恢复这一版
                  </button>
                  <button type="button" className="wcq-act" data-ghost="" onClick={() => desk.view(null)}>
                    回到现在
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const TOOLS_AT: CSSProperties = { left: 24, top: 236 };

function Desk({ desk, onBeat }: { desk: DeskState; onBeat?: (cue: DeskCue) => void }) {
  const spreadRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const anchor = useId() + 'side';
  const version = shownVersion(desk.history);
  const issue = version.issue;
  const spread = spreads[desk.at];
  const now = latest(desk.history);
  const single = spread.pages[0] === null ? 'right' : spread.pages[1] === null ? 'left' : undefined;
  const pickedHere = desk.picked && !desk.locked && spreadOfPara(desk.picked) === spread ? desk.picked : null;
  const openNotes = notes.filter((item) => !noteDone(issue, item.id));

  // 工具条跟着选中的那一段走：每次渲染后量一次，字体到位和窗口变宽窄时再量一次
  useLayoutEffect(() => placeTools(spreadRef.current, toolsRef.current));
  useEffect(() => {
    const again = () => placeTools(spreadRef.current, toolsRef.current);
    window.addEventListener('resize', again);
    void document.fonts?.ready.then(again);
    return () => window.removeEventListener('resize', again);
  }, []);

  const tell = (cue: DeskCue) => onBeat?.(cue);
  const live: Live = {
    anchor,
    picked: pickedHere,
    fact: desk.fact,
    locked: desk.locked,
    job: desk.job,
    onPick: (id) => {
      desk.pick(id);
      tell('rewrite');
    },
    onFact: (id) => {
      desk.openFact(id);
      tell('source');
    },
    onDispatch: () => {
      desk.dispatch();
      tell('hand');
    },
    onAdopt: () => desk.adopt(),
    onRedo: () => desk.redo(),
  };
  // 点到一段正文上就选中它；点在事实或按钮上各归各的
  const onSpreadClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    if (target.closest('a, button, .wcq-tools')) return;
    const para = target.closest<HTMLElement>('[data-para]');
    if (para) live.onPick(para.dataset.para as ParaId);
    else desk.unpick();
  };
  const tone = pickedHere ? issue.tones[pickedHere] : 'plain';
  const kept = pickedHere ? factsIn(paras[pickedHere].tones[tone]).length : 0;
  const seg = (id: Panel, label: string, count: number) => (
    <button type="button" role="tab" aria-selected={desk.panel === id} onClick={() => desk.setPanel(id)}>
      {label}
      {count > 0 && <em>{count}</em>}
    </button>
  );

  return (
    <div className="wcq wcq-desk" data-beat={desk.beat ?? undefined} data-locked={desk.locked || undefined}>
      <aside className="wcq-rail" aria-label="这一期的跨页">
        <ol className="wcq-thumbs">
          {spreads.map((item, i) => (
            <li key={item.id}>
              <button type="button" aria-current={i === desk.at || undefined} aria-label={`${item.folio} ${item.name}`} onClick={() => desk.go(i)}>
                <span className="wcq-mini" aria-hidden="true" inert>
                  {item.pages.map((n, k) => (
                    <span key={k}>{n && <Sheet n={n} issue={issue} />}</span>
                  ))}
                </span>
                <small>
                  {item.folio}
                  {openNotes.some((entry) => entry.spread === item.id) && <i />}
                </small>
              </button>
            </li>
          ))}
        </ol>
        <section className="wcq-jobs" aria-live="polite">
          <h5>{desk.job.state === 'adopted' ? '办完' : desk.job.state === 'review' ? '待确认' : '在办'}</h5>
          {desk.job.state === 'idle' ? (
            <p>没有在办的</p>
          ) : (
            <button type="button" className="wcq-job" data-state={desk.job.state} onClick={() => desk.go(WARE)}>
              <AgentMark size={18} />
              <b>{jobName}</b>
              <span>{jobLine(desk.job)}</span>
              {desk.job.state === 'running' && <i style={{ '--v': jobProgress(desk.job) } as Vars} />}
            </button>
          )}
        </section>
      </aside>

      <div className="wcq-board">
        <div className="wcq-bar">
          <button type="button" className="wcq-step" aria-label="上一个跨页" disabled={desk.at === 0} onClick={() => desk.go(desk.at - 1)}>
            <Glyph name="arrow-left" size={14} />
          </button>
          <b>
            {spread.folio}
            <span>{spread.name}</span>
          </b>
          <button
            type="button"
            className="wcq-step"
            aria-label="下一个跨页"
            disabled={desk.at === spreads.length - 1}
            onClick={() => desk.go(desk.at + 1)}
          >
            <Glyph name="arrow-right" size={14} />
          </button>
          <span className="wcq-bar-end">
            {desk.locked ? (
              <>
                <span className="wcq-past">
                  正在看 v{version.n} · {version.when}
                </span>
                <button type="button" className="wcq-chip" data-main="" onClick={() => desk.restore(version.n)}>
                  恢复这一版
                </button>
                <button type="button" className="wcq-chip" onClick={() => desk.view(null)}>
                  回到现在
                </button>
              </>
            ) : (
              <button type="button" className="wcq-chip" onClick={() => desk.setPanel('versions')}>
                <Glyph name="clock" size={12} />v{now.n} · {now.when}
              </button>
            )}
          </span>
        </div>
        <div className="wcq-table">
          <div className="wcq-spread" ref={spreadRef} role="presentation" data-single={single} onClick={onSpreadClick}>
            {spread.pages.map(
              (n, k) =>
                n && (
                  <div className="wcq-sheet" key={n} data-side={k ? 'right' : 'left'}>
                    <Sheet n={n} issue={issue} live={live} />
                    {notes.map(
                      (item, i) =>
                        item.page === n && (
                          <button
                            key={item.id}
                            type="button"
                            className="wcq-pin"
                            style={{ left: item.at[0] + '%', top: item.at[1] + '%' }}
                            aria-label={`${item.name}的批注`}
                            aria-pressed={desk.note === item.id && desk.panel === 'notes'}
                            data-done={noteDone(issue, item.id) || undefined}
                            onClick={() => {
                              desk.setPanel('notes');
                              desk.setNote(item.id);
                            }}
                          >
                            {i + 1}
                          </button>
                        ),
                    )}
                  </div>
                ),
            )}
            {pickedHere && (
              <div className="wcq-tools" ref={toolsRef} role="toolbar" aria-label="改写这一段" style={TOOLS_AT}>
                {tones.map((item) => (
                  <button key={item.id} type="button" aria-pressed={tone === item.id} onClick={() => desk.retone(item.id)}>
                    {item.label}
                  </button>
                ))}
                <i />
                <button type="button" disabled={tone === 'plain'} onClick={() => desk.retone('plain')}>
                  <Glyph name="undo" size={13} />
                  {toneUndo}
                </button>
                <small>{kept ? `${kept} 处出处没动` : '这一段没有数字'}</small>
              </div>
            )}
          </div>
        </div>
      </div>

      <aside className="wcq-side" id={anchor} aria-label="批注、出处和版本">
        <div className="wcq-seg" role="tablist">
          {seg('notes', '批注', openNotes.length)}
          {seg('source', '出处', spread.facts.length)}
          {seg('versions', '版本', 0)}
        </div>
        {desk.panel === 'notes' && (
          <NotesPane
            desk={desk}
            issue={issue}
            onAct={(id) => {
              desk.actOnNote(id);
              if (id === 'cup') tell('hand');
            }}
          />
        )}
        {desk.panel === 'source' && <SourcePane desk={desk} />}
        {desk.panel === 'versions' && <VersionsPane desk={desk} />}
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 成品：一本能翻的刊物。五张纸，一张纸正反两页
// ---------------------------------------------------------------------------

function Book({ issue }: { issue: Issue }) {
  const [view, setView] = useState(0);
  const [from, setFrom] = useState(0);
  const [saved, setSaved] = useState(false);
  const touched = useRef(false);

  const turn = (target: number) => {
    const next = flipTo(target, 0);
    if (next === view) return;
    setFrom(view);
    setView(next);
  };
  const step = (by: number) => {
    touched.current = true;
    turn(view + by);
  };

  // 到场先自己翻开两页，落在专题上；有人动过就不再代劳，减少动态时不翻
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = [1, 2].map((to) =>
      setTimeout(() => {
        if (touched.current) return;
        setFrom(to - 1);
        setView(to);
      }, 500 + to * 1150),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  };
  const spread = spreads[view];
  const at = view === 0 ? 'front' : view === BOOK_VIEWS - 1 ? 'end' : undefined;
  const single = Math.abs(view - from) === 1;
  const forward = view > from;

  return (
    <div className="wcq wcq-room" role="presentation" onKeyDown={onKey}>
      <div className="wcq-stand">
        <div className="wcq-book" data-at={at} aria-label={`《${issueInfo.name}》${issueInfo.season}成品`}>
          <i className="wcq-pile" data-side="left" data-on={view > 0 || undefined} />
          <i className="wcq-pile" data-side="right" data-on={view < BOOK_VIEWS - 1 || undefined} />
          {Array.from({ length: BOOK_LEAVES }, (_, leaf) => {
            const turned = leafTurned(view, leaf);
            const moved = turned !== leafTurned(from, leaf);
            // 一次翻好几张时一张接一张地起：往后翻先起上面的，往前翻先起最后翻过去的
            const order = moved ? (forward ? leaf - from : from - 1 - leaf) : 0;
            return (
              <div
                className="wcq-leaf"
                key={leaf}
                data-turned={turned || undefined}
                data-turning={(moved && single) || undefined}
                style={{ '--i': leaf, '--d': order } as Vars}
              >
                <div className="wcq-face" data-face="front">
                  <Sheet n={leaf * 2 + 1} issue={issue} />
                </div>
                <div className="wcq-face" data-face="back">
                  <Sheet n={leaf * 2 + 2} issue={issue} />
                </div>
              </div>
            );
          })}
          {view > 0 && <button type="button" className="wcq-hit" data-side="left" aria-label="往前翻一页" onClick={() => step(-1)} />}
          {view < BOOK_VIEWS - 1 && (
            <button type="button" className="wcq-hit" data-side="right" aria-label="往后翻一页" onClick={() => step(1)} />
          )}
        </div>
      </div>
      <div className="wcq-shelf">
        <button type="button" className="wcq-step" aria-label="上一页" disabled={view === 0} onClick={() => step(-1)}>
          <Glyph name="arrow-left" size={14} />
        </button>
        <b aria-live="polite">
          {spread.folio}
          <span>{spread.name}</span>
        </b>
        <button type="button" className="wcq-step" aria-label="下一页" disabled={view === BOOK_VIEWS - 1} onClick={() => step(1)}>
          <Glyph name="arrow-right" size={14} />
        </button>
        <span className="wcq-dots">
          {spreads.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`翻到${item.folio}`}
              aria-current={i === view || undefined}
              onClick={() => {
                touched.current = true;
                turn(i);
              }}
            />
          ))}
        </span>
        <span className="wcq-save">
          {saved ? (
            <output className="wcq-saved">
              <Glyph name="check" size={13} />
              已存到项目资料
              <small>
                {issueInfo.file} · {issueInfo.pages} 页 · 示意
              </small>
            </output>
          ) : (
            <button type="button" className="wcq-chip" onClick={() => setSaved(true)}>
              <Glyph name="file" size={12} />
              存一份 PDF 到项目资料
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 对外：这一幕，和开屏主舞台上的那一张
// ---------------------------------------------------------------------------

const TABS = [
  { id: 'home', label: '项目主页', icon: 'home' },
  { id: 'desk', label: quarterlyTabs.desk, icon: 'book' },
  { id: 'book', label: quarterlyTabs.book, icon: 'eye' },
] as const;

export function QuarterlyAct() {
  const [cue, setCue] = useState<QuarterlyCue>('rewrite');
  const [deskCue, setDeskCue] = useState<DeskCue>('rewrite');
  const [shell, setShell] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const desk = useDesk({ picked: 'lead' });

  const play = (id: string) => {
    const next = id as QuarterlyCue;
    setCue(next);
    if (next !== 'book') {
      setDeskCue(next);
      desk.play(next);
    }
    // 外壳正开着自己的页面（项目主页、插件页）时，换一只干净的外壳，让这一拍落在眼前
    if (!body.current?.isConnected) setShell((old) => old + 1);
  };
  const tab = cue === 'book' ? 'book' : 'desk';

  return (
    <CaseAct meta={quarterlyMeta} cue={cue} onCue={play}>
      <Workbench
        key={shell}
        world={quarterlyWorld}
        label={quarterlyMeta.windowLabel}
        prompt={quarterlyPrompts[cue]}
        tabs={TABS}
        active={tab}
        setDressing={['home']}
        onTab={(id) => setCue(id === 'book' ? 'book' : deskCue)}
      >
        <div ref={body} style={{ display: 'contents' }}>
          {tab === 'book' ? (
            <Book issue={finishIssue(latest(desk.history).issue)} />
          ) : (
            <Desk
              desk={desk}
              onBeat={(next) => {
                setCue(next);
                setDeskCue(next);
              }}
            />
          )}
        </div>
      </Workbench>
    </CaseAct>
  );
}

/** 开屏主舞台上的「季刊」页签：排版台落定的样子，专题跨页摊开，全景已经跨过订口 */
export function QuarterlyHero() {
  const desk = useDesk({ wide: true });
  return <Desk desk={desk} />;
}
