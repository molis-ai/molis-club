'use client';

import { ArrowRight, Minus, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { pricing } from '../../../content/site/pricing';
import { saveDraft } from '../../_site/contact-draft';
import { ContactForm } from '../../_site/contact-form';
import { contactHref } from '../../_site/routes';
import { inquiry, questionFor, recommend, type Plan } from './plan';
import { storeChoice, updateChoice, useChoice } from './use-choice';

// 一片、三片和六片叶子。改变使用场景时，只着色对应的形状。
function Leaves({ id }: { id: Plan }) {
  const petals = { personal: 1, team: 3, enterprise: 6 }[id];
  const lines = petals === 1 ? 22 : 12;
  return (
    <svg viewBox="-75 -66 150 132" className="m-plan-leaves" aria-hidden="true">
      {Array.from({ length: petals }, (_, index) => (
        <g key={index} transform={`rotate(${(index * 360) / petals + 30})`}>
          {Array.from({ length: lines }, (_, i) => (
            <ellipse
              key={i}
              cx="0"
              cy={petals === 1 ? 0 : -25}
              rx={petals === 1 ? 25 : 14}
              ry={petals === 1 ? 48 : 32}
              transform={`rotate(${(i - lines / 2) * 3})`}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

function People({ value }: { value: number | null }) {
  const [draft, setDraft] = useState<string | null>(null);
  const input = draft ?? value?.toString() ?? '';
  const invalid =
    !!input && !(Number.isSafeInteger(Number(input)) && Number(input) >= 1);
  return (
    <div className="m-pricing-size">
      <button
        type="button"
        aria-label="减少人数"
        disabled={!value || value === 1}
        onClick={() => updateChoice({ people: (value ?? 1) - 1 })}
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <label>
        <input
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          aria-label="使用人数"
          placeholder="人数"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'pricing-size-error' : undefined}
          value={input}
          style={
            input.length > 4 ? { width: `${input.length + 1}ch` } : undefined
          }
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const value = event.target.valueAsNumber;
            setDraft(event.target.value);
            if (event.target.value === '') updateChoice({ people: null });
            else if (Number.isSafeInteger(value) && value >= 1)
              updateChoice({ people: value });
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {input && '人'}
      </label>
      <button
        type="button"
        aria-label="增加人数"
        disabled={value === Number.MAX_SAFE_INTEGER}
        onClick={() => updateChoice({ people: (value ?? 0) + 1 })}
      >
        <Plus size={16} aria-hidden="true" />
      </button>
      {invalid && (
        <span role="alert" id="pricing-size-error">
          人数请填正整数
        </span>
      )}
    </div>
  );
}

export function Compare() {
  const choice = useChoice();
  const [inline, setInline] = useState<'team' | 'enterprise' | null>(null);
  const question = questionFor(choice.question);
  const { plan: selected, reason } = recommend(choice);
  const suggestion = pricing.plans.find((plan) => plan.id === selected)!;

  return (
    <section aria-label="方案比较">
      <div className="m-pricing-options">
        <People value={choice.people ?? (question ? null : 1)} />
        <fieldset className="m-pricing-source" aria-label="数据怎么来">
          {pricing.sources.map(({ id, label }) => (
            <label key={id}>
              <input
                type="radio"
                name="pricing-source"
                value={id}
                checked={choice.source === id}
                onChange={() => updateChoice({ source: id })}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <label className="m-pricing-custom">
          <input
            type="checkbox"
            checked={choice.custom}
            onChange={(event) => updateChoice({ custom: event.target.checked })}
          />
          {pricing.custom}
        </label>
      </div>
      {question && (
        <p className="m-pricing-question">
          {question.short}
          <button
            type="button"
            aria-label="移除业务问题"
            onClick={() => updateChoice({ question: null })}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </p>
      )}
      <p className="m-pricing-reason" aria-live="polite" aria-atomic="true">
        <strong>建议看{suggestion.name}方案</strong>
        <span>{reason}</span>
      </p>
      <div className="m-pricing-plans">
        {pricing.plans.map((plan) => (
          <article
            key={plan.id}
            data-current={selected === plan.id || undefined}
          >
            <Leaves id={plan.id} />
            <h2>{plan.name}</h2>
            <p>{plan.basis}</p>
            <ul>
              {plan.use.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="m-plan-status">{plan.status}</p>
            <Link
              className={plan.id === selected ? 'm-btn' : 'm-btn m-btn-line'}
              data-dir="right"
              href={contactHref(plan.id === 'personal' ? 'work' : 'enterprise')}
              onNavigate={(event) => {
                // 联系页通过标签页存储接收草稿。浏览器禁用存储时，在这里直接打开同一张企业表单。
                if (plan.id !== 'personal' && !storeChoice(choice)) {
                  event.preventDefault();
                  setInline(plan.id);
                  requestAnimationFrame(() => {
                    const title = document.getElementById('pricing-talk');
                    title?.focus({ preventScroll: true });
                    title?.scrollIntoView();
                  });
                  return;
                }
                saveDraft(inquiry(choice, plan.id));
              }}
            >
              {plan.action}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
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
    </section>
  );
}
