'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  chapters,
  examples,
  type Example,
} from '../../../content/site/work-desktop';
import { WorkWindow } from '../../_site/work-window';
import { Backdrop } from './work-art';
import { Brief, Builder, planFor, Review } from './work-scenes';
import { FeedbackMap, overview, type MapView } from './feedback-map';
import { Forecast, baseline, type Assumptions } from './forecast';
import { handoff } from './handoff';

import {
  boundaries,
  chapterFor,
  firstBeat,
  readProgress,
  stepPosition,
} from './timeline';

function useDemo() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(0);
  const chapter = chapterFor(beat);
  const position = useRef(0);
  const play = useRef(false);

  // 停在设计稿上，只演完这一次生成。既不移动页面，也不替访客修改、安装或授权。
  function enter(next: number, manual = false) {
    if (!manual && next === position.current) return;
    play.current = next === firstBeat[1] && (manual || next > position.current);
    position.current = next;
    setBeat(next);
  }

  useEffect(() => {
    if (
      beat !== firstBeat[1] ||
      !play.current ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const timer = window.setTimeout(() => {
      const frame = stage.current;
      if (!frame || !play.current || document.hidden) return;
      // 停在按钮上或用键盘阅读时，不在手下替换控件。
      if (
        frame.querySelector(
          ':is(.m-d-install, .m-ww-input):is(:hover, :focus-visible)',
        )
      )
        return;
      setBeat(firstBeat[1] + 1);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [beat]);

  function range() {
    const holder = track.current;
    const pinned = stage.current;
    if (!holder || !pinned) return;
    const travel = holder.offsetHeight - pinned.offsetHeight;
    if (travel <= 0) return;
    const { position, top } = getComputedStyle(pinned);
    if (position !== 'sticky') return;
    return {
      travel,
      offset: holder.getBoundingClientRect().top - parseFloat(top),
    };
  }

  useEffect(() => {
    const holder = track.current;
    const pinned = stage.current;
    if (!holder || !pinned) return;
    holder.dataset.ready = '';
    let frame = 0;
    const measure = () => {
      frame = 0;
      const bounds = range();
      if (!bounds) return;
      const { progress, beat } = readProgress(bounds.offset, bounds.travel);
      pinned.style.setProperty('--flow', String(progress));
      enter(beat);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(queue);
    ro.observe(holder);
    ro.observe(pinned);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    measure();
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(frame);
      ro.disconnect();
      delete holder.dataset.ready;
    };
  }, []);
  function go(next: number) {
    const bounds = range();
    const target = stepPosition(next);
    if (bounds)
      window.scrollBy({
        top: bounds.offset + (bounds.travel * target) / 3,
        behavior: 'instant',
      });
    else stage.current?.style.setProperty('--flow', String(target));
    enter(next, true);
  }
  return { track, stage, chapter, beat, go };
}

// 三张纸各有自己的位置。离场的纸可以完成退场动画，但立即交还键盘与点击。
function Sheet({
  distance,
  children,
}: {
  distance: number;
  children: ReactNode;
}) {
  return (
    <div
      className="m-d-sheet"
      data-place={distance < 0 ? 'past' : distance > 0 ? 'next' : 'here'}
      aria-hidden={distance !== 0}
      inert={distance !== 0}
    >
      {children}
    </div>
  );
}

export function Studio({ example }: { example: Example }) {
  const { track, stage, chapter, beat, go } = useDemo();
  const sample = examples[example];
  return (
    <section
      className="m-d-track"
      ref={track}
      aria-label={sample.name + '工作台示意'}
    >
      <div className="m-d-stage" ref={stage} data-beat={beat}>
        <div className="m-d-field">
          <Backdrop />
          <Workspace example={example} beat={beat} go={go} />
        </div>
        <div className="m-d-captions">
          <div className="m-d-story" aria-live="polite" aria-atomic="true">
            {chapters.map(({ title }, i) => (
              <div key={title} data-active={i === chapter}>
                <h2>{title}</h2>
                <p>{sample.captions[i]}</p>
              </div>
            ))}
          </div>
          <fieldset className="m-d-switch" aria-label="切换演示章节">
            {chapters.map(({ label }, i) => (
              <button
                type="button"
                aria-pressed={i === chapter}
                key={label}
                onClick={() => go(firstBeat[i])}
              >
                {label}
                <span
                  aria-hidden="true"
                  style={{
                    transform:
                      'scaleX(clamp(0, (var(--flow) - ' +
                      boundaries[i] +
                      ') / ' +
                      (boundaries[i + 1] - boundaries[i]) +
                      ', 1))',
                  }}
                />
              </button>
            ))}
          </fieldset>
        </div>
      </div>
    </section>
  );
}

const allFeedback = overview(false);
const returningFeedback = overview(true);
const earlyPayment = { ...baseline, early: 8 };

export function Workspace({
  example,
  beat,
  go,
}: {
  example: Example;
  beat: number;
  go: (next: number) => void;
}) {
  const chapter = chapterFor(beat);
  const sample = examples[example];
  const feedback = example === 'feedback';
  const [picked, setPicked] = useState<number | null>();
  const [map, setMap] = useState<MapView>();
  const [projection, setProjection] = useState<Assumptions>();
  const [kept, setKept] = useState(false);
  const [customized, setCustomized] = useState(false);
  const [inspecting, setInspecting] = useState<number>();
  const [mask, setMask] = useState(3);
  const [done, setDone] = useState(false);

  // 只在访客还没接手时随演示切换。亲手调过的参数与审阅选择不受滚动方向影响。
  const source = picked === undefined ? (beat === 0 ? null : 2) : picked;
  const view = map ?? (beat >= 4 ? returningFeedback : allFeedback);
  const terms = projection ?? (beat >= 4 ? earlyPayment : baseline);
  const draft = beat <= 2;
  const ready = beat >= 5 || kept;
  const installed = kept;
  const plan = planFor(example, view, terms);
  const focus = inspecting ?? Math.max(0, beat - 6);
  const count = plan.rows.filter((_, i) => mask & (1 << i)).length;

  const revise = useCallback(() => {
    setDone(false);
    setMask(3);
    setInspecting(undefined);
  }, []);

  // 审阅过的内容一旦改变，原来的授权不再适用。回看初版时也与最终草稿比。
  const canRefine = (beat <= 3 || kept) && !customized;
  const reviewed = map ?? returningFeedback;
  const choose = useCallback(
    (value: MapView) => {
      if (
        value.returning !== reviewed.returning ||
        value.topic !== reviewed.topic
      )
        revise();
      if (!canRefine) setCustomized(true);
      setMap(value);
    },
    [canRefine, reviewed.returning, reviewed.topic, revise],
  );

  function install() {
    if (done || (beat < 4 && (feedback ? !map : !projection))) revise();
    if (beat >= 4) setCustomized(true);
    setMap(view);
    setProjection(terms);
    setKept(true);
  }

  // 预览先用第一版。第二句要求才把筛选或新的滑块做进工具。
  const refine =
    !draft && canRefine
      ? () => {
          revise();
          setCustomized(true);
          if (feedback) setMap(returningFeedback);
          else setProjection({ ...terms, early: 8 });
          if (beat === 3) go(4);
        }
      : undefined;

  const brief =
    source === null
      ? {
          prompt: feedback
            ? '看看老客户的回访原话。'
            : '打开客户的付款确认邮件。',
          action: () => setPicked(2),
        }
      : {
          prompt: sample.prompt,
          action: () => go(2),
        };
  const generate = () => go(3);
  const builder = draft
    ? {
        prompt: feedback
          ? '按主题归类，生成可点击的地图。'
          : '用这三份资料生成回款推演器。',
        action: generate,
      }
    : ready
      ? {
          prompt: feedback
            ? '按现在的选择，拟好跟进任务和回复。'
            : '把这次推演写进周报，发出前让我看。',
          action: () => go(6),
        }
      : refine
        ? {
            prompt: sample.change,
            action: refine,
          }
        : {
            prompt: '装进当前项目，下次接着用。',
            action: install,
          };
  const review = done
    ? { prompt: '重新选择要交给 AI 的操作', action: revise }
    : {
        prompt: count
          ? '确认所选 ' +
            count +
            ' 项' +
            (mask & 4 ? '，含对外发送' : '，跳过其余操作')
          : '全部跳过，保留草稿',
        action: () => setDone(true),
      };
  const composer = [brief, builder, review][chapter];
  const label = useRef<HTMLSpanElement>(null);
  const previous = useRef({ beat, prompt: composer.prompt });
  useLayoutEffect(() => {
    const current = { beat, prompt: composer.prompt };
    const last = previous.current;
    previous.current = current;
    if (chapterFor(last.beat) !== chapterFor(beat)) {
      return handoff(label.current, last, current);
    }
  }, [beat, composer.prompt]);

  return (
    <>
      <WorkWindow
        title={sample.name}
        tab={
          chapter === 1 && installed && !draft
            ? sample.tool
            : chapters[chapter].tab
        }
        prompt={composer.prompt}
        onAction={composer.action}
        attention={(chapter === 2 && !done) || (chapter === 0 && beat > 0)}
      >
        <Sheet distance={-chapter}>
          <Brief example={example} source={source} inspect={setPicked} />
        </Sheet>
        <Sheet distance={1 - chapter}>
          {beat > 0 && (
            <Builder
              example={example}
              draft={draft}
              ready={ready}
              installed={installed}
              install={install}
              generate={generate}
              replay={() => go(2)}
            >
              {feedback ? (
                <FeedbackMap
                  draft={draft}
                  view={view}
                  refine={refine}
                  choose={choose}
                />
              ) : (
                <Forecast
                  draft={draft}
                  value={terms}
                  refine={refine}
                  change={(value) => {
                    revise();
                    if (!refine) setCustomized(true);
                    setProjection(value);
                  }}
                />
              )}
            </Builder>
          )}
        </Sheet>
        <Sheet distance={2 - chapter}>
          {beat >= 5 && (
            <Review
              plan={plan}
              mask={mask}
              done={done}
              toggle={(i) => {
                setMask((old) => old ^ (1 << i));
                setInspecting(i);
              }}
              focus={focus}
              inspect={setInspecting}
            />
          )}
        </Sheet>
      </WorkWindow>
      <span className="m-d-handoff" aria-hidden="true" ref={label} />
    </>
  );
}
