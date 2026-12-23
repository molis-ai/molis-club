import { guides, type Guide } from '../../../content/site/handbooks';
import type { Block, Lesson } from '../../../content/site/handbooks/types';

// 产品根锚点也是第一课的地址，更新日志与各产品页的旧链接可直接落在正文。
type Position = { guide: Guide; lesson: Lesson };
const destinations = new Map<string, Position>();
for (const guide of guides) {
  for (const lesson of guide.lessons) {
    const page = { guide, lesson };
    destinations.set(lesson.id, page);
    for (const { key } of lesson.sections)
      destinations.set(lesson.id + '-' + key, page);
  }
}

export const locate = (id: string) =>
  destinations.get(id) ?? destinations.get('work')!;

function plainText(block: Block): string {
  if (typeof block === 'string') return block;
  if ('image' in block) return block.description;
  if ('copy' in block)
    return (
      block.copy.replaceAll('node "$work_cli"', 'molis-work') + ' ' + block.copy
    );
  if ('note' in block) return block.note;
  return block.links.map(([text]) => text).join(' ');
}

const index = guides.flatMap((guide) =>
  guide.lessons.map((lesson) => ({
    product: guide.name,
    title: lesson.title,
    id: lesson.id,
    heading: [
      guide.name,
      lesson.label,
      lesson.title,
      lesson.lead,
      ...(lesson.actions?.map(([text]) => text) ?? []),
    ]
      .join(' ')
      .toLowerCase(),
    sections: lesson.sections.map(({ title, key, blocks }) => ({
      id: lesson.id + '-' + key,
      title,
      body: [title, ...blocks.map(plainText)].join(' ').toLowerCase(),
    })),
  })),
);

// 每课只给一个入口。搜到命令、问题或图注时，直接定位到命中的小节。
export function lookup(query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const phrase = words.join(' ');
  const hits = index.flatMap(({ product, title, id, heading, sections }) => {
    const remaining = words.filter((word) => !heading.includes(word));
    const direct = heading.includes(phrase);
    if (direct) return [{ product, title, id, section: '', direct }];
    const exact = sections.find(({ body }) => body.includes(phrase));
    if (!exact && !remaining.length)
      return [{ product, title, id, section: '', direct }];
    const match =
      exact ??
      sections.find(({ body }) =>
        remaining.every((word) => body.includes(word)),
      );
    return match
      ? [
          {
            product,
            title,
            id: match.id,
            section: match.title,
            direct: !!exact,
          },
        ]
      : [];
  });
  // 例如 "plugin install" 应排在同一节内分别出现 plugin 和 npm install 的结果前面。
  return hits.sort((a, b) => Number(b.direct) - Number(a.direct));
}
