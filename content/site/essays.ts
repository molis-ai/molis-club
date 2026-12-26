// 三篇文章：《隐形的工作》在 content/site/hidden-work.ts，《人的尺度》《落地主义》在 content/stories.json（原文不改）。
// 全站都读这里合并后的列表（关于页的三本书、正文页、站点地图），不要直接读 stories.json。

// 带 type: 'json'，这样 node --test 也能直接 import 这个模块
import stories from '../stories.json' with { type: 'json' };
import { hiddenWork } from './hidden-work';

export type Story = (typeof stories)[number];

/** 桌上的顺序，也是上一篇、下一篇的顺序 */
export const essays: Story[] = [hiddenWork, ...stories];

/**
 * 署名：正文页的名字、页面元数据都读这里，改署名只改这一处。
 * studio 为真时是工作室署名（结构化数据写成机构，不写成个人）
 */
const authors: Record<string, { name: string; studio?: boolean }> = {
  'hidden-work': { name: 'Molis AI', studio: true },
  'human-scale': { name: '一骏' },
  idealism: { name: '一骏' },
};
export const authorOf = (slug: string) =>
  authors[slug] ?? { name: 'Molis AI', studio: true };

/** 关于页书那一屏的标题（工作室介绍 2.2 原句） */
export const essaysTitle =
  '当越来越多想法能够被做出来，选择做什么、为什么做，反而变得更重要。';

/** 每篇一句摘句（文章正文原句），用作页面描述 */
export const excerpts: Record<string, string> = {
  'hidden-work':
    'AI 越多，我作为管理者承担的工作反而越多。AI 可以同时做很多件事，但我的注意力依然只有一份。',
  'human-scale':
    '在一个机器什么都做得了的时代，做新东西这件事还成立吗？理想主义还活得好好的吗？',
  idealism:
    '做一件事，先问“这件事值不值得存在”，还是先问“有没有人为它买单”——不同的次序，对应着不同的思考方式。',
};

/** 书旁边的一句：从上面的摘句里截短 */
export const hooks: Record<string, string> = {
  'hidden-work': 'AI 越多，我作为管理者承担的工作反而越多。',
  'human-scale': '在一个机器什么都做得了的时代，做新东西这件事还成立吗？',
  idealism: '先问“这件事值不值得存在”，还是先问“有没有人为它买单”？',
};

/** 界面文字（新写） */
export const essayUi = {
  back: '回到桌上',
  toc: '本篇目录',
  open: '翻开',
  prev: '上一篇',
  next: '下一篇',
  words: (n: number) => `约 ${n} 字`,
  minutes: (n: number) => `约 ${n} 分钟`,
  sections: (n: number) => `${n} 小节`,
  /** 阅读模式 */
  mode: '阅读光线',
  day: '日光',
  lamp: '灯下',
  print: '打印',
  notFound: '没有这篇文章',
};

export const findEssay = (slug: string) =>
  essays.find((story) => story.slug === slug);

/** 标题按第一个全角冒号分成主标题与副标题 */
export function splitTitle(title: string) {
  const at = title.indexOf('：');
  return at < 0
    ? { main: title, sub: '' }
    : { main: title.slice(0, at), sub: title.slice(at + 1) };
}

/** 正文字数（去掉 Markdown 记号与空白），按百取整；阅读时长按每分钟 500 字 */
export function essayLength(body: string) {
  const count = body
    .replace(/^(#+ |> |\d+\. |[-*] |---$)/gm, '')
    .replace(/\*/g, '')
    .replace(/\s/g, '').length;
  return {
    words: Math.round(count / 100) * 100,
    minutes: Math.ceil(count / 500),
  };
}

/** 小节数：分隔线之后的附注（参考依据）不算 */
export const sectionCount = (body: string) =>
  body.split(/\n---\n/)[0].match(/^## /gm)?.length ?? 0;

/** 桌上左右两边的书；到头就没有 */
export function neighbours(slug: string) {
  const index = essays.findIndex((story) => story.slug === slug);
  return {
    prev: index > 0 ? essays[index - 1] : undefined,
    next: index >= 0 ? essays[index + 1] : undefined,
  };
}
