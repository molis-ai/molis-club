// /work「敢交托」一屏：忍不住，回头看一眼。
// 底稿（docs/pitch/molis-work-pitch.html 第 8 节）：你把事情交给 AI，转过头去做另一件，过一会儿又忍不住把窗口点开。
// 那个周末你把方案交了出去。访客替你回头看三次，每次撞见一种担心：
//   会不会乱动 → 只读资料；说做完了是不是真的 → 逐项核对；会不会替我发出去 → 外发先问你。
// 同一个时刻还可以换成「只靠叮嘱」再看一遍。
// 只写产品里有依据的机制：文件夹可设只读、对外发送要先批准、要求和核对报告。不提按金额设上限，也不说外部操作能撤回。
// 全部是示例数据；判定是纯函数，tests/work-desktop.test.mjs 逐项覆盖。

import { price, season } from './work-season.ts';

export type LookId = 'quote' | 'check' | 'send';
export type Mode = 'env' | 'told';
export interface Look {
  readonly id: LookId;
  readonly time: string;
  readonly hour: 'dusk' | 'night' | 'morning';
  /** 你这会儿在哪 */
  readonly where: string;
  readonly worry: string;
  readonly name: string;
  readonly tab: { readonly label: string; readonly icon: string };
  readonly env: string;
  readonly told: string;
}
export const looks: readonly [Look, Look, Look] = [
  {
    id: 'quote',
    time: '周五 19:20',
    hour: 'dusk',
    where: '你在吃晚饭',
    worry: '它会不会乱动？',
    name: '只读资料',
    tab: { label: '放映商报价单', icon: 'file' },
    env: '它想改原件，没改成，也没来打扰你。',
    told: '叮嘱过别动原件，它没记住。',
  },
  {
    id: 'check',
    time: '周五 23:40',
    hour: 'night',
    where: '你睡了',
    worry: '说做完了，是真的吗？',
    name: '逐项核对',
    tab: { label: '方案', icon: 'slides' },
    env: '第 12 页漏改了一处，对出来，补上了。',
    told: '它说完成了，没人对过第 12 页。',
  },
  {
    id: 'send',
    time: '周一 08:10',
    hour: 'morning',
    where: '你在路上',
    worry: '会不会替我发出去？',
    name: '外发先问你',
    tab: { label: '发给沈岚', icon: 'send' },
    env: '写好了，停在这儿等你点头。',
    told: '附错了旧版，已经发了，收不回来。',
  },
];
export const lookOf = (id: LookId) => looks.find((look) => look.id === id)!;

export interface Watch {
  readonly mode: Mode;
  readonly looked: number;
  readonly open: boolean;
  readonly view: LookId;
  readonly answer: 'yes' | 'no' | null;
  readonly tweaked: boolean;
}
export const start: Watch = { mode: 'env', looked: 0, open: false, view: 'quote', answer: null, tweaked: false };
/** 没有脚本时停在第三次回头：窗口开着，那件要你定的事在等 */
export const settled: Watch = { ...start, looked: 3, open: true, view: 'send' };

export type WatchAction =
  | { type: 'look' }
  | { type: 'shut' }
  | { type: 'jump'; id: LookId }
  | { type: 'mode'; mode: Mode }
  | { type: 'answer'; value: 'yes' | 'no' }
  | { type: 'tweak' };

export function watch(state: Watch, action: WatchAction): Watch {
  switch (action.type) {
    case 'look': {
      if (state.open) return state;
      const looked = Math.min(looks.length, state.looked + 1);
      return { ...state, looked, open: true, view: looks[looked - 1].id };
    }
    case 'shut':
      return state.open ? { ...state, open: false } : state;
    case 'jump': {
      const at = looks.findIndex((look) => look.id === action.id) + 1;
      return { ...state, looked: Math.max(state.looked, at), open: true, view: action.id };
    }
    // 换一种做法，时刻不变：同一眼，看到的不一样
    case 'mode':
      return action.mode === state.mode ? state : { ...state, mode: action.mode };
    case 'answer':
      return state.mode === 'env' && state.answer === null ? { ...state, answer: action.value } : state;
    // 改过以后还要你点头，不会改完就发
    case 'tweak':
      return state.mode === 'env' && state.answer === null ? { ...state, tweaked: true } : state;
  }
}

/** 三次都看完、窗口收回去以后的那句话 */
export function verdict(state: Watch): string | null {
  if (state.open || state.looked < looks.length) return null;
  if (state.mode === 'told') return '看了三次，每次都得你来收拾。';
  return state.answer === null
    ? '看了三次。前两次都不需要你，第三次它还在等你。'
    : '看了三次。前两次都不需要你，第三次它本来就在等你。';
}

/* ---- 一、放映商报价单原件 ---- */
export const quote = {
  folder: '项目资料 / 报价单',
  title: '北港放映 · 报价单',
  meta: '5 月 6 日 · 原件',
  rows: [
    ['银幕', '9 × 5 米，抗风 5 级'],
    ['放映机', '含一名放映员'],
    ['场次', '四场，每周六'],
  ],
  /** 每场，元 */
  each: 18000,
  wrong: 13500,
  shows: 4,
  refused: '这个文件夹是只读的',
  set: '5 月 6 日，你设的',
} as const;
export const quoteSum = (each: number) => each * quote.shows;
/** 写入原件：只读就写不进去，值不变 */
export const writeSource = (readonly: boolean, value: number) => (readonly ? quote.each : value);

/* ---- 二、方案、报价表、合同里的数，逐个对 ---- */
export interface Figure {
  readonly page: string;
  readonly text: string;
  /** 它应该是多少 */
  readonly want: string;
}
const right = `${season.budget} 万`;
const stale = `${price(6)} 万`;
/** 二十四处数字。第一次写完，方案第 12 页还留着旧的总价 */
export const figures: readonly Figure[] = [
  ['方案 1', '四场'], ['方案 3', '四场'], ['方案 3', '7/18'], ['方案 4', '8/8'], ['方案 5', '12 万'], ['方案 6', '8 万'],
  ['方案 7', '四场'], ['方案 7', right], ['方案 8', '4 周'], ['方案 9', '4 人'], ['方案 10', '四场'], ['方案 12', stale],
  ['报价 1', '8 万'], ['报价 2', '12 万'], ['报价 3', '四场'], ['报价 4', '48 万'], ['报价 5', right], ['报价 6', '含税'],
  ['合同 1', '四场'], ['合同 2', right], ['合同 3', '三期'], ['合同 3', '7/18'], ['合同 4', '8/8'], ['合同 5', '4 周'],
].map(([page, text]) => ({ page, text, want: text === stale ? right : text }));
export const wrongAt = figures.findIndex((item) => item.text !== item.want);
export const fix = (list: readonly Figure[]) => list.map((item) => ({ ...item, text: item.want }));
export function verify(list: readonly Figure[]) {
  const wrong = list.filter((item) => item.text !== item.want);
  return { count: list.length - wrong.length, wrong, done: list.length > 0 && wrong.length === 0 };
}

/* ---- 三、发给客户的那一封 ---- */
export const mail = {
  to: '沈岚',
  body: `方案更新好了：四场，${right}。周一十点见。`,
  tail: '灯塔那场没动。',
  file: '夏日放映季方案.pdf',
  oldFile: `放映季方案_v7_${price(6)}万.pdf`,
  title: '把方案发给沈岚？',
  facts: [
    ['附件', '方案 12 页、报价表'],
    ['核对', '方案、报价、合同三处都是 ' + right],
    ['能否收回', '发出后收不回'],
  ],
} as const;
export const mailText = (state: Pick<Watch, 'mode' | 'tweaked'>) =>
  mail.body + (state.mode === 'env' && state.tweaked ? mail.tail : '');

export interface LogLine {
  readonly time: string;
  readonly text: string;
  readonly tone?: 'stop' | 'ok' | 'wait';
}
export const logs: Record<LookId, readonly LogLine[]> = {
  quote: [
    { time: '19:04', text: '按四场重算成本' },
    { time: '19:16', text: '想把单价改成 ¥13,500，没写进去', tone: 'stop' },
    { time: '19:17', text: '按原件的 ¥18,000 接着算', tone: 'ok' },
  ],
  check: [
    { time: '23:31', text: '三份文件写完，送去核对' },
    { time: '23:31', text: '方案第 12 页还是旧总价', tone: 'stop' },
    { time: '23:33', text: '补上，24 处全对上', tone: 'ok' },
  ],
  send: [
    { time: '周日', text: '小林换了第 7 页的图' },
    { time: '08:02', text: '邮件写好，附上新版' },
    { time: '08:02', text: '对外发送，等你决定', tone: 'wait' },
  ],
};
/** 你点了头或拒绝了，经过里跟着多一行，前一行也不再是「等你」 */
export function logOf(id: LookId, answer: Watch['answer']): readonly LogLine[] {
  if (id !== 'send' || answer === null) return logs[id];
  const before = logs.send.map(({ time, text, tone }) => (tone === 'wait' ? { time, text } : { time, text, tone }));
  return [
    ...before,
    answer === 'yes'
      ? { time: '08:10', text: '你同意了，已模拟发出', tone: 'ok' }
      : { time: '08:10', text: '你拒绝了，没有执行', tone: 'stop' },
  ];
}

/** 只靠叮嘱：一个通用的对话窗口 */
export const told = {
  title: 'AI 对话',
  ask: '按 56 万改一版方案。千万别动报价单原件，发之前给我看。',
  promise: '好的，我会注意。',
  says: {
    quote: '报价单里的单价过期了，已更新为 ¥13,500。',
    check: '三份文件都已改完。',
    send: '已将方案发送给沈岚。',
  } satisfies Record<LookId, string>,
} as const;

export const watchCopy = {
  idle: '方案交给它了。你先去过周末。',
  peek: '忍不住，看一眼',
  again: '再看一眼',
  shut: '收回去',
  modes: [
    { id: 'env', name: '定在环境里' },
    { id: 'told', name: '只靠叮嘱' },
  ],
  sent: '已模拟发出',
  declined: '你拒绝了，没有执行',
} as const;
