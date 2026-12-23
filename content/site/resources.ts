import type { CatalogId } from './catalog';
import { DROPAGENT_REPO } from './community';
import { WORK_GITHUB } from './products';

// 日期采用 GitHub 的 UTC 记录。主线按合入时间，公开版本按正式发布记录。
export type Change = {
  date: string;
  product: CatalogId;
  version?: string;
  title: string;
  summary: string;
  links: [string, string][];
};

const commit = (hash: string) => WORK_GITHUB + '/commit/' + hash;
const release = (version: string) =>
  DROPAGENT_REPO + '/releases/tag/' + version;
export const changes: Change[] = [
  {
    date: '2026-12-18',
    product: 'work',
    title: '刷新后，分屏和标签都在原位',
    summary:
      '把项目主页开在文档旁边，刷新后还能接着看原来的两栏。对话里的复制和更多操作也回到了各自的回复旁，长对话里更容易选对那一条。',
    links: [
      ['分屏修复', commit('4ac44f8d6d2dd250a1af44a401ec061298462b5c')],
      ['对话操作', commit('aaf9af1c9402e6b7174fe748b2c4ea75739db06d')],
    ],
  },
  {
    date: '2026-12-16',
    product: 'cli',
    title: '试跑插件，核对页面和语言',
    summary:
      '运行 molis-work plugin dev，可以看到插件声明的页面和语言。先核对页面清单，再到工作台里看实际效果。',
    links: [['开发记录', commit('d879cf19614538e61c0a35f83563118785bcb8a1')]],
  },
  {
    date: '2026-09-12',
    product: 'drop-agent',
    version: 'v0.2.0',
    title: '在同一扇窗里整理和预览文件',
    summary:
      '左边是材料、生成结果和剪贴板，右边显示选中的文件。指令栏一直留在下方，换一份材料就能接着处理。',
    links: [['版本说明与下载', release('v0.2.0')]],
  },
  {
    date: '2026-09-11',
    product: 'drop-agent',
    version: 'v0.1.0',
    title: '把零散材料放到菜单栏',
    summary:
      '将截图或 PDF 拖到菜单栏，在本机提取文字，再拖走生成的文件。所有处理都在副本上进行，原件留在原处。',
    links: [['版本说明', release('v0.1.0')]],
  },
];
