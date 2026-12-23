import { pageMetadata } from '../../../lib/site';
import { products } from '../../../content/site/products';
import { workEnd, workHero, workWhy } from '../../../content/site/work';
import { contactHref, productHref } from '../../_site/routes';
import { Btn, Phrases } from '../../_site/ui';
import { Studio } from './studio';
import { WorkLicense } from './license';
import './desktop.css';

const name = 'Molis Work Desktop';
const intro = '人和 AI 共用的沉浸式工作空间。';
const apply = contactHref('work');

export const metadata = pageMetadata(
  name,
  intro + products.work.what,
  productHref.work,
);

export default async function WorkPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const { demo } = await searchParams;
  const example = demo === 'forecast' ? 'forecast' : 'feedback';
  return (
    <div className="m-desktop">
      <header className="m-d-intro">
        <div>
          <h1 lang="en">{name}</h1>
          <p>{intro}</p>
        </div>
        <Btn href={apply}>{workHero.go}</Btn>
      </header>
      <Studio key={example} example={example} />
      <section className="m-d-end">
        <h2>
          <Phrases text={workEnd.belief} />
        </h2>
        <p>
          用过的资料，做出的工具，定下的规则。
          <br />
          下一次工作，从这里接着做。
        </p>
        <Btn href={apply}>{workHero.go}</Btn>
        <div className="m-d-release">
          <p>Molis Work Desktop 开发中，插件创作处于预览阶段。</p>
          <p>{workWhy.own}</p>
          <WorkLicense />
        </div>
      </section>
    </div>
  );
}
