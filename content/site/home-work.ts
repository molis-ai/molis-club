// 首页二、三屏：同一件工作「Nova 3.0 发布」串联「形成 → 从 IM 到工作 → 插件 Builder → 个人助理」。
// 逻辑画布按高分大屏桌面比例（1380×820）校准：形成落定帧为清爽降噪的可交互全景工作台；
// IM 场景以 @个人助理 串联跨工具影响面；插件创作台展示 3 位 UI Agent 并行开工合表出「Nova 3.0 发布彩排台」；
// 插件宇宙混合 10 座专业工作台与 14 座生活/创意/感官破圈物件，点击任意卡片即可在同款工作台壳内展开运行；
// 宇宙退场后无黑底割裂，无缝溶回暖纸破晓幕间，承接 22 小时个人助理四拍揭示。
// 团队、日期、数字与回复全部为示例数据。

export type ChapterId = 'form' | 'im' | 'builder' | 'assistant';

export interface HomeChapter {
  readonly id: ChapterId;
  readonly name: string;
  readonly caption: string;
  readonly range: readonly [number, number];
  /** 减少动态或点击章节条时落定的清晰结果帧 */
  readonly settle: number;
}

export const homeWorkMeta = {
  heading: 'Molis Work',
  statement: '正在重新定义人和 AI 一起工作的方式。',
  subline: '人和 AI 共用的沉浸式工作空间。',
  honestNote: '界面示意 · 示例数据',
  moreLabel: '了解 Molis Work',
  inputPlaceholder: '发消息，@ 角色或材料，/ 命令',
} as const;

export const homeChapters: readonly HomeChapter[] = [
  {
    id: 'form',
    name: '形成',
    caption: '一个适合做这件事的工作环境，围绕你逐渐形成。',
    range: [0, 0.3],
    settle: 0.225,
  },
  {
    id: 'im',
    name: '从 IM 到工作',
    caption: '在群里 @个人助理 说一句，牵连到的每件事都开始往前走。',
    range: [0.3, 0.48],
    settle: 0.466,
  },
  {
    id: 'builder',
    name: '插件 Builder',
    caption: '缺一个工具，就把它说出来。点开任意卡片，直接在工作台里上手。',
    range: [0.48, 0.7],
    settle: 0.642,
  },
  {
    id: 'assistant',
    name: '个人助理',
    caption: '它一直知道你在做什么。你没开口的 22 小时里，事情也在往前走。',
    range: [0.7, 1],
    settle: 0.98,
  },
] as const;

/** 插件宇宙与个人助理四拍连续转场区间（彩排台拉远进 3D 宇宙 → 卡片收束同时溶回暖纸 → 暖纸晨光幕间 → 个人助理四拍逐条展开） */
export const BURST_AT = 0.592;
export const COSMOS_IN = [0.562, 0.618] as const;
export const COSMOS_OUT = [0.664, 0.7] as const;
export const ASSISTANT_INTERLUDE = [0.692, 0.772] as const;
export const ASSISTANT_IN = [0.772, 0.802] as const;
export const ASSISTANT_BEATS = [0.806, 0.846, 0.888, 0.93] as const;

/** 插件宇宙 → 个人助理的暖纸晨光幕间提示（与上下游暖纸底色自然衔接，零黑底割裂） */
export const assistantInterlude = {
  kicker: '个人助理',
  line1: '趁手的工具之外，',
  line2Prefix: '还有一位',
  line2Focus: '个人助理',
  line2Suffix: '。',
  sentence: '记着跨项目的来龙去脉，你没开口时，也在持续替你主动推进。',
} as const;

export type PersonId = 'me' | 'lin' | 'zhou' | 'su' | 'chen';
export type AgentId = 'copy' | 'design' | 'care' | 'build';

export const people: Record<PersonId, { name: string; short: string; role: string }> = {
  me: { name: '我', short: '我', role: '负责人' },
  lin: { name: '林夏', short: '林', role: '产品' },
  zhou: { name: '周远', short: '周', role: '研发' },
  su: { name: '苏禾', short: '苏', role: '法务' },
  chen: { name: '陈默', short: '陈', role: '市场' },
};

export const agents: Record<AgentId, { name: string }> = {
  copy: { name: '文案 Agent' },
  design: { name: '设计 Agent' },
  care: { name: '客服 Agent' },
  build: { name: '构建 Agent' },
};

export type StateKind = 'idle' | 'run' | 'you' | 'ok';

/** 形成阶段双圈同心行星轨道（适配 1380×820 高分大屏画布） */
export const ORBIT_RINGS = [
  { rx: 468, ry: 226 },
  { rx: 662, ry: 344 },
] as const;

/** 形成阶段：15 件物件与协作者同沿双圈星轨运行，target 精准落向 1380×820 项目首页对应位置 */
export const fragments = [
  // 内圈（ring: 0 · 468×226 · 7 件 · 流速 1.08–1.44）
  { id: 'p-lin', kind: 'person', who: 'lin', ring: 0, angle: -26, speed: 1.18, rot: 0, sc: 1, target: [950, 520] },
  { id: 'ai1', kind: 'ai', label: 'AI 窗口 #1', meta: '帮我改一版发布文案', tone: 'light', ring: 0, angle: 26, speed: 1.36, rot: -2.2, sc: 0.92, target: [690, 770] },
  { id: 'prd', kind: 'doc', label: 'PRD · Nova 3.0', meta: 'v6', ring: 0, angle: 78, speed: 1.08, rot: 2.1, sc: 0.96, target: [500, 410] },
  { id: 'p-su', kind: 'person', who: 'su', ring: 0, angle: 134, speed: 1.24, rot: 0, sc: 1, target: [950, 464] },
  { id: 'term', kind: 'term', label: 'zsh · nova-3.0', meta: '$ deploy --prod', ring: 0, angle: 184, speed: 1.44, rot: -2.6, sc: 1, target: [560, 410] },
  { id: 'keynote', kind: 'slide', label: '发布会 Keynote', meta: '18 页', ring: 0, angle: -130, speed: 1.14, rot: 2.8, sc: 1.02, target: [490, 352] },
  { id: 'ticket', kind: 'ticket', label: '离线模式阻塞 3.0', meta: 'BUG-2817', ring: 0, angle: -80, speed: 1.3, rot: 2.5, sc: 0.96, target: [550, 468] },
  // 外圈（ring: 1 · 662×344 · 8 件 · 流速 0.66–0.98）
  { id: 'chat', kind: 'chat', label: '离线模式赶不上 3.0', meta: '10:41', who: 'zhou', ring: 1, angle: -50, speed: 0.78, rot: -2.4, sc: 1, target: [390, 24] },
  { id: 'price', kind: 'sheet', label: '定价表', meta: '¥299', ring: 1, angle: -6, speed: 0.92, rot: -1.8, sc: 0.98, target: [520, 468] },
  { id: 'p-zhou', kind: 'person', who: 'zhou', ring: 1, angle: 34, speed: 0.7, rot: 0, sc: 1, target: [950, 408] },
  { id: 'cal', kind: 'cal', label: '发布会 14:00', meta: '18', sub: '4月 · 周六', ring: 1, angle: 66, speed: 0.86, rot: -3.5, sc: 1, target: [530, 586] },
  { id: 'ai2', kind: 'ai', label: 'AI 窗口 #2', meta: '把 FAQ 翻成英文', tone: 'cool', ring: 1, angle: 112, speed: 0.98, rot: 2.4, sc: 0.92, target: [690, 770] },
  { id: 'mail', kind: 'mail', label: '预购确认邮件', meta: '1,240 人', ring: 1, angle: 162, speed: 0.66, rot: 1.9, sc: 0.96, target: [476, 586] },
  { id: 'p-chen', kind: 'person', who: 'chen', ring: 1, angle: -158, speed: 0.82, rot: 0, sc: 1, target: [950, 352] },
  { id: 'figma', kind: 'canvas', label: '发布页设计稿', meta: '林夏', ring: 1, angle: -108, speed: 0.74, rot: -3.2, sc: 1, target: [560, 352] },
] as const;

export const homeProject = {
  title: 'Nova 3.0 发布',
  date: '4/18 周六 · 发布会 14:00',
  countdown: '还有 9 天',
  coverLabel: '月光下的河岸与帆船',
  tidyReason: {
    title: '按谁在等谁排',
    desc: '发布会嘉宾名单和定价页定下来，Keynote 配图和预购邮件才能顺着发。',
  },
  rows: [
    {
      id: 'guest-list',
      state: 'you',
      title: '发布会嘉宾名单',
      desc: '林夏排好了，等你看一眼 · 文稿',
      owner: 'lin',
      pluginId: 'doc-guests',
    },
    {
      id: 'keynote',
      state: 'run',
      title: '发布会 Keynote 定稿',
      desc: '第 3 版 · 在配图 · 演示',
      owner: 'design',
      pluginId: 'ppt',
    },
    {
      id: 'store-assets',
      state: 'run',
      title: '应用商店素材',
      desc: '截图 8 张 · 多尺寸自动打包 · 开发',
      owner: 'build',
      pluginId: 'code-store',
    },
    {
      id: 'pricing-page',
      state: 'ok',
      title: '定价页',
      desc: '法务已过 · 昨天上线 · 表格',
      owner: 'su',
      pluginId: 'tables',
    },
  ] as const,
  next: [
    { title: '预购用户邮件', when: '你排在 4/17 周五 10:00', pluginId: 'cal' },
    { title: '客服知识库上线', when: '你排在 4/17 周五', pluginId: 'cal' },
  ] as const,
} as const;

/** 形成落定帧的全景交互探索数据（对齐 Molis Work 真实产品结构 + Nova 3.0 发布场景模拟数据） */
export type DockPopupId = 'me' | 'spaces' | 'plugins' | 'waiting' | 'conv' | null;
export type SideToolId = 'shelf' | 'idea' | 'things' | 'web' | 'pc' | 'talk';
export type HomePluginViewId =
  | 'doc-guests'
  | 'code-store'
  | 'pages'
  | 'tables'
  | 'ppt'
  | 'feed'
  | 'todos'
  | 'cal'
  | 'coding'
  | 'flows'
  | 'all-plugins';

export const homeExplorer = {
  directory: {
    top: [
      { id: 'home', icon: 'home', name: '项目首页', view: null as HomePluginViewId | null },
      { id: 'todos', icon: 'todo', name: '待办', view: 'todos' as HomePluginViewId },
      { id: 'cal', icon: 'cal', name: '日历', view: 'cal' as HomePluginViewId },
    ] as const,
    groups: [
      {
        group: '来自个人空间',
        icon: 'home',
        view: 'pages' as HomePluginViewId,
        tint: undefined as string | undefined,
        items: [
          { name: '发布前检查清单', badge: '有新版' },
          { name: '媒体联络表' },
        ],
      },
      {
        group: '文稿',
        icon: 'doc',
        view: 'pages' as HomePluginViewId,
        tint: '#cf5a3c',
        items: [
          { name: '发布会嘉宾名单', live: true },
          { name: 'PRD · Nova 3.0', live: true },
          { name: '发布说明草稿' },
        ],
      },
    ] as const,
  },
  meMenu: [
    { id: 'bell', icon: 'bell', label: '通知', right: '2' },
    { id: 'mem', icon: 'mem', label: '记忆', right: '' },
    { id: 'sync', icon: 'sync', label: '同步', right: '刚刚' },
    { id: 'gear', icon: 'gear', label: '设置', right: '' },
  ] as const,
  projectsMenu: {
    personal: { name: '个人空间', right: '记一句' },
    current: {
      name: 'Nova 3.0 发布',
      right: '2 件待确认',
      children: ['发布会 Keynote', '官网与预购页'] as const,
    },
    others: ['Q2 招聘', '华东续约'] as const,
    footer: [
      { icon: 'list', label: '整理主线' },
      { icon: 'plus', label: '新建项目' },
      { icon: 'list', label: '整理这个项目' },
      { icon: 'box', label: '把这套摆法存下来' },
    ] as const,
  },
  pluginsPanel: {
    inUse: [
      { id: 'pages', icon: 'doc', name: '文稿', desc: '写文章和说明', category: '写作', view: 'pages' as HomePluginViewId },
      { id: 'tables', icon: 'table', name: '表格', desc: '存数据，自动填', category: '数据', view: 'tables' as HomePluginViewId },
      { id: 'ppt', icon: 'slides', name: '演示', desc: '做幻灯片', category: '写作', view: 'ppt' as HomePluginViewId },
      { id: 'feed', icon: 'mail', name: '资料', desc: '订阅和来信', category: '资讯', view: 'feed' as HomePluginViewId },
      { id: 'todos', icon: 'check', name: '待办', desc: '要做的和等别人的', category: '计划', view: 'todos' as HomePluginViewId },
      { id: 'cal', icon: 'cal', name: '日历', desc: '排好时间的事', category: '计划', view: 'cal' as HomePluginViewId },
      { id: 'coding', icon: 'code', name: '开发', desc: '写代码、跑测试', category: '开发', view: 'coding' as HomePluginViewId },
      { id: 'flows', icon: 'spark', name: '工作流', desc: '几步连起来，有变化就跑', category: '自动化', view: 'flows' as HomePluginViewId },
    ] as const,
    addable: [
      { id: 'goals', icon: 'flag', name: '目标', desc: '拆开并一路推进', category: '计划' },
      { id: 'risk', icon: 'shield', name: '风险', desc: '提前列出可能出的事', category: '计划' },
      { id: 'issues', icon: 'tag', name: '问题', desc: '记下哪里不对，跟到修好', category: '计划' },
      { id: 'form', icon: 'todo', name: '问卷', desc: '收回答，直接进表', category: '数据' },
      { id: 'research', icon: 'search', name: '研究', desc: '结论带着出处', category: '知识' },
      { id: 'ideas', icon: 'bulb', name: '灵光', desc: '先记下，回头再整理', category: '知识' },
      { id: 'git', icon: 'branch', name: 'Git', desc: '提交和评审', category: '开发' },
      { id: 'diff', icon: 'split', name: '对比', desc: '看改了哪几行', category: '开发' },
      { id: 'brief', icon: 'doc', name: '简报', desc: '把这几天的事理成一页', category: '资讯' },
      { id: 'inbox', icon: 'mail', name: '收件', desc: '先收下，再分拣', category: '资讯' },
      { id: 'images', icon: 'img', name: '图片', desc: '生成和改图', category: '图片' },
      { id: 'schedule', icon: 'clock', name: '定时', desc: '到点提醒或开工', category: '自动化' },
    ] as const,
  },
  pluginData: {
    pages: {
      activeGroup: 'Nova 3.0 发布',
      rows: [
        {
          id: 'doc-guest',
          state: 'you' as const,
          name: '发布会嘉宾名单',
          note: '林夏排好了，前排留 6 位内测席位',
          owner: 'lin' as const,
          time: '08:15',
        },
        {
          id: 'doc-prd',
          state: 'run' as const,
          name: 'PRD · Nova 3.0',
          note: 'v6 · 离线模式已挪至 3.1',
          owner: 'copy' as const,
          time: '刚刚',
        },
        {
          id: 'doc-release',
          state: 'run' as const,
          name: '发布说明草稿',
          note: '同步核对预购页与 FAQ 口径',
          owner: 'chen' as const,
          time: '10:42',
        },
        {
          id: 'doc-press',
          state: 'idle' as const,
          name: '媒体通稿 · 致谢段',
          note: '还差 2 家合作方署名',
          owner: 'chen' as const,
          time: '周二',
        },
      ] as const,
      doneRows: [
        { name: '定价页法务定稿', owner: 'su' as const, time: '昨天' },
        { name: '发布会场地确认函', owner: 'lin' as const, time: '4 月 6 日' },
      ] as const,
    },
    guestDoc: {
      title: '发布会嘉宾名单',
      version: '第 3 版',
      meta: '4/18 周六 13:00 签到 · B1 演播厅主会场 · 林夏 08:15 更新',
      aiIntro:
        '首批外部嘉宾共 48 位，主会场 A/B 两区已按动线分组。签到台 12:40 开放，东门主通道设专人核验桌签与媒体证。',
      aiSource: '来源：《发布会嘉宾回执汇总》· 结合你的记忆「前排优先留给早期内测客户」',
      diffSource: '发布会嘉宾回执汇总 · 今早 08:15',
      diffOldSeats: '42 位',
      diffNewSeats: '48 位',
      diffAdded: '6 位首批内测代表（A-01 至 A-06）',
      afterApproved:
        'A 区前排共预留 48 位席位，已将 6 位首批内测代表（A-01 至 A-06）补进首排中心区，与核心科技媒体共用东门主签到通道。',
      afterKept:
        'A 区前排维持原 42 位席位排布，首批内测代表暂保留在 B 区观礼席。',
      zones: [
        { id: 'all', label: '全部', count: 48 },
        { id: 'early', label: '首批内测', count: 6 },
        { id: 'media', label: '科技媒体', count: 12 },
        { id: 'partner', label: '生态伙伴', count: 16 },
        { id: 'investor', label: '投资与顾问', count: 14 },
      ] as const,
      guests: [
        { seat: 'A-01', name: '沈知行', org: '造物纪工作室', zone: 'early', status: '林夏建议补入', highlight: true },
        { seat: 'A-02', name: '周宁', org: '极光工业设计', zone: 'early', status: '林夏建议补入', highlight: true },
        { seat: 'A-07', name: '许明远', org: '晚点 LatePost', zone: 'media', status: '已确认回执', highlight: false },
        { seat: 'A-11', name: '唐舒桐', org: '极客公园', zone: 'media', status: '已确认回执', highlight: false },
        { seat: 'B-01', name: '顾承安', org: '云帆智能硬件', zone: 'partner', status: '已确认回执', highlight: false },
        { seat: 'B-17', name: '陆清和', org: '启明创投', zone: 'investor', status: '已确认回执', highlight: false },
      ] as const,
      versions: [
        { who: 'lin' as const, role: '林夏改的', oldText: '前排预留 42 位', newText: '前排补入 6 位首批内测代表，共 48 位' },
        { who: 'me' as const, role: '你改的', oldText: '媒体与嘉宾分两处签到', newText: '共用东门主签到口，增设桌签快速通道' },
      ] as const,
      stopNote: '签到与雨天动线：若周六午后降雨，主签到台顺移至东门雨棚内侧，所有桌签按区位色标提前 30 分钟就位。',
    },
    tables: {
      title: '定价页',
      sub: '苏禾法务已过 · 昨天 19:20 上线',
      rows: [
        {
          id: 't1',
          tier: '基础版',
          audience: '个人与独立创作者',
          unitPrice: 299,
          price: '¥299',
          locked: 820,
          cap: 1000,
          status: '已上线',
          formula: '=COUNTIF(preorders!B:B, "基础版")',
        },
        {
          id: 't2',
          tier: '专业版',
          audience: '深度协作者与小团队',
          unitPrice: 599,
          price: '¥599',
          locked: 420,
          cap: 500,
          status: '接近满额',
          formula: '=COUNTIF(preorders!B:B, "专业版")',
        },
        {
          id: 't3',
          tier: '团队版',
          audience: '10 人以上跨职能团队',
          unitPrice: 1499,
          price: '¥1,499',
          locked: 18,
          cap: 40,
          status: '已上线',
          formula: '=COUNTIF(preorders!B:B, "团队版")',
        },
      ] as const,
      mergeRow: {
        id: 't4',
        tier: '首批内测专享',
        audience: '邀请码老客户定向开放',
        unitPrice: 199,
        price: '¥199',
        locked: 36,
        cap: 40,
        status: '新同步',
        formula: '=SYNC("nova.molis.ai/early-batch")',
      },
      mergePrompt: '官网刚同步一批「首批内测专享」席位，已有 36 位锁单',
      liveOrders: [
        { order: '#1258', buyer: '周宁', tier: '专业版', amount: '¥599', source: '官网预购', when: '刚刚', fresh: true },
        { order: '#1257', buyer: '何川', tier: '基础版', amount: '¥299', source: '官网预购', when: '4 分钟前', fresh: false },
        { order: '#1256', buyer: '沈知行', tier: '团队版', amount: '¥1,499', source: '企业直签', when: '18 分钟前', fresh: false },
        { order: '#1255', buyer: '林知夏', tier: '专业版', amount: '¥599', source: '官网预购', when: '32 分钟前', fresh: false },
        { order: '#1254', buyer: '陆清和', tier: '专业版', amount: '¥599', source: '邀请码通道', when: '1 小时前', fresh: false },
      ] as const,
    },
    ppt: {
      title: '发布会 Keynote 定稿',
      version: '第 3 版 · 共 18 页',
      slides: [
        { id: 's01', num: '01', name: '封面 · Nova 3.0', tag: '已定稿' },
        { id: 's04', num: '04', name: '预购锁单分布', tag: '数据联动' },
        { id: 's07', num: '07', name: '全团队实时协同', tag: '配图中' },
        { id: 's18', num: '18', name: '发布与 3.1 路线', tag: '已定稿' },
      ] as const,
      chartTitle: '预购锁单集中在基础版与专业版',
      roadmap: [
        { date: '4 月 18 日', title: 'Nova 3.0 正式发布', note: '工作台、插件创作台与个人助理全量上线' },
        { date: '5 月中旬', title: '3.1 离线模式内测', note: '首批预购用户自动获得优先体验资格' },
        { date: '6 月上旬', title: '3.1 正式推送', note: '全部预购用户免费升级，零额外费用' },
      ] as const,
    },
    storeBuild: {
      repo: 'nova-release/store-assets',
      branch: 'main',
      prompt: '撤掉截图里所有「离线模式」标注，按 Mac / iPhone 6.9" / iPad 13" 重新导出 8 张商店图并过安全区校验。',
      goalCmd: 'pnpm store:verify',
      steps: [
        { id: 'st1', state: 'ok' as const, title: '扫描 8 张旧版商店截图', detail: '检出第 3、6 张含旧「离线模式」卖点' },
        { id: 'st2', state: 'ok' as const, title: '同步 PRD v6 最新卖点文案', detail: '已替换 2 处标题与副标，核对字号无折行' },
        { id: 'st3', state: 'run' as const, title: '导出三端多尺寸成品包', detail: 'Mac 2880×1800 / iPhone 6.9" / iPad 13"（6 / 8）' },
        { id: 'st4', state: 'idle' as const, title: '尺寸与状态栏安全区校验', detail: '导出完毕后自动执行像素与边距回归' },
      ] as const,
      assets: [
        {
          id: 'a1',
          device: 'mac' as const,
          label: 'Mac App Store · 01',
          title: '项目首页与右栏协同',
          dim: '2880 × 1800',
          status: 'done' as const,
          statusLabel: '校验通过',
        },
        {
          id: 'a2',
          device: 'iphone' as const,
          label: 'iPhone 6.9" · 03',
          title: '一句话同步 8 处改动',
          dim: '1320 × 2868',
          status: 'done' as const,
          statusLabel: '文案已换新',
        },
        {
          id: 'a3',
          device: 'ipad' as const,
          label: 'iPad 13" · 06',
          title: '现场搭出发布彩排台',
          dim: '2064 × 2752',
          status: 'run' as const,
          statusLabel: '渲染中 84%',
        },
        {
          id: 'a4',
          device: 'banner' as const,
          label: '商店精选横幅 · 08',
          title: 'Nova 3.0 正式发布',
          dim: '2400 × 1260',
          status: 'wait' as const,
          statusLabel: '排队导出',
        },
      ] as const,
      diffFile: 'store-manifest.json',
      diffStats: '+64 −12',
      diffLines: [
        { kind: 'ctx' as const, text: '  "release": "Nova 3.0",' },
        { kind: 'ctx' as const, text: '  "slides": [' },
        { kind: 'del' as const, text: '-   { "id": "03", "badge": "完整离线模式", "src": "03_offline.png" },' },
        { kind: 'add' as const, text: '+   { "id": "03", "badge": "一句话跨工具同步", "src": "03_sync_v3.png" },' },
        { kind: 'del' as const, text: '-   { "id": "06", "badge": "离线工作流", "src": "06_offline_flow.png" },' },
        { kind: 'add' as const, text: '+   { "id": "06", "badge": "说一句长出专属工具", "src": "06_builder_v3.png" },' },
        { kind: 'ctx' as const, text: '    { "id": "08", "targets": ["mac-2880", "ios-6.9", "ipad-13"] }' },
        { kind: 'ctx' as const, text: '  ]' },
      ] as const,
      checks: [
        { label: 'App Store 三端像素尺寸与安全区校验', status: '通过' },
        { label: '未越过仓库路径与对外发布边界', status: '通过' },
        { label: '导出包内不含调试水印与内部批注', status: '通过' },
      ] as const,
    },
    feed: [
      {
        name: '预购页法务意见 · 新版',
        summary: '免责条款已定稿，预购补偿口径待最终确认',
        source: '苏禾',
        time: '昨天',
      },
      {
        name: '应用商店审核回执',
        summary: '8 张多尺寸截图已进入复审队列，预计 4/16 通过',
        source: '来信',
        time: '今早',
      },
      {
        name: '老客户访谈录像 · 字幕',
        summary: '04:12 离线模式是高频期待，建议明确 3.1 交付节奏',
        source: '有字幕',
        time: '周三',
      },
      {
        name: '发布会嘉宾回执汇总',
        summary: '首批 48 位嘉宾已确认 42 位，前排余 8 座',
        source: '来信',
        time: '周二',
      },
    ] as const,
    todos: {
      items: [
        { id: 'td1', name: '确认前排 6 位首批内测客户席位', note: '嘉宾名单', owner: 'lin' as const, time: '今天' },
        { id: 'td2', name: '核对 4/17 预购确认邮件口径', note: '发信前一天', owner: 'me' as const, time: '周五' },
        { id: 'td3', name: '主会场大屏与音频彩排', note: '发布会前一天', owner: 'chen' as const, time: '4/17' },
      ] as const,
      waiting: [
        { id: 'w-su', who: 'su' as const, items: [{ name: '预购页免责条款签字', days: '2 天了' }] },
        { id: 'w-zhou', who: 'zhou' as const, items: [{ name: 'v3.0.0-rc4 最终构建签发', days: '1 天了' }] },
      ] as const,
      done: [
        { name: '定价页法务定稿并上线', time: '昨天' },
        { name: '回归测试 128 项全绿', time: '今早' },
      ] as const,
    },
    cal: [
      {
        day: '周二 4 月 14 日',
        events: [
          { name: '应用商店截图与 Keynote 素材冻结', note: '设计 Agent', time: '18:00' },
        ],
      },
      {
        day: '周五 4 月 17 日',
        events: [
          { name: '客服知识库上线', note: '同步更新 3 篇答疑', time: '09:30' },
          { name: '向 1,240 位预购用户发确认邮件', note: '发之前给你看', time: '10:00' },
        ],
      },
      {
        day: '周六 4 月 18 日',
        events: [
          { name: '嘉宾签到与前排落座', note: '主会场 · 48 位', time: '13:00' },
          { name: 'Nova 3.0 发布会', note: '先放 18 页 Keynote', time: '14:00' },
        ],
      },
    ] as const,
    coding: {
      projectGroup: 'Nova 3.0 发布',
      projectRows: [
        { state: 'run' as const, name: '应用商店素材自动打包', note: '截图 8 张，多尺寸导出 6/8', owner: 'build' as const, time: '08:10' },
        { state: 'you' as const, name: '预购页补偿方案入口', note: '等你定 3.1 免费升级口径', owner: 'zhou' as const, time: '10:43' },
        { state: 'ok' as const, name: 'v3.0.0-rc4 回归测试', note: '128 / 128 全部通过 · 42s', owner: 'build' as const, time: '07:55' },
      ] as const,
      outsideRows: [
        { state: 'run' as const, name: 'Claude Code', note: '官网 4 页旧图巡检', time: '08:22' },
        { state: 'idle' as const, name: 'Cursor', note: '定价表样式微调', time: '昨天' },
      ] as const,
    },
    flows: {
      title: '口径变更自动同步检查',
      triggers: ['PRD 一变就', '每天 09:00'] as const,
      targets: ['发布群', '置物架', '待办清单'] as const,
      hits: [
        { place: '官网首页', status: '文案 Agent 已更新' },
        { place: 'Keynote 第 7 页', status: '设计 Agent 配图中' },
        { place: '预购页承诺', status: '停下等你确认' },
      ] as const,
    },
  },
  waitingDecisions: [
    {
      id: 'mail-date',
      source: '预购确认邮件',
      question: '发送时间改到 4/17，等客服先上线？',
      before: '4/16 发邮件',
      after: '4/17 发邮件',
      detail: '客服上线排在 4/17。顺延一天发信，1,240 位预购用户随时能问到答疑。',
      okLabel: '采用修改',
      keepLabel: '保留原稿',
    },
    {
      id: 'guest-list',
      source: '发布会嘉宾名单',
      question: '把 6 位首批内测客户补进前排名单？',
      before: '嘉宾 42 位',
      after: '嘉宾 48 位',
      detail: '林夏核对过签到席位，前排还空 8 座，可以直接确认。',
      okLabel: '采用修改',
      keepLabel: '保留原稿',
    },
  ] as const,
  assistantPrompts: [
    {
      q: '帮我查还差哪几项没闭环？',
      a: '还差 3 项：发布会嘉宾名单等你确认、应用商店 8 张截图打包中、预购邮件发信时间待定。',
    },
    {
      q: '给苏禾起草一条法务确认提醒',
      a: '草稿已备好：「苏禾，预购页免责条款麻烦今天 11:00 前过一眼，过了就按计划排发信。」（未发送）',
    },
    {
      q: '看看哪些地方还写着离线模式',
      a: '已查过 8 处：7 处已交文案/设计/客服 Agent 推进，预购页补偿方案停下等你拍板。',
    },
  ] as const,
  shelfItems: [
    {
      id: 's1',
      name: '预购页免责条款.pdf',
      kind: 'doc',
      meta: 'PDF · 4 页 · 副本',
      preview:
        '第 3 条（功能交付范围）：Nova 3.0 正式版交付清单以发布会当日公布为准；原预告中的「离线模式」已调整至 3.1 版本，预购用户可按确认后的补偿方案享受优先升级或全额退款。',
    },
    {
      id: 's2',
      name: '4/18 发布会流程 · 摘录.md',
      kind: 'split',
      meta: 'Markdown · 1.2 KB',
      preview:
        '14:00 开场实景演练（5 分钟）\n14:05 Nova 3.0 跨工具协同演示\n14:25 插件创作台现场搭出发布彩排台\n14:40 预购用户答疑与 3.1 路线说明',
    },
    {
      id: 's3',
      name: 'Keynote_主视觉_v3.png',
      kind: 'img',
      meta: 'PNG · 3840×2160',
      preview: '暖白底 · 月湖帆影主视觉横幅，已适配发布会现场 4K 主屏与官网首屏比例。',
    },
  ] as const,
  shelfResults: [
    {
      id: 'sr1',
      name: '免责条款要点 · 摘要.md',
      kind: 'doc',
      meta: '由摘成要点生成 · 刚刚',
      preview:
        '1. 须在 4/17 10:00 发预购邮件前完成法务苏禾签字；\n2. 页面与邮件中的「离线模式」需统一改为 3.1 预告口径；\n3. 预购补偿需留出明确退改入口。',
    },
  ] as const,
  shelfClipboard: [
    { id: 'sc1', text: '4/18 发布会主舞台 LED 尺寸 3840×1080', when: '当前' },
    { id: 'sc2', text: 'https://nova.molis.ai/preorder', when: '10 分钟前' },
  ] as const,
  shelfActions: ['摘成要点', '抽成表格', '翻译'] as const,
  ideas: [
    {
      id: 'id1',
      title: '开场别念功能清单，直接演一个真实突发改动',
      body: '用「离线模式赶不上 3.0」这个所有人都会遇到的临期变故开场，现场看一份改动怎样同时落到网页、演示、表格和法务确认。',
      when: '10 分钟前',
      brainstorm: '可以顺着这个例子，直接把预购补偿的拍板留给个人助理收尾，前后呼应。',
    },
    {
      id: 'id2',
      title: '预购补偿给 3.1 优先升级，比纯退款更有诚意',
      body: '老用户最在意的是信任和明确预期，免费锁定 3.1 完整离线能力 + 保留随时退款口，既稳住口碑也不伤现金流。',
      when: '昨天',
      brainstorm: '建议同步准备 3 版措辞草稿，等法务过完条款直接按你定好的版本排发信。',
    },
    {
      id: 'id3',
      title: '彩排前先在后排测一次大屏字号清晰度',
      body: '表格和影响面图里的数字在现场 18 米外容易糊，Keynote 关键指标字号至少 44pt。',
      when: '周三',
      brainstorm: '已记住这条核查项，周五下午 15:00 彩排前提醒设计 Agent 复检一轮。',
    },
  ] as const,
  fileGroups: [
    {
      source: '文稿',
      items: [
        {
          id: 'f1',
          name: 'PRD · Nova 3.0',
          kind: 'doc',
          status: '已整理',
          tone: 'ok' as const,
          view: 'pages' as const,
          brief: '记录 Nova 3.0 最终范围、离线模式顺延至 3.1 的口径变更，以及 8 处受影响材料清单。',
          excerpt: '核心决策：4/18 发布会时间不动；离线模式从 3.0 卖点清单撤出，并在 FAQ 第 12 条与预购邮件中同步说明。',
        },
        {
          id: 'f2',
          name: '发布会嘉宾名单',
          kind: 'doc',
          status: '等你确认',
          tone: 'attention' as const,
          view: 'pages' as const,
          brief: '林夏已完成终版座次排布，共 48 位外部嘉宾，前排预留 6 位早期内测客户席位。',
          excerpt: '待确认项：前排媒体席与内测客户席是否需要拆分签到动线，确认后将自动生成桌签。',
        },
      ],
    },
    {
      source: '演示与表格',
      items: [
        {
          id: 'f3',
          name: '发布会 Keynote 定稿',
          kind: 'slides',
          status: '第 3 版',
          tone: 'ok' as const,
          view: 'ppt' as const,
          brief: '共 18 页演示稿，设计 Agent 正在替换第 7 页原「离线模式」配图。',
          excerpt: 'P1 开场主视觉 · P7 场景协同图（更新中）· P14 现场插件搭台演示 · P18 预购与 3.1 路线。',
        },
        {
          id: 'f4',
          name: '对外定价与锁单表',
          kind: 'table',
          status: '已整理',
          tone: 'ok' as const,
          view: 'tables' as const,
          brief: '汇总基础版/专业版/团队版定价、当前 1,240 位预购锁单分布与补偿成本测算。',
          excerpt: '专业版锁单占比 61%（756 单）；若采纳 3.1 免费升级方案，预计退单率低于 2%。',
        },
      ],
    },
    {
      source: '导入资料',
      items: [
        {
          id: 'f5',
          name: '预购页免责条款.pdf',
          kind: 'doc',
          status: '已建卡',
          tone: 'ok' as const,
          view: 'feed' as const,
          brief: '苏禾起草的预购说明与退改告知附件，已供法务与客服 Agent 共同引用。',
          excerpt: '附件含线上预购告知书全文与客服标准应答口径，需在 4/17 10:00 发信前完成终审。',
        },
        {
          id: 'f6',
          name: 'Keynote_主视觉_v3.png',
          kind: 'img',
          status: '已入库',
          tone: 'ok' as const,
          view: 'feed' as const,
          brief: '4K 发布会现场主屏与官网首屏通用视觉稿，暖纸底搭配月湖帆影插画。',
          excerpt: '分辨率 3840×2160 · sRGB · 已同步至应用商店与预购页头图资源库。',
        },
      ],
    },
  ] as const,
  talkTopics: [
    {
      id: 'main',
      title: '项目主讨论',
      meta: 'Nova 3.0 发布 · 5 人',
      unread: 0,
      messages: [
        { who: 'lin' as const, time: '10:36', text: '嘉宾名单我排好了，前排留了 6 个内测客户席位。' },
        { who: 'chen' as const, time: '10:39', text: '预购邮件草稿放进来了，发信时间等你点头。' },
        { who: 'zhou' as const, time: '10:42', text: '离线模式顺延到 3.1 后，构建 Agent 已经在重打商店素材包。' },
      ],
    },
    {
      id: 'comp',
      title: '预购补偿口径',
      meta: '3 人 · 关联 预购页承诺',
      unread: 2,
      messages: [
        { who: 'su' as const, time: '10:44', text: '免责条款已按「3.1 免费升级 + 支持全额退」备好两套 wording。' },
        { who: 'chen' as const, time: '10:46', text: '1,240 位预购用户的邮件分批排期准备好了，等你定哪版。' },
      ],
    },
    {
      id: 'rehearsal',
      title: '4/17 彩排安排',
      meta: '4 人 · 周五 15:00',
      unread: 0,
      messages: [
        { who: 'lin' as const, time: '昨天', text: '周五下午 3 点在 B1 演播厅全流程带妆走一遍，大概 90 分钟。' },
      ],
    },
  ] as const,
} as const;

/** 极简 4 拍群聊：@个人助理 直接开工改版，仅留关键对外拍板给人，零旁白自明 */
export const imCase = {
  group: '发布群',
  groupMeta: '5 人 · 个人助理与 4 个 Agent',
  dev: { who: 'zhou', time: '10:41', text: '离线模式赶不上 3.0，挪到 3.1。' },
  legal: { who: 'su', time: '10:42', text: '对外材料和预购页都写过，得全撤。' },
  command: '@个人助理 提到离线模式的地方全改掉，4/18 发布不动。',
  commandMention: '@个人助理',
  commandTime: '10:43',
  ack: '查到 8 处。7 处已派人开工，预购补偿停下等你拍板。',
  summary: '7 处推进中 · 1 处停下等你',
  sourceLabel: '撤除「离线模式」',
  impact: [
    { id: 'site', kind: 'web', name: '官网首页', action: '文案 Agent · 删去离线卖点', owner: 'copy' },
    { id: 'keynote', kind: 'slide', name: 'Keynote 第 7 页', action: '设计 Agent · 替换演示页', owner: 'design' },
    { id: 'faq', kind: 'doc', name: 'FAQ 第 12 条', action: '文案 Agent · 改为 3.1 预告', owner: 'copy' },
    { id: 'price', kind: 'sheet', name: '定价对比表', action: '文案 Agent · 撤掉该行标注', owner: 'copy' },
    { id: 'store', kind: 'app', name: '应用商店页', action: '构建 Agent · 更新商店文案', owner: 'build' },
    { id: 'care', kind: 'care', name: '客服知识库', action: '客服 Agent · 同步修改 3 篇', owner: 'care' },
    { id: 'sales', kind: 'person', name: '销售话术', action: '已通知陈默同步更新', owner: 'chen' },
    {
      id: 'preorder',
      kind: 'gate',
      name: '预购页承诺',
      action: '已暂停 · 需你定补偿方案',
      owner: 'me',
      decision: '暂停自动修改：1,240 位预购用户已看到旧承诺，补偿方案必须由你定。',
    },
  ] as const,
} as const;

/** 场景 3a：去看板化重构「Nova 3.0 发布彩排台（Launch Dial & Live Ripple）」+ 3 位 UI Agent 并行开工合表 */
export const builderCase = {
  tab: '插件创作台',
  title: 'Nova 3.0 发布彩排台',
  subtitle: 'LAUNCH DIAL · 4/18 14:00',
  prompt:
    '发版只剩 9 天，官网、商店、预购邮件和客服时间咬得太死。帮我做个能亲手拨时间轴彩排的发布装置——拖动哪一环、上下游撞不撞期当场亮出来，8 处口径全绿后，留一个实体推子让我亲手推下发布。',
  aiReply: '拆给 3 位 UI Agent 并行搭结构、接真数据、装实体推子，合表后直接放进项目。',
  installed: '已装进 Nova 3.0 发布',
  readiness: 87,
  uiAgents: [
    {
      id: 'layout',
      code: 'Agent 01',
      role: '结构与时间轴',
      tone: 'blue' as const,
      task: '画出 4/10–4/18 物理刻度轨与 4 条渠道滑块',
      metric: '4 轨 · 可拖拉',
    },
    {
      id: 'data',
      code: 'Agent 02',
      role: '数据与冲突感应',
      tone: 'warm' as const,
      task: '接通 8 处口径与 1,240 预购单，揪出 4/16 撞期',
      metric: '8 节点实时联动',
    },
    {
      id: 'fader',
      code: 'Agent 03',
      role: '交互与发布闸',
      tone: 'sage' as const,
      task: '装入阻尼实体推子，8/8 口径全绿方允许解锁',
      metric: '双重防误触闸门',
    },
  ] as const,
  steps: [
    'Agent 01 · 搭建时间轴与可拨滑块',
    'Agent 02 · 接入 8 处口径与冲突感应',
    'Agent 03 · 装入实体发布推子并沙箱实测',
    '三层合表 · 写入 Nova 3.0 发布',
  ] as const,
  days: ['4/10', '4/12', '4/14', '4/16', '4/17', '4/18'] as const,
  /** 4 条可推演渠道轨道（dayPos: 0=4/10 .. 8=4/18） */
  tracks: [
    { id: 'web', name: '官网改版', owner: '文案 Agent', dayPos: 4, dateLabel: '4/14 18:00', tone: 'blue' as const, movable: false },
    { id: 'store', name: '应用商店包', owner: '构建 Agent', dayPos: 6, dateLabel: '4/16 14:00', tone: 'indigo' as const, movable: false },
    { id: 'care', name: '客服知识库', owner: '客服 Agent', dayPos: 7, dateLabel: '4/17 09:30', tone: 'sage' as const, movable: false },
    { id: 'mail', name: '预购邮件', owner: '1,240 位老客', dayPos: 6, dateLabel: '4/16 10:00', tone: 'warm' as const, movable: true },
  ] as const,
  syncCells: [
    { name: '官网', state: 'ok' as const },
    { name: 'Keynote', state: 'ok' as const },
    { name: 'FAQ', state: 'ok' as const },
    { name: '定价', state: 'ok' as const },
    { name: '商店', state: 'ok' as const },
    { name: '客服', state: 'ok' as const },
    { name: '话术', state: 'ok' as const },
    { name: '预购', state: 'you' as const },
  ] as const,
} as const;

export type PluginId =
  | 'war'
  | 'escapement'
  | 'guard'
  | 'florist'
  | 'box'
  | 'rain'
  | 'review'
  | 'contract'
  | 'canary'
  | 'radar'
  | 'disc'
  | 'press'
  | 'stub'
  | 'lumincode'
  | 'glass'
  | 'cloth'
  | 'proof'
  | 'gridfilm'
  | 'starweek'
  | 'island'
  | 'shelf'
  | 'lamp'
  | 'say'
  | 'wind';

export interface CosmosCard {
  readonly id: PluginId;
  readonly name: string;
  readonly tag: string;
  readonly prompt: string;
  readonly tall?: boolean;
}

/** 6 轨 24 座万象插件宇宙：中景锚定 10 座专业工作台，外围破圈 14 座创意/感官/生活可玩物件，点击任意一张即在同款工作台壳内展开 */
export const cosmosLanes: readonly (readonly CosmosCard[])[] = [
  // Lane 0（外左 · 音画、阅读与海岸生活）
  [
    {
      id: 'disc',
      name: '三条音轨，一张唱片',
      tag: '音乐混音',
      prompt: '把人声、吉他和雨声环境音做成三张可以叠在一起调配比例的黑胶唱片，边听边混出今晚的 Demo。',
      tall: true,
    },
    {
      id: 'shelf',
      name: '探索书架 · 私人藏品馆',
      tag: '私人策展',
      prompt: '把今年读完的书和笔记做成一面可以亲手抽出来翻页的柔和书架，点哪本就把摘录和批注展在桌面上。',
    },
    {
      id: 'say',
      name: '从声音到排版笔记',
      tag: '语音写作',
      prompt: '散步时随口录的语音别只转成大段文字，帮我实时析出标题、金句和待办，直接排成一张干净的稿纸。',
    },
    {
      id: 'wind',
      name: '南风过境 · 海岸气象窗',
      tag: '海岸气象',
      prompt: '周末去海边露营，把风向、潮汐和日落时间做成一扇能感受到风速和光线的海岸天气窗。',
    },
  ],
  // Lane 1（中左 · 视觉设计、花艺与走查）
  [
    {
      id: 'press',
      name: '把日落调到六点半',
      tag: '光影海报',
      prompt: '给秋日露天放映做一张带时间滑块的海报工具，亲手拖动 17:00 到 20:00，天空色温、太阳高度和排版立刻跟着变。',
      tall: true,
    },
    {
      id: 'florist',
      name: '会开花的库存配单表',
      tag: '花艺配单',
      prompt: '花店配单别用死气沉沉的 Excel，做张左边是花材库存与报价、右边能实时长出花束配色的配单工作台。',
      tall: true,
    },
    {
      id: 'cloth',
      name: '扯动一张布艺海报',
      tag: '材质实验',
      prompt: '做一块能用手扯出垂坠褶皱的布艺海报画布，试看不同底色与排版印在亚麻布上的光影体感。',
    },
    {
      id: 'review',
      name: '设计走查像素批注台',
      tag: '设计交付',
      prompt: '把发布页走查做成可以直接在界面上钉坐标号、一键派给开发 Agent 改间距并自动对照 Diff 的走查台。',
    },
  ],
  // Lane 2（视觉重心左 · 旗舰专业工作台）
  [
    {
      id: 'escapement',
      name: '三层机芯 · 多 Agent 协同',
      tag: '多 Agent 编排',
      prompt: '同时跑 4 个 Agent 总是看不到谁在等谁，做成三层透明机械机芯，上下文同步、卡点与接管一眼看穿。',
      tall: true,
    },
    {
      id: 'rain',
      name: '雨天座位重排剧场',
      tag: '活动应急',
      prompt: '周六露天放映可能下雨，做个能一键切换「分两厅」或「加一场」的座位重排台，自动算满座率并拟好改期通知。',
    },
    {
      id: 'guard',
      name: '代码审查与实体发版闸',
      tag: '研发发版',
      prompt: '发生产前总怕手抖点错，把代码 Diff、128 项回归和安全边界检查接进一只必须双手确认才推得动的发版闸。',
      tall: true,
    },
    {
      id: 'box',
      name: '大客户报价拆箱台',
      tag: '商业报价',
      prompt: '给大客户出方案别来回改表格，做成把模块一项项装进箱子、毛利低于红线立刻亮灯的交互报价台。',
    },
  ],
  // Lane 3（视觉重心右 · 英雄锚点彩排台 + 创意星品）
  [
    {
      id: 'war',
      name: 'Nova 3.0 发布彩排台',
      tag: '发布彩排',
      prompt: builderCase.prompt,
      tall: true,
    },
    {
      id: 'lumincode',
      name: '代码里的暮光纸灯',
      tag: '光影编程',
      prompt: '写几行参数就能在旁边点亮一盏温润的百褶纸灯，切换直褶与旋褶、调暖色温，把代码手感变成看得见的光。',
      tall: true,
    },
    {
      id: 'starweek',
      name: '把一场夜拍放进日历',
      tag: '天文排期',
      prompt: '把月相、云量和无光害窗口揉进一张暗夜周历里，挑出最适合去山顶拍星轨的那两个晚上并直接锁程。',
    },
    {
      id: 'contract',
      name: '合同条款红绿审阅台',
      tag: '法务审阅',
      prompt: '把客户发来的续约合同按风险等级自动拆出红绿修改对照，高危违约条款停下来等法务亲手签批。',
    },
  ],
  // Lane 4（中右 · 票根、包装、灰度与研究）
  [
    {
      id: 'stub',
      name: '撕下票根，定下场次',
      tag: '票务预约',
      prompt: '做一张有齿孔、可以顺着虚线亲手撕下副券的放映预约票，选好日期和座位，撕开的那一下就锁好场次。',
    },
    {
      id: 'canary',
      name: '线上灰度与流量拨盘',
      tag: '线上运维',
      prompt: '把线上灰度发布做成一只精准的阻尼流量拨盘，拨到 25% 实时看三区 P99 延迟，稍有异常一拨回零。',
      tall: true,
    },
    {
      id: 'proof',
      name: '包装校样时间轴罐',
      tag: '包装打样',
      prompt: '做个能一边转着看柑橘汽水罐打样、一边拖动 06.09 到 06.18 核对印厂色稿与交付节点的校样台。',
    },
    {
      id: 'radar',
      name: '竞品一手资料溯源台',
      tag: '深度研究',
      prompt: '把 18 份竞品访谈与文档压成五维对比图，每一条结论背后都挂着原文出处，点开就能复核原话。',
    },
  ],
  // Lane 5（外右 · 空间光影、路线与视觉实验）
  [
    {
      id: 'lamp',
      name: '开一盏晚灯 · 昼夜拉绳',
      tag: '专注氛围',
      prompt: '在桌面挂一盏带黄铜拉绳的陶土吊灯，拉一下切进深夜专注模式并自动静音非紧急通知。',
    },
    {
      id: 'island',
      name: '让三条线在海边相遇',
      tag: '海边探路',
      prompt: '约了三位朋友从不同地铁口去海边碰头，把三条路线和到达时间画成一张微缩暮色海港图，挑出最佳汇合点。',
      tall: true,
    },
    {
      id: 'glass',
      name: '一架光的琴',
      tag: '声光玩具',
      prompt: '用一排磨砂玻璃棱镜做一架会折射彩虹色散的光之琴，按下去不仅出声，光斑也会在纸面上散开。',
    },
    {
      id: 'gridfilm',
      name: '海报节奏循环台',
      tag: '动态排印',
      prompt: '把字形、画面和色块拆成三条可自由开关的节拍轨，像鼓机一样编排一张会呼吸的展览动态海报。',
    },
  ],
] as const;

export const allCosmosCards: readonly CosmosCard[] = cosmosLanes.flat();

export const mobileWallCards: readonly CosmosCard[] = [
  cosmosLanes[3][0], // war
  cosmosLanes[1][0], // press
  cosmosLanes[2][0], // escapement
  cosmosLanes[1][1], // florist
  cosmosLanes[0][0], // disc
  cosmosLanes[2][2], // guard
  cosmosLanes[3][1], // lumincode
  cosmosLanes[4][0], // stub
  cosmosLanes[2][1], // rain
  cosmosLanes[5][1], // island
] as const;

/** 个人助理（四拍逐条推进版：持续闭环回执 × 跨项目记忆情报桥 × 个人口吻草稿卡 × 边界拍板浮卡） */
export const assistantCase = {
  tab: '个人助理',
  name: '你的个人助理',
  timeSub: '周五 08:30',
  greetingLead: '「早。Nova 3.0 复查完了，',
  greetingSoft: '华东线昨晚有新诉求，我先对照你的续约稿理好了。」',
  onlineNote: '22h 持续跟进',
  watch: [
    { id: 'nova', label: 'Nova 3.0', tone: 'blue' as const, active: true },
    { id: 'east', label: '华东续约 · 昨晚新诉求', tone: 'dot' as const, active: true },
    { id: 'hire', label: 'Q2 招聘 · 正常', tone: 'ok' as const, active: false },
  ] as const,
  beatCaptions: [
    '你没开口的 22 小时里，她替你把跨项目的事一条条往前推进。',
    '持续闭环 · 你下班后，昨天交代的 4 处旧图她逐页核完闭环。',
    '跨项目记忆 · 替你捞出别的项目昨晚的新变化，主动补齐你的信息盲区。',
    '主动起稿 · 不只是提醒待办，直接照你的口吻写好草稿等你一键发出。',
    '边界清晰 · 能代劳的提前备齐，关键对外拍板永远停下来听你定。',
  ] as const,
  beatGuide: [
    { num: '01', name: '持续闭环', desc: '昨夜交代，你下班后她逐页核完', tone: 'sage' as const },
    { num: '02', name: '跨项目记忆', desc: '从别的项目捞回你没顾上的新变化', tone: 'blue' as const },
    { num: '03', name: '主动起稿', desc: '照你的口吻备好动作，点一下就发', tone: 'warm' as const },
    { num: '04', name: '边界拍板', desc: '大事停下来，带着原则等你定', tone: 'ink' as const },
  ] as const,
  timeline: [
    {
      id: 'night-check',
      time: '22:40',
      day: '昨夜',
      kind: 'done' as const,
      ability: '持续闭环',
      tone: 'sage' as const,
      title: '昨夜交代的 4 处旧「离线模式」图，下班后已逐页核清',
      checks: ['官网首页', 'Keynote', '商店图', '客服库'] as const,
      donePill: '4/4 全清',
    },
    {
      id: 'cross-memory',
      time: '07:50',
      day: '今早',
      kind: 'pro' as const,
      ability: '跨项目记忆',
      tone: 'blue' as const,
      title: '华东客户昨晚新提「私有部署」，你这份续约稿还没写',
      bridgeFrom: '华东续约群 · 昨晚 23:12',
      bridgeTo: '当前续约稿缺此项',
      action: '帮我补上',
      doneText: '已将「私有部署」方案补进你的华东续约稿',
    },
    {
      id: 'nudge-su',
      time: '08:20',
      day: '第 2 天',
      kind: 'pro' as const,
      ability: '主动起稿',
      tone: 'warm' as const,
      title: '苏禾免责签字已等 2 天，按你的口吻把催问写好了',
      draftQuote: '「苏禾，预购免责麻烦 11:00 前过一眼，过了就按计划发。」',
      draftHint: '按你习惯 · 短句直说，不写「温馨提示」',
      action: '发出',
      doneText: '已按你的口吻发给苏禾 · 08:41',
    },
  ] as const,
  memoryLearn: {
    lead: '越用越懂你 · 记一条？',
    text: '连删两次感叹号，以后对外稿都不加？',
    scopes: [
      {
        id: 'global' as const,
        label: '记住 · 全局',
        doneText: '已写入全局记忆：对外稿不加感叹号',
      },
      {
        id: 'project' as const,
        label: '仅 Nova 3.0',
        doneText: '已记入 Nova 3.0 记忆：对外稿不加感叹号',
      },
    ] as const,
  },
  memoryBaseCount: 14,
  gate: {
    title: '只剩这 1 件等你拍板',
    count: '1 / 1',
    ruleNote: '对外发送 · 永远听你定',
    source: 'Nova 3.0 发布 · 预购用户补偿',
    ask: '1,240 位预购用户，补偿定哪一版？',
    assistantNoteLead: '「记着你上次定的原则——',
    assistantNoteFocus: '优先保老客信任',
    assistantNoteTail: '。3 版说明稿都备好了，你定口径我来排。」',
    options: [
      { id: 'b', label: '3.1 免费升级', desc: '最契合你的老客原则 · 说明稿已备齐', rec: true },
      { id: 'a', label: '送 3 个月 Pro', desc: '成本最低 · 自动发放权益' },
      { id: 'c', label: '7 天无条件退款', desc: '零争议 · 附一键退单链接' },
    ] as const,
    doneSteps: [
      '按选定口径生成 1,240 份补偿说明',
      '排入 4/17 随客服上线同步发出',
      '同步更新客服话术与陈默',
    ] as const,
    doneTitle: (label: string) => `已按「${label}」接续`,
  },
} as const;

export type DecisionId = 'a' | 'b' | 'c';

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function seg(value: number, start: number, end: number): number {
  if (end <= start) return value >= end ? 1 : 0;
  return clamp((value - start) / (end - start));
}

export function easeOutCubic(t: number): number {
  const u = clamp(t);
  return 1 - Math.pow(1 - u, 3);
}

export function easeInOutCubic(t: number): number {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function chapterIndexForProgress(progress: number): number {
  const p = clamp(progress);
  for (let i = homeChapters.length - 1; i >= 0; i--) {
    if (p >= homeChapters[i].range[0]) return i;
  }
  return 0;
}

export function chapterLocal(progress: number, index: number): number {
  const [start, end] = homeChapters[index].range;
  return seg(progress, start, end);
}

export function typedSlice(text: string, t: number): string {
  const n = Math.round(clamp(t) * text.length);
  return text.slice(0, n);
}
