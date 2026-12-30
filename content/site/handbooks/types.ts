import type screens from './screens.json';

export type Jump = [text: string, href: string, filename?: string];
/** 图上的一块：左、上、宽、高，都是占整张图的百分比。 */
export type Box = readonly [x: number, y: number, w: number, h: number];
/** 图注说到的一处。挨得近的几个框算同一处，放大时一起看清。
 *  太宽而手机装不下时先看左端，end 表示先看右端。 */
export type Stop = { boxes: Box[]; end?: true };
export type Screen = {
  image: keyof typeof screens;
  description: string;
  focus: Stop[];
  /** 深色的终端截图。紧跟在命令后面时，两者合成一块。 */
  terminal?: true;
};
export type Example = { copy: string; shell: boolean };
export type Block =
  | string
  | Screen
  | Example
  | { links: Jump[] }
  | { note: string };
export type Section = { key: string; title: string; blocks: Block[] };
export type Lesson = {
  id: string;
  group: '开始使用' | '接着做' | '插件开发（CLI）' | '常见问题';
  label: string;
  title: string;
  lead: string;
  actions?: Jump[];
  sections: Section[];
};
export type Manual = {
  sources: Jump[];
  credit: string;
  lessons: Lesson[];
};

export function section(
  key: string,
  title: string,
  ...blocks: Block[]
): Section {
  return { key, title, blocks };
}

/** 图注说的位置，一个 at() 是一处。逐张对着截图标定，标不准就不写。 */
export const at = (...boxes: Box[]): Stop => ({ boxes });

export const shot = (
  image: Screen['image'],
  description: string,
  ...focus: Stop[]
): Screen => ({ image, description, focus });

export const terminal = (
  image: Screen['image'],
  description: string,
  ...focus: Stop[]
): Screen => ({ image, description, focus, terminal: true });

export const sample = (copy: string): Example => ({ copy, shell: false });
export const commands = (...lines: string[]): Example => ({
  copy: lines.join('\n'),
  shell: true,
});
export const links = (...items: Jump[]): Block => ({ links: items });

/** 正文里用反引号标出命令和文件名。读屏、搜索和图注用去掉标记的原文。 */
export const plain = (text: string) => text.replaceAll('`', '');
