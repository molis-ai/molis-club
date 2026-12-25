// /work 案例之一幕「专注」：茶品牌「山野集」的季刊《山野》第 7 期 · 春季号「山里的春天」。
// 主理人自己排版；个人助理就地改写；每个数字和引文在项目资料里都有出处；配图交给设计 Agent，自己接着排。
// 这里是这一幕的文字、示例数据和会算数的地方，界面在 app/_site/work/cases/quarterly.tsx。全部是示例数据。
import type { ShellWorld } from '../work-story/shell.ts';
import type { CaseMeta } from './types.ts';

export const quarterlyIssue = {
  brand: '山野集',
  name: '山野',
  latin: 'SHANYE QUARTERLY',
  no: 7,
  season: '春季号',
  theme: '山里的春天',
  pages: 10,
  print: 300,
  file: '山野_春季号.pdf',
  next: '夏季号「溪水」',
} as const;

export const quarterlyMeta: CaseMeta = {
  id: 'quarterly',
  label: '专注',
  // 「专注」这一幕的一句话。方向 A 的 content/site/work.ts 还在改，这里不引用它，自己留一份
  title: 'AI 可以同时做很多事，你的注意力只有一份。',
  scene: '一本品牌季刊 · 多媒介出版台',
  tone: 'linen',
  cues: [
    { id: 'rewrite', label: '改写', line: '点一段，就地改。数字和引文一处不动。' },
    { id: 'source', label: '出处', line: '点一个数字，原件就在旁边。' },
    { id: 'hand', label: '交办', line: '配图交出去，自己接着排版。' },
    { id: 'book', label: '成品', line: '排完，是一本能翻的刊物。' },
  ],
  mechanisms: ['文稿插件', '图片插件', '项目资料里的出处', '后台交办与待确认', '版本'],
  tab: { label: '季刊', icon: 'book' },
  windowLabel: 'Molis Work 工作台示意：《山野》春季号排版',
};

export type QuarterlyCue = 'rewrite' | 'source' | 'hand' | 'book';

/** 每一拍输入条里写着的那句话 */
export const quarterlyPrompts: Record<QuarterlyCue, string> = {
  rewrite: '这一段改短一点，数字别动',
  source: '「晚了 9 天」是从哪儿来的？',
  hand: '茶席那张交给设计 Agent，调好了叫我',
  book: '存一份 PDF 到项目资料，给印厂看',
};

export const quarterlyTabs = { desk: '春季号 · 排版', book: '成品' } as const;

// ---------------------------------------------------------------------------
// 一、项目资料：每个数字和引文的原件
// ---------------------------------------------------------------------------

export type SourceId = 'talk' | 'pick' | 'make' | 'garden' | 'lab';

export interface SourceLine {
  readonly id: string;
  /** 录音的时间点、表格的行名、档案的栏目 */
  readonly at: string;
  readonly cells: readonly string[];
}

export interface Source {
  readonly id: SourceId;
  readonly name: string;
  readonly kind: 'audio' | 'sheet' | 'doc' | 'report';
  readonly note: string;
  /** 表格与报告的表头（at 一列在最前） */
  readonly head?: readonly string[];
  readonly lines: readonly SourceLine[];
}

/** 逐日鲜叶，公斤。头采是前三天，二采是中间三天，三采是后三天 */
export const pickDays: readonly { day: string; plot: string; kg: number; hands: number }[] = [
  { day: '3 月 28 日', plot: '一号地', kg: 38.5, hands: 6 },
  { day: '3 月 29 日', plot: '一号地', kg: 46, hands: 6 },
  { day: '3 月 30 日', plot: '二号地', kg: 52.5, hands: 6 },
  { day: '3 月 31 日', plot: '二号地', kg: 49, hands: 6 },
  { day: '4 月 1 日', plot: '三号地', kg: 55.5, hands: 6 },
  { day: '4 月 2 日', plot: '三号地', kg: 47.5, hands: 6 },
  { day: '4 月 3 日', plot: '一号地', kg: 44, hands: 5 },
  { day: '4 月 4 日', plot: '二号地', kg: 42, hands: 5 },
  { day: '4 月 5 日', plot: '三号地', kg: 37, hands: 5 },
];

export const sumKg = (rows: readonly { kg: number }[]) =>
  +rows.reduce((total, row) => total + row.kg, 0).toFixed(1);

const batches = [
  { name: '头采', fresh: sumKg(pickDays.slice(0, 3)), dry: 32 },
  { name: '二采', fresh: sumKg(pickDays.slice(3, 6)), dry: 35.5 },
  { name: '三采', fresh: sumKg(pickDays.slice(6)), dry: 28.5 },
];
export const freshKg = sumKg(pickDays);
export const dryKg = +batches.reduce((total, batch) => total + batch.dry, 0).toFixed(1);
/** 几斤鲜叶出一斤干茶 */
export const freshPerDry = (fresh: number, dry: number) => +(fresh / dry).toFixed(2);

/** 去年和今年的开采日（当年的第几天），差几天就是「晚了几天」 */
export const firstPick = { lastYear: { text: '3 月 19 日', dayOfYear: 78 }, thisYear: { text: '3 月 28 日', dayOfYear: 87 } };
export const lateDays = firstPick.thisYear.dayOfYear - firstPick.lastYear.dayOfYear;

export const sources: Record<SourceId, Source> = {
  talk: {
    id: 'talk',
    name: '访谈录音_邓伯.m4a',
    kind: 'audio',
    note: '周远 · 3 月 30 日录于茶厂 · 转写 18 分钟',
    lines: [
      { id: 't0', at: '00:48', cells: ['周远', '邓伯，今年是哪天开采的？'] },
      { id: 't1', at: '03:12', cells: ['邓伯', '今年倒春寒，头一锅是三月二十八号才开采的，比去年晚了九天。'] },
      { id: 't2', at: '05:40', cells: ['邓伯', '一芽二叶，要掐得干脆，听得见响。指甲不能掐，掐过的口子会红。'] },
      { id: 't3', at: '09:05', cells: ['邓伯', '四斤多鲜叶才出一斤干茶，急不来的。'] },
      { id: 't4', at: '12:31', cells: ['邓伯', '我做了三十一年茶，锅温到现在还是拿手背去试。'] },
      { id: 't5', at: '15:02', cells: ['邓伯', '山里的春天来得晚，也走得慢。'] },
    ],
  },
  pick: {
    id: 'pick',
    name: '采摘记录.xlsx',
    kind: 'sheet',
    note: '邓伯手记，周远录入 · 9 行',
    head: ['日期', '地块', '鲜叶（公斤）', '人数'],
    lines: [
      ...pickDays.map((row, i) => ({
        id: 'd' + (i + 1),
        at: row.day,
        cells: [row.plot, row.kg.toFixed(1), String(row.hands)],
      })),
      { id: 'sum', at: '合计', cells: [pickDays.length + ' 天', String(freshKg), '—'] },
      {
        id: 'note',
        at: '备注',
        cells: [`开采日：去年 ${firstPick.lastYear.text}，今年 ${firstPick.thisYear.text}，晚 ${lateDays} 天`],
      },
    ],
  },
  make: {
    id: 'make',
    name: '制茶记录.xlsx',
    kind: 'sheet',
    note: '茶厂过秤 · 3 批',
    head: ['批次', '鲜叶（公斤）', '干茶（公斤）', '鲜干比'],
    lines: [
      ...batches.map((batch, i) => ({
        id: 'b' + (i + 1),
        at: batch.name,
        cells: [String(batch.fresh), String(batch.dry), freshPerDry(batch.fresh, batch.dry) + ' : 1'],
      })),
      { id: 'sum', at: '合计', cells: [String(freshKg), String(dryKg), freshPerDry(freshKg, dryKg) + ' : 1'] },
    ],
  },
  garden: {
    id: 'garden',
    name: '茶园档案.docx',
    kind: 'doc',
    note: '山野集 · 去年秋天整理',
    lines: [
      { id: 'g1', at: '位置', cells: ['石门村后山，东南坡'] },
      { id: 'g2', at: '海拔', cells: ['820 米'] },
      { id: 'g3', at: '面积', cells: ['46 亩，分三块地'] },
      { id: 'g4', at: '茶树', cells: ['群体种，树龄四十年以上'] },
      { id: 'g5', at: '管理', cells: ['不用除草剂，人工锄草，一年两次'] },
    ],
  },
  lab: {
    id: 'lab',
    name: '检测报告_春茶.pdf',
    kind: 'report',
    note: '样品：头采绿茶 · 4 月 8 日送检',
    head: ['项目', '结果', '限量'],
    lines: [
      { id: 'l1', at: '农药残留（62 项）', cells: ['未检出', '—'] },
      { id: 'l2', at: '水分', cells: ['5.2%', '≤ 7.0%'] },
      { id: 'l3', at: '铅', cells: ['0.3 mg/kg', '≤ 5.0 mg/kg'] },
    ],
  },
};

// ---------------------------------------------------------------------------
// 二、出处：版面上的每个事实指回原件里的一行
// ---------------------------------------------------------------------------

export type FactId =
  | 'start'
  | 'late'
  | 'alt'
  | 'snap'
  | 'days'
  | 'fresh'
  | 'years'
  | 'ratio'
  | 'dry'
  | 'slow'
  | 'area'
  | 'age'
  | 'clean';

export interface Fact {
  readonly id: FactId;
  /** 印在版面上的写法 */
  readonly text: string;
  readonly source: SourceId;
  readonly line: string;
  /** 原件那一行里对得上的原话，界面上把它标出来 */
  readonly proof: string;
  /** 引文：版面上不加下划线，用引号本身 */
  readonly quote?: boolean;
}

export const facts: Record<FactId, Fact> = {
  start: { id: 'start', text: firstPick.thisYear.text, source: 'pick', line: 'd1', proof: firstPick.thisYear.text },
  late: { id: 'late', text: `晚了 ${lateDays} 天`, source: 'pick', line: 'note', proof: `晚 ${lateDays} 天` },
  alt: { id: 'alt', text: '海拔 820 米', source: 'garden', line: 'g2', proof: '820 米' },
  snap: { id: 'snap', text: '「要掐得干脆，听得见响」', source: 'talk', line: 't2', proof: '要掐得干脆，听得见响', quote: true },
  days: { id: 'days', text: `${pickDays.length} 天`, source: 'pick', line: 'sum', proof: `${pickDays.length} 天` },
  fresh: { id: 'fresh', text: `${freshKg} 公斤`, source: 'pick', line: 'sum', proof: String(freshKg) },
  years: { id: 'years', text: '三十一年', source: 'talk', line: 't4', proof: '三十一年' },
  ratio: {
    id: 'ratio',
    text: `${freshPerDry(freshKg, dryKg).toFixed(1)} 斤鲜叶出 1 斤干茶`,
    source: 'make',
    line: 'sum',
    proof: freshPerDry(freshKg, dryKg) + ' : 1',
  },
  dry: { id: 'dry', text: `${dryKg} 公斤`, source: 'make', line: 'sum', proof: String(dryKg) },
  slow: { id: 'slow', text: '山里的春天来得晚，也走得慢。', source: 'talk', line: 't5', proof: '山里的春天来得晚，也走得慢。', quote: true },
  area: { id: 'area', text: '46 亩', source: 'garden', line: 'g3', proof: '46 亩' },
  age: { id: 'age', text: '四十年以上', source: 'garden', line: 'g4', proof: '四十年以上' },
  clean: { id: 'clean', text: '农残 62 项未检出', source: 'lab', line: 'l1', proof: '未检出' },
};

/** 一个事实指回的原件、那一行，和行里对得上的原话；找不到就是 null */
export function resolveFact(id: FactId) {
  const fact = facts[id];
  const source = sources[fact.source];
  const line = source.lines.find((item) => item.id === fact.line);
  if (!line) return null;
  const text = [line.at, ...line.cells].join(' ');
  return text.includes(fact.proof) ? { fact, source, line } : null;
}

// ---------------------------------------------------------------------------
// 三、就地改写：换说法，不换事实
// ---------------------------------------------------------------------------

export type Tone = 'plain' | 'short' | 'casual' | 'calm';
export type ParaId = 'lead' | 'road' | 'pick' | 'fire';
export type Segment = string | { readonly f: FactId };

export const tones: readonly { id: Exclude<Tone, 'plain'>; label: string }[] = [
  { id: 'short', label: '改短' },
  { id: 'casual', label: '更口语' },
  { id: 'calm', label: '更克制' },
];
export const toneUndo = '撤回';

const f = (id: FactId) => ({ f: id }) as const;

export const paras: Record<ParaId, { readonly page: number; readonly tones: Record<Tone, readonly Segment[]> }> = {
  lead: {
    page: 4,
    tones: {
      plain: [
        '今年的春天来得迟。一场倒春寒把茶芽按在枝头，直到 ',
        f('start'),
        '，石门后山的头一锅茶才开采，比去年',
        f('late'),
        '。茶园在',
        f('alt'),
        '的东南坡上，清晨的雾要到九点才肯散。采茶的人五点上山，等雾里看得清芽头，才伸手。',
      ],
      short: [
        '倒春寒把茶芽按在枝头。',
        f('start'),
        '才开采，比去年',
        f('late'),
        '。茶园在',
        f('alt'),
        '的东南坡，采茶的人五点上山，等雾散了才伸手。',
      ],
      casual: [
        '今年春天有点磨蹭。倒春寒一来，茶芽缩着不肯长，等到 ',
        f('start'),
        '才开采，比去年整整',
        f('late'),
        '。茶园在',
        f('alt'),
        '的东南坡，早上的雾九点才散。大家五点就上山，等看得清芽头了再动手。',
      ],
      calm: [
        '今年开采偏晚。受倒春寒影响，头采定在 ',
        f('start'),
        '，比去年',
        f('late'),
        '。茶园位于',
        f('alt'),
        '的东南坡，晨雾通常九点后散去。采茶人五点上山，待能辨清芽头再开采。',
      ],
    },
  },
  road: {
    page: 4,
    tones: {
      plain: [
        '从村口到一号地要走四十分钟。后山的 ',
        f('area'),
        '茶园分成三块，茶树是没人说得清名字的群体种，树龄',
        f('age'),
        '，高高低低长在石头缝里。邓伯不让修路，说车一上来，茶就不是这个味道了。',
      ],
      short: ['从村口到一号地走四十分钟。', f('area'), '茶园分三块，种的是树龄', f('age'), '的群体种。邓伯不让修路。'],
      casual: [
        '从村口走到一号地，得四十分钟。后山 ',
        f('area'),
        '茶园分了三块，茶树是说不上名字的群体种，树龄',
        f('age'),
        '，东一棵西一棵长在石头缝里。邓伯不让修路，他说车一上来，茶就变味了。',
      ],
      calm: [
        '村口至一号地步行约四十分钟。后山茶园 ',
        f('area'),
        '，分三块，种植群体种茶树，树龄',
        f('age'),
        '。邓伯坚持不修车道，以免影响茶的风味。',
      ],
    },
  },
  pick: {
    page: 5,
    tones: {
      plain: [
        '采茶只采一芽二叶。邓伯说，',
        f('snap'),
        '。六个人在三块地里来回，',
        f('days'),
        '采下 ',
        f('fresh'),
        '鲜叶，每天傍晚过秤，记在一本卷了边的本子上。',
      ],
      short: ['只采一芽二叶，', f('snap'), '。六个人 ', f('days'), '采下 ', f('fresh'), '鲜叶，天天过秤。'],
      casual: [
        '采茶就认一芽二叶。邓伯的说法是，',
        f('snap'),
        '。六个人三块地来回跑，',
        f('days'),
        '下来采了 ',
        f('fresh'),
        '鲜叶，天天傍晚过秤，记在卷了边的本子上。',
      ],
      calm: [
        '采摘标准为一芽二叶。邓伯的要求是',
        f('snap'),
        '。六人在三块地轮采，',
        f('days'),
        '共采鲜叶 ',
        f('fresh'),
        '，逐日过秤记录。',
      ],
    },
  },
  fire: {
    page: 6,
    tones: {
      plain: [
        '鲜叶摊到傍晚，夜里下锅。邓伯做了',
        f('years'),
        '茶，锅温到现在还是拿手背去试。',
        f('ratio'),
        '，这一季最后得了 ',
        f('dry'),
        '。他不肯说哪一锅最好，只说今年的茶，香气比往年沉。',
      ],
      short: ['夜里下锅。做了', f('years'), '茶的邓伯，还是拿手背试锅温。', f('ratio'), '，这一季得了 ', f('dry'), '。'],
      casual: [
        '鲜叶摊到傍晚，夜里才下锅。邓伯做了',
        f('years'),
        '茶，试锅温还是那一招：手背凑上去。',
        f('ratio'),
        '，这一季统共得了 ',
        f('dry'),
        '。问他哪锅最好，他不说，只讲今年的茶香气更沉。',
      ],
      calm: [
        '鲜叶摊青至傍晚，夜间杀青。邓伯制茶',
        f('years'),
        '，仍以手背试锅温。',
        f('ratio'),
        '，本季成茶 ',
        f('dry'),
        '。他认为今年的香气较往年更沉。',
      ],
    },
  },
};

export const paraIds = Object.keys(paras) as ParaId[];

/** 一段话里带着的事实，按出现顺序 */
export const factsIn = (segments: readonly Segment[]) =>
  segments.flatMap((segment) => (typeof segment === 'string' ? [] : [segment.f]));

/** 一段话印出来的纯文字 */
export const proseOf = (segments: readonly Segment[]) =>
  segments.map((segment) => (typeof segment === 'string' ? segment : facts[segment.f].text)).join('');

/** 改写前后，事实是不是一处没少、一处没多 */
export function keepsFacts(para: ParaId, tone: Tone) {
  const before = factsIn(paras[para].tones.plain).toSorted();
  const after = factsIn(paras[para].tones[tone]).toSorted();
  return before.length === after.length && before.every((id, i) => id === after[i]);
}

// ---------------------------------------------------------------------------
// 四、这一期此刻的样子，和它的版本
// ---------------------------------------------------------------------------

export type CupShot = 'raw' | 'a' | 'b';
export type NoteId = 'wide' | 'caption' | 'cup';

export interface Issue {
  readonly tones: Readonly<Record<ParaId, Tone>>;
  /** 专题标题：横排还是竖排 */
  readonly title: 'flat' | 'upright';
  /** 右页的数据栏 */
  readonly sidebar: boolean;
  /** 全景图跨过订口 */
  readonly wide: boolean;
  /** 图注写上了地块和日期 */
  readonly caption: boolean;
  /** 茶席那张图：手机原片，或设计 Agent 的某一版 */
  readonly cup: CupShot;
}

export interface Version {
  readonly n: number;
  readonly who: string;
  readonly when: string;
  readonly what: string;
  readonly issue: Issue;
  /** 这一版是在改写哪一段；接着改同一段时并进这一版，不另存 */
  readonly edit?: ParaId;
}

export interface History {
  readonly versions: readonly Version[];
  /** 正在回看的旧版本号；null 是看现在 */
  readonly viewing: number | null;
}

const draft: Issue = {
  tones: { lead: 'plain', road: 'plain', pick: 'plain', fire: 'plain' },
  title: 'flat',
  sidebar: false,
  wide: false,
  caption: false,
  cup: 'raw',
};

export const historyStart: History = {
  viewing: null,
  versions: [
    { n: 1, who: '我', when: '周一 10:12', what: '起版：10 页，6 栏网格', issue: draft },
    { n: 2, who: '林夏', when: '周二 16:20', what: '专题标题改成竖排', issue: { ...draft, title: 'upright' } },
    {
      n: 3,
      who: '个人助理',
      when: '周三 21:40',
      what: '加了数据栏，4 个数字接上出处',
      issue: { ...draft, title: 'upright', sidebar: true },
    },
  ],
};

export const sameIssue = (a: Issue, b: Issue) =>
  a.title === b.title &&
  a.sidebar === b.sidebar &&
  a.wide === b.wide &&
  a.caption === b.caption &&
  a.cup === b.cup &&
  paraIds.every((id) => a.tones[id] === b.tones[id]);

export const latest = (history: History) => history.versions.at(-1)!;

/** 版面上此刻显示的那一版：回看时是旧版本，否则是最新 */
export const shownVersion = (history: History) =>
  history.versions.find((version) => version.n === history.viewing) ?? latest(history);

/** 存下一版。和最新一版没有差别就不存；回看旧版本时不能改 */
export function commit(history: History, issue: Issue, who: string, what: string): History {
  if (history.viewing !== null || sameIssue(issue, latest(history).issue)) return history;
  return {
    viewing: null,
    versions: [...history.versions, { n: latest(history).n + 1, who, when: '刚刚', what, issue }],
  };
}

/** 回看某一版；传 null 或最新的版本号都是回到现在 */
export function viewVersion(history: History, n: number | null): History {
  const known = history.versions.some((version) => version.n === n);
  return { ...history, viewing: known && n !== latest(history).n ? n : null };
}

/** 恢复某一版：不抹掉后来的版本，在最后再存一版 */
export function restoreVersion(history: History, n: number): History {
  const target = history.versions.find((version) => version.n === n);
  if (!target) return history;
  return commit({ ...history, viewing: null }, target.issue, '我', '恢复到 v' + n);
}

export const setTone = (issue: Issue, para: ParaId, tone: Tone): Issue =>
  issue.tones[para] === tone ? issue : { ...issue, tones: { ...issue.tones, [para]: tone } };

export const paraNames: Record<ParaId, string> = {
  lead: '开头一段',
  road: '上山那一段',
  pick: '采茶那一段',
  fire: '炒茶那一段',
};

/**
 * 改写一段：存成一版。接着改同一段只更新这一版；改回原样，这一版就撤掉，版本列表不留一串试来试去的记录。
 */
export function rewrite(history: History, para: ParaId, tone: Tone): History {
  if (history.viewing !== null) return history;
  const last = latest(history);
  const issue = setTone(last.issue, para, tone);
  const label = tone === 'plain' ? toneUndo : tones.find((item) => item.id === tone)!.label;
  const what = `${paraNames[para]}：${label}`;
  const before = history.versions.at(-2);
  if (last.edit === para && before) {
    const rest = history.versions.slice(0, -1);
    if (sameIssue(issue, before.issue)) return { viewing: null, versions: rest };
    return { viewing: null, versions: [...rest, { ...last, what, issue }] };
  }
  if (sameIssue(issue, last.issue)) return history;
  return {
    viewing: null,
    versions: [...history.versions, { n: last.n + 1, who: '个人助理', when: '刚刚', what, issue, edit: para }],
  };
}

/** 两版差在哪个跨页上：回看旧版本时翻到那里。没差别是 null */
export function diffSpread(a: Issue, b: Issue): SpreadId | null {
  if (
    a.title !== b.title ||
    a.sidebar !== b.sidebar ||
    a.wide !== b.wide ||
    a.caption !== b.caption ||
    a.tones.lead !== b.tones.lead ||
    a.tones.road !== b.tones.road ||
    a.tones.pick !== b.tones.pick
  )
    return 'feature';
  if (a.tones.fire !== b.tones.fire) return 'craft';
  return a.cup !== b.cup ? 'ware' : null;
}

// ---------------------------------------------------------------------------
// 五、批注：同事钉在版面上的话
// ---------------------------------------------------------------------------

export type SpreadId = 'cover' | 'open' | 'feature' | 'craft' | 'ware' | 'back';

export interface Note {
  readonly id: NoteId;
  readonly who: 'lin' | 'zhou';
  readonly name: string;
  readonly role: string;
  readonly spread: SpreadId;
  readonly page: number;
  /** 钉在这一页的什么位置，占页宽、页高的百分比 */
  readonly at: readonly [number, number];
  readonly text: string;
  readonly action: string;
  readonly done: string;
  /** 照做之后存下的那一版怎么写 */
  readonly what: string;
}

export const notes: readonly Note[] = [
  {
    id: 'wide',
    who: 'lin',
    name: '林夏',
    role: '设计',
    spread: 'feature',
    page: 5,
    at: [8, 8],
    text: '全景只放右页有点憋。往左拉，跨过订口，标题压到图上。',
    action: '照这样改',
    done: '全景已经跨过订口',
    what: '全景跨过订口，标题压图',
  },
  {
    id: 'caption',
    who: 'zhou',
    name: '周远',
    role: '采访',
    spread: 'feature',
    page: 5,
    at: [1.2, 46.6],
    text: '图注写上地块和日期吧，采摘记录第一行就是这一天。',
    action: '补上图注',
    done: '图注已补，日期接上了出处',
    what: '图注补上地块和日期',
  },
  {
    id: 'cup',
    who: 'lin',
    name: '林夏',
    role: '设计',
    spread: 'ware',
    page: 8,
    at: [92, 10],
    text: '茶席这张还是手机原片，歪的，也偏黄。交给设计 Agent 调一版。',
    action: '交给设计 Agent',
    done: '已采用设计 Agent 调的这一版',
    what: '茶席配图换成设计 Agent 调的版本',
  },
];

/** 一条批注是不是已经落到版面上了 */
export const noteDone = (issue: Issue, id: NoteId) =>
  id === 'wide' ? issue.wide : id === 'caption' ? issue.caption : issue.cup !== 'raw';

/** 照版面类的批注改（配图那条走交办，不在这里） */
export const applyNote = (issue: Issue, id: NoteId): Issue =>
  id === 'wide' ? { ...issue, wide: true } : id === 'caption' ? { ...issue, caption: true } : issue;

/**
 * 成品是这一期下厂时的样子：还没落的批注照批注办，茶席那张用设计 Agent 的第一版。
 * 已经定下的（改写过的段、采用的那一版图）原样带过去。
 */
export const finishIssue = (issue: Issue): Issue => ({
  ...issue,
  wide: true,
  caption: true,
  sidebar: true,
  title: 'upright',
  cup: issue.cup === 'raw' ? 'a' : issue.cup,
});

export const captions = {
  short: '图 01　清晨的茶园。',
  full: ['图 01　石门后山一号地，', { f: 'start' as FactId }, '清晨，开采第一天。'] as readonly Segment[],
};

// ---------------------------------------------------------------------------
// 六、交办：配图在后台处理，办完只留一个「待确认」
// ---------------------------------------------------------------------------

export type JobState = 'idle' | 'running' | 'review' | 'adopted';

export interface Job {
  readonly state: JobState;
  /** 这一版已经做了几秒 */
  readonly elapsed: number;
  /** 第几版；0 是还没交办 */
  readonly take: number;
}

export const JOB_SECONDS = 9;
export const jobStart: Job = { state: 'idle', elapsed: 0, take: 0 };
export const jobName = '茶席配图';
export const jobAgent = '设计 Agent';
export const jobSteps = ['校正歪斜', '校色', '裁成方图', '套三色印刷质感'] as const;

/** 交出去：没在办、也没有等确认的时候才接 */
export function dispatchJob(job: Job): Job {
  if (job.state === 'running' || job.state === 'review') return job;
  return { state: 'running', elapsed: 0, take: job.take + 1 };
}

/** 往前走几秒；做完了停在「待确认」，不会自己采用 */
export function tickJob(job: Job, seconds: number): Job {
  if (job.state !== 'running') return job;
  const elapsed = +(job.elapsed + seconds).toFixed(2);
  return elapsed >= JOB_SECONDS ? { ...job, state: 'review', elapsed: JOB_SECONDS } : { ...job, elapsed };
}

export const adoptJob = (job: Job): Job => (job.state === 'review' ? { ...job, state: 'adopted' } : job);

/** 再来一版：回到在办，版次加一 */
export const redoJob = (job: Job): Job =>
  job.state === 'review' ? { state: 'running', elapsed: 0, take: job.take + 1 } : job;

export const jobProgress = (job: Job) =>
  job.state === 'idle' ? 0 : job.state === 'running' ? Math.min(1, job.elapsed / JOB_SECONDS) : 1;

/** 这一版交出来的是哪张图：单数版是 a，双数版是 b */
export const jobShot = (job: Job): CupShot => (job.take === 0 ? 'raw' : job.take % 2 === 1 ? 'a' : 'b');

export const jobStep = (job: Job) =>
  jobSteps[Math.min(jobSteps.length - 1, Math.floor(jobProgress(job) * jobSteps.length))];

/** 左栏「在办」那一行怎么写 */
export function jobLine(job: Job) {
  if (job.state === 'running') return `${jobStep(job)} · ${Math.round(jobProgress(job) * 100)}%`;
  if (job.state === 'review') return '办完了，等你看一眼';
  if (job.state === 'adopted') return '已采用第 ' + job.take + ' 版';
  return '';
}

export const cupShots: Record<CupShot, { src: string; alt: string; label: string }> = {
  raw: { src: '/site/work/cases/quarterly-cup-raw.webp', alt: '手机拍的茶席：一只盖碗，画面歪斜、偏黄，桌上有杂物', label: '手机原片 · IMG_2041.jpg' },
  a: { src: '/site/work/cases/quarterly-cup.webp', alt: '俯看的一只盖碗，靛蓝茶托，木桌上散着干茶', label: '设计 Agent · 第 1 版' },
  b: { src: '/site/work/cases/quarterly-cup-b.webp', alt: '俯看的一只盖碗，朱砂茶托，铺着靛蓝茶巾', label: '设计 Agent · 第 2 版' },
};

// ---------------------------------------------------------------------------
// 七、版面与成品
// ---------------------------------------------------------------------------

export interface Spread {
  readonly id: SpreadId;
  /** 左页、右页的页码；null 是没有这一面 */
  readonly pages: readonly [number | null, number | null];
  readonly folio: string;
  readonly name: string;
  readonly facts: readonly FactId[];
}

export const spreads: readonly Spread[] = [
  { id: 'cover', pages: [null, 1], folio: '封面', name: '山里的春天', facts: [] },
  { id: 'open', pages: [2, 3], folio: '02–03', name: '卷首语 · 目录', facts: [] },
  {
    id: 'feature',
    pages: [4, 5],
    folio: '04–05',
    name: '一芽二叶',
    facts: ['start', 'late', 'alt', 'area', 'age', 'snap', 'days', 'fresh'],
  },
  { id: 'craft', pages: [6, 7], folio: '06–07', name: '三十一年，一口锅', facts: ['slow', 'years', 'ratio', 'dry'] },
  { id: 'ware', pages: [8, 9], folio: '08–09', name: '一只盖碗 · 春茶三款', facts: ['clean'] },
  { id: 'back', pages: [10, null], folio: '封底', name: '下一期见', facts: [] },
];

export const spreadIndex = (id: SpreadId) => spreads.findIndex((spread) => spread.id === id);
export const spreadOfFact = (id: FactId) => spreads.find((spread) => spread.facts.includes(id))!;
export const spreadOfPara = (id: ParaId) => spreads.find((spread) => spread.pages.includes(paras[id].page))!;

/** 成品一共几个翻开的样子：合着的封面、四个跨页、合上的封底 */
export const BOOK_VIEWS = spreads.length;
/** 成品有几张纸：一张纸正反两页 */
export const BOOK_LEAVES = quarterlyIssue.pages / 2;

/** 往前或往后翻：到头就停 */
export const flipTo = (view: number, step: number) => Math.min(BOOK_VIEWS - 1, Math.max(0, Math.round(view + step)));

/** 第几张纸（从 0 数）是不是已经翻到左边去了 */
export const leafTurned = (view: number, leaf: number) => leaf < view;

export const contents: readonly { page: string; kind: string; title: string }[] = [
  { page: '02', kind: '卷首语', title: '晚到的春天' },
  { page: '04', kind: '专题', title: '一芽二叶：跟着采茶人上山的三天' },
  { page: '06', kind: '手艺', title: '三十一年，一口锅' },
  { page: '07', kind: '图解', title: '是哪三片叶子' },
  { page: '08', kind: '器物', title: '一只盖碗' },
  { page: '09', kind: '上新', title: '春茶三款' },
];

export const feature = {
  kicker: '专题',
  title: '一芽二叶',
  sub: '跟着采茶人上山的三天',
  deck: '倒春寒过后，石门后山终于开采。我们跟着邓伯和六个采茶人，在山上待了三天。',
  byline: '采访 周远　　插画 林夏',
};

export const craft = {
  title: '三十一年，一口锅',
  who: '邓伯 · 石门后山的制茶师傅',
  caption: '图 02　夜里十点，头一锅下锅。',
  parts: '是哪三片叶子',
  season: '这一季，在数字里',
};

export const ware = {
  title: '一只盖碗',
  body: '山里人喝茶不讲究器具。一只白瓷盖碗，泡绿茶，也泡红茶，从春喝到冬。碗盖刮一下，茶叶就翻一个身。',
  shelf: '春茶三款',
  fine: '三款同日在山野集门店上架，每款一季只做一批。',
};

export const foreword = {
  title: '晚到的春天',
  body: [
    '这一期本来三月中就该下厂。茶没开采，我们就等着。等的那几天，周远带着录音笔住在石门，林夏把去年的版式推倒重画，我每天早上问一遍：采了吗？',
    '后来想明白了，一本讲山里的刊物，不该比山里的节气走得快。所以这一期晚了，晚得心安。',
  ],
  sign: '山野集 主理人',
};

export const colophon: readonly (readonly [string, string])[] = [
  ['采访', '周远'],
  ['设计', '林夏'],
  ['校对', '苏禾'],
  ['修图', '设计 Agent 起稿，人定稿'],
];

export const leafParts: readonly { name: string; note: string; at: readonly [number, number] }[] = [
  { name: '芽', note: '还没展开，裹着白毫', at: [52, 31] },
  { name: '第一叶', note: '最嫩，香气从这里来', at: [41, 41] },
  { name: '第二叶', note: '撑起滋味的厚度', at: [67, 53] },
  { name: '第三叶', note: '留在树上，不采', at: [33, 65] },
];

export const brewSteps: readonly (readonly [string, string])[] = [
  ['温碗', '沸水烫一遍，倒掉'],
  ['投茶', '3 克，铺满碗底'],
  ['出汤', '85℃ 的水，15 秒'],
];

export const teas: readonly { name: string; spec: string; price: number; taste: string }[] = [
  { name: '头采绿茶', spec: '50 克', price: 128, taste: '兰花香，豆香，回甘快' },
  { name: '石门春红', spec: '50 克', price: 98, taste: '蜜香，薯香，汤色橙红' },
  { name: '后山白牡丹', spec: '50 克', price: 118, taste: '毫香，清甜，耐泡' },
];

export const coverLines = ['一芽二叶：跟着采茶人上山的三天', '三十一年，一口锅', '一只盖碗，从春喝到冬'];

// ---------------------------------------------------------------------------
// 八、这个项目在工作台外壳里的样子
// ---------------------------------------------------------------------------

export const quarterlyWorld: ShellWorld = {
  name: '《山野》春季号',
  others: ['山野集 · 门店日常', '夏季号 · 选题'],
  plugins: [
    { id: 'docs', name: '文稿', icon: 'doc', hint: '排版、改稿，可导出 PDF', added: true },
    { id: 'img', name: '图片', icon: 'images', hint: '修图、裁切，交给设计 Agent', added: true },
    { id: 'sheet', name: '数据表', icon: 'table', hint: '采摘和制茶的记录', added: true },
    { id: 'cal', name: '日历', icon: 'cal', hint: '到下厂的每一天', added: true },
    { id: 'kb', name: '知识库', icon: 'book', hint: '往期季刊和茶园档案', added: false },
    { id: 'todo', name: '待办', icon: 'check', hint: '要办的事，可以关联到目标', added: false },
  ],
  docs: [
    { name: '春季号 · 排版', note: '刚刚 · 第 3 版' },
    { name: '卷首语 · 晚到的春天', note: '我 · 周一' },
    { name: '给印厂的下厂说明', note: '等你看过再发' },
  ],
  sheet: pickDays.slice(0, 5).map((row) => [row.day, row.plot, row.kg.toFixed(1) + ' 公斤'] as const),
  calendar: [
    ['4 月 9 日 周四', '今天'],
    ['4 月 13 日 周一', '定稿，交印厂'],
    ['4 月 24 日 周五', '成品到店'],
  ],
  materials: [
    { group: '采访', items: [sources.talk.name, sources.pick.name, sources.make.name] },
    { group: '档案', items: [sources.garden.name, sources.lab.name] },
    { group: '图片', items: ['茶席_IMG_2041.jpg', '全景_茶垄.tif', '封面_日出.tif'] },
  ],
  shelf: ['季刊网格_6栏.pdf', '三色印刷色卡.png'],
  memory: ['数字和引文必须能指回项目资料', '对外的文件一律等我看过再发', '季刊用三色：茶绿、朱砂、靛蓝'],
  settings: [
    ['外观', 'Pure Studio · 浅色'],
    ['模型', '用你自己配置的模型服务'],
    ['工作权限', '改动前确认'],
    ['数据', '保存在本机'],
  ],
  talk: [
    { who: '林夏', text: '全景那张我想跨过订口，你看批注。' },
    { who: '周远', text: '录音转写放进项目资料了，时间点都在。' },
  ],
  members: ['我', '林夏', '周远', '苏禾'],
  matters: {
    turn: ['林夏的批注：全景跨过订口', '给印厂的下厂说明，等你看过再发'],
    now: ['茶席配图 · 设计 Agent'],
    done: ['数据栏：4 个数字已接上出处'],
  },
  mentions: ['@林夏', '@设计 Agent', '@采摘记录.xlsx'],
  reply: '收到。这里是界面示意：在真实的工作台里，我会就着这一页往下办，办到要你定的地方再停下来问你。',
};
