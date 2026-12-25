// /work 破题屏的脚本：一张通用的旧桌面上，十二件事轮流来要你的注意力。
// 访客自己点掉（或者放着不管，过一会儿它自己被处理），每处理一件，注意力就被拉到那里一次，
// 连起来是一团线。再把同一张桌面收进 Molis Work：十二件事各归其位。
// 全部是示例数据；判定写成纯函数，tests/work-desktop.test.mjs 逐项覆盖。

export type Win = 'doc' | 'sheet' | 'chatA' | 'chatB' | 'group' | 'board' | 'files' | 'bill';

/** 桌面按 1280×640 的逻辑画布摆：每扇窗的 x、y、宽、高 */
export const DESK = { width: 1280, height: 640 } as const;
export const windows: Record<Win, { name: string; box: readonly [number, number, number, number] }> = {
  doc: { name: '季度方案.docx', box: [24, 24, 300, 250] },
  sheet: { name: '成本表.xlsx', box: [58, 300, 280, 220] },
  chatA: { name: 'AI 对话', box: [356, 36, 296, 344] },
  chatB: { name: 'AI 对话 · 新会话', box: [684, 20, 280, 226] },
  group: { name: '项目群', box: [694, 270, 282, 250] },
  board: { name: 'AI 任务看板', box: [994, 48, 262, 250] },
  files: { name: '下载', box: [384, 404, 270, 164] },
  bill: { name: '用量', box: [1004, 340, 240, 150] },
};

export interface Demand {
  id: string;
  /** 属于四个痛点里的哪一个（workBreak.pains 的序号） */
  pain: 0 | 1 | 2 | 3;
  win: Win;
  /** 它冒出来时说的话 */
  text: string;
  /** 你不得不做的那一下 */
  act: string;
  /** 落在窗口里的哪儿（0–1），同一扇窗被拉回去几次也不叠在一起 */
  at: readonly [number, number];
}

/** 出场顺序就是数组顺序：故意在桌面两头来回跳 */
export const demands: readonly Demand[] = [
  { id: 'allow', pain: 0, win: 'chatA', text: '是否允许运行 rm -rf ./报价/tmp？', act: '允许', at: [0.62, 0.5] },
  { id: 'board', pain: 0, win: 'board', text: '待确认 5 · 失败 1', act: '挨个点开', at: [0.5, 0.42] },
  { id: 'which', pain: 1, win: 'files', text: '报价汇总_最终(2).xlsx，是哪一份？', act: '挨个打开', at: [0.4, 0.5] },
  { id: 'again', pain: 1, win: 'chatB', text: '可以先介绍一下项目背景吗？', act: '再讲一遍', at: [0.5, 0.6] },
  { id: 'redo', pain: 2, win: 'doc', text: '你改过的这一段被重新生成了', act: '再改一遍', at: [0.5, 0.56] },
  { id: 'ping', pain: 0, win: 'group', text: '林夏 @你：进度到哪了？', act: '去回一句', at: [0.56, 0.3] },
  { id: 'diff', pain: 3, win: 'sheet', text: '成本表里哪些格被改过？', act: '逐格比对', at: [0.5, 0.6] },
  { id: 'bill', pain: 3, win: 'bill', text: '本月已用 87%，重试已计费', act: '查账单', at: [0.5, 0.6] },
  { id: 'floor', pain: 1, win: 'group', text: '开售日是哪天定的？', act: '翻到 213 楼', at: [0.34, 0.56] },
  { id: 'done', pain: 3, win: 'chatA', text: '已完成。', act: '去核对', at: [0.3, 0.82] },
  { id: 'blank', pain: 2, win: 'chatB', text: '新会话：之前的规矩不记得了', act: '从头交代', at: [0.3, 0.3] },
  { id: 'climb', pain: 2, win: 'group', text: '陈默：我来接手，从哪一条看起？', act: '带他爬楼', at: [0.6, 0.82] },
];

/** 一件事在桌面上的位置（逻辑坐标） */
export function pointOf(demand: Demand): readonly [number, number] {
  const [x, y, w, h] = windows[demand.win].box;
  return [Math.round(x + w * demand.at[0]), Math.round(y + h * demand.at[1])];
}

/** 注意力从哪儿出发：手上本来在写的那份方案 */
export const HOME: readonly [number, number] = [150, 110];

/** 注意力走过的折线：从手上的事出发，按处理的先后一站站连过去 */
export function trail(handled: readonly string[]): (readonly [number, number])[] {
  const stops = handled
    .map((id) => demands.find((demand) => demand.id === id))
    .filter((demand): demand is Demand => Boolean(demand))
    .map(pointOf);
  return [HOME, ...stops];
}

export const pathOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');

/** 四个痛点各被拉走了几次 */
export function tally(handled: readonly string[]): [number, number, number, number] {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  for (const id of new Set(handled)) {
    const demand = demands.find((item) => item.id === id);
    if (demand) counts[demand.pain]++;
  }
  return counts;
}

export type Phase = 'run' | 'done' | 'calm';
export interface Play {
  phase: Phase;
  /** 已经冒出来几件 */
  shown: number;
  /** 处理掉的，按先后 */
  handled: string[];
}

export const allIds = demands.map((demand) => demand.id);
/** 落定的一帧：十二件事都处理完了，线是完整的一团。没有脚本、或者不要动效时就停在这儿 */
export const settled: Play = { phase: 'done', shown: demands.length, handled: allIds };

export type PlayAction =
  | { type: 'start' }
  | { type: 'spawn' }
  | { type: 'handle'; id: string }
  | { type: 'finish' }
  | { type: 'fold' }
  | { type: 'unfold' };

export function play(state: Play, action: PlayAction): Play {
  switch (action.type) {
    case 'start':
      return { phase: 'run', shown: 0, handled: [] };
    case 'spawn':
      if (state.phase !== 'run' || state.shown >= demands.length) return state;
      return { ...state, shown: state.shown + 1 };
    case 'handle': {
      if (state.phase !== 'run') return state;
      const at = allIds.indexOf(action.id);
      // 只能处理已经冒出来、还没处理的
      if (at < 0 || at >= state.shown || state.handled.includes(action.id)) return state;
      return { ...state, handled: [...state.handled, action.id] };
    }
    case 'finish':
      if (state.phase !== 'run' || state.handled.length < demands.length) return state;
      return { ...state, phase: 'done' };
    case 'fold':
      return state.phase === 'done' ? { ...state, phase: 'calm' } : state;
    case 'unfold':
      return state.phase === 'calm' ? { ...state, phase: 'done' } : state;
  }
}

/** 还在等你的，按冒出来的先后 */
export function pending(state: Play): Demand[] {
  return demands.slice(0, state.shown).filter((demand) => !state.handled.includes(demand.id));
}

/** 收进 Molis Work 以后，四类事各落在真实工作台的哪个控件上 */
export const landings = [
  { at: 'state', line: '要你定的，排在一处' },
  { at: 'things', line: '背景和文件只有一份' },
  { at: 'project', line: '规矩和进展留在项目里' },
  { at: 'you', line: '权限和用量定在环境里' },
] as const;

export const breakCopy = {
  start: '在这张桌面上撑一会儿',
  hint: '每一件都在等你点。放着不管，它也会把你拉过去。',
  /** 跑完以后 */
  sum: '十二件事，注意力换了十二个地方。',
  fold: '把这张桌面收进 Molis Work',
  again: '再来一次',
  /** 收进去以后 */
  calm: '同样十二件事：要你拿主意的排在一处，其余各归其位。',
  unfold: '回到那张桌面',
  focus: '注意力',
  stay: '注意力还在手上这件事',
} as const;
