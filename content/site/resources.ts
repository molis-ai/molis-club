import type { CatalogId } from './catalog';
import { DROPAGENT_REPO } from './community';
import { WORK_GITHUB } from './products';

// 日期采用 GitHub 的 UTC 记录：能下载的版本按发布时间，开发中的条目按改动进入主干的时间。
// 每条正文都对着真实改动写。改文案前先重读 links 里的原始改动。
type Entry = {
  /** 页面锚点，已经分享出去的地址靠它，定了不改 */
  id: string;
  date: string;
  product: CatalogId;
  title: string;
  summary: string;
  /** 可核对的出处：发布页，或者原始改动 */
  links: [string, string][];
};
/** 可以下载的版本 */
export type Release = Entry & { version: string; guide?: never };
/** 开发中的进展：还没有安装包，正文不许诺「已经能下载」 */
export type Progress = Entry & {
  version?: never;
  /** 文档里对应的一节 */
  guide?: [string, string];
};
export type Change = Release | Progress;

const commit = (hash: string) => WORK_GITHUB + '/commit/' + hash;
const release = (version: string) =>
  DROPAGENT_REPO + '/releases/tag/' + version;

export const changes: Change[] = [
  {
    id: 'project-list',
    date: '2026-12-25',
    product: 'work',
    title: '打开就能回到上次的项目',
    summary:
      '项目排成一份名单，上次打开的在最前面，近况写在输入框上方。点名字或按回车就进。找项目和找内容合成一处，按 ⌘K。输入框会标出这句话归哪个项目，要换就点一下。',
    links: [['原始改动', commit('d233ba1eec50317ebaf5cd56f9b99e72e3ef4d4e')]],
  },
  {
    id: 'credential-files',
    date: '2026-12-25',
    product: 'work',
    title: '密钥文件的旧版本，助理也读不到',
    summary:
      '.env、SSH 私钥这类文件，助理本来就读不了。现在它们留下的快照也一样：你自己照常比较前后两版，助理、工作流和外部工具都会被拒绝。桌面版读文件夹时，会整个跳过存密钥的目录。',
    links: [['原始改动', commit('10b55155441159b7302e619d4dcbe644d2c367f6')]],
  },
  {
    id: 'mac-notifications',
    date: '2026-12-24',
    product: 'work',
    title: '窗口关着，等你点头的事也会弹出来',
    summary:
      '设成「当场叫我」的通知改由 macOS 横幅弹出，Dock 图标上记着还有几件。点横幅直接到那一处，忙的时候可以放到一小时后。在别处办完的，通知中心里那条会自己撤下。系统开着勿扰时不弹不响，数字照记。',
    links: [['原始改动', commit('a0b418ea0524823382d1492f9713167a6ea8190a')]],
  },
  {
    id: 'gmail-attachments',
    date: '2026-12-24',
    product: 'work',
    title: 'Gmail 来信能读全文，附件问到才读',
    summary:
      '信息流里的 Gmail 来信不再只有摘要。新来的信，附件原件会存到这台电脑，列出名字和大小。点「打开」自己看，点「问」再让助理读这一份，没问到的它不会去读。正文特别大的信会写明没读全。',
    links: [['原始改动', commit('28c2eddafde07a8db13ccab58e1dd7dd1832070b')]],
  },
  {
    id: 'git-approval',
    date: '2026-12-24',
    product: 'work',
    title: '暂存、提交、推送，批准卡不用再等三四秒',
    summary:
      '以前在 Git 页点这三个按钮，要等三四秒才弹出批准卡，因为准备的每一步都在重复确认同一件事。现在省掉了重复的询问。该查的照样查，你没批准，什么都不会执行。',
    links: [['原始改动', commit('39e69402d4af35f3af1979c307df53835114de22')]],
  },
  {
    id: 'sign-in-first',
    date: '2026-12-24',
    product: 'work',
    title: '没登录，就打不开这台电脑上的工作',
    summary:
      '没有人登录时，打开哪一页都是登录页，这台电脑的本地空间也要登录后才能用。退出以后，还开着的旧窗口也不能再读写。登录过的人断网时照常工作。',
    links: [['原始改动', commit('b259f722427e7870da2226c0799bc7550641a311')]],
  },
  {
    id: 'drag-to-split',
    date: '2026-12-20',
    product: 'work',
    title: '把标签拖到边上，就能并排看',
    summary:
      '从顶部标签或左侧目录，把一份内容拖到正文的上、下、左、右，松手前先看到它要占的位置。拖到中间，就放进当前这一栏。按住 Option 拖，原来那份还留着。',
    links: [['原始改动', commit('dd37768422cf937e19479ba2367934b0c62f0104')]],
  },
  {
    id: 'layout-after-refresh',
    date: '2026-12-18',
    product: 'work',
    title: '刷新后，分屏和标签都在原位',
    summary:
      '把项目主页开在文档旁边，刷新后还能接着看原来的两栏。对话里的复制和更多操作也回到了各自的回复旁，长对话里更容易选对那一条。',
    links: [
      ['分屏的改动', commit('4ac44f8d6d2dd250a1af44a401ec061298462b5c')],
      ['对话的改动', commit('aaf9af1c9402e6b7174fe748b2c4ea75739db06d')],
    ],
  },
  {
    id: 'evaluation',
    date: '2026-12-18',
    product: 'work',
    title: '换了模型，让助理把题再做一遍',
    summary:
      '设置里多了「评测」。拿准备好的题让助理再做一轮，看它比上一版好了还是差了，判错的你可以改判。哪次回复没做好，在那句回复的「…」里就能存成一道自己的题。结果只存在这台电脑，做题时题目和材料会发给你选的模型。',
    links: [['原始改动', commit('518802be074ea4d3e736f46c4ec473bd9789bcc7')]],
  },
  {
    id: 'plugin-dev',
    date: '2026-12-16',
    product: 'cli',
    title: '试跑插件，核对页面和语言',
    summary:
      '运行 molis-work plugin dev，可以看到插件声明的页面和语言。先核对页面清单，再到工作台里看实际效果。',
    links: [['原始改动', commit('d879cf19614538e61c0a35f83563118785bcb8a1')]],
    guide: ['文档：在本机试跑', '/docs#cli-run'],
  },
  {
    id: 'sign-in-page',
    date: '2026-12-13',
    product: 'work',
    title: '登录页换成左右两栏，打开就能输入',
    summary:
      '登录原来是盖在页面上的小窗，几种登录方式挤在一起。现在表单直接放在右栏，其他登录方式排在下面。没登上时，填过的内容还在。登录成功后，左边的字标会接着变成开场页。',
    links: [['原始改动', commit('663ef771e138c24014dd7cb2cf543d5fbb1683f1')]],
  },
  {
    id: 'image-draft',
    date: '2026-12-13',
    product: 'work',
    title: '图片描述写到一半，刷新也不会丢',
    summary:
      '给另存的图片改描述时，切到别的图片或刷新页面，没保存的字都还在，存好以后才清掉。同一批还有两处：大表格、大演示文稿和长问卷，改哪里就只保存哪里；另存出来的资料附件，可以改名和归类。',
    links: [['原始改动', commit('da56bd82dec3953c0f3b7d42a451aa3c2933b2f6')]],
  },
  {
    id: 'plugin-translations',
    date: '2026-12-12',
    product: 'cli',
    title: '插件少翻一个词，打包前就会告诉你',
    summary:
      'plugin dev 和 plugin pack 会检查插件声明的每一种语言。缺词、漏译、参数名对不上，都会停下来，写明是哪个文件、怎么改。没人用到的词只作提醒，不拦你。',
    links: [['原始改动', commit('8e6e1709a877b88576713e2cc13b2584da2e2374')]],
    guide: ['文档：打包和安装', '/docs#cli-pack'],
  },
  {
    id: 'skills-from-folder',
    date: '2026-12-10',
    product: 'work',
    title: '从任意文件夹导入技能，只给这一次权限',
    summary:
      '在系统的文件夹选择器里选中技能目录，Molis Work 只为这次导入读它，五分钟后失效。装进来的就是预览时看到的那一份。另外，在 Goals 里记问题和风险时，可以搜出相关的对象直接引用，页面上显示它的名字。',
    links: [['原始改动', commit('f8a6b74e48fde687a4b5d2785f9cc31dd0d0adb2')]],
  },
  {
    id: 'undo-role-memory',
    date: '2026-12-05',
    product: 'work',
    title: '改完角色或记忆，后悔了能撤销',
    summary:
      '保存马上生效，不再攒一串版本号。下一个任务就用新的写法，正在做的任务不受影响。改错了，点「撤销」回到保存前。永久删除记忆不能撤销，所以会先让你确认一次。',
    links: [['原始改动', commit('decb32d4fc8366fafd41167cbc2aff396de55397')]],
  },
  {
    id: 'own-tools',
    date: '2026-12-04',
    product: 'work',
    title: '连接服务要用的命令行工具，改由你自己装',
    summary:
      'Molis Work 不再替你安装命令行工具和本机 MCP 程序。缺哪个，页面会给出官方安装说明，装好后回来点「装好了，再检查」。',
    links: [['原始改动', commit('ba25e4a472cf9a724b2cca7ced086780523031e6')]],
  },
  {
    id: 'whole-backup',
    date: '2026-12-02',
    product: 'cli',
    title: '一条命令备份整个工作台，不用先退出',
    summary:
      '运行 molis-work home snapshot，把工作台的数据整份复制到你指定的新文件夹。恢复用 home restore，要先退出应用，一切回到备份时的样子，换下来的内容留着由你自己清。密钥不在备份里，所以只能恢复到这台电脑原来的位置。',
    links: [['原始改动', commit('d72918e11758fc178027e6f29d8e4c2368bde472')]],
  },
  {
    id: 'plugin-uuid',
    date: '2026-12-02',
    product: 'cli',
    title: '插件改用 UUID 作身份，旧插件要跟着改',
    summary:
      '把 manifest.json 里的 plugin_id 换成 plugin_uuid，填一个固定的 UUID；界面文字还想用原来的前缀，就在 ui.locales 里写上 text_prefix。新建的插件已经带好这两项。',
    links: [['原始改动', commit('fb61b9d2daf73468275bbb533f346f71e366904e')]],
    guide: ['文档：核对插件身份', '/docs#cli-pack-install'],
  },
  {
    id: 'drop-agent-0.2.0',
    date: '2026-09-12',
    product: 'drop-agent',
    version: 'v0.2.0',
    title: '在同一扇窗里整理和预览文件',
    summary:
      '左边是材料、生成结果和剪贴板，右边显示选中的文件。指令栏一直留在下方，换一份材料就能接着处理。',
    links: [['去下载', release('v0.2.0')]],
  },
  {
    id: 'drop-agent-0.1.0',
    date: '2026-09-11',
    product: 'drop-agent',
    version: 'v0.1.0',
    title: '把零散材料放到菜单栏',
    summary:
      '将截图或 PDF 拖到菜单栏，在本机提取文字，再拖走生成的文件。所有处理都在副本上进行，原件留在原处。',
    links: [['这一版的发布页', release('v0.1.0')]],
  },
];
