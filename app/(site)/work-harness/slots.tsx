'use client';

import { next } from '../../../content/site/work-harness-pack';
import { contactHref, productHref } from '../../_site/routes';
import { Btn, More, type Vars } from '../../_site/ui';

// 屏 8「之后会放在这里」：一面浅墙，三只挂好的空画框，各配一张展签。
// 题包、横评、实验报告都还没有公开：画框里只有斜纹和一道虚线轮廓，不是入口，没有箭头、悬停态、日期和倒计时。
// 以后某一项获准公开，只需在 content/site/work-harness-pack.ts 给它补上 href，展签下面就多出一个去处，结构不用动。

type Shape = (typeof next.slots)[number]['shape'];

/** 画芯里的虚线轮廓：这只框以后要装的东西大概是什么形状。 */
function Ghost({ shape }: { shape: Shape }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {shape === 'sheets' ? (
        <>
          <rect x="26" y="8" width="60" height="74" rx="1.5" />
          <rect x="14" y="18" width="60" height="74" rx="1.5" />
          <path d="M24 34h40M24 45h40M24 56h40M24 67h24" />
        </>
      ) : shape === 'pair' ? (
        <>
          <rect x="6" y="12" width="40" height="76" rx="1.5" />
          <rect x="54" y="12" width="40" height="76" rx="1.5" />
          <path d="M12 26h16M60 26h16M12 40h28M12 51h28M12 62h28M12 73h18M60 40h28M60 51h28M60 62h28M60 73h18" />
        </>
      ) : (
        <>
          <rect x="12" y="12" width="35" height="35" rx="2" />
          <rect x="53" y="12" width="35" height="35" rx="2" />
          <rect x="12" y="53" width="35" height="35" rx="2" />
          <rect x="53" y="53" width="35" height="35" rx="2" />
        </>
      )}
    </svg>
  );
}

export function Slots() {
  return (
    <section
      className="m-wh-screen m-wh-wrap m-wh-slots"
      id="wh-next"
      aria-labelledby="wh-next-title"
    >
      <header className="m-wh-sl-head">
        <h2 className="m-wh-h2" id="wh-next-title">
          {next.title}
        </h2>
        <p className="m-wh-lead">{next.lead}</p>
      </header>

      <div className="m-wh-sl-wall">
        <span className="m-wh-sl-light" aria-hidden="true" />
        <span className="m-wh-sl-rail" aria-hidden="true" />
        <ul className="m-wh-sl-row">
          {next.slots.map((slot, index) => (
            <li
              key={slot.id}
              data-shape={slot.shape}
              data-reveal
              style={{ '--delay': `${index * 140}ms` } as Vars}
            >
              <div className="m-wh-sl-hang" aria-hidden="true">
                <i className="m-wh-sl-wire" />
                <div className="m-wh-sl-frame">
                  <div className="m-wh-sl-core m-wh-hatch">
                    <Ghost shape={slot.shape} />
                  </div>
                </div>
              </div>
              <div className="m-wh-sl-label">
                <h3>{slot.name}</h3>
                <p>{slot.where}</p>
                <p className="m-wh-sl-status">{slot.status}</p>
                <p className="m-wh-sl-see">{slot.see}</p>
                {slot.href ? (
                  <More href={slot.href} external>
                    打开
                  </More>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        <span className="m-note m-wh-sl-note">{next.wall}</span>
      </div>

      <div className="m-wh-sl-foot">
        <p>{next.definition}</p>
        <div className="m-actions">
          <Btn href={contactHref('harness')}>{next.talk}</Btn>
          <More href={productHref.work}>{next.work}</More>
        </div>
      </div>
    </section>
  );
}
