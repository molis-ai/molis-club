// 画廊 · 合同审阅台。客户发来的续约合同：采纳或退回一条，整份合同的风险和能不能签立刻变化。示例数据。

export type ClauseLevel = 'low' | 'mid' | 'high';
export type ClauseDecision = 'pending' | 'accepted' | 'rejected' | 'legal';

/** 对照里的一段：same 两边都有，del 只在原文，ins 只在新稿 */
export type DiffPart = readonly ['same' | 'del' | 'ins', string];

export interface ContractClause {
  readonly id: string;
  /** 第几条 */
  readonly no: number;
  readonly title: string;
  readonly diff: readonly DiffPart[];
  readonly level: ClauseLevel;
  /** 采纳这处改动会带来的风险分 */
  readonly risk: number;
  /** AI 读完后的一句判断 */
  readonly note: string;
  readonly advice: 'accept' | 'reject' | 'legal';
  /** 超出我给的权限，只能转给法务 */
  readonly locked?: string;
}

export const contractBrief = {
  title: '年度服务续约合同',
  from: '客户法务 · 修订稿第 2 版',
  total: 32,
  /** 风险分到这条线以下，才算可以放心签 */
  signLine: 20,
} as const;

export const contractClauses: readonly ContractClause[] = [
  {
    id: 'c4',
    no: 4,
    title: '付款周期',
    diff: [
      ['same', '甲方应在收到发票后 '],
      ['del', '30'],
      ['ins', '60'],
      ['same', ' 日内付清当期款项。'],
    ],
    level: 'mid',
    risk: 14,
    note: '账期翻倍。按去年每月的回款算，手里要多垫一个月的人力成本。',
    advice: 'reject',
  },
  {
    id: 'c7',
    no: 7,
    title: '服务范围',
    diff: [
      ['same', '乙方提供年度设计与维护服务'],
      ['ins', '，含两次不超过一天的现场培训'],
      ['same', '。'],
    ],
    level: 'low',
    risk: 6,
    note: '多了两天现场培训。去年其实也去了两次，写进来不亏。',
    advice: 'accept',
  },
  {
    id: 'c9',
    no: 9,
    title: '交付验收',
    diff: [
      ['same', '甲方应在交付后 '],
      ['del', '5'],
      ['ins', '15'],
      ['same', ' 个工作日内完成验收，逾期视为通过。'],
    ],
    level: 'low',
    risk: 5,
    note: '验收期变长，尾款会晚到两周。逾期视为通过这句还在。',
    advice: 'accept',
  },
  {
    id: 'c12',
    no: 12,
    title: '知识产权',
    diff: [
      ['same', '交付成果的著作权归甲方所有'],
      ['del', '；乙方保留其通用方法、模板与工具的权利'],
      ['ins', '，包括乙方在履约中使用的全部方法、模板与工具'],
      ['same', '。'],
    ],
    level: 'high',
    risk: 22,
    note: '连我们自己的方法和模板也要一并归对方，以后给别的客户用都成问题。',
    advice: 'legal',
    locked: '涉及权利归属，按你定的规矩要法务看过',
  },
  {
    id: 'c15',
    no: 15,
    title: '保密期限',
    diff: [
      ['same', '保密义务自合同终止之日起持续 '],
      ['del', '2'],
      ['ins', '5'],
      ['same', ' 年。'],
    ],
    level: 'low',
    risk: 3,
    note: '期限拉长。我们本来也不会往外说，影响很小。',
    advice: 'accept',
  },
  {
    id: 'c18',
    no: 18,
    title: '违约责任',
    diff: [
      ['same', '乙方承担的违约金'],
      ['del', '以合同总额的 20% 为限'],
      ['ins', '不设上限，并赔偿甲方由此产生的全部间接损失'],
      ['same', '。'],
    ],
    level: 'high',
    risk: 26,
    note: '上限拿掉了，还加上间接损失。出一次事故，赔的可能比这份合同挣的多。',
    advice: 'legal',
    locked: '违约金上限变化，按你定的规矩要法务看过',
  },
  {
    id: 'c21',
    no: 21,
    title: '续约与终止',
    diff: [
      ['same', '本合同期限一年'],
      ['ins', '，到期自动续约一年；任何一方须提前 90 日书面通知方可不续'],
      ['same', '。'],
    ],
    level: 'mid',
    risk: 10,
    note: '自动续约本身是好事，但 90 天太早。忘了通知就要多绑一年。',
    advice: 'reject',
  },
  {
    id: 'c24',
    no: 24,
    title: '价格调整',
    diff: [
      ['same', '服务费按附件一执行'],
      ['del', '，乙方每年可按不超过 5% 的幅度调整'],
      ['same', '。'],
    ],
    level: 'mid',
    risk: 9,
    note: '调价的口子被删了。配上自动续约，等于把价格锁死两年。',
    advice: 'reject',
  },
  {
    id: 'c27',
    no: 27,
    title: '争议解决',
    diff: [
      ['same', '因本合同产生的争议，提交'],
      ['del', '乙方所在地'],
      ['ins', '甲方所在地'],
      ['same', '仲裁委员会仲裁。'],
    ],
    level: 'low',
    risk: 5,
    note: '仲裁地换到对方城市。真走到那一步，多的是差旅。',
    advice: 'accept',
  },
];

/** 没有改动的条款，只列标题 */
export const contractUnchanged: readonly string[] = [
  '定义',
  '合同主体',
  '服务期限',
  '项目对接人',
  '服务标准',
  '变更流程',
  '发票与税费',
  '甲方配合义务',
  '乙方人员',
  '分包限制',
  '数据与素材',
  '第三方授权',
  '不可抗力',
  '通知与送达',
  '反商业贿赂',
  '合规承诺',
  '合同转让',
  '完整协议',
  '可分割性',
  '适用法律',
  '文本与份数',
  '附件效力',
  '生效条件',
];

/** 整份合同的条目：有改动的按条号归位，其余依次填进空着的条号 */
export const contractOutline: readonly { no: number; title: string; changed: boolean }[] = (() => {
  const rest = [...contractUnchanged];
  return Array.from({ length: contractBrief.total }, (_, i) => {
    const clause = contractClauses.find((c) => c.no === i + 1);
    return clause
      ? { no: i + 1, title: clause.title, changed: true }
      : { no: i + 1, title: rest.shift() ?? '', changed: false };
  });
})();

export type ContractDecisions = Readonly<Record<string, ClauseDecision>>;

export const contractInitial: ContractDecisions = Object.fromEntries(
  contractClauses.map((clause) => [clause.id, 'pending' as ClauseDecision]),
);

/** 能不能对这一条做这个决定：锁着的条款只能转给法务 */
export function contractCan(clause: ContractClause, decision: ClauseDecision): boolean {
  if (decision === 'pending') return true;
  if (clause.locked) return decision === 'legal';
  return decision === 'accepted' || decision === 'rejected';
}

export function contractDecide(
  decisions: ContractDecisions,
  id: string,
  decision: ClauseDecision,
): ContractDecisions {
  const clause = contractClauses.find((c) => c.id === id);
  if (!clause || !contractCan(clause, decision)) return decisions;
  return { ...decisions, [id]: decision };
}

export type ContractStatus = 'open' | 'legal' | 'counter' | 'risky' | 'ready';

export interface ContractReport {
  /** 已经采纳进来的风险 */
  readonly accepted: number;
  /** 还没过的条款带着的风险 */
  readonly pending: number;
  /** 两者相加，就是现在签下去要担的风险分 */
  readonly score: number;
  readonly counts: Readonly<Record<ClauseDecision, number>>;
  readonly status: ContractStatus;
  readonly line: string;
}

export function contractReport(decisions: ContractDecisions): ContractReport {
  const counts: Record<ClauseDecision, number> = { pending: 0, accepted: 0, rejected: 0, legal: 0 };
  let accepted = 0;
  let pending = 0;
  for (const clause of contractClauses) {
    const d = decisions[clause.id] ?? 'pending';
    counts[d] += 1;
    if (d === 'accepted') accepted += clause.risk;
    if (d === 'pending') pending += clause.risk;
  }
  const score = accepted + pending;
  let status: ContractStatus = 'ready';
  let line = '改动都过完了，可以签。';
  if (counts.pending > 0) {
    status = 'open';
    line = `还有 ${counts.pending} 条没过，先不能签。`;
  } else if (accepted > contractBrief.signLine) {
    status = 'risky';
    line = `采纳进来的风险有 ${accepted} 分，高过你定的 ${contractBrief.signLine} 分。再看看哪条可以退回。`;
  } else if (counts.legal > 0) {
    status = 'legal';
    line =
      counts.rejected > 0
        ? `你这边过完了。${counts.legal} 条在法务，${counts.rejected} 条退回对方，都回来就能签。`
        : `你这边过完了。等法务回 ${counts.legal} 条就能签。`;
  } else if (counts.rejected > 0) {
    status = 'counter';
    line = `退回对方 ${counts.rejected} 条，等对方确认后可签。`;
  }
  return { accepted, pending, score, counts, status, line };
}

/** 下一条还没过的条款；都过完了返回 null */
export function contractNextPending(decisions: ContractDecisions, after: string): string | null {
  const at = contractClauses.findIndex((c) => c.id === after);
  const order = [...contractClauses.slice(at + 1), ...contractClauses.slice(0, at + 1)];
  return order.find((c) => (decisions[c.id] ?? 'pending') === 'pending')?.id ?? null;
}
