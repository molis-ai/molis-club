# 产品手册与截图

每本手册的第一章用产品 ID 作地址，例如 `/docs#cli`。后续章节用稳定的英文短名，步骤链接由章节 ID、连字符和步骤 key 组成。改标题时保留这些地址，更新日志和产品页也在用它们。顶栏另用 `#link`、`#drop` 两个短地址，分别落在 Molis Link 和 Drop Agent 的第一章。

正文、导语和图注里的命令名、文件名用反引号标出，页面上显示成等宽小底。读屏、搜索和图片替代文字会去掉反引号。终端截图用 `terminal()`，紧跟在 `commands()` 后面时与命令合成一块；其余截图用 `shot()`。

## 图上的橙框

`at([左, 上, 宽, 高])` 标出图注说的位置，四个数都是占整张图的百分比。橙框由网页叠加，不改截图。写法：

- 对着图注逐张标，图注说哪里就框哪里。标不准就不写，这张图仍可打开大图。
- 挨得近的几处写在同一个 `at()` 里，放大时一起看清。相隔远的分成几个 `at()`，读者用「看另一处」切换。
- 标记太宽、手机上放大后装不下时先露出左端。重点在右端的写 `{ boxes, end: true }`。

目录里的小截图是 `app/(site)/docs/thumbs.webp`，由截图和标定生成。换图或改标定后运行 `node content/site/handbooks/thumbs.mjs`，测试会检查它有没有过期。

## 这批截图的来源

- **Molis Work Desktop** 取自 [b24a1bb 的工作台](https://github.com/molis-ai/molis-work/tree/b24a1bb3b62dceb66c21f0981e18039b7238a592)。用产品仓库的 `createSingleHomeTestWebServer` 启动隔离的工作台，截图范围是工作台内容，不含 macOS 窗框。导入的是本站的 `venues.txt`，文件名为「场地回访.txt」。建项目后在 Pages 核对源文件，添加 Goals、保存随手备注，再从项目选择器回到该目标。模型部分只拍到发送前，外部工具部分只到配置预览。没有提交密钥或把材料发给外部服务。
- **Molis Work CLI** 与工作台使用同一版本。终端图来自本机 zsh 的实际输出，使用 node-pty 和 xterm.js 截取。依次构建两个本地包、创建 tide、安装依赖、试跑、打包。在产品自带的 `installedAccountAuth` 本地测试环境里启动桌面 Host，通过 CLI 安装到测试账号的个人空间，用同一账号打开「潮汐笔记」。终端回执和 `tide/manifest.json` 中的 UUID 应一致。测试账号隔离了远程身份服务，不代表正式账号登录验收。
- **Molis Link** 取自 [官方指南](https://47.93.220.203/guide) 随附的界面图。已核对 Mac 端 0.5.7 内置资源与线上文件逐份相同。站内 `link-名称.webp` 对应官网 `/assets/guide-名称.png`。图中设备号是官方示例。没有建立真实设备间的连接。
- **Drop Agent** 取自 [v0.2.0](https://github.com/molis-ai/DropAgent/tree/v0.2.0) 编译的原生工作台。在独立目录用仓库的 PanelPreview 离屏采集，依次使用内置 PDF、提取、用作材料、图片提取和对照原文。PDF 与任务副本的 SHA-256 一致，输出为 `pdf.md`。图片练习用的 `work-venues.png` 是 Work 中打开同一份回访记录时截取的正文。核对了实际输出 `ocr.md`，识别差异只描述这次运行的结果。

## 换图时

用隔离账号和无隐私的练习材料重走对应步骤。保留可核对的按钮、状态与文件名，必要时裁到操作区。不要把密钥、可用的二维码或个人路径放进截图。

这些界面图单独以无损 WebP 保存到 `public/site/handbooks/`，原始宽高写入 `screens.json`。练习文件用原始格式，方便读者下载复现。正文和图注在同目录的产品文件中维护。更换截图时同步核对步骤、版本、橙框与链接，重新生成目录小图，再运行 `node --test tests/handbooks.test.mjs`。
