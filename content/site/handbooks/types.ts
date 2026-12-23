import type screens from './screens.json';

export type Jump = [text: string, href: string, filename?: string];
export type Screen = {
  image: keyof typeof screens;
  description: string;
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
  group: '开始使用' | '接着做' | '常见问题';
  label: string;
  title: string;
  lead: string;
  actions?: Jump[];
  sections: Section[];
};
export type Manual = {
  edition: string;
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

export function shot(image: Screen['image'], description: string): Screen {
  return { image, description };
}

export const sample = (copy: string): Example => ({ copy, shell: false });
export const commands = (...lines: string[]): Example => ({
  copy: lines.join('\n'),
  shell: true,
});
export const links = (...items: Jump[]): Block => ({ links: items });
