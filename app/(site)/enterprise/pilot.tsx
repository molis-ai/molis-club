'use client';

import { ArrowDown, Check, X } from 'lucide-react';
import { enterprise } from '../../../content/site/enterprise';
import {
  pilotAdvice,
  pilotCopy,
} from '../../../content/site/enterprise-report';
import { ContactForm } from '../../_site/contact-form';
import { PRICING } from '../../_site/routes';
import { Btn } from '../../_site/ui';
import { inquiry, questionFor } from '../pricing/plan';
import { updateChoice, useChoice } from '../pricing/use-choice';
import { Symptom } from './symptoms';

const { questions, talk } = enterprise;

export function BusinessNeeds() {
  const { question } = useChoice();
  const advice = question ? pilotAdvice[question] : pilotCopy;

  return (
    <section
      className="m-pilot-needs"
      id="where"
      aria-labelledby="ent-where-title"
    >
      <h2 id="ent-where-title">{pilotCopy.question}</h2>
      <fieldset className="m-ent-slips" aria-labelledby="ent-where-title">
        {questions.items.map((item) => (
          <label
            key={item.id}
            className="m-ent-slip"
            data-on={item.id === question || undefined}
          >
            <input
              type="radio"
              name="ent-question"
              value={item.id}
              checked={item.id === question}
              onChange={() => updateChoice({ question: item.id })}
            />
            <Symptom id={item.id} words={item.words} axes={item.axes} />
            <span>
              {item.short}
              <Check size={16} aria-hidden="true" />
            </span>
          </label>
        ))}
      </fieldset>
      <div className="m-pilot-answer">
        <div aria-live="polite" aria-atomic="true">
          <div key={question ?? 'start'}>
            <h3>{advice.heading}</h3>
            <p>{advice.detail}</p>
          </div>
        </div>
        <div className="m-actions">
          <Btn href={PRICING}>{pilotCopy.compare}</Btn>
          <a href="#talk" className="m-btn m-btn-line" data-dir="down">
            {question ? pilotCopy.discuss : talk.title}
            <ArrowDown aria-hidden="true" size={14} />
          </a>
        </div>
      </div>
      <noscript>
        {questions.items.map(({ id, short }) => (
          <details key={id}>
            <summary>{short}</summary>
            <p>{pilotAdvice[id].detail}</p>
          </details>
        ))}
      </noscript>
    </section>
  );
}

export function PilotForm() {
  const choice = useChoice();
  const question = questionFor(choice.question);
  return (
    <>
      {question && (
        <p className="m-ent-seeded">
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
      <ContactForm
        fixed="enterprise"
        titleAs="h3"
        idPrefix="ent"
        seed={inquiry(choice)}
      />
    </>
  );
}
