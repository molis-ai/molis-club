'use client';

import { ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, type ReactNode } from 'react';
import { pricing } from '../../../content/site/pricing';
import { saveDraft } from '../../_site/contact-draft';
import { useReducedMotion } from '../../_site/motion';
import { contactHref } from '../../_site/routes';
import {
  agreements,
  inquiry,
  questionFor,
  type Choice,
  type Plan,
} from './plan';
import { storeChoice, updateChoice } from './use-choice';
import { useTween, type Plan as Pace } from './use-tween';

const { slip, paths } = pricing;
const PETALS = 6;
const LINES = 12;

// 叶片的量：六组椭圆各自的朝向和深浅，加上一片的宽、长、偏心和线距。
// 一片时六组叠在一起，三片时两两重合，六片时各占一方。换路径时逐帧过渡，看得见叶子展开。
function leafTarget(plan: Plan) {
  const count = { personal: 1, team: 3, enterprise: 6 }[plan];
  const pose: Record<string, number> = {
    rx: count === 1 ? 25 : 14,
    ry: count === 1 ? 48 : 32,
    cy: count === 1 ? 0 : -25,
    step: count === 1 ? 6 : 3,
  };
  for (let i = 0; i < PETALS; i++) {
    pose[`a${i}`] =
      count === 1 ? 30 + (i % 2) * 3 : ((i % count) * 360) / count + 30;
    pose[`o${i}`] = +(i < Math.max(2, count));
  }
  return pose;
}
const unfold: Pace = () => (key) => ({ span: key[0] === 'o' ? 420 : 760 });

function Petals({ pose }: { pose: Record<string, number> }) {
  return (
    <>
      {Array.from({ length: PETALS }, (_, index) =>
        pose[`o${index}`] < 0.02 ? null : (
          <g
            key={index}
            transform={`rotate(${pose[`a${index}`].toFixed(2)})`}
            opacity={pose[`o${index}`]}
          >
            {Array.from({ length: LINES }, (_, i) => (
              <ellipse
                key={i}
                cx="0"
                cy={pose.cy.toFixed(2)}
                rx={pose.rx.toFixed(2)}
                ry={pose.ry.toFixed(2)}
                transform={`rotate(${((i - LINES / 2) * pose.step).toFixed(2)})`}
              />
            ))}
          </g>
        ),
      )}
    </>
  );
}

/** 一片、三片、六片叶子。路径签上的那一枚会随路径变形；并排看时每栏一枚，不动。 */
export function Leaves({ id, morph = false }: { id: Plan; morph?: boolean }) {
  const target = useMemo(() => leafTarget(id), [id]);
  return (
    <svg viewBox="-75 -66 150 132" className="m-plan-leaves" aria-hidden="true">
      {morph ? <Morph target={target} /> : <Petals pose={target} />}
    </svg>
  );
}
function Morph({ target }: { target: Record<string, number> }) {
  const still = useReducedMotion();
  return <Petals pose={useTween(target, still, unfold)} />;
}

/** 去联系页：按实际点击的方案带上草稿。浏览器禁用存储时，就地打开同一张表单。 */
export function PlanLink({
  plan,
  choice,
  solid,
  inline,
  children,
}: {
  plan: Plan;
  choice: Choice;
  solid: boolean;
  inline: (plan: 'team' | 'enterprise') => void;
  children: ReactNode;
}) {
  return (
    <Link
      className={solid ? 'm-btn' : 'm-btn m-btn-line'}
      data-dir="right"
      href={contactHref(plan === 'personal' ? 'work' : 'enterprise')}
      onNavigate={(event) => {
        // 联系页通过标签页存储接收草稿。浏览器禁用存储时，在这里直接打开同一张企业表单。
        if (plan !== 'personal' && !storeChoice(choice)) {
          event.preventDefault();
          inline(plan);
          return;
        }
        saveDraft(inquiry(choice, plan));
      }}
    >
      {children}
      <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

/** 路径签：建议路径、理由、会拿到什么、要先约定的事、计费方式，价格那一格照实留空。 */
export function Slip({
  choice,
  selected,
  reason,
  inline,
}: {
  choice: Choice;
  selected: Plan;
  reason: string;
  inline: (plan: 'team' | 'enterprise') => void;
}) {
  const plan = pricing.plans.find(({ id }) => id === selected)!;
  const question = questionFor(choice.question);
  const many = selected === 'team' && (choice.people ?? 0) > 15;
  return (
    <div className="m-pr-slip">
      {question && (
        <p className="m-pr-question">
          {question.short}
          <button
            type="button"
            aria-label="移除业务问题"
            onClick={() => updateChoice({ question: null })}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </p>
      )}
      <div aria-live="polite" aria-atomic="true">
        <div className="m-pr-slip-head">
          <Leaves id={selected} morph />
          <p>{slip.label}</p>
          <h2 key={selected}>{paths[selected]}</h2>
        </div>
        <p className="m-pr-why" key={reason}>
          {reason}
          {many && <span>{slip.many}</span>}
        </p>
        <div className="m-pr-perf" aria-hidden="true" />
        <dl>
          <div>
            <dt>{slip.gets}</dt>
            <dd>{plan.use.join(' · ')}</dd>
          </div>
          <div>
            <dt>{slip.agree}</dt>
            <dd>
              <ul>
                {agreements(choice).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt>{slip.basis}</dt>
            <dd>{plan.basis}</dd>
          </div>
          <div>
            <dt>{slip.price}</dt>
            <dd>
              <span className="m-pr-blank">{slip.blank}</span>
            </dd>
          </div>
        </dl>
      </div>
      <p className="m-pr-go">
        <PlanLink plan={selected} choice={choice} solid inline={inline}>
          {plan.action}
        </PlanLink>
        <span>{plan.status}</span>
      </p>
    </div>
  );
}
