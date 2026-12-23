import {
  AlignLeft,
  Braces,
  FileStack,
  FileType,
  Languages,
  ScanText,
  ShieldCheck,
  SquareTerminal,
  Inbox,
} from 'lucide-react';

// 展示用的放映材料。每个动作的预览、对照和可下载文件共用一份内容。
// 这里不读系统剪贴板、接收本机文件或调用终端。
export const program = {
  file: '放映单.pdf',
  title: 'By the Sea',
  when: 'Saturday · West Lighthouse',
  body: 'Meet on the lawn at 18:30. Two short films start at 19:00. Bring a blanket.',
};
export const screening = {
  title: program.title,
  day: 'Saturday',
  venue: 'West Lighthouse',
  meet: '18:30',
  start: '19:00',
  films: 2,
  bring: 'blanket',
};
export type Source = 'program' | 'notice' | 'ride';
export type Material = { origins: Source[]; file: string; text: string };
export const flyer: Material = {
  origins: ['program'],
  file: program.file,
  text: [program.title, program.when, program.body].join('\n\n'),
};
export const notice: Material = {
  origins: ['notice'],
  file: '场地通知.png',
  text: '海风太大，周六的放映从草坪改到灯塔二楼。时间不变，入口在北侧。',
};
export const ride: Material = {
  origins: ['ride'],
  file: '返程提醒.txt',
  text: '散场后，最后一班车 21:10 从北门发车。拼车联系 ride@example.com。',
};

export const actions = {
  shelf: { label: '加入材料', icon: Inbox },
  send: { label: '发给终端', icon: SquareTerminal },
  summary: { label: '总结', icon: AlignLeft },
  extract: { label: '提取信息', icon: Braces },
  translate: { label: '翻译', icon: Languages },
  convert: { label: '转 MD', icon: FileType },
  local: { label: '提取文字', icon: ScanText },
  redact: { label: '脱敏', icon: ShieldCheck },
  brief: { label: '整合', icon: FileStack },
};
export const petals = [
  'shelf',
  'send',
  'summary',
  'extract',
  'translate',
  'convert',
] as const;
export type Petal = (typeof petals)[number];
export type Recipe = Exclude<keyof typeof actions, 'shelf' | 'send'>;
export type Result = Material & {
  inputs: Material[];
  action: Recipe;
};

export function choices(items: Material[]): Recipe[] {
  if (!items.length) return [];
  if (items.length > 1) return ['brief'];
  if (items[0].file === program.file)
    return ['local', 'translate', 'summary', 'extract', 'convert'];
  if (items[0].file === notice.file) return ['local', 'summary'];
  if (items[0].file === ride.file) return ['redact', 'summary'];
  return ['summary'];
}

function combine(sources: Source[]) {
  const place = sources.includes('notice')
    ? '西岸灯塔二楼'
    : '西岸灯塔旁的草坪';
  return [
    '# 海边放映会',
    sources.includes('program') &&
      '周六 18:30 在' + place + '集合，19:00 连映两部短片。记得带上毯子。',
    sources.includes('notice') &&
      (sources.includes('program')
        ? '海风太大，放映改到室内。请从灯塔北侧进，别去草坪。'
        : '海风太大，周六的放映改到灯塔二楼。请从北侧进，时间不变。'),
    sources.includes('ride') && '返程的末班车 21:10 从北门发车。',
  ]
    .filter(Boolean)
    .join('\n\n');
}
const summaries = {
  program: '周六 18:30 在西岸灯塔旁的草坪集合，19:00 看两部短片。记得带毯子。',
  notice: '放映改到灯塔二楼，从北侧进，时间不变。',
  ride: '返程末班车 21:10 从北门发车。',
};
export function example(
  action: Recipe,
  inputs: Material[],
  history: Result[] = [],
): Result {
  const first = inputs[0];
  const origins = [...new Set(inputs.flatMap((input) => input.origins))];
  function result(name: string, text: string): Result {
    const existing = history.find(
      (item) =>
        item.action === action &&
        item.inputs.length === inputs.length &&
        item.inputs.every((input, i) => input.file === inputs[i].file),
    );
    if (existing) return existing;
    let file = name;
    for (let i = 2; history.some((item) => item.file === file); i++)
      file = name.replace('.', ' ' + i + '.');
    return { action, inputs, origins, file, text };
  }
  switch (action) {
    case 'local':
      return result(
        first.file === program.file ? 'pdf.md' : 'ocr.md',
        first.text,
      );
    case 'summary':
      return result(
        'summary.md',
        origins.length === 1
          ? summaries[origins[0]]
          : [
              origins.includes('program') &&
                '周六 18:30 在西岸灯塔' +
                  (origins.includes('notice') ? '二楼' : '旁的草坪') +
                  '集合，19:00 开映。',
              origins.includes('notice') &&
                (origins.includes('program')
                  ? '请走北侧入口。'
                  : summaries.notice),
              origins.includes('ride') && summaries.ride,
            ]
              .filter(Boolean)
              .join(''),
      );
    case 'extract':
      return result('extracted.json', JSON.stringify(screening, null, 2));
    case 'translate':
      return result(
        'translated.md',
        '# 海边放映会\n\n周六 · 西岸灯塔\n\n18:30 在草坪集合，19:00 开始放映两部短片。记得带一条毯子。',
      );
    case 'convert':
      return result('converted.md', '# ' + first.text);
    case 'redact':
      return result(
        'redacted.md',
        first.text.replace('ride@example.com', '[邮箱已隐藏]'),
      );
    case 'brief':
      return result('brief.md', combine(origins));
  }
}
