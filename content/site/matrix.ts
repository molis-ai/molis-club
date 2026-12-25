// 三个产品共用的官网入口与使用条件。安装包始终由各产品的发布页提供。
import { DROPAGENT_RELEASE, DROPAGENT_REPO } from './community';

const work = 'https://github.com/molis-ai/molis-work';
const link = 'https://47.93.220.203';

type ProductGuide = {
  name: string;
  /** 标题后半句。与产品名同字号，用次一级的墨色 */
  line: string;
  lead: string;
  start?: [string, string];
  primary: [string, string];
  secondary: [string, string];
  more: [string, string];
  /** 铭牌：系统要求、签名状态和限制，一项一行，直接摊开 */
  plate: [string, ...string[]][];
  /** 文末那一句 */
  close: [string, string];
};

export const matrix = {
  // 核对 molis-work 的 tooling/plugin-cli、apps/local-host 和 docs/platform/PLUGIN-DEVELOPMENT.md。
  cli: {
    name: 'Molis Work CLI',
    line: '在终端里，给工作台添一件工具。',
    // 官网主按钮去站内中文手册。primary 是完整的英文开发文档，手册在引用。
    start: ['做第一个插件', '/docs#cli'],
    lead: '在终端里做一个插件，装进自己的工作台。',
    primary: [
      '插件开发手册',
      `${work}/blob/main/docs/platform/PLUGIN-DEVELOPMENT.md`,
    ],
    secondary: ['查看源码', `${work}/tree/main/tooling/plugin-cli`],
    more: ['命令行文档', `${work}/blob/main/docs/cli-and-development.md`],
    plate: [
      [
        'molis-work',
        'plugin   create | dev | pack | install',
        'service  status | start | stop | restart | install | remove',
        'home     snapshot | restore | originals',
      ],
      ['运行环境', 'macOS，Node.js 24.15.x，pnpm 11.9.0'],
      ['现在', '从源码构建。工作台还没有公开安装包。'],
      ['命令位置', '~/.molis-work/bin/molis-work'],
      ['试跑', 'dev 会在本机执行插件代码，只跑自己信任的源码。'],
      ['安装', '工作台要先启动并登录。页面效果装进去才能看到。'],
      [
        '快照',
        '包含服务连接和加密凭据，不含解密密钥和浏览器登录状态。',
        '只能恢复到原路径的同一个 Home，恢复前要先停服务。',
      ],
      ['装进系统', 'service install 和 remove 先打印计划，加 --confirm 才执行。'],
      ['清空数据', 'uninstall --purge-user-data 要再报一遍路径和项目数。'],
    ],
    close: ['缺哪件工具，', '就做哪件。'],
  },
  // Molis Link 官方页面及其下载区。使用稳定的页面锚点，避免版本变化后链接失效。
  link: {
    name: 'Molis Link',
    line: '把桌上的 Mac，装进口袋。',
    lead: 'Mac 留在桌上。用手机、iPad 或另一台电脑，打开浏览器接着用。',
    primary: ['下载 Mac 客户端', `${link}/molis-link#download`],
    secondary: ['连接 Mac', `${link}/app`],
    more: ['使用指南', `${link}/guide`],
    plate: [
      ['被控 Mac', 'macOS 14 或更新，Apple 芯片与 Intel'],
      ['控制端', '手机、iPad 或电脑上的浏览器，不用安装'],
      ['账号', '不需要。扫码，或用设备号和访问密码'],
      ['小工具', '截图与标注，30 秒以内的短录屏，Mac 系统声音'],
      ['权限', '屏幕录制，辅助功能'],
      ['画质', '540p 至 4K 六档，近控和远控分别记住'],
      ['签名', '开发签名，尚未通过 Apple 公证'],
      [
        '连接',
        '画面、操作和文件在设备间加密直传。',
        '网络不支持直连时会提示失败，不走服务器中转。',
      ],
    ],
    close: ['随时能回来，', '才放心出门。'],
  },
  // 能力与系统要求以 DropAgent 发布版 v0.2.0 为准。
  drop: {
    name: 'Drop Agent',
    line: '把文件拖给 Agent，拿回一份新的。',
    lead: 'Mac 菜单栏里的小工具。用你电脑上已经装好的 Agent，比如 Claude Code、Codex。',
    primary: ['获取 Mac 版', DROPAGENT_RELEASE],
    secondary: ['查看源码', DROPAGENT_REPO],
    more: ['使用说明', `${DROPAGENT_REPO}#readme`],
    plate: [
      ['版本', '0.2.0，2026 年 9 月'],
      ['大小', '3.3 MB（下载包）'],
      ['系统', 'macOS 14 或更新'],
      ['芯片', '仅 Apple 芯片'],
      ['签名', '临时签名，尚未通过 Apple 公证'],
      ['没有装 Agent', '暂存、预览、提取文字照常可用'],
      ['用 Agent 时', '材料副本可能发送给它的模型服务，费用由你的账号承担'],
      ['没交出内容', '标明失败，不给空文件'],
      ['扫描件 PDF', '提取不到文字，先存成图片再识别'],
    ],
    close: ['装进菜单栏，', '随手就用。'],
  },
} satisfies Record<string, ProductGuide>;
