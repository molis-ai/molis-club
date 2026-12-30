import { pageMetadata } from '../../../lib/site';
import { products } from '../../../content/site/products';
import { toolEnd, toolHero } from '../../../content/site/tool';
import { contactHref, productHref } from '../../_site/routes';
import { Btn } from '../../_site/ui';
import { Errand } from './errand';
import { Ladder } from './ladder';
import { HeroStage } from './lens';
import './tool.css';

const tool = products.tool;

export const metadata = pageMetadata(
  `${tool.name} · ${tool.headline}`,
  tool.what + tool.opening[2],
  productHref.tool,
);

// Molis Tool（4 幕精简版）：
// 1. 首屏：光标在哪里，软件就在哪里（核心手操交互仅限于首屏舞台内，绝不全局劫持页面阅读）；
// 2. 范围阶梯：进视口自动从 1 个词外扩到整张桌面，并可轻点 5 级档位停驻对比；
// 3. 原地做完：4 步自动接力，从读信到写好回信、做完即收，原信不动；
// 4. 诚实收尾：4 项事实铭牌 + 静谧夜桌油画。
export default function ToolPage() {
  return (
    <div className="tl">
      <section className="tl-hero tl-in" aria-labelledby="tl-title">
        <h1 id="tl-title">
          {toolHero.name}
          <span>{toolHero.line}</span>
        </h1>
        <p className="tl-go">
          <Btn href={contactHref('tool')}>{toolHero.go}</Btn>
          <span>{toolHero.state}</span>
        </p>
        <HeroStage />
      </section>
      <Ladder />
      <Errand />
      <section className="tl-end tl-in" aria-labelledby="tl-end">
        <dl>
          {toolEnd.facts.map(([name, fact]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{fact}</dd>
            </div>
          ))}
        </dl>
        <h2 id="tl-end">{toolEnd.title}</h2>
        <Btn href={contactHref('tool')}>{toolHero.go}</Btn>
        <p>{toolEnd.note}</p>
        <div className="tl-stage tl-still">
          <div className="tl-clip">
            <img
              src="/site/tool/dusk.webp"
              alt={toolEnd.painting}
              width={1950}
              height={1050}
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
