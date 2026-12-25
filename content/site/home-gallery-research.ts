// 画廊 · 访谈溯源台。十二场面包店店主访谈理出的结论：把一句原话挪到别的结论下，占比重算。示例数据。

export type FindingId = 'noshow' | 'entry' | 'forecast' | 'install' | 'price';

export interface Finding {
  readonly id: FindingId;
  readonly title: string;
}

export const researchBrief = {
  title: '线上预订 · 店主访谈',
  interviews: 12,
  hours: 9,
} as const;

/** 顺序是 AI 第一次理出来时的顺序，占比相同时按它排 */
export const findings: readonly Finding[] = [
  { id: 'noshow', title: '最怕做好了没人来取' },
  { id: 'entry', title: '预订入口太深，老客找不到' },
  { id: 'forecast', title: '想头天就知道明天做多少' },
  { id: 'install', title: '不想让客人再装一个应用' },
  { id: 'price', title: '价格不是主要顾虑' },
];

export interface Quote {
  readonly id: string;
  /** 第几场访谈 */
  readonly interview: number;
  /** 第几分钟 */
  readonly minute: number;
  readonly text: string;
  /** AI 最初把它归在哪条结论下 */
  readonly finding: FindingId;
  /** AI 拿不准：也可以归到这一条 */
  readonly maybe?: FindingId;
}

export const quotes: readonly Quote[] = [
  { id: 'q1', interview: 2, minute: 14, finding: 'noshow', text: '上周六订了八个欧包，下午只来取了五个，剩下的只能自己吃。' },
  { id: 'q2', interview: 5, minute: 22, finding: 'noshow', text: '最怕的不是没单，是做好了人不来。' },
  { id: 'q3', interview: 7, minute: 9, finding: 'noshow', maybe: 'forecast', text: '要是能提前一天锁单，我就敢多做点。' },
  { id: 'q4', interview: 9, minute: 31, finding: 'noshow', text: '一下雨，说好来取的能少一半。' },
  { id: 'q5', interview: 11, minute: 17, finding: 'noshow', text: '取货前能不能替我提醒一下客人，我老忘。' },
  { id: 'q6', interview: 3, minute: 27, finding: 'noshow', text: '有几位总放鸽子，可我又不好意思说。' },
  { id: 'q7', interview: 1, minute: 6, finding: 'entry', text: '老客都说找不到在哪订，最后还是在微信上喊我。' },
  { id: 'q8', interview: 4, minute: 12, finding: 'entry', text: '入口藏在第三层，我自己都要点半天。' },
  { id: 'q9', interview: 8, minute: 19, finding: 'entry', text: '客人截图来问我：是点这个吗？' },
  { id: 'q10', interview: 10, minute: 8, finding: 'entry', maybe: 'install', text: '订一次要先下载、注册，再填五样东西。' },
  { id: 'q11', interview: 5, minute: 30, finding: 'entry', text: '他们宁可打电话。' },
  { id: 'q12', interview: 6, minute: 15, finding: 'forecast', text: '我想头天晚上就知道明天要揉多少面。' },
  { id: 'q13', interview: 2, minute: 33, finding: 'forecast', text: '订单零零散散地进来，我没法排产。' },
  { id: 'q14', interview: 12, minute: 21, finding: 'forecast', text: '周末和工作日差一倍，全凭感觉。' },
  { id: 'q15', interview: 3, minute: 5, finding: 'install', text: '手机里的应用太多了，能不能就在微信里。' },
  { id: 'q16', interview: 8, minute: 26, finding: 'install', text: '让客人下个应用？他们直接就不订了。' },
  { id: 'q17', interview: 12, minute: 11, finding: 'install', text: '我自己都不想装。' },
  { id: 'q18', interview: 9, minute: 44, finding: 'install', text: '下载链接发过去，十个人里八个不点。' },
  { id: 'q19', interview: 4, minute: 37, finding: 'price', text: '贵一点没关系，省心就行。' },
];

/** 每句原话现在归在哪条结论下 */
export type ResearchAssign = Readonly<Record<string, FindingId>>;

export const researchInitial: ResearchAssign = Object.fromEntries(
  quotes.map((q) => [q.id, q.finding]),
);

export function researchMove(assign: ResearchAssign, quoteId: string, to: FindingId): ResearchAssign {
  if (!quotes.some((q) => q.id === quoteId) || assign[quoteId] === to) return assign;
  return { ...assign, [quoteId]: to };
}

export type FindingSupport = 'solid' | 'thin' | 'empty';

export interface FindingReport {
  readonly id: FindingId;
  readonly title: string;
  readonly quotes: readonly Quote[];
  /** 说到这件事的访谈场次，升序 */
  readonly interviews: readonly number[];
  /** 十二场里占百分之几 */
  readonly pct: number;
  readonly support: FindingSupport;
  /** 排第几，从 0 起 */
  readonly rank: number;
}

/** 按「有几场访谈说到」重算占比和排序；占比相同保持原顺序 */
export function researchReport(assign: ResearchAssign): readonly FindingReport[] {
  const rows = findings.map((finding, index) => {
    const own = quotes.filter((q) => (assign[q.id] ?? q.finding) === finding.id);
    const interviews = [...new Set(own.map((q) => q.interview))].sort((a, b) => a - b);
    const support: FindingSupport =
      interviews.length === 0 ? 'empty' : interviews.length < 3 ? 'thin' : 'solid';
    return {
      id: finding.id,
      title: finding.title,
      quotes: own,
      interviews,
      pct: Math.round((interviews.length / researchBrief.interviews) * 100),
      support,
      index,
    };
  });
  const order = [...rows].sort(
    (a, b) => b.interviews.length - a.interviews.length || a.index - b.index,
  );
  return rows.map(({ index: _index, ...row }) => ({
    ...row,
    rank: order.findIndex((o) => o.id === row.id),
  }));
}

/** AI 的一句话 */
export function researchNote(assign: ResearchAssign): string {
  const report = researchReport(assign);
  const empty = report.find((r) => r.support === 'empty');
  if (empty) return `「${empty.title}」现在没有一句原话支撑，不该再写进结论。`;
  const moved = quotes.filter((q) => (assign[q.id] ?? q.finding) !== q.finding).length;
  const thin = report.find((r) => r.support === 'thin');
  const tail = thin ? `「${thin.title}」只有 ${thin.interviews.length} 场提到，写进报告前再想想。` : '';
  if (moved === 0) return `十二场访谈理出 5 条结论，每条都能点回原话。有 2 句我拿不准归哪条，标出来了。${tail}`;
  return `你改归了 ${moved} 句，占比已经按场次重算。${tail}`;
}
