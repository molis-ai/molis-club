import { pageMetadata } from '../../../lib/site';
import { WORK_GITHUB, products } from '../../../content/site/products';
import { workHero } from '../../../content/site/work';
import { contactHref, productHref } from '../../_site/routes';
import { Btn, Phrases } from '../../_site/ui';
import '../../_site/matrix/title.css';
import { ChangeAct } from './change';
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

// Molis Work 产品页（合并 CLI 扩展亮点）。
// 5 幕画框 + 1 留白片尾：开屏总览（自动播）→ 改一个数（交互 #1）→ 往下问一句（自动播）→ 缺一件工具（含 CLI，自动播）→ 敢交托（自动播 + 交互 #2）→ 收尾。
// 五幕底景为同一条电路河谷的五个机位与天色；不劫持滚动，没有脚本或减少动态时各幕停在落定的一帧。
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
      <ChangeAct />
      <OriginAct />
      <GrownAct />
      <HandoffAct />
      <Plate />
    </article>
  );
}
