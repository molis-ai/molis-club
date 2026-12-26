'use client';

import { pricing } from '../../../content/site/pricing';
import { ENTERPRISE } from '../../_site/routes';
import { More, Note } from '../../_site/ui';
import type { Choice, Plan } from './plan';
import { RoomStill } from './room';
import type { RoomState } from './room-geometry';
import { Leaves, PlanLink } from './slip';

const { side, budget } = pricing;

// 三条路径各自的样子：一张书桌；一间有架子的工作室；一间开了门、门口有台子的工作室。
const rooms: Record<Plan, RoomState> = {
  personal: { people: 1, source: 'files', approval: false },
  team: { people: 5, source: 'files', approval: false },
  enterprise: { people: 6, source: 'write', approval: true },
};

/** 三条路径并排看。决策器推荐的那一栏铺杏色淡底、按钮实心。 */
export function Paths({
  choice,
  selected,
  inline,
}: {
  choice: Choice;
  selected: Plan;
  inline: (plan: 'team' | 'enterprise') => void;
}) {
  return (
    <section className="m-pr-paths" aria-labelledby="pricing-paths">
      <header>
        <h2 id="pricing-paths">{side.title}</h2>
        <p>{side.aside}</p>
      </header>
      <div className="m-pr-plans">
        {pricing.plans.map((plan) => (
          <article
            key={plan.id}
            data-current={selected === plan.id || undefined}
          >
            <div className="m-pr-mini">
              <RoomStill state={rooms[plan.id]} alt={side.models[plan.id]} />
              <Leaves id={plan.id} />
            </div>
            <h3>{plan.name}</h3>
            <p>{plan.basis}</p>
            <ul>
              {plan.use.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="m-plan-status">{plan.status}</p>
            <PlanLink
              plan={plan.id}
              choice={choice}
              solid={plan.id === selected}
              inline={inline}
            >
              {plan.action}
            </PlanLink>
          </article>
        ))}
      </div>
      <p className="m-pr-paths-more">
        <More href={ENTERPRISE}>{side.more}</More>
      </p>
    </section>
  );
}

/** 预算由什么构成：一张空白报价单。只列构成，金额一栏都是照实留着的空格。 */
export function Budget({
  people,
  selected,
}: {
  people: number | null;
  selected: Plan;
}) {
  return (
    <section className="m-pr-budget" aria-labelledby="pricing-budget">
      <div>
        <h2 id="pricing-budget">{budget.title}</h2>
        <p>{budget.foot}</p>
      </div>
      <div className="m-pr-quote">
        <p className="m-pr-quote-head">
          <span lang="en">Molis Work</span>
          <Note>{budget.note}</Note>
        </p>
        <table aria-labelledby="pricing-budget">
          <thead>
            <tr>
              {budget.columns.map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {budget.rows.map((row) => (
              <tr
                key={row.id}
                data-off={
                  (row.id === 'scope' && selected !== 'enterprise') || undefined
                }
              >
                <th scope="row">
                  {row.name}
                  {'tag' in row && <small>{row.tag}</small>}
                </th>
                <td>{row.basis}</td>
                <td>
                  {row.id === 'people' && people !== null ? (
                    <span className="num">{people} 人</span>
                  ) : (
                    <i aria-hidden="true" />
                  )}
                </td>
                <td>
                  <i aria-hidden="true" />
                  <span className="sr-only">{pricing.slip.blank}</span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                {budget.total}
              </th>
              <td>
                <span className="m-pr-blank">{pricing.slip.blank}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
