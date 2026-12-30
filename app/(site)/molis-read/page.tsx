import { pageMetadata } from '../../../lib/site';
import { readMeta } from '../../../content/site/molis-read';
import { MOLIS_READ, contactHref } from '../../_site/routes';
import { Btn, Phrases } from '../../_site/ui';
import '../../_site/matrix/title.css';
import { AssistantAct } from './assistant-act';
import { CanvasAct } from './canvas-act';
import { HeroStage } from './hero-stage';
import { ReadPlate } from './plate';
import { ShelfAct } from './shelf-act';
import './read.css';

export const metadata = pageMetadata(
  readMeta.name,
  readMeta.description,
  MOLIS_READ,
);

// Molis Read 产品页（/molis-read · v2「花园与陶器」皮肤 + 山间红顶书房四时辰油画）。
// 全页五屏、严格收敛为 2 处灵魂交互（首屏原句延展与四种读法；第四幕助理边界、记忆卡片与正文下练习）
// 与 2 处自动演示（第二幕电影字幕式书架、第三幕无边框纸面画布）。
// 不劫持滚动；无脚本或减少动态偏好下每屏停在完整可读状态。
export default function MolisReadPage() {
  return (
    <article className="rd">
      <section className="rd-open m-wrap">
        <header className="mx-title">
          <div>
            <h1>
              <span lang="en">{readMeta.name}</span>{' '}
              <span>
                <Phrases text={readMeta.title} />
              </span>
            </h1>
            <p>{readMeta.lead}</p>
          </div>
          <span className="mx-actions">
            <Btn href={contactHref('read')}>{readMeta.cta}</Btn>
          </span>
        </header>
        <HeroStage />
      </section>
      <ShelfAct />
      <CanvasAct />
      <AssistantAct />
      <ReadPlate />
    </article>
  );
}
