// Molis Read 产品页内容与纯状态辅助（/molis-read）。
// 产品事实、界面叫法与试读故事核对自 molis-ai/molis-read 仓库（README.md、specs/molis-read/spec.md、
// specs/molis-read/optimization.md、specs/molis-read/learning/assistant.md、src/demo.ts、src/theme.css）。
// Molis Read 当前仍在开发中、仓库私有，所有窗口均标「界面示意」，不放公开下载链接或私有仓库外链。

export const readMeta = {
  name: 'Molis Read',
  title: '沿原句展开，看完一收回到刚才那一句。',
  description:
    '导入书籍、粘贴文章或从一个学习目标开始，在画布上沿原句展开新签页，再回到原文。学习路径、练习和作品可以跨会话保留。',
  lead: '把书、文章和想学的事放进同一张阅读画布。仍在开发中，以下界面均为示意。',
  cta: '预约体验',
  closeCta: '了解进展',
} as const;

export type PhraseId = 'gap' | 'countdown' | 'earphone';

export type PassageSegment =
  | { kind: 'text'; text: string }
  | { kind: 'phrase'; id: PhraseId; text: string };

export type PhraseEntry = {
  id: PhraseId;
  word: string;
  /** 默认展开方式：tab 沿原句开新签页；beside 在该句右侧空白给出短答 */
  openAs: 'tab' | 'beside';
  /** 页首题记（来时原句） */
  epigraph: { before: string; word: string; after: string };
  /** 句旁短答（保持正文行位置不动） */
  beside: {
    question: string;
    answer: string;
    canPromote: boolean;
  };
  /** 延展签页正文 */
  tab: {
    title: string;
    kicker: string;
    paragraphs: readonly string[];
    followUp: string;
  };
};

/** 来自 Molis Read 内置试读《末班车开走之前》（src/demo.ts） */
export const heroBook = {
  title: '末班车开走之前',
  chapter: '第三节　站台',
  outline: [
    { id: 'root', label: '末班车开走之前', depth: 0 },
    { id: 'gap', label: '信息差', depth: 1 },
    { id: 'countdown', label: '倒计时', depth: 1 },
  ] as const,
  paragraphs: [
    [
      { kind: 'text', text: '她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点' },
      { kind: 'phrase', id: 'gap', text: '信息差' },
      { kind: 'text', text: '里。' },
    ],
    [
      { kind: 'text', text: '只剩三分钟。她停下来，弯腰系鞋带。车站很静，我们心里却响起了' },
      { kind: 'phrase', id: 'countdown', text: '倒计时' },
      { kind: 'text', text: '。广播又响了一遍。她没有回头，耳边露出一截' },
      { kind: 'phrase', id: 'earphone', text: '白色的耳机线' },
      { kind: 'text', text: '。' },
    ],
    [
      {
        kind: 'text',
        text: '一张画从大衣口袋里滑出来。画上是两个牵着手的人。下面有一行歪歪扭扭的字，明天妈妈送我上学。',
      },
    ],
    [
      {
        kind: 'text',
        text: '刚才你可能只在想，她到底赶不赶得上。现在你或许会在意，明天校门口，那个小女孩会牵着谁的手。',
      },
    ],
  ] satisfies readonly (readonly PassageSegment[])[],
};

export const heroPhrases: Record<PhraseId, PhraseEntry> = {
  gap: {
    id: 'gap',
    word: '信息差',
    openAs: 'tab',
    epigraph: {
      before: '悬念藏在这点',
      word: '信息差',
      after: '里。',
    },
    beside: {
      question: '解释一下「信息差」在这里的作用',
      answer:
        '读者先听到改停 7 号站的广播，人物还不知道。因为我们多知道这一件事，才开始替她着急。',
      canPromote: true,
    },
    tab: {
      title: '信息差',
      kicker: '延展签页 · 读懂内容',
      paragraphs: [
        '我们比她多知道一件事，于是替她着急。',
        '先让广播说出换站的消息，再让她戴着耳机走过广播下方。人物不知道的事，读者已经知道了。',
        '如果把广播留到她冲上站台的一瞬间，读者就只来得及和她一起吃惊——那是意外，不是悬念。',
      ],
      followUp: '点击上方原句题记，或按 Esc，直接回到《末班车开走之前》刚才那一行。',
    },
  },
  countdown: {
    id: 'countdown',
    word: '倒计时',
    openAs: 'tab',
    epigraph: {
      before: '车站很静，我们心里却响起了',
      word: '倒计时',
      after: '。',
    },
    beside: {
      question: '为什么系鞋带会让人紧张？',
      answer:
        '动作本身很小，但「只剩三分钟」先摆在前面，每绕一圈鞋带都在消耗剩下的时间。',
      canPromote: true,
    },
    tab: {
      title: '倒计时',
      kicker: '延展签页 · 拆解方法',
      paragraphs: [
        '同样是系鞋带，时间越少，动作就越显得漫长。',
        '车还有半小时才开，她停下来系鞋带，谁也不会在意。换成只剩三分钟，鞋带没有变，我们却会在心里替她多跑几步。',
        '先给出期限，再让人物完成一件很小的事。试着删掉钟表，只留下即将闭合的车门。',
      ],
      followUp: '点击上方原句题记，或按 Esc，直接回到《末班车开走之前》刚才那一行。',
    },
  },
  earphone: {
    id: 'earphone',
    word: '白色的耳机线',
    openAs: 'beside',
    epigraph: {
      before: '她没有回头，耳边露出一截',
      word: '白色的耳机线',
      after: '。',
    },
    beside: {
      question: '为什么专门写一截「白色的耳机线」？',
      answer:
        '广播响了两遍她都没听见，这半句把原因交代得很轻——不用直说「她戴着耳机没听到」，只露出一截线，读者自己就接上了。',
      canPromote: true,
    },
    tab: {
      title: '用细节交代没听见',
      kicker: '延展签页 · 拆解方法',
      paragraphs: [
        '如果直接写「她戴着降噪耳机，所以没听见广播」，信息虽然准确，节奏却停下来了。',
        '「耳边露出一截白色的耳机线」把解释藏进视觉动作里。读者自己发现原因的那一秒，会更相信站台上正在发生的事。',
        '下次想交代人物为什么错过某件事，试着不写「因为」，只放一个看得见的小物件。',
      ],
      followUp: '点击上方原句题记，或按 Esc，直接回到《末班车开走之前》刚才那一行。',
    },
  },
};

export type HeroView =
  | { mode: 'source'; beside: PhraseId | null; flash: PhraseId | null }
  | { mode: 'tab'; phrase: PhraseId };

export const INITIAL_HERO_VIEW: HeroView = {
  mode: 'source',
  beside: 'earphone',
  flash: null,
};

/** 英雄窗纯状态流转，供组件与单元测试共用 */
export function selectHeroPhrase(current: HeroView, id: PhraseId): HeroView {
  const entry = heroPhrases[id];
  if (entry.openAs === 'beside') {
    if (current.mode === 'source' && current.beside === id) {
      return { mode: 'source', beside: null, flash: null };
    }
    return { mode: 'source', beside: id, flash: null };
  }
  return { mode: 'tab', phrase: id };
}

export function promoteBesideToTab(current: HeroView): HeroView {
  if (current.mode === 'source' && current.beside) {
    return { mode: 'tab', phrase: current.beside };
  }
  return current;
}

export function returnToHeroSource(current: HeroView): HeroView {
  if (current.mode === 'tab') {
    return { mode: 'source', beside: null, flash: current.phrase };
  }
  if (current.beside) {
    return { mode: 'source', beside: null, flash: current.beside };
  }
  return current;
}

/** 第二幕：阅读画布（自动演示三拍） */
export const canvasAct = {
  title: '放大是一页完整的文章，',
  rest: '缩小是自己走过的阅读路径。',
  caption:
    '从书架停住的那一句，到展开过的每一张签页，都在同一张画布上连着来路。',
  beats: [
    {
      id: 'read',
      label: '回到原句',
      note: '《末班车开走之前》· 第三节 站台',
    },
    {
      id: 'map',
      label: '展开画布',
      note: '两处原句各自生出延展，互不打散原文',
    },
    {
      id: 'trace',
      label: '循线回溯',
      note: '末班车开走之前 → 信息差 → 反转，点任一节点回到对应原句',
    },
  ] as const,
  root: {
    chapter: '第三节　站台',
    title: '末班车开走之前',
    lines: [
      '她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点信息差里。',
      '只剩三分钟。她停下来，弯腰系鞋带。车站很静，我们心里却响起了倒计时。',
    ],
  },
  nodes: {
    gap: {
      title: '信息差',
      excerpt: '我们比她多知道一件事，于是替她着急。',
      origin: '来自原句 · 信息差',
    },
    twist: {
      title: '反转与悬念',
      excerpt: '把换站广播留到最后，读者只来得及和她一起吃惊。',
      origin: '延展自「信息差」',
    },
    countdown: {
      title: '倒计时',
      excerpt: '同样是系鞋带，时间越少，动作就越显得漫长。',
      origin: '来自原句 · 倒计时',
    },
    order: {
      title: '把三分钟挪到后面',
      excerpt: '先给期限一路紧张；后给期限，突然心里一紧。',
      origin: '延展自「倒计时」',
    },
  },
} as const;

/** 第三幕：静默阅读与按需唤起 AI（自动演示三拍） */
export const quietAct = {
  title: '平常静静读书，',
  rest: '需要时，AI 就在那一句旁边。',
  caption:
    '未配置模型也能安静读完一整本书；提问时只带选段与获准上下文，不挤压正文，也不剧透未翻到的后文。',
  beats: [
    {
      id: 'quiet',
      status: '静默阅读 · 未连接模型也可离线读、划线、搜全文',
    },
    {
      id: 'select',
      status: '选中一句 · 只出现四个动作：划线 · 写想法 · 问这句 · 延展',
    },
    {
      id: 'beside',
      status: '句旁作答 · 正文行位置不动，上下文止于当前段落',
    },
  ] as const,
  bookTitle: '末班车开走之前',
  chapter: '第三节　站台',
  beforeSentence: '她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点信息差里。',
  targetSentence: '只剩三分钟。她停下来，弯腰系鞋带。',
  afterSentence: '车站很静，我们心里却响起了倒计时。广播又响了一遍。',
  unreadParagraph:
    '一张画从大衣口袋里滑出来。画上是两个牵着手的人。下面有一行歪歪扭扭的字，明天妈妈送我上学。',
  selectionActions: ['划线', '写想法', '问这句', '延展'] as const,
  besideQuestion: '为什么要让她在这个时候停下来？',
  besideAnswer:
    '先摆出「只剩三分钟」，再插入一件细小却不得不停下的动作。读者心里自动替她倒数，紧张感就出来了。',
  boundaryLabel: '止于当前段落 · 不读未翻到的后文',
  dockQuote: '只剩三分钟。她停下来，弯腰系鞋带。',
  dockHint: '继续追问，或存为签页…',
} as const;

/** 第四幕：学习路径与正文下练习（全页第 2 个关键交互，取材自 src/demo.ts & src/LearningRecords.tsx） */
export type ChoiceIndex = 0 | 1;

export type PracticeState = {
  selected: ChoiceIndex | null;
  attempts: number;
};

export const pathAct = {
  title: '把书、练习和自己的作品，',
  rest: '连成一条跨会话的路径。',
  caption:
    '普通阅读里不弹出课堂提示；只有主动进入学习路径时，练习才在正文下方展开，进度与草稿跨天保留。',
  goalTitle: '写好一场让人替人物着急的戏',
  goalSource: '起于《末班车开走之前》 · 跨会话保留',
  steps: [
    { id: 's1', no: '01', name: '信息差', status: '已留笔记' },
    { id: 's2', no: '02', name: '把三分钟放在哪里', status: '当前 · 正文下练习' },
    { id: 's3', no: '03', name: '改写自己的开头', status: '草稿在本机' },
  ] as const,
  memoryNote: '已确认习惯 · 聊写法时先看改写对照（可查出处，随时停用）',
  passage: {
    kicker: '拆解方法 · 同一动作读两遍',
    title: '把三分钟放在哪里',
    compare: [
      { label: '先说时间', text: '只剩三分钟。她停下来，弯腰系鞋带。' },
      { label: '后说时间', text: '她停下来，弯腰系鞋带。只剩三分钟。' },
    ],
    takeaway:
      '想让人一路着急，就把期限放在动作前面；想让人突然心里一紧，就把它留到后面。',
  },
  quiz: {
    label: '正文下练习 · 换个情境试一试',
    question: '女孩准备上台演讲。哪一处最能让观众提前替她捏一把汗？',
    choices: [
      '她和观众一起发现话筒没声了。',
      '观众看见插头掉了，她正走向话筒。',
    ] as const,
    correct: 1 as ChoiceIndex,
    firstMissClue:
      '线索：如果观众和女孩同一秒才知道，那一刻更接近「意外」而不是一路提心吊胆。再看另一句？',
    fullExplanation:
      '观众先看见插头掉了，女孩还不知道。她每走一步，观众都在等她发现——这就是提前交出信息差的效果。',
  },
} as const;

export function judgePractice(
  prev: PracticeState,
  pick: ChoiceIndex,
): {
  next: PracticeState;
  verdict: 'clue' | 'correct';
  message: string;
} {
  const attempts = prev.attempts + 1;
  const next: PracticeState = { selected: pick, attempts };
  if (pick === pathAct.quiz.correct) {
    return {
      next,
      verdict: 'correct',
      message: pathAct.quiz.fullExplanation,
    };
  }
  return {
    next,
    verdict: 'clue',
    message:
      attempts === 1
        ? pathAct.quiz.firstMissClue
        : `这一句里双方同时得知，属于「意外」。${pathAct.quiz.fullExplanation}`,
  };
}

/** 第五幕：克制收尾与事实铭牌 */
export const readPlate = {
  close: ['读完之后，', '留下的不只是书签。'] as const,
  facts: [
    ['当前阶段', '开发中（桌面端内部迭代中），暂未公开发布安装包。'],
    [
      '运行平台',
      '独立桌面应用（Tauri + React），首轮在 macOS（Apple 芯片）验证手感；Windows、Linux 列入桌面目标。',
    ],
    [
      '支持材料',
      '导入 EPUB、PDF、Markdown、纯文本，粘贴文章，或写一句想学什么，由 AI 写出第一篇文章。',
    ],
    [
      '不用 AI 时',
      '未配置模型时，导入、阅读、划线、写想法、全书查找、画布整理和手动延展均可在本机离线完成。',
    ],
    [
      'AI 与边界',
      '由 Molis Prologue 驱动；支持配置个人模型 API，按需发送选段与获准上下文，默认止于当前位置不剧透后文。',
    ],
    [
      '本地与记忆',
      '书架副本、笔记、学习路径和草稿保存在本机；长期记忆默认关闭建议，须经本人确认，支持查看出处、停用与遗忘。',
    ],
  ] as const,
} as const;
