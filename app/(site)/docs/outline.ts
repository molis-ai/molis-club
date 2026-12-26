import { guides, type Guide } from '../../../content/site/handbooks';
import {
  plain,
  type Block,
  type Lesson,
  type Section,
} from '../../../content/site/handbooks/types';

// 产品根锚点也是第一课的地址，更新日志与各产品页的旧链接可直接落在正文。
type Position = { guide: Guide; lesson: Lesson; section?: Section };
const destinations = new Map<string, Position>();
for (const guide of guides) {
  for (const lesson of guide.lessons) {
    destinations.set(lesson.id, { guide, lesson });
    for (const section of lesson.sections)
      destinations.set(lesson.id + '-' + section.key, {
        guide,
        lesson,
        section,
      });
  }
}
/** 顶栏用的短地址，落在同一本手册的第一课。 */
export const aliases: Partial<Record<Guide['id'], string>> = {
  'molis-link': 'link',
  'drop-agent': 'drop',
};
for (const [id, alias] of Object.entries(aliases))
  destinations.set(alias, destinations.get(id)!);

/** 手册里没有的锚点（例如「跳到主要内容」）不改变正在看的内容。 */
export const isAddress = (id: string) => destinations.has(id);
export const locate = (id: string) =>
  destinations.get(id) ?? destinations.get('work')!;
export const isStepped = (lesson: Lesson) => lesson.group !== '常见问题';

// 安装后的命令叫 molis-work，从源码运行时是 node "$work_cli"，两种写法都能搜到。
const installed = (line: string) =>
  line.replaceAll('node "$work_cli"', 'molis-work');

/** 搜索结果里能摆出来的一句话或一条命令。 */
export type Line = { text: string; code: boolean };

const sentences = (text: string): Line[] =>
  plain(text)
    .split(/(?<=[。？！])/)
    .filter(Boolean)
    .map((part) => ({ text: part, code: false }));

function linesOf(block: Block): Line[] {
  if (typeof block === 'string') return sentences(block);
  if ('image' in block) return sentences(block.description);
  if ('copy' in block)
    return block.shell
      ? block.copy.split('\n').map((text) => ({ text, code: true }))
      : sentences(block.copy);
  if ('note' in block) return sentences(block.note);
  return block.links.map(([text]) => ({ text, code: false }));
}

function plainText(block: Block): string {
  if (typeof block === 'string') return plain(block);
  if ('image' in block) return plain(block.description);
  if ('copy' in block) return installed(block.copy) + ' ' + block.copy;
  if ('note' in block) return plain(block.note);
  return block.links.map(([text]) => text).join(' ');
}

const index = guides.flatMap((guide) =>
  guide.lessons.map((lesson) => ({
    guide: guide.id,
    product: guide.name,
    title: lesson.title,
    id: lesson.id,
    heading: [
      guide.name,
      lesson.label,
      lesson.title,
      plain(lesson.lead),
      ...(lesson.actions?.map(([text]) => text) ?? []),
    ]
      .join(' ')
      .toLowerCase(),
    lines: sentences(lesson.lead),
    sections: lesson.sections.map(({ title, key, blocks }) => ({
      id: lesson.id + '-' + key,
      title,
      body: [title, ...blocks.map(plainText)].join(' ').toLowerCase(),
      lines: blocks.flatMap(linesOf),
    })),
  })),
);

export type Hit = {
  guide: Guide['id'];
  product: string;
  title: string;
  id: string;
  section: string;
  direct: boolean;
  line: Line;
};

const wordsOf = (query: string) =>
  query.toLowerCase().trim().split(/\s+/).filter(Boolean);

/** 挑命中最完整的一句。整句都没有命中时（例如只中了标题），用开头那句。 */
function best(lines: Line[], words: string[]): Line {
  const phrase = words.join(' ');
  let top = lines[0];
  let score = 0;
  for (const line of lines) {
    const text = (
      line.code ? installed(line.text) + ' ' + line.text : line.text
    ).toLowerCase();
    const now = text.includes(phrase)
      ? words.length + 1
      : words.filter((word) => text.includes(word)).length;
    if (now > score) {
      top = line;
      score = now;
    }
  }
  return top;
}

// 每课只给一个入口。搜到命令、问题或图注时，直接定位到命中的小节。
export function lookup(query: string): Hit[] {
  const words = wordsOf(query);
  const phrase = words.join(' ');
  const hits = index.flatMap(({ heading, lines, sections, ...lesson }) => {
    const remaining = words.filter((word) => !heading.includes(word));
    const direct = heading.includes(phrase);
    const whole = (sure: boolean) => [
      { ...lesson, section: '', direct: sure, line: best(lines, words) },
    ];
    if (direct) return whole(true);
    const exact = sections.find(({ body }) => body.includes(phrase));
    if (!exact && !remaining.length) return whole(false);
    const match =
      exact ??
      sections.find(({ body }) =>
        remaining.every((word) => body.includes(word)),
      );
    return match
      ? [
          {
            ...lesson,
            id: match.id,
            section: match.title,
            direct: !!exact,
            line: best(match.lines, words),
          },
        ]
      : [];
  });
  // 例如 "plugin install" 应排在同一节内分别出现 plugin 和 npm install 的结果前面。
  return hits.sort((a, b) => Number(b.direct) - Number(a.direct));
}

/** 按手册分组，先后照结果的顺序。 */
export function shelve(hits: Hit[]) {
  const shelves: { guide: Guide['id']; product: string; hits: Hit[] }[] = [];
  for (const hit of hits) {
    const shelf = shelves.find(({ guide }) => guide === hit.guide);
    if (shelf) shelf.hits.push(hit);
    else shelves.push({ guide: hit.guide, product: hit.product, hits: [hit] });
  }
  return shelves;
}

/** 把一句话按命中与否切开，奇数段是命中的词。 */
export function highlight(text: string, query: string): string[] {
  const words = wordsOf(query);
  if (!words.length) return [text];
  const phrase = words.join(' ');
  const targets = text.toLowerCase().includes(phrase) ? [phrase] : words;
  const pattern = targets
    .toSorted((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return text.split(new RegExp(`(${pattern})`, 'gi'));
}
