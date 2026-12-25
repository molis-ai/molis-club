'use client';

import { useState } from 'react';
import { pricing } from '../../../content/site/pricing';
import { ContactForm } from '../../_site/contact-form';
import { Note } from '../../_site/ui';
import { Approval, Origin, People } from './controls';
import { Budget, Paths } from './paths';
import { inquiry, questionFor, recommend } from './plan';
import { Room } from './room';
import { Leaves, Slip } from './slip';
import { useChoice } from './use-choice';

const { room, paths, slip } = pricing;

// 决策器的外壳：左边三件控件，中间一间随选择重搭的工作室，右边一张路径签。
// 推荐规则、带去联系页的草稿、和企业页共用的选择都沿用 plan.ts 与 use-choice.ts。
export function Compare() {
  const choice = useChoice();
  const [inline, setInline] = useState<'team' | 'enterprise' | null>(null);
  const question = questionFor(choice.question);
  const { plan: selected, reason } = recommend(choice);
  // 从企业页带着业务问题过来、还没填人数时，读数留空；模型按建议的路径先摆一张书桌或两位同事。
  const people = choice.people ?? (question ? null : 1);
  const open = (plan: 'team' | 'enterprise') => {
    setInline(plan);
    requestAnimationFrame(() => {
      const title = document.getElementById('pricing-talk');
      title?.focus({ preventScroll: true });
      title?.scrollIntoView();
    });
  };

  return (
    <>
      <section className="m-pr-inst" aria-label="方案比较">
        <div className="m-pr-controls">
          <People value={people} />
          <Origin value={choice.source} />
          <Approval value={choice.custom} />
        </div>
        <figure className="m-pr-stage">
          <div className="m-pr-view">
            <Room
              state={{
                people: people ?? (selected === 'personal' ? 1 : 2),
                source: choice.source,
                approval: choice.custom,
                counted: people !== null,
              }}
            />
            <p className="m-pr-legend" aria-hidden="true">
              <span>{room.reads}</span>
              <span>{room.writes}</span>
            </p>
            <figcaption>
              <Note>{room.note}</Note>
              <span>{room.scale}</span>
            </figcaption>
          </div>
          <p className="m-pr-route" aria-hidden="true">
            <span>
              <small>{slip.label}</small>
              <b>{paths[selected]}</b>
            </span>
            <Leaves id={selected} morph />
          </p>
          <noscript>
            <p className="m-pr-still">{room.still}</p>
          </noscript>
        </figure>
        <Slip
          choice={choice}
          selected={selected}
          reason={reason}
          inline={open}
        />
      </section>
      {inline && (
        <section className="m-pricing-contact" aria-labelledby="pricing-talk">
          <h2 id="pricing-talk" tabIndex={-1}>
            {inline === 'team' ? '咨询团队方案' : '洽谈企业共建'}
          </h2>
          <ContactForm
            fixed="enterprise"
            titleAs="h3"
            idPrefix="pricing"
            seed={inquiry(choice, inline)}
          />
        </section>
      )}
      <Paths choice={choice} selected={selected} inline={open} />
      <Budget people={choice.people} selected={selected} />
    </>
  );
}
