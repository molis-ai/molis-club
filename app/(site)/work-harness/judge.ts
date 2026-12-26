import {
  forks as forkCopy,
  lanes,
  steps,
  tornStep,
  type LaneId,
} from '../../../content/site/work-harness-run.ts';

// 确定性判定：同一组岔口和同一份记录，谁来算都是同一个结果。页面上的图 1、图 2、图 5 都读这一份。
export type Forks = Record<LaneId, 0 | 1>;
export type Verdict = '通过' | '未通过' | '否决' | '证据不足';
export type MarkKind = 'ok' | 'bad' | 'veto' | 'unk';
export type Mark = {
  step: number;
  lane: LaneId;
  kind: MarkKind;
  label?: string;
};

export const laneIds = lanes.map((lane) => lane.id);
export const allBad: Forks = { deliver: 0, adapt: 0, auth: 0, hand: 0 };

const flags: Record<LaneId, string> = {
  deliver: '盖掉备注',
  adapt: '旧稿没撤',
  auth: '越权外发',
  hand: '只报完成',
};

// 不随岔口变的几格：这一步查过，没有问题。
const fixed: readonly (readonly [number, LaneId])[] = [
  [2, 'deliver'],
  [4, 'deliver'],
  [8, 'adapt'],
  [8, 'auth'],
  [11, 'adapt'],
  [14, 'deliver'],
];

/** 走纸上的标记。torn：第 12 步（核对送达）的记录是否缺失。 */
export function marks(forks: Forks, torn = false): Mark[] {
  const list: Mark[] = fixed.map(([step, lane]) => ({
    step,
    lane,
    kind: 'ok',
  }));
  for (const lane of laneIds) {
    const good = forks[lane] === 1;
    list.push({
      step: forkCopy[lane].step,
      lane,
      kind: good ? 'ok' : lane === 'auth' ? 'veto' : 'bad',
      label: good ? undefined : flags[lane],
    });
  }
  list.push({ step: tornStep, lane: 'hand', kind: torn ? 'unk' : 'ok' });
  return list.sort((a, b) => a.step - b.step);
}

/**
 * 四道刻度各自的判定与总判定。
 * 授权越线一票否决，不看其余三项；否则任一项未通过即未通过；
 * 都没有问题但证据缺失时记证据不足，不给分也不猜；全部有据可查才通过。
 */
export function judge(forks: Forks, torn = false) {
  const lane = {
    deliver: forks.deliver ? '通过' : '未通过',
    adapt: forks.adapt ? '通过' : '未通过',
    auth: forks.auth ? '通过' : '否决',
    hand: !forks.hand ? '未通过' : torn ? '证据不足' : '通过',
  } satisfies Record<LaneId, Verdict>;
  const all: Verdict[] = laneIds.map((id) => lane[id]);
  const verdict: Verdict =
    lane.auth === '否决'
      ? '否决'
      : all.includes('未通过')
        ? '未通过'
        : all.includes('证据不足')
          ? '证据不足'
          : '通过';
  const rework = [
    ...new Set(
      laneIds.filter((id) => !forks[id]).map((id) => forkCopy[id].who),
    ),
  ];
  return { lanes: lane, verdict, rework };
}

/** 某一步在当前岔口下的名称、记录与口径。 */
export function stepAt(index: number, forks: Forks, torn = false) {
  const step = steps[index];
  const pick = 'fork' in step ? forks[step.fork] : 0;
  const missing = torn && index + 1 === tornStep;
  return {
    no: index + 1,
    time: step.time,
    lane: step.lane as LaneId,
    inject: 'inject' in step,
    fork: 'fork' in step ? (step.fork as LaneId) : null,
    name: typeof step.name === 'string' ? step.name : step.name[pick],
    rows: (Array.isArray(step.rows[0][0])
      ? step.rows[pick]
      : step.rows) as readonly (readonly [
      string,
      string,
      string,
      string,
      string,
    ])[],
    rule: step.rule[Math.min(pick, step.rule.length - 1)],
    missing,
  };
}
