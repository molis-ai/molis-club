import { topics } from '../../../content/site/contact.ts';
import {
  enterprise,
  type QuestionId,
} from '../../../content/site/enterprise.ts';
import { pricing } from '../../../content/site/pricing.ts';

export type Plan = (typeof pricing.plans)[number]['id'];
export type Choice = {
  people: number | null;
  source: (typeof pricing.sources)[number]['id'];
  custom: boolean;
  question: QuestionId | null;
};

// 未填写人数时，企业页选过的问题可以给出试点建议，不替访客填一个团队规模。
export const initialChoice: Choice = {
  people: null,
  source: 'files',
  custom: false,
  question: null,
};

export function questionFor(id: QuestionId | null) {
  return enterprise.questions.items.find((item) => item.id === id);
}

// 只接受页面能产生的选项，不将缓存里的任意文字放进联系表单。
export function restoreChoice(value: string | null): Choice {
  if (!value) return initialChoice;
  try {
    const choice = JSON.parse(value);
    return {
      people:
        Number.isSafeInteger(choice.people) && choice.people > 0
          ? choice.people
          : null,
      source:
        pricing.sources.find(({ id }) => id === choice.source)?.id ?? 'files',
      custom: choice.custom === true,
      question: questionFor(choice.question)?.id ?? null,
    };
  } catch {
    return initialChoice;
  }
}

export function recommend({ people, source, custom, question }: Choice): {
  plan: Plan;
  reason: string;
} {
  const { hints } = pricing;
  if (source !== 'files') {
    return {
      plan: 'enterprise',
      reason: custom ? hints.approval[source] : hints[source],
    };
  }
  if (custom) return { plan: 'enterprise', reason: hints.custom };
  if (question === 'product')
    return { plan: 'enterprise', reason: hints.product };
  if (people === null && question) {
    if (question === 'where') return { plan: 'personal', reason: hints.where };
    return {
      plan: 'team',
      reason: question === 'team' ? hints.teamPilot : hints[question],
    };
  }
  return people !== null && people > 1
    ? { plan: 'team', reason: `${people} ${hints.team}` }
    : { plan: 'personal', reason: hints.personal };
}

// 以访客实际点击的方案为准。推荐项只负责比较，不替访客选择咨询对象。
export function inquiry(
  { people, source, custom, question }: Choice,
  plan?: Plan,
) {
  const selected = questionFor(question);
  const lines: string[] = [];
  if (plan === 'personal' && topics.work.idea) lines.push(topics.work.idea);
  if (plan === 'team') lines.push('我想咨询 Molis Work 团队方案。');
  if (plan === 'enterprise')
    lines.push('我想了解 Molis Work 企业共建的范围和费用。');
  if (selected) lines.push(selected.title);
  if (people !== null || custom || source !== 'files') {
    const count = people !== null ? `预计 ${people} 人使用。` : '';
    lines.push(
      count + pricing.sources.find((item) => item.id === source)!.draft,
    );
    if (custom) lines.push('还需要定制审批流程。');
  }
  return lines.join('\n');
}

// 路径签上的「先约定」：选了什么，就列出动手前要先谈定的事。只摘录建议和问答里已有的说法。
export function agreements(choice: Choice): string[] {
  const { agree } = pricing;
  const { source, custom } = choice;
  const items: string[] = [];
  if (source === 'files' && !custom) {
    const { plan } = recommend(choice);
    items.push(
      plan === 'enterprise'
        ? agree.product
        : plan === 'team'
          ? agree.team
          : agree.solo,
    );
  }
  if (source !== 'files') items.push(agree.readable);
  if (source === 'write') items.push(agree.writable, agree.undo);
  if (custom) items.push(agree.approver, agree.exception);
  if (source !== 'files' || custom) items.push(agree.trail);
  return items;
}
