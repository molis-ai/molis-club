import { ChevronDown } from 'lucide-react';
import { pageMetadata } from '../../../lib/site';
import { pricing } from '../../../content/site/pricing';
import { ENTERPRISE, PRICING } from '../../_site/routes';
import { More } from '../../_site/ui';
import { Compare } from './compare';
import './pricing.css';

export const metadata = pageMetadata(pricing.title, pricing.notice, PRICING);

export default function PricingPage() {
  return (
    <div className="m-pricing">
      <header>
        <h1>{pricing.title}</h1>
        <p>{pricing.notice}</p>
      </header>
      <Compare />
      <section className="m-pricing-faq" aria-labelledby="pricing-faq">
        <div>
          <h2 id="pricing-faq">试用和预算</h2>
          <More href={ENTERPRISE}>看企业示例</More>
        </div>
        <div>
          {pricing.questions.map(({ title, answer }) => (
            <details key={title}>
              <summary>
                {title}
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
