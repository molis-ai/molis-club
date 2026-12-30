import type { CatalogId } from './catalog';
import { DROPAGENT_REPO, WORK_GITHUB } from './products';

// 日期采用 GitHub 的 UTC 记录：能下载的版本按发布时间，开发中的条目按改动进入主干的时间。
// 每条正文都对着真实改动写：公开仓（molis-work、molis-drop）附原始提交链接；私有仓（molis-read、molis-link）不挂对外 404 链接。
type Entry = {
  /** 页面锚点，已经分享出去的地址靠它，定了不改 */
  id: string;
  date: string;
  product: CatalogId;
  title: string;
  summary: string;
  /** 改动要点（可选，用于没有手工定制示意图的日常更新摘要卡，建议 2–3 条） */
  highlights?: string[];
  /** 可核对的出处：公开仓为发布页或原始改动；私有仓留空或省略 */
  links?: [string, string][];
};
/** 可以下载的版本 */
export type Release = Entry & {
  version: string;
  links: [string, string][];
  guide?: never;
};
/** 开发中的进展：还没有安装包，正文不许诺「已经能下载」 */
export type Progress = Entry & {
  version?: never;
  /** 文档里对应的一节 */
  guide?: [string, string];
};
export type Change = Release | Progress;

const DROP_GITHUB = 'https://github.com/molis-ai/molis-drop';
const commit = (hash: string) => WORK_GITHUB + '/commit/' + hash;
const dropCommit = (hash: string) => DROP_GITHUB + '/commit/' + hash;
const release = (version: string) =>
  DROPAGENT_REPO + '/releases/tag/' + version;

export const changes: Change[] = [
  {
    id: 'read-card-assistant',
    date: '2026-12-30',
    product: 'molis-read',
    title: '每一章、每一条笔记都是独立卡片，划词发问就在句旁作答',
    summary:
      '章节、文章、回答、笔记和练习都有固定地址与独立卡片，不设路径和目标也能顺着读下去。选中句子发问，解释就展在句旁或段下，不挤动正文；底部助理在切章、划词和滚动时保持打开，按 Esc 或 ⌘J 收起。助理只参考你已经读过的段落，记住的阅读习惯也可以随时回看。',
    highlights: [
      '选中文字发问就在句旁或段下展开，每句话留着各自的追问线索',
      '底部助理能查找、按明确要求动手或给选项等待确认，每次改动可预览、可撤销',
      '只在本机授权目录内只读搜索，阅读上下文限定在已读段落',
    ],
  },
  {
    id: 'scheduled-briefing',
    date: '2026-12-30',
    product: 'work',
    title: '定时简报到点自己写，打开就能读',
    summary:
      '简报页打开直接看最新一期，生成节奏在顶部一行就地调整。新的一期在后台写好后，等你点「现在看」才换掉眼前正在读的内容，同一天再写也不会覆盖早上那一期。同期新增「个人事务与每日简报」场景包，一次打开待办、日历、简报、自动与订阅。',
    highlights: [
      '最新一期直接呈现为正文，生成节奏与频率在顶部一行就能修改',
      '新期写好不打断当前阅读，由你点「现在看」切换，同日重跑不覆盖旧期',
      '配套「个人事务与每日简报」场景包，开箱配齐待办、简报、自动与订阅',
    ],
    links: [
      ['定时简报', commit('25c8e2863572a200ed46d024dce67a3e1927bef8')],
      ['场景包', commit('72c9459ba58d8b057ff6ac1bf4c53124d5067c45')],
    ],
  },
  {
    id: 'plugin-studio-flow',
    date: '2026-12-30',
    product: 'work',
    title: '新创作台：从一句想法看着插件长出来并装上',
    summary:
      '重做了插件创作台的整体界面与编写流程：从手头重复的活说起，可以一路看着新插件或小型多页应用生成、预览并装进工作台。同时支持中、英、日三种界面语言。',
    highlights: [
      '串联从描述想法、实时预览到安装进工作台的完整创作流程',
      '除单一小工具外，也支持搭建多页面联动的小型应用',
      '界面与引导文案同步支持中、英、日三语',
    ],
    links: [['原始改动', commit('f1f2b2b1d30b1668b53fcf1d8cff5f401b08c95a')]],
  },
  {
    id: 'auto-dispatch-plugins',
    date: '2026-12-30',
    product: 'work',
    title: '「自动」任务到点派给选好的插件，结果页随运行更新',
    summary:
      '定时触发的自动任务可以把活交给本人选好的插件去办。任务板会标明排队中的事项在等哪一件；外派出去的步骤必须由助理核对或由你亲手确认，才会记作「已办到」。任务列表与详情页也合成了一处，支持查看完整结果和切换历史运行记录。',
    highlights: [
      '到点可将任务派给指定插件，并在任务板写明排队等待的具体事项',
      '外派步骤须经核对或本人确认才标记完成，避免误判结束',
      '统一任务列表与详情视图，可阅读完整输出并翻看历次运行记录',
    ],
    links: [
      ['派活与核对', commit('818402802245341401efda0464ceffd2fdc30bd9')],
      ['列表与详情', commit('c2b8e81cc0f76fa8ebe55bb023269eb325189841')],
    ],
  },
  {
    id: 'home-drag-and-skills',
    date: '2026-12-29',
    product: 'work',
    title: '工作台首页可拖移调宽，技能改用卡墙并支持 @ 多项引用',
    summary:
      '重做了工作台首页版面，拖动卡片时相邻项当场让位，松手滑入并排补齐，边线可直接拉宽。全局设置改为目录直达，技能改用卡墙浏览、点开收进左侧目录；角色和场景可以各自装配常用技能，跟助理对话时也能一次 @ 多个技能。',
    highlights: [
      '首页卡片拖动时实时让位、松手自然落位，拖拽边缘可调整列宽',
      '技能支持卡墙浏览、Markdown 阅读与原文编辑，角色与场景各自管理常用项',
      '设置目录直达各模块，和助理对话时可同时 @ 多个技能',
    ],
    links: [
      ['首页版面', commit('438745d6c36b672b14f5a727eebbadc9db3accb2')],
      ['技能与设置', commit('980f15eb26393aa09d83ce51312149e342ca39f4')],
    ],
  },
  {
    id: 'cross-project-relations',
    date: '2026-12-29',
    product: 'work',
    title: '跨项目的两件事有关联，助理会在手边提醒',
    summary:
      '在个人空间里，助理读完材料后会找出不同项目之间互相影响的事项，并在助理回复下方与事项页里一并列出。如果另一段对话正在修改同一份内容，助理在动手前会先停下来问你，避免互相覆盖。',
    highlights: [
      '识别跨项目事项之间的关联，在回复下方和事项页同步展示',
      '检测到其他会话正在改动同一内容时，修改前先停下询问',
      '两处入口状态一致，在任意一处确认都会同步落定',
    ],
    links: [['原始改动', commit('2207e248be63d844e94a9d7dbf67f0f2ae7af801')]],
  },
  {
    id: 'link-kit-whiteboard',
    date: '2026-12-29',
    product: 'molis-link',
    title: '统一远控、传文件、多人会议与局域网协作白板',
    summary:
      '把远程控制、文件投送、多人会议和独立白板收拢到同一套 Link Kit 底座，按宿主隔离设备身份与运行状态。新增可随时撤销的实时上下文授权、成果交接、局域网白板协作与版本恢复，并整合了会议 AI 图记。',
    highlights: [
      '远控工作台、轻量文件连接、多人会议与协作白板共用同一套连接流程',
      '新增可撤销的实时上下文授权与局域网白板版本恢复',
      '整合会议 AI 图记，补齐访客默认权限与退会状态处理',
    ],
  },
  {
    id: 'drop-prologue-models',
    date: '2026-12-26',
    product: 'drop-agent',
    title: '支持自配模型接入，并完善文件与任务恢复',
    summary:
      '在保留现有三家命令行代理的同时，接入 Prologue 自配模型，你可以直接用自己的模型服务处理拖入的文件。同时补齐了中断后的任务恢复与副本交付流程，原件仍然留在原处不动。',
    highlights: [
      '接入自配模型能力，与三家命令行代理并存可选',
      '完善异常中断后的任务恢复与副本交付校验',
      '所有处理继续在副本上进行，不改动原始文件',
    ],
    links: [['原始改动', dropCommit('d6e518420e9da8c993d20888af11af4398d937d3')]],
  },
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
    product: 'work',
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
    product: 'work',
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
    product: 'work',
    title: '一条命令备份整个工作台，不用先退出',
    summary:
      '运行 molis-work home snapshot，把工作台的数据整份复制到你指定的新文件夹。恢复用 home restore，要先退出应用，一切回到备份时的样子，换下来的内容留着由你自己清。密钥不在备份里，所以只能恢复到这台电脑原来的位置。',
    links: [['原始改动', commit('d72918e11758fc178027e6f29d8e4c2368bde472')]],
  },
  {
    id: 'plugin-uuid',
    date: '2026-12-02',
    product: 'work',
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
