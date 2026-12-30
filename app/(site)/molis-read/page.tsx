import { pageMetadata } from '../../../lib/site';
import { readMeta } from '../../../content/site/molis-read';
import { MOLIS_READ, contactHref } from '../../_site/routes';
import { Btn, Phrases } from '../../_site/ui';
import '../../_site/matrix/title.css';
import { CanvasAct } from './canvas-act';
import { HeroStage } from './hero-stage';
import { PathAct } from './path-act';
import { QuietAct } from './quiet-act';
import { ReadPlate } from './plate';
import './read.css';

export const metadata = pageMetadata(
  readMeta.name,
  readMeta.description,
  MOLIS_READ,
);

// Molis Read 产品页（/molis-read）。
// 全页五屏、克制高增量：首屏原句延展与句旁短答（交互 1）→ 画布阅读路径（自动演示）
// → 静默阅读与按需唤起 AI（自动演示）→ 学习路径与正文下练习（交互 2）→ 收尾与事实铭牌。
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
      <CanvasAct />
      <QuietAct />
      <PathAct />
      <ReadPlate />
    </article>
  );
}
