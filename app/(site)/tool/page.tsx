import { pageMetadata } from '../../../lib/site';
import { products } from '../../../content/site/products';
import {
  toolDesk,
  toolEnd,
  toolHero,
  toolMark,
  toolPlug,
  toolResume,
} from '../../../content/site/tool';
import { contactHref, productHref } from '../../_site/routes';
import { Btn } from '../../_site/ui';
import { Errand } from './errand';
import { Ladder } from './ladder';
import { Lens } from './lens';
import { Letter } from './letter';
import { Night } from './night';
import { Painting } from './painting';
import { Plug } from './plug';
import { Resume } from './resume';
import { Things } from './things';
import './tool.css';

const tool = products.tool;

export const metadata = pageMetadata(
  `${tool.name} · ${tool.headline}`,
  tool.what + tool.opening[2],
  productHref.tool,
);

// Molis Tool（2026-12-25 按同系列的统一风格重做，方案和取舍见 specs/tool-rebuild/）。
// 一幅画、一封信、一个取景框走完全页：
// 首屏停在哪，哪里就画完（painting.tsx、easel.ts）；整页的字、表、画都能停上去用（lens.tsx）；
// 第二幕从一个词扩到整张桌面（ladder.tsx）；第三幕一封信做到回信，量光标走了多远（errand.tsx）。
export default function ToolPage() {
  return (
    <Lens>
      <section className="tl-hero tl-in" aria-labelledby="tl-title">
        <h1 id="tl-title" data-read>
          {toolHero.name}
          <span>{toolHero.line}</span>
        </h1>
        <p className="tl-go">
          <Btn href={contactHref('tool')}>{toolHero.go}</Btn>
          <span>{toolHero.state}</span>
        </p>
        <div className="tl-stage" data-rest="1">
          <Things ids={[1, 2, 3, 4, 11]} />
          <div className="tl-clip">
            <Painting
              name="table"
              alt={toolHero.painting}
              start={[1]}
              keep
              eager
            />
            <Letter />
          </div>
          <span className="tl-note">{toolMark.sketch}</span>
        </div>
      </section>
      <Ladder />
      <Errand />
      <section className="tl-act tl-desk tl-in" aria-labelledby="tl-desk">
        <h2 id="tl-desk" data-read>
          {toolDesk.title}
          <span>{toolDesk.more}</span>
        </h2>
        <div className="tl-stage" data-rest="7" data-tour="7 5 6 4 12">
          <Things ids={[7, 5, 6, 4, 12]} />
          <div className="tl-clip">
            <div className="tl-world">
              <Painting
                name="bench"
                alt={toolDesk.painting}
                start={[4, 5, 6, 7, 12]}
                keep
              />
            </div>
          </div>
          <span className="tl-note">{toolMark.sketch}</span>
        </div>
      </section>
      <section className="tl-act tl-in" aria-labelledby="tl-resume">
        <div className="tl-pair">
          <div className="tl-words">
            <h2 id="tl-resume" data-read>
              {toolResume.title}
              <span>{toolResume.more}</span>
            </h2>
          </div>
          <Resume />
        </div>
      </section>
      <section className="tl-act tl-in" aria-labelledby="tl-plug">
        <div className="tl-pair tl-plug">
          <Plug>
            <h2 id="tl-plug" data-read>
              {toolPlug.title}
              <span>{toolPlug.more}</span>
            </h2>
          </Plug>
        </div>
      </section>
      <section className="tl-end tl-in" aria-labelledby="tl-end">
        <dl>
          {toolEnd.facts.map(([name, fact], i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd data-read data-follow={i === 0 || undefined}>
                {fact}
              </dd>
            </div>
          ))}
        </dl>
        <h2 id="tl-end" data-read>
          {toolEnd.title}
        </h2>
        <Btn href={contactHref('tool')}>{toolHero.go}</Btn>
        <p data-read>{toolEnd.note}</p>
        <div className="tl-stage">
          <div className="tl-clip">
            <Night alt={toolEnd.painting} />
          </div>
        </div>
      </section>
    </Lens>
  );
}
