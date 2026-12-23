// 三个产品共用的官网入口与使用条件。安装包始终由各产品的发布页提供。
import { DROPAGENT_RELEASE, DROPAGENT_REPO } from './community';

const work = 'https://github.com/molis-ai/molis-work';
const link = 'https://47.93.220.203';

type ProductGuide = {
  name: string;
  lead: string;
  primary: [string, string];
  secondary: [string, string];
  guide: string;
  more: [string, string];
  questions: [string, string][];
};

export const matrix = {
  // 核对 molis-work 的 apps/cli、tooling/plugin-cli 和 docs/platform/PLUGIN-DEVELOPMENT.md。
  cli: {
    name: 'Molis Work CLI',
    lead: '在终端里做一个插件，装进自己的工作台。',
    primary: [
      '插件开发手册',
      `${work}/blob/main/docs/platform/PLUGIN-DEVELOPMENT.md`,
    ],
    secondary: ['查看源码', `${work}/tree/main/apps/cli`],
    guide: '在本机开始',
    more: ['命令行文档', `${work}/blob/main/docs/cli-and-development.md`],
    questions: [
      [
        '在哪里找到命令？',
        '安装 Molis Work 的本地运行环境后，命令位于 ~/.molis-work/bin/molis-work。将所在目录加入 PATH，就可以直接使用 molis-work。',
      ],
      [
        '怎样试跑自己的插件？',
        '先在新目录中创建插件，再按开发手册装好配套的 SDK 和接口包。dev 默认使用临时目录，按插件声明授予权限。它会检查运行状态，页面效果需要装进工作台查看。',
      ],
      [
        '还可以做什么？',
        '用 molis-work service status 查看本机服务状态。要给工作台留一份备份，可以用 molis-work home snapshot --to 指定一个全新的目录。',
      ],
    ],
  },
  // Molis Link 官方页面及其下载区。使用稳定的页面锚点，避免版本变化后链接失效。
  link: {
    name: 'Molis Link',
    lead: 'Mac 留在桌上。用手机、iPad 或另一台电脑，打开浏览器接着用。',
    primary: ['下载 Mac 客户端', `${link}/molis-link#download`],
    secondary: ['连接 Mac', `${link}/app`],
    guide: '第一次连接',
    more: ['使用指南', `${link}/guide`],
    questions: [
      [
        '哪台设备需要安装？',
        '在被控 Mac 上安装客户端，允许屏幕录制和辅助功能访问。它支持 macOS 14 及以上的 Apple 芯片和 Intel Mac，当前安装包使用开发签名，尚未通过 Apple 公证。控制端只需浏览器。',
      ],
      [
        '需要注册账号吗？',
        '不用。用手机扫描 Mac 上的配对码，或在浏览器输入设备号和访问密码。只在自己的设备上选「记住这台 Mac」。下次从设备列表直接连接。',
      ],
      [
        '换到手机流量，还能接着用吗？',
        '可以尝试跨网远控。切回浏览器会先检查原连接，重连时上一帧画面会标明「恢复中」。服务器协助建立连接，画面、操作和文件在设备间加密直传。网络不支持直连时会提示失败，不走服务器中转。',
      ],
      [
        '能用多清晰的画面？',
        '540p 到 4K 共六档，近控和远控分别记住设置。网络吃紧时先调码率和帧率，是否调低分辨率由你决定。还可以开启 Mac 系统声音，截取画面加标注，或录一段短视频。',
      ],
      [
        '扫描的原图会存在哪里？',
        '原图会留在被控 Mac 的接收文件夹。一次最多处理 20 页，支持调序、旋转和黑白模式。识别在这台 Mac 上完成，遇到重要数字和人名，记得对照原件核实。',
      ],
    ],
  },
  // 能力与系统要求以 DropAgent 发布版 v0.2.0 为准。
  drop: {
    name: 'Drop Agent',
    lead: 'Mac 菜单栏里的 Agent 置物架。拖进 PDF，拖走译稿，原件不动。',
    primary: ['获取 Mac 版', DROPAGENT_RELEASE],
    secondary: ['查看源码', DROPAGENT_REPO],
    guide: '安装与使用',
    more: ['使用说明', `${DROPAGENT_REPO}#readme`],
    questions: [
      [
        '可以在我的 Mac 上用吗？',
        'v0.2.0 安装包适用于 macOS 14 及以上的 Apple 芯片 Mac。安装包使用临时签名，尚未通过 Apple 公证。',
      ],
      [
        '没有装 Agent 怎么办？',
        '文件暂存、预览、拖出都能用。图片文字识别和 PDF 文字提取都在本机完成。PDF 需要有可选中的文字，扫描件可以先截成图片再识别。',
      ],
      [
        '能用我已经装好的 Agent 吗？',
        '可以选择本机的 Codex、Claude、Gemini 等终端 Agent。总结、翻译、脱敏、整合等快捷动作需要能在后台执行命令的 Agent，可能使用你配置的云服务并产生费用。',
      ],
      [
        '副本和沙箱有什么区别？',
        '快捷动作在独立的任务目录里处理副本。对有校验记录的本地文件，完成后还会核对原件。能否限制 Agent 访问其他目录，取决于它支持的沙箱能力。确认页会显示实际的隔离方式。「发给终端」沿用终端会话的权限。',
      ],
    ],
  },
} satisfies Record<string, ProductGuide>;
