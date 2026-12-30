// Molis Read 产品页内容与纯状态辅助（/molis-read · v2「花园与陶器」皮肤）。
// 产品事实、界面叫法、试读故事与四种读法核对自 molis-ai/molis-read 仓库
// （README.md、specs/molis-read/spec.md、specs/molis-read/optimization.md、src/demo.ts、
// src/ReadingOptions.tsx、src/Shelf.tsx、src/Canvas.tsx、src/AssistantDock.tsx、src/theme.css）。
// Molis Read 当前仍在开发中、仓库私有，所有窗口均标「界面示意」，不放公开下载链接或私有仓库外链。

export const readMeta = {
  name: 'Molis Read',
  title: '有书就从原文读起，沿着想懂的那一句走下去。',
  description:
    '导入书籍、粘贴文章或从一个学习目标开始，在画布上沿原句展开新签页，按需切换四种读法，再回到原文。学习路径、练习和作品可以跨会话保留。',
  lead: '把书、文章和想学的事放进同一张阅读画布。仍在开发中，以下界面均为「花园与陶器」皮肤示意。',
  cta: '预约体验',
  closeCta: '了解进展',
} as const;

export const readPaintings = {
  morning: {
    src: '/site/read/studio-morning.webp',
    alt: '清晨山间红顶书房油画背景',
  },
  day: {
    src: '/site/read/studio-day.webp',
    alt: '午间山间红顶书房油画背景',
  },
  dusk: {
    src: '/site/read/studio-dusk.webp',
    alt: '傍晚山间红顶书房油画背景',
  },
  night: {
    src: '/site/read/studio-night.webp',
    alt: '夜色中亮着暖灯的山间书房油画背景',
  },
} as const;

export type PhraseId = 'gap' | 'countdown' | 'earphone';
export type ReadingMode =
  | 'original'
  | 'full'
  | 'writer'
  | 'quick'
  | 'writer-quick';
export type ChoiceIndex = 0 | 1;

export type PassageSegment =
  | { kind: 'text'; text: string }
  | { kind: 'phrase'; id: PhraseId; text: string };

export type PhraseEntry = {
  id: PhraseId;
  word: string;
  openAs: 'tab' | 'beside';
  epigraph: { before: string; word: string; after: string };
  beside: {
    question: string;
    answer: string;
  };
  tab: {
    title: string;
    kicker: string;
    paragraphs: readonly string[];
    followUp: string;
  };
};

/** 第一幕：来自 src/demo.ts 的内置试读《末班车开走之前》 */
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
      {
        kind: 'text',
        text: '她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点',
      },
      { kind: 'phrase', id: 'gap', text: '信息差' },
      { kind: 'text', text: '里。' },
    ],
    [
      {
        kind: 'text',
        text: '只剩三分钟。她停下来，弯腰系鞋带。车站很静，我们心里却响起了',
      },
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
    },
    tab: {
      title: '信息差',
      kicker: '延展签页 · 读懂内容',
      paragraphs: [
        '我们比她多知道一件事，于是替她着急。',
        '先让广播说出换站的消息，再让她戴着耳机走过广播下方。人物不知道的事，读者已经知道了。',
        '如果把广播留到她冲上站台的一瞬间，读者就只来得及和她一起吃惊。',
      ],
      followUp:
        '点击页首原句题记，或按 Esc，直接回到《末班车开走之前》刚才那一行。',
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
      question: '为什么系鞋带会让人更紧张？',
      answer:
        '动作本身很小，但「只剩三分钟」先摆在前面，每绕一圈鞋带都在消耗剩下的时间。',
    },
    tab: {
      title: '倒计时',
      kicker: '延展签页 · 拆解方法',
      paragraphs: [
        '同样是系鞋带，时间越少，动作就越显得漫长。',
        '车还有半小时才开，她停下来系鞋带，谁也不会在意。换成只剩三分钟，鞋带没有变，我们却会在心里替她多跑几步。',
        '先给出期限，再让人物完成一件很小的事。试着删掉钟表，只留下即将闭合的车门。',
      ],
      followUp:
        '点击页首原句题记，或按 Esc，直接回到《末班车开走之前》刚才那一行。',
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
    },
    tab: {
      title: '用细节交代没听见',
      kicker: '延展签页 · 拆解方法',
      paragraphs: [
        '如果直接写「她戴着降噪耳机，所以没听见广播」，信息虽然准确，节奏却停下来了。',
        '「耳边露出一截白色的耳机线」把解释藏进视觉动作里。读者自己发现原因的那一秒，会更相信站台上正在发生的事。',
        '下次想交代人物为什么错过某件事，试着不写「因为」，只放一个看得见的小物件。',
      ],
      followUp:
        '点击页首原句题记，或按 Esc，直接回到《末班车开走之前》刚才那一行。',
    },
  },
};

export type ReadingEdition = {
  mode: Exclude<ReadingMode, 'original'>;
  triggerLabel: string;
  isQuick: boolean;
  isMethod: boolean;
  kicker: string;
  question: string;
  title: string;
  paragraphs?: readonly string[];
  compare?: readonly { label: string; text: string }[];
  afterCompare?: readonly string[];
  quiz?: {
    question: string;
    choices: readonly [string, string];
    correct: ChoiceIndex;
    clue: string;
    explanation: string;
  };
};

/** 真实四种读法（全部取材自 src/demo.ts 的 trainReadings 与 src/ReadingOptions.tsx） */
export const heroEditions: Record<
  Exclude<ReadingMode, 'original'>,
  ReadingEdition
> = {
  full: {
    mode: 'full',
    triggerLabel: '读懂内容',
    isQuick: false,
    isMethod: false,
    kicker: '读懂内容 · 完整阅读 · 试读',
    question: '她停下来系鞋带，为什么我们更着急了？',
    title: '我们比她早知道了一件事',
    paragraphs: [
      '她跑得越快，我们越想喊住她。她朝 3 号站台跑，车却改停在了 7 号。',
      '如果我们也没听见广播，跟着她一路跑到空站台，心里大概只会一沉。现在，读者先听到了消息。她还在往前跑，我们已经在替她算回头要花多少时间。',
      '这时她蹲下来系鞋带。换作平时，这个动作小得几乎不会被注意。可我们知道只剩三分钟，每绕一圈鞋带，能留给她的时间就少一点。',
      '后来画从口袋里滑出来，我们才知道，心里一直惦记的那趟车，还牵着明早在校门口等她的小女孩。',
    ],
  },
  writer: {
    mode: 'writer',
    triggerLabel: '拆解方法',
    isQuick: false,
    isMethod: true,
    kicker: '拆解方法 · 完整阅读 · 试读',
    question: '把「只剩三分钟」挪到动作之后，会怎样？',
    title: '把三分钟放在哪里',
    paragraphs: ['同一个动作，试着读两遍。'],
    compare: [
      { label: '先说时间', text: '只剩三分钟。她停下来，弯腰系鞋带。' },
      { label: '后说时间', text: '她停下来，弯腰系鞋带。只剩三分钟。' },
    ],
    afterCompare: [
      '第一遍，你带着倒计时看她弯下腰，可能恨不得替她打好那个结。第二遍，系鞋带时还没什么，读到末句才觉出刚才耽误了多久。',
      '想让人一路着急，就把期限放在动作前面。想让人突然心里一紧，就把它留到后面。',
    ],
  },
  quick: {
    mode: 'quick',
    triggerLabel: '快学 · 读懂内容',
    isQuick: true,
    isMethod: false,
    kicker: '读懂内容 · 快速学习（20/80）· 试读',
    question: '换到演讲台上，你能认出信息差吗？',
    title: '读者先知道，就会替人物着急',
    paragraphs: [
      '她奔向 3 号站台。我们知道车改停在 7 号，她却没有听见。',
      '读者知道一件会影响结果的事，人物还不知道。只要结局未定，我们就会替她着急。若大家一起看到空站台，那一刻更接近意外。',
    ],
    quiz: {
      question: '女孩准备上台演讲。哪一处最能让观众提前替她捏一把汗？',
      choices: [
        '她和观众一起发现话筒没声了。',
        '观众看见插头掉了，她正走向话筒。',
      ],
      correct: 1,
      clue: '线索：如果观众和女孩同一秒才知道，那一刻更接近「意外」而不是一路提心吊胆。再看另一句？',
      explanation:
        '观众先看见插头掉了，女孩还不知道。她每走一步，观众都在等她发现。',
    },
  },
  'writer-quick': {
    mode: 'writer-quick',
    triggerLabel: '快学 · 拆解方法',
    isQuick: true,
    isMethod: true,
    kicker: '拆解方法 · 快速学习（20/80）· 试读',
    question: '选一选，哪种写法让读者更早紧张？',
    title: '让一个小动作慢下来',
    paragraphs: [
      '先给期限，再写动作。',
      '「只剩三分钟。她停下来，弯腰系鞋带。」读者一开始就在算时间。若把期限放到最后，着急就来得更晚。',
    ],
    quiz: {
      question: '想让读者在男孩翻书包时就开始着急，你会怎么写？',
      choices: [
        '校车马上开了。他把书包里的东西一件件拿出来。',
        '他把书包里的东西一件件拿出来。校车马上开了。',
      ],
      correct: 0,
      clue: '线索：把期限放在动作后面，读者在翻书包时还不知道要赶车。再试另一句？',
      explanation: '先交代校车要开，读者才会在他翻找的过程中感到时间紧迫。',
    },
  },
};

export type HeroState =
  | {
      screen: 'source';
      reading: ReadingMode;
      beside: PhraseId | null;
      flash: PhraseId | null;
    }
  | { screen: 'tab'; phrase: PhraseId; reading: ReadingMode };

export const INITIAL_HERO_STATE: HeroState = {
  screen: 'source',
  reading: 'original',
  beside: 'earphone',
  flash: null,
};

export function selectHeroPhrase(current: HeroState, id: PhraseId): HeroState {
  const entry = heroPhrases[id];
  if (entry.openAs === 'beside') {
    if (
      current.screen === 'source' &&
      current.reading === 'original' &&
      current.beside === id
    ) {
      return { screen: 'source', reading: 'original', beside: null, flash: null };
    }
    return { screen: 'source', reading: 'original', beside: id, flash: null };
  }
  return { screen: 'tab', phrase: id, reading: current.reading };
}

export function promoteBesideToTab(current: HeroState): HeroState {
  if (current.screen === 'source' && current.beside) {
    return { screen: 'tab', phrase: current.beside, reading: current.reading };
  }
  return current;
}

export function switchReadingMode(
  current: HeroState,
  mode: ReadingMode,
): HeroState {
  return {
    screen: 'source',
    reading: mode,
    beside: mode === 'original' ? current.screen === 'source' ? current.beside : null : null,
    flash: null,
  };
}

export function returnToHeroSource(current: HeroState): HeroState {
  if (current.screen === 'tab') {
    return {
      screen: 'source',
      reading: 'original',
      beside: null,
      flash: current.phrase,
    };
  }
  if (current.reading !== 'original') {
    return { screen: 'source', reading: 'original', beside: null, flash: null };
  }
  if (current.beside) {
    return {
      screen: 'source',
      reading: 'original',
      beside: null,
      flash: current.beside,
    };
  }
  return current;
}

export function readingModeOf(quick: boolean, method: boolean): Exclude<ReadingMode, 'original'> {
  if (quick) return method ? 'writer-quick' : 'quick';
  return method ? 'writer' : 'full';
}

/** 第二幕：电影片尾字幕式书架（取材自 src/Shelf.tsx、bookshelf.png、spec.md §1.3） */
export const shelfAct = {
  title: '有书从上次停住的那句接着读，',
  rest: '没书，写一句想学什么就开始。',
  caption:
    '书架不铺封面墙：停在书名上直接露出上次读到的那一句；手里没有书，写一句想学什么就生成第一篇可读文章。',
  books: [
    {
      id: 'train',
      when: '刚刚',
      title: '末班车开走之前',
      chapter: '第三节　站台',
      eyebrow: '上次读到',
      excerptParts: [
        { text: '悬念藏在这点' },
        { text: '信息差', linked: true },
        { text: '里。\n只剩三分钟。她停下来，弯腰系鞋带。\n车站很静，我们心里却响起了' },
        { text: '倒计时', linked: true },
        { text: '。' },
      ],
      primaryAction: '接着读 · 第三节 站台',
      secondaryAction: '问这句',
    },
    {
      id: 'photo',
      when: '昨天',
      title: '如何读一张照片',
      chapter: '第二节　视线',
      eyebrow: '上次读到',
      excerptParts: [
        {
          text: '她的表情没变。只把人往左移了一点，那段空轨道就给',
        },
        { text: '还没出现的人', linked: true },
        { text: '留了个位置。' },
      ],
      primaryAction: '接着读 · 第二节 视线',
      secondaryAction: '问这句',
    },
    {
      id: 'cut',
      when: '前天',
      title: '剪辑的节奏',
      chapter: '第五节　停顿',
      eyebrow: '上次读到',
      excerptParts: [
        {
          text: '电话已经挂断。她把听筒握在手里，画面多停了两秒。我们这才来得及看她的手。',
        },
      ],
      primaryAction: '接着读 · 第五节 停顿',
      secondaryAction: '问这句',
    },
    {
      id: 'rain',
      when: '周五',
      title: '雨落在老街上',
      chapter: '第一节　听雨',
      eyebrow: '上次读到',
      excerptParts: [
        {
          text: '雨落在铁皮上很脆，落在芭蕉上变得松软。音色一换，街道也跟着拐了个弯。',
        },
      ],
      primaryAction: '接着读 · 第一节 听雨',
      secondaryAction: '问这句',
    },
    {
      id: 'river',
      when: '上周',
      title: '给一条河取名字',
      chapter: '第四节　上游',
      eyebrow: '上次读到',
      excerptParts: [
        {
          text: '在地图上，它从山谷起笔。在我父亲的记忆里，整条河却是从一座小木桥开始的。',
        },
      ],
      primaryAction: '接着读 · 第四节 上游',
      secondaryAction: '问这句',
    },
  ] as const,
  topicDemo: {
    prompt: '想学怎么用手机拍出电影感构图',
    modeLabel: '读懂内容 · 完整阅读',
    importHint: '导入 EPUB / PDF / MD',
    eyebrow: 'AI 生成首篇 · 当场开读',
    articleTitle: '她在等谁？试着给视线留一点空位',
    articleExcerpt:
      '站台上，一个人望向右边。先把她放在画面最右侧拍一张，再移到左边，让右边露出一段空轨道。她的表情没变，第二张却让人想顺着她的目光看过去。',
    note: '无需先建课程或填计划，先给出一篇能当场读完的文章。',
  },
  beats: [
    { id: 'train', kind: 'book', bookIndex: 0 },
    { id: 'photo', kind: 'book', bookIndex: 1 },
    { id: 'topic', kind: 'topic', bookIndex: 0 },
  ] as const,
} as const;

/** 第三幕：无边框纸面画布与学习路径（对照 preview.png、src/Canvas.tsx、src/LearningHeader.tsx） */
export const canvasAct = {
  title: '放大是一页完整的文章，',
  rest: '缩小是自己走过的阅读路径。',
  caption:
    '普通节点直接写在陶土纸面上，只有当前落点轻轻浮起；所有延展与练习都沿着原句连回出处，随时点回那一行。',
  canvasName: '从「信息差」到写好一场让人着急的戏',
  canvasSub: '把书里的悬念手法、延展签页和自己的改写练习连在同一张画布上。',
  resumeBtn: '接着读 · 第三节 站台',
  recallCue: '回想 · 写好悬念',
  steps: [
    { no: '01', name: '信息差', done: true },
    { no: '02', name: '把三分钟放在哪里', active: true },
    { no: '03', name: '改写自己的开头' },
  ] as const,
  beats: [
    { id: 'focus', note: '从原书《末班车开走之前》的「信息差」与「倒计时」出发' },
    { id: 'map', note: '缩小看整张画布：所有延展与二级分支沿原句展开' },
    { id: 'trace', note: '陶土红标出当前路径：末班车开走之前 → 信息差 → 反转与悬念' },
  ] as const,
  nodes: {
    root: {
      eyebrow: '起点 · 第三节 站台',
      title: '末班车开走之前',
      excerpt: '她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点信息差里。',
    },
    gap: {
      eyebrow: '01 延展签页 · 读懂内容',
      title: '信息差',
      excerpt: '我们比她多知道一件事，于是替她着急；人物却还蒙在鼓里。',
    },
    twist: {
      eyebrow: '01 概念辨析',
      title: '反转与悬念',
      excerpt: '如果把换站广播留到冲上站台那一刻，读者只来得及一起吃惊。',
    },
    current: {
      eyebrow: '02 拆解方法 · 从这里读',
      title: '把三分钟放在哪里',
      excerpt: '先说时间，读者一路替她着急；后说时间，读到末句才突然心里一紧。',
    },
    next: {
      eyebrow: '接下来 · 练习',
      title: '改写自己的开头',
      excerpt: '把系鞋带换成找钥匙，只移动交代时间的那句话，看哪一版更紧。',
    },
  },
} as const;

/** 第四幕：阅读助理、防剧透边界、记忆卡片与正文下练习（灵魂交互 2） */
export type AssistantPanelTab = 'answer' | 'memory' | 'practice';

export type PracticeState = {
  selected: ChoiceIndex | null;
  attempts: number;
};

export const assistantAct = {
  title: '平常静静读书，需要时，',
  rest: '助理、记忆与练习都在手边。',
  caption:
    '提问只携带当前选段与获准上下文，不剧透未翻到的后文；值得长期保留的习惯须经本人确认，练习也在正文下方直接完成。',
  bookTitle: '末班车开走之前',
  chapter: '第三节　站台',
  beforeText: '她奔向 3 号站台。我们却看见，车改停了 7 号。悬念藏在这点信息差里。',
  selectedText: '只剩三分钟。她停下来，弯腰系鞋带。',
  afterText: '车站很静，我们心里却响起了倒计时。广播又响了一遍。',
  boundaryLabel: '止于当前段落 · 不读未翻到的后文',
  unreadText:
    '一张画从大衣口袋里滑出来。画上是两个牵着手的人。下面有一行歪歪扭扭的字，明天妈妈送我上学。',
  tabs: [
    { id: 'answer', label: '回答与出处' },
    { id: 'memory', label: '记住 · 记忆卡片' },
    { id: 'practice', label: '试一试 · 正文下练习' },
  ] as const satisfies readonly { id: AssistantPanelTab; label: string }[],
  answer: {
    quote: '只剩三分钟。她停下来，弯腰系鞋带。',
    question: '帮我给这一句写笔记，再找找前文哪里也在写时间。',
    reply:
      '这里写出了两种时间：广播报的「三分钟」是钟表时间，系鞋带是身体动作。前面写「奔向 3 号站台」已经在赶，这里突然蹲下，读者心里的倒计时就响起来了。',
    proposalNote: '先给期限，再放进一件不得不停下的小动作，把三分钟拉长。',
    proposalAction: '保存笔记',
    hitsLabel: '找到 2 处 · 回到原文',
    toolsTrace: '仅查阅 · 当前界面 · 资料检索 · 准备操作',
    citeLabel: '本次引用截止到选句 · 不含未读后文',
  },
  memory: {
    title: '记住这条内容',
    content: '聊小说写法时，先给我看原句与只改一处的对照；追剧情时先回答发生了什么。',
    cardName: '跨书联系',
    cardHint: '对照两个概念、例子或跨书观点时可翻阅',
    scopes: ['个人通用', '仅《末班车开走之前》'] as const,
    expiryLabel: '留空长期保留',
    honestNotice:
      '保存在本机，须经本人确认才会按需翻阅；可随时查看出处、停用或遗忘。',
  },
  practice: {
    stepHeader: '学习路径 · 第 2 步 把三分钟放在哪里',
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

export function judgeQuiz(
  prev: PracticeState,
  pick: ChoiceIndex,
  correct: ChoiceIndex,
  firstMissClue: string,
  fullExplanation: string,
): {
  next: PracticeState;
  verdict: 'clue' | 'correct';
  message: string;
} {
  const attempts = prev.attempts + 1;
  const next: PracticeState = { selected: pick, attempts };
  if (pick === correct) {
    return { next, verdict: 'correct', message: fullExplanation };
  }
  return {
    next,
    verdict: 'clue',
    message:
      attempts === 1
        ? firstMissClue
        : `这一句里双方同时得知，属于「意外」。${fullExplanation}`,
  };
}

export function judgePractice(prev: PracticeState, pick: ChoiceIndex) {
  return judgeQuiz(
    prev,
    pick,
    assistantAct.practice.correct,
    assistantAct.practice.firstMissClue,
    assistantAct.practice.fullExplanation,
  );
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
      '两种起点',
      '导入 EPUB、PDF、Markdown、纯文本或粘贴文章；手里没书时，写一句想学什么即可由 AI 生成第一篇文章。',
    ],
    [
      '四种读法',
      '原文始终独立保留；同一段内容可按需切换「读懂内容 / 拆解方法」的完整阅读与 20/80 快速学习。',
    ],
    [
      '离线与边界',
      '未配置模型时，导入、阅读、划线、写想法、全书查找与画布整理均可本机离线使用；启用 AI 时默认止于当前位置，不剧透未翻到的后文。',
    ],
    [
      '本地与记忆',
      '书架副本、笔记、学习路径与草稿保存在本机；长期记忆默认关闭建议，每条均须本人确认、可查出处、可停用或遗忘。',
    ],
  ] as const,
} as const;
