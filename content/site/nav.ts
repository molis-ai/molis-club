import type { CatalogId } from './catalog';

export const nav = {
  home: 'Molis AI 首页',
  index: '首页',
  products: '产品',
  enterprise: '企业',
  pricing: '定价',
  resources: '资源',
  changelog: '更新日志',
  docs: '产品文档',
  aboutUs: '关于我们',
  harness: 'Work Harness 评测',
  about: '关于',
  /** 「关于」页里的去处与页尾目录；team、about 两个名字只留给旧版展厅对照（/about?study=current） */
  aboutItems: {
    team: '认识我们',
    about: '我们相信什么',
    essays: '文章',
    along: '沿途',
  },
  login: '登录',
  account: '我的账号',
  chat: '聊一聊',
  menu: '菜单',
  close: '收起',
  skip: '跳到正文',
};

/**
 * 截图在取景框里怎么放：zoom 是图宽相对框宽的倍数，
 * x、y 是从图的左边、上边裁掉多少（占图自身宽高的比例，默认 0）。
 */
type Crop = { zoom: number; x?: number; y?: number };
type Showcase = {
  /** 手机菜单卡片上的短名 */
  short: string;
  /** 「产品文档」一行里的直达小胶囊。还没有手册的不填 */
  chip?: string;
  /** 截图下的那一句，逐字取自 docs/studio-intro.md 第 3 节；底稿还没写 Molis Tool，它取自 products.ts（tests/shell.test.mjs 会核对） */
  say: string;
  src: string;
  width: number;
  height: number;
  /** 终端一类的深色画面：取景框跟着用深底 */
  dark?: true;
  /** 桌面产品面板里的取景 */
  panel: Crop;
  /** 手机菜单卡片里的取景 */
  tile: Crop;
};

// 顶栏产品面板与手机菜单共用的「产品 → 图、裁切、那句介绍」。换图、换裁切只改这里。
export const showcase: Record<CatalogId, Showcase> = {
  work: {
    short: 'Molis Work',
    chip: 'Work',
    say: '人和 AI 共用的沉浸式工作空间。',
    src: '/site/work/menu.webp',
    width: 1280,
    height: 640,
    panel: { zoom: 1 },
    tile: { zoom: 1.38, x: 0.27, y: 0.03 },
  },
  'molis-read': {
    short: 'Molis Read',
    say: '沿原句展开、把书和想学的事连成路径的桌面阅读器。',
    src: '/site/read/menu.webp',
    width: 1280,
    height: 640,
    panel: { zoom: 1 },
    tile: { zoom: 1.15, x: 0.08, y: 0.04 },
  },
  'molis-link': {
    short: 'Molis Link',
    chip: 'Link',
    say: '用手机、平板或另一台电脑远程操作自己的 Mac。',
    src: '/site/link/menu.webp',
    width: 1280,
    height: 666,
    panel: { zoom: 1, y: 0.01 },
    tile: { zoom: 1.25, x: 0.2, y: 0.02 },
  },
  'drop-agent': {
    short: 'Drop Agent',
    chip: 'Drop',
    say: 'Mac 菜单栏里的文件处理工具。',
    src: '/site/drop-agent/menu.webp',
    width: 1280,
    height: 630,
    panel: { zoom: 1 },
    tile: { zoom: 1.04, x: 0.02, y: 0.02 },
  },
  tool: {
    short: 'Molis Tool',
    say: '围绕眼前的文字、文件和网页，随手完成下一步的 Mac 工具。',
    src: '/site/tool/menu.webp',
    width: 1440,
    height: 860,
    panel: { zoom: 1.47, y: 0.013 },
    // 只在平板宽度的菜单里出现，框比另外几件宽
    tile: { zoom: 1, y: 0.134 },
  },
};

/** 资源面板「关于我们」旁边的小图 */
export const aboutPhoto = {
  src: '/site/about-window-960.webp',
  width: 960,
  height: 540,
};

export const footer = {
  columns: {
    studio: '工作室',
    elsewhere: '联系',
  },
  /** 公司级 Slogan（页尾落款）；「关于」页首屏仍沿用 studio.vision */
  vision: '重造人与这个时代的相处方式。',
  privacy: '隐私说明',
  github: 'GitHub',
  // 版权、字体与配图来源那一段，负责人 2026-10-16 从页尾删去
  updated: '本页最近修改',
  top: '回到顶部',
};
