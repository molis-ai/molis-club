import type { QuestionId } from './enterprise';

// 虚构案例。保留两次快照，后来的补报不能改写当时看到的周报。
export const enterpriseReport = {
  lead: 'Molis Work 是人和 AI 共用的工作台。AI 找出漏报，你确认怎么算，下周换人也能沿用这条规则。',
  caption:
    '团队协作示意，门店和数据均为虚构。Molis Work 正在开发中，目前以个人在本机使用为主。',
  project: '岸边咖啡',
  rule: '缺报先标记，再请负责人确认',
  stores: [
    { name: '江湾店', before: 410, first: 472, second: 490 },
    { name: '花园店', before: 352, first: 346, second: null, late: 358 },
    { name: '青街店', before: 438, first: 422, second: 430 },
    { name: '车站店', before: 280, first: null, late: 300, second: 310 },
  ],
  scenes: {
    alert: {
      author: '助理发现异常',
      title: '这周少卖了 240 杯？',
      note: '车站店还没交报表，上周的 280 杯却算进了总数。要先比较两周都报齐的门店吗？',
      action: '只比较这三家店',
      prompt: '按相同的门店重新计算',
      next: 'revised',
    },
    revised: {
      author: '周报已更新',
      title: '同样三家店，多卖了 40 杯。',
      note: '车站店暂不计入。把核对门店的做法存进周报模板，下一位同事也能用。',
      action: '保存为团队规则',
      prompt: '把这条规则加入每周检查清单',
      next: 'saved',
    },
    saved: {
      author: '已保存',
      title: '运营组的周报模板已更新。',
      note: '下次出周报，助理会先核对两周的门店名单。如果有漏报，就先不算涨跌。',
      action: '下周交给小林',
      prompt: '让小林用这份模板做下一周的周报',
      next: 'handoff',
    },
    handoff: {
      author: '已沿用',
      title: '小林接手，花园店还没报。',
      note: '车站店已补报上周的 300 杯。这次，助理标出了花园店，等小林决定比较哪几家。',
      action: '确认只比三家',
      prompt: '只比较两周都报齐的门店',
      next: 'matched',
    },
    matched: {
      author: '小林已确认 · 同店周报',
      title: '同样三家店，多卖了 36 杯。',
      note: '这次算上车站店，暂不计花园店。小林只需确认比较范围，无需再教助理怎么处理漏报。',
      action: '重新演示',
      prompt: '回到第一次收到周报时',
      next: 'alert',
    },
    complete: {
      author: '花园店补报 · 完整周报',
      title: '四家报齐，多卖了 48 杯。',
      note: '小林选择等一等。花园店补报 358 杯后，助理重新核对了两周的名单，四家店都能比较。',
      action: '重新演示',
      prompt: '回到第一次收到周报时',
      next: 'alert',
    },
  },
} as const;

// 先给能用现有材料验证的做法。是否接系统、是否需要共建，由客户按自己的流程判断。
export const pilotAdvice = {
  where: {
    heading: '先用两份旧周报，试一次复核。',
    detail:
      '找一份有漏报的周报和一份完整的周报。让助理分别核对，再跟人工结果比一比，看看有没有漏掉异常、能省下多少时间。',
  },
  busy: {
    heading: '把每周重复核对的步骤交给助理。',
    detail:
      '从现有的销售表开始。让助理整理各店数据、列出缺报和异常，运营同事只复核有疑问的地方。先算一次复核和返工总共花了多久。',
  },
  knowledge: {
    heading: '让新同事能查到这条规则的来由。',
    detail:
      '把旧周报、门店清单和上次排除一家店的原因放在同一个项目里。换一位同事复核，看他能否找到原表、说明这次该算哪几家。',
  },
  product: {
    heading: '先让用户在现有系统里问出一个结果。',
    detail:
      '比如店长问“哪些门店还没交报表？”先评估能读取哪些数据。如果还要代发催办，就一起确定谁能批准、发错后怎么处理。',
  },
  team: {
    heading: '让两位同事轮流做同一份周报。',
    detail:
      '第一位留下核对清单，第二位用另一组数据独立完成。把仍需口头解释的地方补进模板，再决定哪些做法值得在团队推广。',
  },
} satisfies Record<QuestionId, { heading: string; detail: string }>;

export const pilotCopy = {
  question: '你们卡在哪？',
  heading: '共用一套方法，还是接入业务系统？',
  detail:
    '同事轮流用导出的表格做周报，可以先看团队方案。要从收银系统自动取数、写回结果，或定制审批流程，可以和我们一起评估企业项目。',
  compare: '比较方案',
  discuss: '聊聊这个问题',
  project: '什么时候需要企业共建？',
  projectLead:
    '从收银系统取数、按区域分配查看权限、把结果交给店长审批，这些都涉及你们自己的业务流程。可以先选一家店，约定怎样才算试点成功。',
  people: '认识团队',
  research: '内部探索与当前进展',
  researchNote: '这些是工作室自己的研发项目，尚在探索中，不代表客户交付成效。',
};
export type ReportScene = keyof typeof enterpriseReport.scenes;

export function reportSnapshot(scene: ReportScene) {
  const nextWeek =
    scene === 'handoff' || scene === 'matched' || scene === 'complete';
  const stores = enterpriseReport.stores.map((row) => {
    if (!nextWeek)
      return { name: row.name, before: row.before, after: row.first };
    return {
      name: row.name,
      before: row.first ?? row.late,
      after: scene === 'complete' ? (row.second ?? row.late) : row.second,
    };
  });
  const reported = stores.filter((row) => row.after !== null);
  const matched = scene !== 'alert' && scene !== 'handoff';
  const previous = (matched ? reported : stores).reduce(
    (sum, row) => sum + row.before,
    0,
  );
  const current = reported.reduce((sum, row) => sum + (row.after ?? 0), 0);
  return {
    nextWeek,
    stores,
    count: reported.length,
    matched,
    previous,
    current,
    change: scene === 'handoff' ? null : (current / previous - 1) * 100,
  };
}
