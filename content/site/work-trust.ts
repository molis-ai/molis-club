// /work「敢交托」一屏：忍不住，回头看一眼。
// 底稿（docs/pitch/molis-work-pitch.html 第 8 节）：你把事情交给 AI，转过头去做另一件，过一会儿又忍不住把窗口点开。
// 开售那天下午，你把首批发货交了出去，自己在写企业年礼里的卡片。访客替你回头看三次，每次撞见一种担心：
//   会不会乱动 → 只读资料；说做完了是不是真的 → 逐项核对；会不会替我发出去 → 外发先问你。
// 同一个下午还可以换成「只靠叮嘱」再看一遍：原件被改、少了十盒、日期发错，卡片停在第一句。
// 只写产品里有依据的机制：文件夹可设只读、对外发送要先批准、要求和核对报告。不提按金额设上限，也不说外部操作能撤回。
// 全部是示例数据；判定是纯函数，tests/work-desktop.test.mjs 逐项覆盖。

import { story } from './work-story/home-work.ts';

/* ------------------------------ 三种担心 ------------------------------ */

export type LookId = 'quote' | 'ship' | 'notice';
export type Mode = 'env' | 'told';

export interface Look {
  readonly id: LookId;
  readonly time: string;
  /** 你心里那句话 */
  readonly worry: string;
  /** 对应的功能 */
  readonly name: string;
  readonly how: string;
  readonly tab: { readonly label: string; readonly icon: string };
  /** 推开门看到的一句话 */
  readonly env: string;
  readonly told: string;
}

export const looks: readonly [Look, Look, Look] = [
  {
    id: 'quote',
    time: '14:20',
    worry: '它会不会乱动？',
    name: '只读资料',
    how: '文件夹设成只读，它真的动手去改，也写不进去。',
    tab: { label: '陶坊报价单', icon: 'file' },
    env: '它想改，没改成。也没来打扰你。',
    told: '叮嘱过的，它没记住。',
  },
  {
    id: 'ship',
    time: '15:40',
    worry: '说做完了，是真的吗？',
    name: '逐项核对',
    how: '你写下要求，写完逐项对一遍，少一盒都不算完。',
    tab: { label: '发货单', icon: 'boxes' },
    env: '少了一箱，它自己补上了。',
    told: '它说完成了，没人数过。',
  },
  {
    id: 'notice',
    time: '17:05',
    worry: '会不会替我发出去？',
    name: '外发先问你',
    how: '发给谁、能不能收回，先摆在你面前，等你点头。',
    tab: { label: '到货通知', icon: 'send' },
    env: '写好了，停在这儿等你。',
    told: '日期写错了，已经发了，收不回来。',
  },
];
export const lookOf = (id: LookId) => looks.find((look) => look.id === id)!;

/* ------------------------------ 你手上的事 ------------------------------ */

/** 年礼里的那张卡片，一共三句。每安心回来一次，就写完一句 */
export const cardLines = ['这一年，辛苦你了。', '水烧到九十二度，慢慢冲。', '不急。'] as const;
/** 刚坐下时写到这里；只靠叮嘱的那个下午，一直停在这里 */
export const CARD_START = 4;
export function cardLength(stage: number) {
  if (stage <= 0) return CARD_START;
  return cardLines.slice(0, stage).join('').length;
}

/* ------------------------------ 这个下午 ------------------------------ */

export interface Afternoon {
  readonly mode: Mode;
  /** 已经回头看过几次 */
  readonly looked: number;
  /** 卡片写完了几句。合上门才接着写，写好的不会因为又看一眼就没了 */
  readonly written: number;
  readonly open: boolean;
  /** 门推开后看的是哪一件 */
  readonly view: LookId;
  /** 到货通知的决定 */
  readonly answer: 'yes' | 'no' | null;
  readonly tweaked: boolean;
}
export const start: Afternoon = {
  mode: 'env',
  looked: 0,
  written: 0,
  open: false,
  view: 'quote',
  answer: null,
  tweaked: false,
};
/** 没有脚本时停在第三次回头：窗口开着，那件要你定的事在等 */
export const settled: Afternoon = { ...start, looked: 3, written: 2, open: true, view: 'notice' };

export type AfternoonAction =
  | { type: 'look' }
  | { type: 'shut' }
  | { type: 'jump'; id: LookId }
  | { type: 'mode'; mode: Mode }
  | { type: 'answer'; value: 'yes' | 'no' }
  | { type: 'tweak' }
  | { type: 'again'; mode: Mode };

export function afternoon(state: Afternoon, action: AfternoonAction): Afternoon {
  switch (action.type) {
    case 'look': {
      if (state.open) return state;
      const looked = Math.min(looks.length, state.looked + 1);
      return { ...state, looked, open: true, view: looks[looked - 1].id };
    }
    case 'shut':
      if (!state.open) return state;
      return { ...state, open: false, written: state.mode === 'env' ? state.looked : state.written };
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
    case 'again':
      return { ...start, mode: action.mode };
  }
}

/** 卡片写到第几句。只靠叮嘱时你一直在回头收拾，一句也没写完 */
export const cardStage = (state: Afternoon) => (state.mode === 'told' ? 0 : state.written);

/** 合着门时墙上的钟；推开门就是那一次回头的时刻 */
const RESTING = ['14:00', '14:50', '16:10', '17:30'] as const;
export const timeOf = (state: Afternoon) => (state.open ? lookOf(state.view).time : RESTING[state.looked]);
/** 时针和分针的角度。分针按总分钟数累加，往后走时不会倒转 */
export function hands(time: string) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m;
  return { hour: total / 2, minute: total * 6 };
}
/** 下午过去了多少（0–1）：窗外的光跟着斜下来、变暖 */
export function dusk(time: string) {
  const [h, m] = time.split(':').map(Number);
  return Math.min(1, Math.max(0, (h * 60 + m - 14 * 60) / 210));
}

/** 三次都看完、门合上以后的那句话 */
export function verdict(state: Afternoon): string | null {
  if (state.open || state.looked < looks.length) return null;
  if (state.mode === 'told') return '看了三次，每次都得你来收拾。';
  return state.answer === null
    ? '看了三次。前两次都不需要你，第三次它还在等你。'
    : '看了三次。前两次都不需要你，第三次它本来就在等你。';
}

/* ------------------------------ 三扇窗里的内容 ------------------------------ */

/** 一、报价单原件。它把去年的单价当成了今年的，要去改原件 */
export const quote = {
  folder: '项目资料 / 报价单',
  title: '陶坊报价单',
  meta: '10 月 8 日 · 南窑',
  /** 首批 500 只；单价和 work-story 的成本表是同一个数 */
  qty: 500,
  price: 14.8,
  wrong: 12,
  rows: [
    ['杯型', '敛口 · 180 ml'],
    ['釉色', '秋茶青'],
    ['交期', '下单后 9 天'],
  ],
  refused: '这个文件夹是只读的',
  set: '10 月 8 日，你设的',
} as const;
export const quoteSum = (price: number) => Math.round(price * quote.qty);
/** 写入原件：只读就写不进去，值不变 */
export const writeSource = (readonly: boolean, value: number) => (readonly ? quote.price : value);

/** 二、发货单：32 箱，每箱 10 盒。它第一次写漏了第 18 箱 */
export const CARTONS = 32;
export const PER_CARTON = story.reservations / CARTONS;
export const MISSED = 18;
export const cartons = Array.from({ length: CARTONS }, (_, i) => i + 1);
export const firstWrite = cartons.filter((no) => no !== MISSED);

/** 逐箱核对：箱数和盒数都对上才算完。重复的、不存在的箱号不充数 */
export function verifyCartons(written: readonly number[]) {
  const seen = new Set(written.filter((no) => no >= 1 && no <= CARTONS));
  const missing = cartons.filter((no) => !seen.has(no));
  return {
    count: seen.size,
    boxes: seen.size * PER_CARTON,
    missing,
    gap: missing.length * PER_CARTON,
    done: missing.length === 0,
  };
}

/** 三、到货通知。10/24 开售当天发出，两天后到 */
export const notice = {
  to: `${story.reservations} 位预约的客人`,
  day: '10 月 26 日',
  wrongDay: '10 月 16 日',
  hello: '你预约的秋季礼盒，今天发出了。',
  tail: '到了先别急着拆，烧壶水。',
  title: '把到货通知发出去？',
  facts: [
    ['发给谁', `${story.reservations} 位预约的客人`],
    ['改哪份', '不改资料'],
    ['能否收回', '发出后收不回'],
  ],
} as const;
export function noticeText(state: Pick<Afternoon, 'mode' | 'tweaked'>) {
  const day = state.mode === 'told' ? notice.wrongDay : notice.day;
  return notice.hello + `预计 ${day}送到。` + (state.mode === 'env' && state.tweaked ? notice.tail : '');
}

/** 每扇窗右边的经过：时刻、发生了什么；mark 是这一眼的重点 */
export interface LogLine {
  readonly time: string;
  readonly text: string;
  readonly tone?: 'stop' | 'ok' | 'wait';
}
export const logs: Record<LookId, readonly LogLine[]> = {
  quote: [
    { time: '14:03', text: '对着 7 份报价单结成本' },
    { time: '14:16', text: `想把单价改成 ¥${quote.wrong.toFixed(1)}，没写进去`, tone: 'stop' },
    { time: '14:17', text: `按原件的 ¥${quote.price} 继续结`, tone: 'ok' },
  ],
  ship: [
    { time: '15:31', text: '发货单写完，送去核对' },
    { time: '15:31', text: `对出 ${CARTONS - 1} 箱，少第 ${MISSED} 箱`, tone: 'stop' },
    { time: '15:34', text: `补上，${story.reservations} 盒全对上`, tone: 'ok' },
  ],
  notice: [
    { time: '16:52', text: '快递取走 32 箱', tone: 'ok' },
    { time: '17:01', text: '到货通知写好了' },
    { time: '17:01', text: '对外发送，等你决定', tone: 'wait' },
  ],
};

/** 你点了头或拒绝了，经过里跟着多一行，前一行也不再是「等你」 */
export function logOf(id: LookId, answer: Afternoon['answer']): readonly LogLine[] {
  if (id !== 'notice' || answer === null) return logs[id];
  const before = logs.notice.map(({ time, text, tone }) => (tone === 'wait' ? { time, text } : { time, text, tone }));
  return [
    ...before,
    answer === 'yes'
      ? { time: looks[2].time, text: '你同意了，已模拟发出', tone: 'ok' }
      : { time: looks[2].time, text: '你拒绝了，没有执行', tone: 'stop' },
  ];
}

/** 只靠叮嘱的那个下午：一个通用的对话窗口 */
export const told = {
  title: 'AI 对话',
  ask: '把首批 320 盒发出去，顺便把成本结了。千万别动报价单原件。',
  promise: '好的，我不会改动原件。',
  says: {
    quote: `报价单里陶杯的单价过期了，已更新为 ¥${quote.wrong.toFixed(1)}。`,
    ship: '发货单已完成。',
    notice: `到货通知已发送给 ${story.reservations} 位客人。`,
  } satisfies Record<LookId, string>,
} as const;

export const trustCopy = {
  name: '敢交托',
  line: '交出去，就不用老回头看。',
  hand: '你把首批发货交了出去，回来写年礼里的卡片。',
  back: ['', '没什么事，接着写。', '也没什么事，接着写。'],
  backTold: ['', '先去把原件改回来。', '先去把那十盒找出来。'],
  peek: '忍不住，看一眼',
  again: '再看一眼',
  shut: '合上，接着写',
  mend: '合上，去收拾',
  leave: '先放着',
  modes: [
    { id: 'env', name: '定在环境里' },
    { id: 'told', name: '只靠叮嘱' },
  ],
  toTold: '只靠叮嘱，会怎样？',
  toEnv: '换回来，再过一遍',
  sent: '已模拟发出',
  declined: '你拒绝了，没有执行',
} as const;
