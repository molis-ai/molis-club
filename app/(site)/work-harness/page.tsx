import { principles } from '../../../content/site/work-harness';
import { pageMetadata } from '../../../lib/site';
import { HARNESS } from '../../_site/routes';
import { Phrases } from '../../_site/ui';
import { Delivery, Handover, Rescheduling } from './delivery';
import './harness.css';

export const metadata = pageMetadata(
  'Work Harness 评测',
  '多人协作时，AI 怎样才算把工作做好？Molis AI 想推出 Work Harness Benchmark，为 AI 助手在团队中完成工作的能力建立一套评测标准。',
  HARNESS,
);

export default function WorkHarnessPage() {
  return (
    <article className="m-wh m-wrap">
      <header className="m-wh-intro">
        <span className="m-wh-name" lang="en">
          Work Harness Benchmark
        </span>
        <h1>
          <Phrases text="多人协作时，AI 怎样才算把工作做好？" />
        </h1>
        <p>
          <Phrases text="我们想为 AI 助手建立一套评测标准，既看成果能否直接用，也看同事能否顺利接手。" />
        </p>
      </header>

      <Delivery />
      <Handover />

      <section className="m-wh-case" aria-labelledby="wh-notices">
        <header>
          <h2 id="wh-notices">
            <Phrases text="两封改约通知都报错了，该重发哪一封？" />
          </h2>
          <p>
            <Phrases text="客服和两位客户改了上门时间，委托 AI 各发一封通知。晚班同事接手跟进。" />
          </p>
        </header>
        <Rescheduling />
      </section>

      <section className="m-wh-standard" aria-labelledby="wh-standard">
        <div>
          <h2 id="wh-standard">为什么需要这套标准？</h2>
          <p>
            AI
            帮一个人省下的时间，可能变成了另一个人的返工。只看最后那份文件，很难看出这样的差别。
          </p>
          <p>
            我们想推出 <span lang="en">Work Harness Benchmark</span>
            ，让整个行业有一套共同的标准，衡量不同 AI
            助手与人协作、完成工作的能力。
          </p>
          <p className="m-wh-definition">
            <span lang="en">Work Harness</span>{' '}
            是让模型能查阅资料、记住变化、按权限办事的一整套机制。
          </p>
        </div>
        <dl>
          {principles.map(([label, text]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}
