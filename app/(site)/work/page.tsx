import { pageMetadata } from '../../../lib/site';
import { WORK_GITHUB, products } from '../../../content/site/products';
import { workHero } from '../../../content/site/work';
import { contactHref, DOCS, productHref } from '../../_site/routes';
import { Btn, More, Phrases, Status } from '../../_site/ui';
import { CasesChapter } from '../../_site/work/cases/chapter';
import { CasesStage } from '../../_site/work/cases/stage';
import { Break } from './stream';
import { Arrival } from '../../_site/work/story/arrival';
import { Builder } from '../../_site/work/story/builder';
import { Gallery } from '../../_site/work/story/gallery';
import { Ripple } from '../../_site/work/story/ripple';
import { Assistant } from './assistant';
import { Trust } from './trust';
import { Closing } from './closing';
import './work.css';

export const metadata = pageMetadata(
  workHero.name,
  workHero.what + products.work.what,
  productHref.work,
);

// Molis Work Desktop 产品页：开屏（四张工作台轮换）→ 破题（四重痛点）→ 看全局、接得上、留得住
// → 每个人的工作台（八件插件、四张能走进去的工作台）→ 敢交托 → 个人助理 → 收尾。
// 主线是同一个故事「秋季礼盒上市」；所有窗口都是同一套照真实产品画的工作台外壳。
// 每一段都是正常文档流里的一屏，不劫持滚动；没有 JS 时各段显示落定的一帧，文字全在。
export default function WorkPage() {
  const apply = contactHref('work');
  return (
    <div className="wk">
      <header className="wk-hero wk-wrap">
        <div className="wk-hero-copy">
          <Status>
            {workHero.name} · {workHero.stage}
          </Status>
          <h1>
            <Phrases text={workHero.title} />
          </h1>
          <p>{workHero.what}</p>
          <div className="wk-hero-go">
            <Btn href={apply}>{workHero.go}</Btn>
            <More href={DOCS + '#work'}>{workHero.docs}</More>
            <More href={WORK_GITHUB} external>
              {workHero.source}
            </More>
          </div>
        </div>
        <CasesStage />
      </header>
      <Break />
      <section className="m-ws" data-tone="paper" aria-label="Molis Work 怎样工作">
        <Arrival />
        <Ripple />
        <Builder />
        <Gallery />
        <CasesChapter />
        <Trust />
        <Assistant />
      </section>
      <Closing />
    </div>
  );
}
