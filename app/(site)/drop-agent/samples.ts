// 展示用的放映材料。面板里的预览和 public/site/drop-agent/ 下可拿走的文件共用这一份内容，
// 改了这里要同步那几个文件，tests/matrix.test.mjs 会核对。
// 这里不读系统剪贴板、接收本机文件或调用终端。
export const program = {
  file: '放映单.pdf',
  title: 'By the Sea',
  when: 'Saturday · West Lighthouse',
  body: 'Meet on the lawn at 18:30. Two short films start at 19:00. Bring a blanket.',
};
const screening = {
  title: program.title,
  day: 'Saturday',
  venue: 'West Lighthouse',
  meet: '18:30',
  start: '19:00',
  films: 2,
  bring: 'blanket',
};

/** 轮盘六瓣，从正上方起顺时针。名称、顺序和图标颜色照 DropAgent 的 WheelAction.swift。 */
export const petals = [
  { id: 'shelf', label: '加入材料', tone: 'ochre' },
  { id: 'send', label: '发给终端', tone: 'plum' },
  { id: 'summary', label: '总结', tone: 'slate' },
  { id: 'extract', label: '提取信息', tone: 'blue' },
  { id: 'translate', label: '翻译', tone: 'blue' },
  { id: 'convert', label: '转 MD', tone: 'plum' },
] as const;
export type Petal = (typeof petals)[number]['id'];
export type Recipe = Exclude<Petal, 'shelf' | 'send'>;
export type Result = { file: string; text: string };

const files: Record<Recipe, Result> = {
  summary: {
    file: 'summary.md',
    text: '周六 18:30 在西岸灯塔旁的草坪集合，19:00 看两部短片。记得带毯子。',
  },
  extract: {
    file: 'extracted.json',
    text: JSON.stringify(screening, null, 2),
  },
  translate: {
    file: 'translated.md',
    text: '# 海边放映会\n\n周六 · 西岸灯塔\n\n18:30 在草坪集合，19:00 开始放映两部短片。记得带一条毯子。',
  },
  convert: {
    file: 'converted.md',
    text: '# ' + [program.title, program.when, program.body].join('\n\n'),
  },
};
export const example = (recipe: Recipe) => files[recipe];
