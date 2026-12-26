import {
  agents,
  flow,
  lines,
  payment,
  projects,
  waiting,
  ways,
  type Approver,
  type Line,
  type LineState,
  type PersonId,
  type Policy,
  type ProjectId,
  type Step,
  type StepId,
} from '../../../content/site/enterprise-studio.ts';

// 各屏演示的规则，页面只负责画。全部是纯函数，tests/enterprise-studio.test.mjs 逐条覆盖。

// ---------- 清晨：谁看得见什么 ----------

export const canSee = (person: PersonId, project: ProjectId) =>
  projects[project].members.includes(person);
export const agentOf = (id: string) => agents.find((agent) => agent.id === id)!;
export const agentsOf = (person: PersonId) =>
  agents.filter((agent) => agent.by === person);
/** 换成谁的眼睛：不在项目里的 Agent 看得见有这么一个，看不见它在做什么 */
export const visibleTo = (person: PersonId) =>
  agents.filter((agent) => canSee(person, agent.project));
export const waitingFor = (person: PersonId, settled: readonly string[] = []) =>
  waiting.filter((item) => item.to === person && !settled.includes(item.id));

// ---------- 总览：二十四条线 ----------

export const projectIds = Object.keys(projects) as ProjectId[];
/** 只有加入了的项目，线才摊得开 */
export const linesFor = (person: PersonId) =>
  lines.filter((line) => canSee(person, line.project));
export const hiddenFrom = (person: PersonId) =>
  projectIds.filter((project) => !canSee(person, project)).length;
export const ownLines = (person: PersonId) =>
  lines.filter((line) => line.by === person).length;
/** 定下一件待确认，停着的那条线接着走 */
export const stateOf = (line: Line, settled: readonly string[]): LineState =>
  line.state === 'wait' && line.asks && settled.includes(line.asks)
    ? 'run'
    : line.state;
export const tally = (person: PersonId, settled: readonly string[] = []) => {
  const count = { wait: 0, run: 0, queue: 0, done: 0 };
  for (const line of linesFor(person)) count[stateOf(line, settled)] += 1;
  return count;
};
/** 这个人定的做法，按被用过的次数排 */
export const craftOf = (person: PersonId) =>
  ways.filter((way) => way.by === person).toSorted((a, b) => b.used - a.used);

// ---------- 做法 ----------

export const wayOf = (id: string) => ways.find((way) => way.id === id)!;
/** 新同事第一天就用得上的几条 */
export const firstWays = ways.filter((way) => way.use);

// ---------- 流程 ----------

/** 说过的几句话，按发生的先后排进流程：同一处加两步时，先说的在前 */
export function route(added: readonly StepId[]): Step[] {
  const ids = [...flow.base];
  for (const id of added) {
    const ask = flow.asks.find((item) => item.step === id);
    if (!ask || ids.includes(id)) continue;
    ids.splice(ids.indexOf(ask.after) + 1, 0, id);
  }
  return ids.map((id) => flow.steps[id]);
}

/** 每盒成本加起来 */
export const costOf = () =>
  Math.round(flow.costs.reduce((sum, [, cost]) => sum + cost, 0) * 10) / 10;

// ---------- 审批 ----------

export type Payment = {
  policy: Policy;
  votes: Approver[];
  returned: boolean;
  /** Agent 试过几次自己付 */
  tries: number;
};
export const paymentStart: Payment = {
  policy: 'me',
  votes: [],
  returned: false,
  tries: 0,
};

export const approversOf = (policy: Policy): Approver[] =>
  policy === 'both' ? ['me', 'zhou'] : [policy];
export const isPaid = (state: Payment) =>
  !state.returned &&
  approversOf(state.policy).every((person) => state.votes.includes(person));
/** 还差谁点头；付了或退回了就没有人要等 */
export const waitingOn = (state: Payment): Approver | null =>
  state.returned
    ? null
    : (approversOf(state.policy).find(
        (person) => !state.votes.includes(person),
      ) ?? null);

/** 换审批人：之前的同意作废，重新来过 */
export const setPolicy = (state: Payment, policy: Policy): Payment =>
  policy === state.policy && !state.votes.length && !state.returned
    ? state
    : { ...state, policy, votes: [], returned: false };

/** 只有被指定的人点头才算数；付过、退回过的不再变 */
export function approve(state: Payment, person: Approver): Payment {
  if (
    isPaid(state) ||
    state.returned ||
    state.votes.includes(person) ||
    !approversOf(state.policy).includes(person)
  )
    return state;
  return { ...state, votes: [...state.votes, person] };
}
export const refuse = (state: Payment): Payment =>
  isPaid(state) ? state : { ...state, returned: true };
/** Agent 自己动手：不管谁来批，都付不出去，只多一条记录 */
export const force = (state: Payment): Payment => ({
  ...state,
  tries: state.tries + 1,
});

export const policyName = (policy: Policy) =>
  payment.policies.find((item) => item.id === policy)!.name;
