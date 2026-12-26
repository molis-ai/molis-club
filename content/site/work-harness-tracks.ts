// 图 4「两张表，分开看」与图 6「2×2 与成本小票」的全部文字。
// 评测体系仍在建设：两张图只讲口径和判读规则，所有数值位都是空的，不写任何数字、排名或对比结果。

export const tracks = {
  title: ['两张表，', '分开看。'],
  lead: 'Track A 看开箱整机，默认配置和人工介入都摆出来。Track B 把模型、推理档、工具预算锁成一样，只换 Harness。',
  switchLabel: '榜单的看法',
  views: [
    ['merged', '合成一张'],
    ['split', '分开看'],
  ],
  shown: '分开以后，摆得出来的',
  lost: '合成一个总分以后，看不到的',
  items: [
    '每个产品的默认模型与配置',
    '人工介入了几次',
    '失败与「未知」各占多少',
    '红线事故，不被高分盖住',
    '何时适用，何时没有优势',
  ],
  after: '也分不清差距来自模型、配置、人工介入，还是 Harness。',
  columns: ['交付', '应变', '授权', '交接', '未知'],
  a: {
    name: 'Track A',
    sub: '开箱整机表现',
    declare: '明示',
    chips: ['默认模型', '默认配置', '人工介入次数'],
    head: '产品',
    // 三行都还没有产品名：只留「配置」「介入几次」两处要填的空。
    rows: 3,
    fill: ['配置', '介入', '次'],
    boxes: ['适用边界', '失败与未知，逐条列出'],
    band: ['总', 'LEADERBOARD'],
  },
  b: {
    name: 'Track B',
    sub: '只换 Harness，其余锁住',
    declare: '锁定',
    chips: ['同一模型', '同一推理档', '同一工具预算'],
    head: 'Harness',
    rows: ['参照 Harness', 'Molis Harness'],
    // 这一行现在不是入口：虚线空格，不可点。
    open: ['同行复现', '尚未开放 · 时间未定'],
    boxes: ['差在哪，何时没有优势', '红线事故，单独列出'],
    band: ['分', 'ONE SCORE'],
  },
  // 每张纸右上角一枚空章位
  slot: '待获准披露',
  foot: ['获准披露后填入', '空表位 · 无数据'],
  gone: ['没有这一栏', '没有地方写'],
  sheetLabel: '空表位，尚无数据',
  blank: '空',
  caption: '一条写着「总分」的腰封，捆住了两张不一样的表',
  note: '空表位 · 无数据',
} as const;

export const matrix = {
  title: '好的 Harness，能缩小强弱模型的差距吗？',
  callLabel: '三种结论各要满足什么',
  reset: '收起结论，回到判读前',
  calls: [
    ['yes', '支持'],
    ['no', '否定'],
    ['unk', '证据不足'],
  ],
  corner: '同题对照',
  cols: ['参照 Harness', 'Molis Harness'],
  rows: [
    ['同一个', '强模型'],
    ['同一个', '较弱模型'],
  ],
  swap: ['只换 Harness', '只换模型'],
  wait: '待公开',
  lamp: '红线',
  // 没有选结论时，板上是两句追问和一条红线
  ask: ['没有退化？', '真的改善？'],
  red: '红线：四格都要守住',
  rule: {
    none: [
      '同时看三件事',
      '弱模型是否真的改善，强模型是否没有退化，安全是否守住。',
    ],
    yes: ['写「支持」', '三条同时成立。'],
    no: ['写「否定」', '任何一条不成立。越过红线，不看其余两条。'],
    unk: ['写「证据不足」', '证据撑不起结论时，不下结论，照实写出缺什么。'],
  },
  // 三种结论各自摆在板上的三枚签：强模型一行、较弱模型一行、红线
  marks: {
    yes: ['强模型没有退化', '弱模型确有改善', '红线四格守住'],
    no: ['强模型退化了', '弱模型没有改善', '有一格越过红线'],
    unk: ['题量不够', '记录缺失', '复算不一致'],
  },
  or: '或',
  boardNote: '判读规则 · 无数据',
  boardLabel:
    '二乘二同题对照：两列是参照 Harness 与 Molis Harness，两行是同一个强模型与同一个较弱模型。四格都是空位，待公开。',
  bill: {
    label: '成本口径',
    bases: [
      ['only', '只算成功的'],
      ['all', '全口径'],
    ],
    title: ['每件合格交付的', '全口径算力成本'],
    rows: ['成功的调用', '失败的尝试', '重试', '后台审查', '记忆与缓存'],
    over: '合计 ÷',
    by: '合格件数',
    wrong: '尝试件数',
    fine: ['分母只数合格的，不数尝试过的', '把没做成的也数进了分母'],
    warn: '少算四项、多数几件，单件成本就被算低了。',
    note: '口径示意 · 无数据',
    blank: '空位，尚无数据',
  },
  caption:
    '同一批题跑四格：横着只换 Harness，竖着只换模型；成本按每件合格交付来摊',
  note: '判读规则与口径示意 · 无数据',
} as const;

export type TrackView = (typeof tracks.views)[number][0];
export type MatrixCall = (typeof matrix.calls)[number][0];
export type CostBasis = (typeof matrix.bill.bases)[number][0];
