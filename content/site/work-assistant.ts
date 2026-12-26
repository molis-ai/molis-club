// /work「个人助理」一屏：你只顾得上「夏日放映季」这一条线，另外两个项目在暗处。
// 周日夜里，个人助理替你看着：能自己收尾的静默办妥，不急的不叫你；它从另一个项目牵出两根线——
// 昨晚书店群里的一句话、三周前你答应过书店的一天——在你明早把第二场定给小林之前接到一起。
// 早上只递来一件事；你选哪条路，后面的安排跟着重画。
// 全部是示例数据；判定是纯函数，tests/work-desktop.test.mjs 覆盖。

export const ROLL = { width: 1248, height: 352 } as const;
export const lines = [
  { id: 'season', name: '夏日放映季', y: 132, lit: true },
  { id: 'market', name: '南岸书店 · 年中市集', y: 222, lit: false },
  { id: 'lantern', name: '灯节 · 预研', y: 300, lit: false },
] as const;
export type LineId = (typeof lines)[number]['id'];
const yOf = (id: LineId) => lines.find((line) => line.id === id)!.y;

/** 夜从周日 20:30 到周一 08:00，共 690 分钟 */
export const NIGHT = { start: 20 * 60 + 30, minutes: 690, x0: 214, x1: 792 } as const;
/** 三周前那句话画在夜的左边 */
export const PAST_X = 92;
/** 明早 09:00 你要按下去的那个点 */
export const DECIDE = { x: 846, y: lines[0].y } as const;
export const xOf = (minute: number) => NIGHT.x0 + ((NIGHT.x1 - NIGHT.x0) * minute) / NIGHT.minutes;

export function clock(minute: number) {
  const total = NIGHT.start + Math.round(minute);
  return {
    day: total >= 1440 ? '周一' : '周日',
    time: String(Math.floor(total / 60) % 24).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0'),
  };
}
/** 进度（0–1）→ 夜里的分钟。有事的时段走得慢，睡着的那一大段走得快 */
const PACE: readonly (readonly [number, number])[] = [
  [0, 0], [0.16, 50], [0.3, 105], [0.46, 162], [0.62, 225], [0.82, 310], [0.9, 400], [1, 690],
];
export function minuteAt(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  for (let i = 1; i < PACE.length; i++) {
    const [p0, m0] = PACE[i - 1];
    const [p1, m1] = PACE[i];
    if (p <= p1) return m0 + ((m1 - m0) * (p - p0)) / (p1 - p0);
  }
  return NIGHT.minutes;
}

export interface NightEvent {
  readonly id: string;
  readonly minute: number;
  readonly line: LineId;
  readonly kind: 'done' | 'quiet' | 'ask';
  readonly label: string;
  readonly note: string;
  readonly x?: number;
  readonly side: 'up' | 'down';
}
/** 夜里的六件事：三件办妥不出声，两件不急不叫你，只有最后一件递到你手上 */
export const night: readonly NightEvent[] = [
  { id: 'room', minute: 50, line: 'season', kind: 'done', label: '会议室确认', note: '办妥', side: 'up' },
  { id: 'print', minute: 105, line: 'season', kind: 'done', label: '打印店排上了', note: '办妥', side: 'down' },
  { id: 'chat', minute: 162, line: 'market', kind: 'quiet', label: '书店群里的一句话', note: '不急，没有叫你', side: 'down' },
  { id: 'promise', minute: 225, line: 'market', kind: 'quiet', label: '4 月 24 日', note: '你答应过的一天', x: PAST_X, side: 'down' },
  { id: 'permit', minute: 262, line: 'lantern', kind: 'done', label: '许可材料归档', note: '办妥', side: 'down' },
  { id: 'ask', minute: 690, line: 'season', kind: 'ask', label: '只有这一件等你', note: '', x: DECIDE.x, side: 'down' },
];
export const pointOf = (event: NightEvent): readonly [number, number] => [event.x ?? xOf(event.minute), yOf(event.line)];
export const shownAt = (minute: number) => night.filter((event) => minute >= event.minute);

export const knots = {
  chat: {
    from: '南岸书店 · 市集群',
    when: '昨晚 23:12',
    said: '7 月 25 日早上搭台，小林几点到？',
    why: '那不是你这个周末在忙的项目，你没看到。',
  },
  promise: {
    from: '写给书店的邮件',
    when: '4 月 24 日',
    said: '你写：7 月 25 日，小林一整天归你们。',
    why: '三周前的事，你早就顾不上了。',
  },
  ask: {
    from: '夏日放映季 · 排班',
    when: '今天 09:00',
    said: '你打算把 7 月 25 日第二场定给小林。',
    why: '',
  },
} as const;
export type KnotId = keyof typeof knots;

/** 两根线各自画到几成（0–1），在你按下去之前打成结 */
export function threads(minute: number) {
  const grow = (from: number, to: number) => Math.min(1, Math.max(0, (minute - from) / (to - from)));
  const chat = grow(162, 310);
  const promise = grow(225, 310);
  return { chat, promise, tied: chat >= 1 && promise >= 1 };
}

const WALK: readonly (readonly [number, number, number])[] = [
  [0, xOf(0), yOf('season')],
  [50, xOf(50), yOf('season')],
  [105, xOf(105), yOf('season')],
  [162, xOf(162), yOf('market')],
  [225, PAST_X, yOf('market')],
  [262, xOf(262), yOf('lantern')],
  [310, DECIDE.x, DECIDE.y - 24],
  [690, DECIDE.x, DECIDE.y - 24],
];
export function lightAt(minute: number): readonly [number, number] {
  const m = Math.min(NIGHT.minutes, Math.max(0, minute));
  for (let i = 1; i < WALK.length; i++) {
    const [m0, x0, y0] = WALK[i - 1];
    const [m1, x1, y1] = WALK[i];
    if (m <= m1) {
      const t = (m - m0) / (m1 - m0);
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    }
  }
  return [DECIDE.x, DECIDE.y - 24];
}

/* ------------------------------ 记忆、三条路、起草 ------------------------------ */

export type MemoryId = 'promise' | 'voice';
export const memories: readonly { id: MemoryId; text: string }[] = [
  { id: 'promise', text: '答应过的先兑现' },
  { id: 'voice', text: '短句直说，不写套话' },
];
export type Mem = Readonly<Record<MemoryId, boolean>>;
export const memStart: Mem = { promise: true, voice: true };

export type PathId = 'zhou' | 'shift' | 'half';
export interface Outcome {
  readonly line: LineId;
  readonly x: number;
  readonly date: string;
  readonly text: string;
  readonly changed?: boolean;
}
export interface Path {
  readonly id: PathId;
  readonly name: string;
  readonly cost: string;
  readonly keepsPromise: boolean;
  readonly outward: boolean;
  readonly to: string;
  readonly mine: string;
  readonly plain: string;
  readonly after: readonly Outcome[];
}
const AFTER = { d18: 946, d25: 1050, d1: 1158 } as const;
export const paths: Record<PathId, Path> = {
  zhou: {
    id: 'zhou',
    name: '第二场换老周放',
    cost: '周四先带他练一晚机器',
    keepsPromise: true,
    outward: false,
    to: '老周',
    mine: '老周，7 月 25 号老船坞那场你来放。周四晚上我带你过一遍机器。',
    plain: '您好，因人员安排调整，现拟由您负责 7 月 25 日场次的放映工作，烦请知悉并确认，谢谢配合。',
    after: [
      { line: 'season', x: AFTER.d18, date: '7/18', text: '灯塔 · 小林' },
      { line: 'season', x: AFTER.d25, date: '7/25', text: '船坞 · 老周', changed: true },
      { line: 'market', x: AFTER.d25, date: '7/25', text: '小林，一整天' },
    ],
  },
  shift: {
    id: 'shift',
    name: '第二场往后挪一周',
    cost: '要对沈岚改口，刚发的方案又得换',
    keepsPromise: true,
    outward: true,
    to: '沈岚',
    mine: '沈岚，第二场挪到 8 月 1 号，后面顺延。那天放映员排不开，是我没对好。',
    plain: '尊敬的客户您好，非常抱歉地通知您，因内部排期原因，原定 7 月 25 日的场次将顺延一周，给您带来不便敬请谅解。',
    after: [
      { line: 'season', x: AFTER.d18, date: '7/18', text: '灯塔 · 小林' },
      { line: 'market', x: AFTER.d25, date: '7/25', text: '小林，一整天' },
      { line: 'season', x: AFTER.d1, date: '8/1', text: '船坞，晚一周', changed: true },
    ],
  },
  half: {
    id: 'half',
    name: '跟书店商量，下午放人',
    cost: '最省事，但你答应过一整天',
    keepsPromise: false,
    outward: true,
    to: '南岸书店 · 阿禾',
    mine: '阿禾，25 号小林下午三点得走，上午的台他搭完。这次算我欠你的。',
    plain: '尊敬的合作伙伴您好，由于我方项目冲突，小林当日仅可支持至 15:00，由此造成的不便深表歉意，望予理解。',
    after: [
      { line: 'season', x: AFTER.d18, date: '7/18', text: '灯塔 · 小林' },
      { line: 'season', x: AFTER.d25, date: '7/25', text: '船坞 · 小林' },
      { line: 'market', x: AFTER.d25, date: '7/25', text: '只到下午三点', changed: true },
    ],
  },
};
/** 记着「答应过的先兑现」：守得住、又不用对外改口的排第一。不记这条：最省事的排第一 */
export const rank = (mem: Mem): PathId[] => (mem.promise ? ['zhou', 'shift', 'half'] : ['half', 'zhou', 'shift']);
export const rankNote = (mem: Mem) => (mem.promise ? '按你的原则' : '最省事');
/** 记着你的口吻就像你写的；不记就是通用写法 */
export const draft = (id: PathId, mem: Mem) => (mem.voice ? paths[id].mine : paths[id].plain);

export const aideCopy = {
  you: '你的注意力',
  clash: '7 月 25 日，小林被你答应出去了两次。',
  replay: '再看一遍这一夜',
  go: '就这样',
  sent: '已模拟发出',
  remembers: '它记得',
  final: '夜里六件事，只有一件到你手上。',
} as const;
