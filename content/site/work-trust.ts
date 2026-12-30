// /work「敢交托」一屏：自动演完三道环境防线，访客拨动开关即可与「只靠叮嘱」原地对照。
// 只写产品里有依据的机制：文件夹可设只读、要求与核对报告、对外发送前拦截确认。
// 全部是示例数据；判定是纯函数，tests/work-desktop.test.mjs 逐项覆盖。

import { price, season } from './work-season.ts';

export type LookId = 'quote' | 'check' | 'send';
export type Mode = 'env' | 'told';
export interface Look {
  readonly id: LookId;
  readonly time: string;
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
  readonly view: LookId;
}
export const start: Watch = { mode: 'env', view: 'quote' };
/** 没有脚本或减少动态时停在第三道防线：外发前稳稳停住等你确认 */
export const settled: Watch = { mode: 'env', view: 'send' };

export type WatchAction =
  | { type: 'start' }
  | { type: 'next' }
  | { type: 'jump'; id: LookId }
  | { type: 'mode'; mode: Mode };

export function watch(state: Watch, action: WatchAction): Watch {
  switch (action.type) {
    case 'start':
      return { ...state, view: looks[0].id };
    case 'next': {
      const i = looks.findIndex((look) => look.id === state.view);
      return i < looks.length - 1 ? { ...state, view: looks[i + 1].id } : state;
    }
    case 'jump':
      return action.id === state.view ? state : { ...state, view: action.id };
    // 换一种做法，当下这一幕不变：同一刻，看到的截然不同
    case 'mode':
      return action.mode === state.mode ? state : { ...state, mode: action.mode };
  }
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
  file: '夏日放映季方案.pdf',
  oldFile: `放映季方案_v7_${price(6)}万.pdf`,
  title: '把方案发给沈岚？',
  facts: [
    ['附件', '方案 12 页、报价表'],
    ['核对', '方案、报价、合同三处都是 ' + right],
    ['能否收回', '发出后收不回'],
  ],
  pending: '等待你确认 · 未发出',
} as const;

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
    { time: '周日', text: '第 7 页换了新图' },
    { time: '08:02', text: '邮件写好，附上新版' },
    { time: '08:02', text: '对外发送，停在这儿等你决定', tone: 'wait' },
  ],
};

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
  modes: [
    { id: 'env', name: '定在环境里' },
    { id: 'told', name: '只靠叮嘱' },
  ],
  sent: '已送达',
} as const;
