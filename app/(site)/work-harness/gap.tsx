import { invitation } from '../../../content/site/work-harness';
import {
  forks,
  gaps,
  lanes,
  steps,
  type LaneId,
} from '../../../content/site/work-harness-run';
import type { Vars } from '../../_site/ui';
import { Photo } from './parts';

// 屏 2「行业缺的那把尺子」：全页唯一一屏满幅深色。海边看望远镜的人，镜筒里只有那张明信片；
// 底下是那件委托的十四步，和一把只在最后一格有刻度的尺子。
// 这一屏钉在视口里再走一段（原生滚动，读全站钩子写的 --pin）：取景框从成品拉开到框住整条，
// 尺子上的刻度从右往左刻成四道。没有 JS 与减少动态时不钉，直接停在刻好的样子。

const bad = Object.fromEntries(
  (Object.keys(forks) as LaneId[]).map((lane) => [forks[lane].step, lane]),
) as Record<number, LaneId>;
// 四句话从左到右依次矮一级，窄屏上排成一道阶梯
const level = { auth: 4, deliver: 3, adapt: 2, hand: 1 } as const;
// 窄屏只留七个点：首尾、四处问题，和中间一步
const kept = steps
  .map((_, index) => index)
  .filter(
    (index) =>
      bad[index + 1] ||
      index === 0 ||
      index === 10 ||
      index === steps.length - 1,
  );

export function Gap() {
  return (
    <section
      className="m-wh-screen m-wh-gap"
      data-scene
      aria-labelledby="wh-gap-title"
    >
      <div className="m-wh-gap-stick" data-tone="film">
        <Photo
          name="ex-viewer"
          sizes="(max-width: 780px) 160vw, 100vw"
          className="m-wh-gap-photo"
        />
        <span className="m-wh-gap-tint" aria-hidden="true" />
        <div className="m-wh-wrap m-wh-gap-in">
          <header className="m-wh-gap-say">
            <h2 id="wh-gap-title">
              <span data-reveal>到今天，还没有一把成熟、权威的尺子，</span>
              <span data-reveal style={{ '--delay': '160ms' } as Vars}>
                量得出 AI 在多人工作现场靠不靠谱。
              </span>
            </h2>
            <p data-reveal style={{ '--delay': '320ms' } as Vars}>
              <b>
                我们想推出 <span lang="en">Work Harness Benchmark</span>
                ，让整个行业有一套共同的标准，
              </b>
              衡量不同 AI 助手与人协作、完成工作的能力。
            </p>
          </header>
          <span className="m-note m-wh-gap-note">示意</span>

          {/* 镜筒里只有它：一条视线，落在成品上 */}
          <i className="m-wh-gap-sight" aria-hidden="true" />
          <div className="m-wh-gap-product" aria-hidden="true">
            <Photo name="ex-shore-person" sizes="120px" />
            <span>{invitation.name} · 邀请函</span>
          </div>
          <i className="m-wh-gap-drop" aria-hidden="true" />

          <div className="m-wh-gap-band">
            <ol className="m-wh-gap-steps">
              {steps.map((step, index) => {
                const lane = bad[index + 1];
                return (
                  <li
                    key={step.time}
                    data-bad={lane ? '' : undefined}
                    data-end={index === steps.length - 1 ? '' : undefined}
                    data-keep={kept.includes(index) ? '' : undefined}
                    style={lane ? ({ '--lv': level[lane] } as Vars) : undefined}
                  >
                    <i aria-hidden="true" />
                    {lane ? <span>{gaps[lane]}</span> : null}
                    {index === steps.length - 1 ? (
                      <span className="sr-only">成品</span>
                    ) : null}
                  </li>
                );
              })}
            </ol>
            <div className="m-wh-gap-ruler" aria-hidden="true">
              <p>这一段还没有刻度</p>
              <div className="m-wh-gap-rows">
                {lanes.map(({ id, name }) => (
                  <div key={id}>
                    <b>{name}</b>
                    <i
                      style={
                        {
                          '--x': (forks[id].step - 0.5) / steps.length,
                          '--xm':
                            (kept.indexOf(forks[id].step - 1) + 0.5) /
                            kept.length,
                        } as Vars
                      }
                    />
                  </div>
                ))}
              </div>
              <span className="m-wh-gap-only">成品分</span>
            </div>
            <div className="m-wh-gap-under">
              <p>
                工作里：几个人，中途改口，各有授权，还要交接。
                <small>
                  漂亮的成品背后，返工落在另一个人身上。
                  <em>交付、应变、授权、交接，四道刻度一起读。</em>
                </small>
              </p>
              <p>跑分里：一个人，一次出答案，看成品。</p>
            </div>
          </div>

          <div className="m-wh-gap-finder" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <em>
              跑分的取景框
              <span>
                {' '}
                → <span lang="en">Work Harness Benchmark</span> 要量的范围
              </span>
            </em>
          </div>
        </div>
      </div>
    </section>
  );
}
