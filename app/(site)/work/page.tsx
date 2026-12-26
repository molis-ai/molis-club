import { pageMetadata } from '../../../lib/site';
import { WORK_GITHUB, products } from '../../../content/site/products';
import { workHero } from '../../../content/site/work';
import { contactHref, productHref } from '../../_site/routes';
import { Btn, Phrases } from '../../_site/ui';
import '../../_site/matrix/title.css';
import { AideAct } from './aide';
import { ChangeAct } from './change';
import { DeskAct } from './desk';
import { GrownAct } from './grown';
import { HandoffAct } from './handoff';
import { OriginAct } from './origin';
import { Plate } from './plate';
import { Weekend } from './weekend';
import './work.css';

export const metadata = pageMetadata(
  workHero.name,
  workHero.what + products.work.what,
  productHref.work,
);

// Molis Work Desktop 产品页。版式和 CLI、Molis Link、Drop Agent 三页一致：
// 两行标题、一幅画框、框下一行切换；故事是同一片海岸的「夏日放映季」，讲放映之前的那个周末。
// 开屏（周五到周一）→ 破题 → 接得上 → 留得住 → 说一句就有 → 敢交托 → 个人助理 → 收尾。
// 不劫持滚动；没有脚本时各屏显示落定的一帧，文字全在。
export default function WorkPage() {
  return (
    <article className="wo">
      <div className="wo-open m-wrap">
        <header className="mx-title">
          <div>
            <h1>
              <span lang="en">{workHero.name}</span>{' '}
              <span>
                <Phrases text={workHero.title} />
              </span>
            </h1>
            <p>
              {workHero.what}
              {workHero.stage}，窗口为示意。
            </p>
          </div>
          <span className="mx-actions">
            <Btn href={contactHref('work')}>{workHero.go}</Btn>
            <Btn href={WORK_GITHUB} external line>
              查看源码
            </Btn>
          </span>
        </header>
        <Weekend />
      </div>
      <DeskAct />
      <ChangeAct />
      <OriginAct />
      <GrownAct />
      <HandoffAct />
      <AideAct />
      <Plate />
    </article>
  );
}
