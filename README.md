# molis-club

Molis AI 官网的 React / Vinext 应用。页面、接口和构建脚本都在仓库根目录。完整站点运行在 Cloudflare Workers 上，使用 D1 和中央 Auth v1。

[协作约定](AGENTS.md) · [文档与方案索引](docs/README.md) · [登录配置](docs/AUTH-SETUP.md) · [部署与预览](docs/DEPLOYMENT.md)

## 先在本机看页面

在独立工作树里使用 Node.js 22.13 及以上版本，建议与 [CI](.github/workflows/development-checks.yml) 一样使用 Node.js 24。以下命令不需要配置账号或数据库。

```sh
npm ci
npm run build
./node_modules/.bin/vinext start -H 127.0.0.1 -p 3600
```

打开 [本机预览](http://127.0.0.1:3600/)。并排评审时，每个版本使用独立工作树和空闲端口。这个方式适合看页面和交互，登录、表单写入需要完整环境。

## 选对环境

| 要做的事 | 运行方式 | 数据与边界 |
| --- | --- | --- |
| 导出静态包 | `npm run build:site-preview` | 写入 `outputs/site-preview/`。只读评审，账号入口指向登录提示，表单不提交 |
| 本机联调 | `npm start -- --env dev` | 本机 3000 端口，本地 D1 和本机 8787 端口的中央 Auth |
| 本机连接测试环境 | `npm start -- --env test` | 地址仍在本机 3000 端口，连接测试 Auth，写入远程测试 D1 |
| 验收测试站 | [test.molis.ai](https://test.molis.ai) | 已部署的测试 Worker 和测试数据 |
| 查看生产站 | [molis.ai](https://molis.ai) | 真实账号和业务数据，不用来跑写入测试 |

完整环境需要先按[登录配置](docs/AUTH-SETUP.md)准备对应的密钥、数据库和已登记的 Auth 客户端。`config/<env>.properties` 保存配置，`secrets/<env>.properties` 只留本机。保留 `.wrangler/state`。

[公开静态预览](https://molis-ai-preview.molis-club.workers.dev) 展示上一次上传的包。导出、启动本地服务和 CI 检查都不会更新这个地址。私有 Sites 沿用[既有绑定](.openai/hosting.json)。各环境的目标见[部署登记](config/platform-targets.json)。

## 代码从哪里看

这里记录改版分支现有实现。评审中的首页、产品排序、文案和视觉方案仍可调整。

| 要查的内容 | 入口 |
| --- | --- |
| 页面与公共组件 | [app/(site)/](app/%28site%29/)、[app/_site/](app/_site/)。顶层布局与全局样式也会影响 [评审页](app/demos/) |
| 导航、正文与手册 | [产品目录](content/site/catalog.ts)、[菜单](content/site/nav.ts)、[官网文案](content/site/)、[手册维护](content/site/handbooks/README.md) |
| 站内链接与兼容地址 | [routes.ts](app/_site/routes.ts)、[next.config.ts](next.config.ts)、[旧地址与共用代码](docs/legacy-routes.md) |
| 登录、联系与留言 | [app/api/](app/api/)、[lib/](lib/)。登录能力由中央 Auth 返回，联系表单走 `/api/join`，留言走 `/api/notes` |
| 数据结构与迁移 | [db/schema.ts](db/schema.ts)、[drizzle/](drizzle/) |
| 官网素材与下载 | [public/site/](public/site/)、[字体](public/fonts/)、[下载文件](public/downloads/)、[图片清单](app/_site/media.json) |
| 工具和验证 | [scripts/](scripts/)、[tests/](tests/)、[npm 命令](package.json)、[开发检查](.github/workflows/development-checks.yml) |

当前菜单有五个产品入口。Work Desktop 在 `/work`，Work CLI 在 `/cli`，Molis Link 在 `/molis-link`，Drop Agent 在 `/drop-agent`，Molis Tool 在 `/tool`。前四个已有[手册](content/site/handbooks/)。产品介绍原句查[工作室底稿](docs/studio-intro.md)，底稿和菜单的覆盖范围有差异，不能按菜单推断产品发布状态。

企业与定价在 `/enterprise`、`/pricing`。其他入口包括 `/docs`、`/changelog`、`/work-harness`、`/about`、`/contact`、`/login`、`/account`、`/privacy`。文章列表和沿途在 `/about#essays`、`/about#along`，正文保留 `/essays/<slug>`。旧地址以重定向配置为准，例如 `/team` 到 `/about`，`/life`、`/story`、`/world` 到 `/#products`。

## 开发流程

`main` 保存已合入的版本。开始前先查看当前分支、未提交改动和已有工作树。常规开发从更新后的 `origin/main` 建短分支，下面以 `site/home-copy` 为例。

```sh
git status --short --branch
git worktree list
git fetch origin main
git worktree add --no-track -b site/home-copy .claude/worktrees/home-copy origin/main
cd .claude/worktrees/home-copy
```

明确参与改版时，从指定的集成分支开独立副本，PR 也指向该分支。当前改版集成在 `site/redesign-2026-12`，与 `main` 分开。主目录留给主线，个人端口配置放在忽略的 `.claude/launch.json`。不要把其他工作树的 `.vinext/` 复制过来，字体缓存含绝对路径。

### 回收旧工作树前

1. 用 `git worktree list --porcelain` 核对实际路径、分支和提交。到目标副本运行 `git status --short -uall` 和 `git ls-files --others --ignored --exclude-standard --directory`。另查本地 D1、配置、预览服务、嵌套工作树和依赖软链接。工作树干净也可能保存着本机数据。
2. 在该副本运行 `git branch -a --contains HEAD`。分离 HEAD 没有其他引用时，先保留原副本和完整提交号。未提交的改动需要单独保存，提交号无法恢复它们。
3. 用 `git branch -a --merged origin/main` 找已进入主线的分支。集成分支单独核对。压缩合并需要对照 PR 的最终提交、合并结果和实际文件差异。只在历史里看到同名 PR 不足以证明工作已合入。
4. 把本地分支、远端分支、工作树、构建产物分开列出。说明恢复方法，获准后重新确认状态。共享依赖和本地数据不随构建缓存一起清理。

## 检查

```sh
npm run check
npm run lint
npm test
npm run build
```

如果需要导出预览，将最后的构建换成下面两条。导出会检查静态页面链接、POST 表单和资源。第二条用本地静态 Worker 实际读取预览页面、字体、动态图片与示例下载。

```sh
npm run build:site-preview
node scripts/test-site-preview.mjs
```

完整站点的 HTTP 检查需要独立启动的本地服务。把两套检查指向同一个地址。

```sh
TEST_ORIGIN=http://127.0.0.1:3000 MOLIS_CLUB_TEST_ORIGIN=http://127.0.0.1:3000 npm run test:http
```

需要按 CI 检查测试 Worker 时，先配置测试密钥。下列命令只做构建预演和本地验证。账号联合检查另需[锁定版本的 Auth 测试环境](docs/ACCOUNT-CUTOVER.md)。

```sh
node --test scripts/environment-properties.test.mjs
npm run deploy -- --env test --dry-run
node scripts/test-built-site-http.mjs
```

## 页面维护

- 改了页面后用 `npm run dates` 更新页尾日期，核对差异只涉及本次修改的页面。
- 换图时在 [site-media.mjs](scripts/site-media.mjs) 登记原图和来源，运行 `npm run media`。`public/images/` 与 `public/r8-*/` 中有生成脚本的输入。视频工具见 [encode-video.swift](scripts/encode-video.swift)。
- 改动在浏览器里按需拼接的资源路径时，一起核对[导出规则](scripts/site-preview.mjs)和[静态包检查](scripts/test-site-preview.mjs)。
- 静态包与完整 Worker 的部署入口分开。按[部署说明](docs/DEPLOYMENT.md)核对目标和权限，静态预演在 `deploy/site-preview/` 中显式指定配置。不要在仓库根目录直接运行 `wrangler deploy` 或 `wrangler pages`。
