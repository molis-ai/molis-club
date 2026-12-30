import {
  ABOUT,
  ENTERPRISE,
  catalogHref,
  contactHref,
} from '../../app/_site/routes';

export type FeaturedWork = {
  id: string;
  name: string;
  description: string;
  href: string;
  /** 跳转至联系页预约了解而非独立产品详情页时，使用 ↗ 与轻提示做诚实区分 */
  inquiry?: true;
};

export const homeFilm = {
  meta: {
    title: '重造人与这个时代的相处方式',
    description:
      'Molis AI 围绕工作、生活与体验研发 AI 产品。我们想做少数像好电影一样的作品，敢删，敢留白，有自己的色温和脾气。',
  },
  hero: {
    line1: '造东西，',
    line2: ['正在变得', '前所未有地容易。'],
  },
  act2: {
    pre: ['AI 帮人省下了大把时间，', '可以同时做很多件事。'],
    turn: ['可人的注意力，', '依然只有一份。'],
    body: [
      '日子并没有跟着安静下来。',
      '身边的工具越堆越多，',
      '提醒和界面也越来越吵。',
    ],
  },
  act3: {
    line1: '效率越容易得到，',
    line2: ['人越在意', '细腻的东西。'],
    notes: [
      ['当功能都能轻易做到，', '打动人的会是手感、审美和精神上的愉悦。'],
      ['真正用心的手艺人越来越少，', '想遇见好东西的人却越来越多。'],
    ],
  },
  act4: {
    line1: ['人愿意为一场好电影', '关掉灯光，'],
    line2: ['却总想尽快关掉', '手头的工具。'],
    pair: [
      ['工具常常把人当成应付按钮的操作员，', '催着你熬到做完，用完只剩耗尽。'],
      [
        '好电影把人当成活在一段时光里的主角，',
        '一走进去，连日常小事都突然有了故事感。',
      ],
    ],
  },
  act5: {
    lead: [
      '想讨好所有人的东西，最后往往面目模糊。',
      '我们想做少数像好电影一样的作品，',
    ],
    coreLine1: ['敢删，', '敢留白，'],
    coreLine2: ['有自己的', '色温和脾气。'],
    tailPrimary: [
      '把人仅有的那份注意力，',
      '留给判断、审美和想象，',
      '去拓展一个人的创造边界。',
    ],
    tailSecondary: [
      '也想聚起口味相投的创造者，',
      '让懂它的人一眼认出来，',
      '甚至忍不住拉过身边的朋友。',
    ],
  },
  act6: {
    quoteBeat1: '来来来，',
    quoteBeat2: '我给你看个东西',
    body: [
      '我们很期待有一天，',
      '有人兴冲冲地把我们拉过去，',
      '然后轮到他教我们，',
      '原来还能这么用。',
    ],
  },
  credits: {
    heading: '正在做的作品',
    works: [
      {
        id: 'work',
        name: 'Molis Work Desktop',
        description: '人和 AI 共用的沉浸式工作空间',
        href: catalogHref.work,
      },
      {
        id: 'read',
        name: 'Molis Read',
        description: '沿原句展开、把书和想学的事连成路径的桌面阅读器',
        href: contactHref('read'),
        inquiry: true,
      },
      {
        id: 'molis-link',
        name: 'Molis Link',
        description: '用手机、平板或另一台电脑远程操作自己的 Mac',
        href: catalogHref['molis-link'],
      },
      {
        id: 'drop-agent',
        name: 'Drop Agent',
        description: 'Mac 菜单栏里的文件处理工具',
        href: catalogHref['drop-agent'],
      },
      {
        id: 'tool',
        name: 'Molis Tool',
        description: '围绕眼前的文字、文件和网页，随手完成下一步的 Mac 工具',
        href: catalogHref.tool,
      },
    ] satisfies readonly FeaturedWork[],
    more: [
      { label: '企业合作', href: ENTERPRISE },
      { label: '关于我们', href: ABOUT },
    ],
  },
} as const;
