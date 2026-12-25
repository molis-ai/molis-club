// 事实文字取自 DropAgent v0.2.0 的确认面板（AppSession+Facts.swift）。
type Fact = [term: string, value: string, sure: boolean];
export const hands: {
  name: string;
  title: string;
  makes: string;
  facts: Fact[];
}[] = [
  {
    name: '本机提取',
    title: '提取 PDF 文字',
    makes: 'pdf.md',
    facts: [
      ['读取', '1 份材料的副本', true],
      ['写入', '仅任务目录', true],
      ['网络', '关', true],
      ['隔离', '本机提取，不发送', true],
    ],
  },
  {
    name: 'Codex',
    title: '翻译文件',
    makes: 'translated.md',
    facts: [
      ['读取', '1 份材料的副本', true],
      ['写入', '仅任务目录', true],
      ['网络', '请求关闭', true],
      ['隔离', '已请求 Workspace Sandbox，实际限制由执行器提供', true],
    ],
  },
  {
    name: '其他终端 Agent',
    title: '翻译文件',
    makes: 'translated.md',
    facts: [
      ['读取', '1 份材料的副本', true],
      ['写入', '未确认仅任务目录', false],
      ['网络', '未确认', false],
      ['隔离', '未确认工作区限制，仍在副本目录跑', false],
    ],
  },
];

/** 整合稿逐句拆开。from 是出处，stale 是被它替掉的旧说法。连起来就是整篇 brief.md。 */
export const claims: { text: string; from: string; stale?: string }[][] = [
  [
    { text: '周六 18:30 ', from: 'when' },
    { text: '在西岸灯塔二楼集合，', from: 'move', stale: 'meet' },
    { text: '19:00 连映两部短片。', from: 'films' },
    { text: '记得带上毯子。', from: 'bring' },
  ],
  [
    { text: '海风太大，放映改到室内。', from: 'wind' },
    { text: '请从灯塔北侧进，别去草坪。', from: 'door', stale: 'meet' },
  ],
];
