// 两个独立的官网样例。原话、账目和审批均为示例数据。
export type Example = 'feedback' | 'forecast';

export const chapters = [
  {
    label: '专注',
    tab: '工作简报',
    title: 'AI 可以同时做很多事，你的注意力只有一份。',
  },
  {
    label: '积累',
    tab: '插件创作台',
    title: '把今天的做法，变成明天的工具。',
  },
  { label: '托付', tab: '操作确认', title: '哪些事交给 AI，决定权在你。' },
] as const;

export const examples = {
  feedback: {
    name: '客户体验',
    title: '286 条反馈，先解决什么？',
    answer: '最常见的抱怨是回复慢。只看老客户，结论会变吗？',
    tool: '客户反馈地图',
    prompt: '把反馈做成一张地图，点一下能看到原话。',
    design: '按问题归类，每个点保留一条客户原话。',
    change: '加个筛选，让我只看老客户。',
    reuse: '新反馈进来时，用这张地图重新分析。',
    captions: [
      '群聊、工单和回访记录汇成一份简报。点开依据，就能核对客户的原话。',
      '一句话生成反馈地图。再加个筛选，看看老客户最在意什么。',
      '整理成任务、同步给团队、回复客户。每一步都可以单独决定。',
    ],
    sources: [
      {
        title: '客户群聊',
        info: '128 条消息',
        file: '客户服务群',
        time: '09:12',
        before: '昨天上午就问了，',
        quote: '等到下班才收到第一条回复。',
        after: '能不能先告诉我多久能处理？',
      },
      {
        title: '服务工单',
        info: '96 张工单',
        file: '工单 #0418',
        time: '09:18',
        before: '材料已经交齐了，',
        quote: '现在走到哪一步，只能反复打电话问。',
        after: '希望能在网页里直接查到。',
      },
      {
        title: '回访记录',
        info: '62 份记录',
        file: '老客户回访',
        time: '09:26',
        before: '合作三年了。每次续约，',
        quote: '上次交过的资料，还要我从头再填一遍。',
        after: '系统不能带出来吗？',
      },
    ],
  },
  forecast: {
    name: '经营周会',
    title: '月底能收回 100 万吗？',
    answer: '已到账 68 万。剩下的 40 万应收款，能有多少按时到账？',
    tool: '月末回款推演',
    prompt: '做个推演工具，拖动到账比例就能试算。',
    design: '用已到账的流水画实线，剩下的回款用虚线推演。',
    change: '再加个滑块，试试下月提前收 8 万。',
    reuse: '每月更新台账，沿用这套算法。',
    captions: [
      '流水、台账和客户的回复已经核过。点开依据，看看哪些款项还没到账。',
      '一句话生成回款推演器。再加一个滑块，试试怎样补上 8 万的缺口。',
      '让 AI 写好周报，标清实收和预测。谁能看到，是否发出，都由你决定。',
    ],
    sources: [
      {
        title: '银行流水',
        info: '已到账 68 万',
        file: '4 月收款明细',
        time: '09:12',
        before: '截至 4 月 20 日，',
        quote: '本月入账合计 680,000 元。',
        after: '已与本月回款台账逐笔核对。',
      },
      {
        title: '回款台账',
        info: '待收 40 万',
        file: '应收账款明细',
        time: '09:18',
        before: '4 月剩余到期的 8 笔应收款，',
        quote: '未收金额合计 400,000 元。',
        after: '不含下月到期的款项。',
      },
      {
        title: '客户邮件',
        info: '确认 24 万',
        file: '付款安排确认',
        time: '09:26',
        before: '财务已经确认，',
        quote: '本月可以安排 24 万，剩下 16 万还在审批。',
        after: '批下来我再同步给您。',
      },
    ],
  },
} as const;

export const topics = [
  {
    name: '回复慢',
    count: 86,
    returning: 18,
    color: '#396ddd',
    task: '缩短首次回复时间',
    quotes: [
      '等到下班才收到第一条回复。',
      '消息发出去两天了，还在等答复。',
      '着急的时候，找不到能马上回复的人。',
      '早上留了电话，到现在也没有回电。',
      '每次都要再催一遍，才有人回。',
      '等了三个小时，只收到自动回复。',
      '下午在群里问的，晚上才有人接手。',
      '半天过去，还是没有人回复。',
    ],
    context: [
      '能先回个收到吗？',
      '能给个答复时间吗？',
      '我们这边还等着排期。',
      '有专人跟进吗？',
      '今天能处理吗？',
      '希望有个加急入口。',
      '电话也一直占线。',
      '大家都在等这个答复。',
      '临近交付了，挺着急。',
      '希望能快一点。',
    ],
  },
  {
    name: '重复填表',
    count: 72,
    returning: 49,
    color: '#d85c31',
    task: '让已提交的资料自动带入',
    quotes: [
      '上次交过的资料，还要我从头再填一遍。',
      '公司地址没变，为什么每次都要重写？',
      '同一份表，换了个人对接就得重新交。',
      '开户时填过的信息，签约还得再填。',
      '附件有营业执照，还要手打公司名。',
      '两个表的必填项几乎一样。',
      '同一个联系人填了三次。',
      '刚填完资料，下一页又问同样的问题。',
    ],
    context: [
      '能自动带出来吗？',
      '能不能只填一次？',
      '还得再核对一遍。',
      '填错一次就要重来。',
      '很容易漏掉一项。',
      '希望能直接复用。',
      '手机上填特别慢。',
      '这一步能省掉吗？',
    ],
  },
  {
    name: '进度不明',
    count: 56,
    returning: 24,
    color: '#108876',
    task: '开放办理进度查询',
    quotes: [
      '现在走到哪一步，只能反复打电话问。',
      '页面上一直是处理中，什么时候能办完？',
      '材料交了一周了，找不到进度。',
      '审核进度有变化，能不能及时告诉我？',
      '合同寄过去了，怎么查有没有签收？',
      '什么时候能知道审核结果？',
      '等了好几天，状态一直没变。',
      '申请提交后就没了下文。',
    ],
    context: [
      '能否发个进度通知？',
      '这边在等着排班。',
      '下周就要用了。',
      '能有个查询入口吗？',
      '每天都在刷页面。',
      '能告诉我谁在跟进吗？',
    ],
  },
  {
    name: '开票麻烦',
    count: 42,
    returning: 12,
    color: '#9360be',
    task: '简化开票申请',
    quotes: [
      '月底报销了，发票还没开出来。',
      '发票抬头写错了，怎么改？',
      '能不能一次开完这个月的票？',
      '申请开票要找好几个人。',
      '付款后一直找不到开票入口。',
      '财务说发票要重开，找不到入口。',
      '每张票都要单独下载。',
      '纸质发票还要线下领。',
    ],
    context: [
      '下周要结账了。',
      '财务一直在催。',
      '能给个操作步骤吗？',
      '有更快的办法吗？',
      '今天能办好吗？',
    ],
  },
  {
    name: '流程太长',
    count: 30,
    returning: 9,
    color: '#b3862a',
    task: '合并重复的审批环节',
    quotes: [
      '申请要过五道审批，太慢了。',
      '每次补材料都要从头走流程。',
      '一个简单的变更要等两周。',
      '申请交完了，还要跑一趟现场。',
      '盖章后又多了一轮复核。',
      '办一件事要跑三个部门。',
      '电子签完了还要再签纸质版。',
      '改个电话也要等两天。',
    ],
    context: ['哪些步骤可以合并？', '能一次办完吗？', '快到截止日期了。'],
  },
] as const;

export const feedbackCount = (returning: boolean) =>
  topics.reduce((total, t) => total + (returning ? t.returning : t.count), 0);

// 各主题顺序固定，筛选前后同一个点保留同一条原话和来源。
export function feedbackOrigin(topic: number, index: number) {
  const offset = topics.slice(0, topic).reduce((n, t) => n + t.count, 0);
  const id = offset + index;
  // 119 与 286 互质，分散排列各来源，三个代表点与简报里的原件一一对应。
  const source = (id * 119) % feedbackCount(false);
  const group = source < 128 ? 0 : source < 224 ? 1 : 2;
  return { id, group, order: source - [0, 128, 224][group] };
}

export function feedbackSource(topic: number, index: number) {
  const { id, group } = feedbackOrigin(topic, index);
  const item = topics[topic];
  const round = Math.floor(index / item.quotes.length);
  const excerpt = item.quotes[index % item.quotes.length];
  const context = round === 0 ? '' : item.context[round - 1];
  return {
    id: id + 1,
    source: examples.feedback.sources[group].title,
    customer: index < item.returning ? '老客户' : '新客户',
    quote: excerpt + context,
  };
}

export const accounts = {
  received: 68,
  remaining: 40,
  confirmed: 24,
  target: 100,
};
export function projection(rate: number, early: number) {
  const due = (accounts.remaining * rate) / 100;
  const total = accounts.received + due + early;
  const gap = accounts.target - total;
  return {
    due,
    total,
    gap,
    verdict:
      gap === 0
        ? '刚好达标'
        : gap > 0
          ? '还差 ' + gap + ' 万'
          : '超出 ' + -gap + ' 万',
  };
}
