# molis-club

Molis AI 官网的代码仓库。Molis AI 是一间围绕工作、生活与体验研发 AI 产品的工作室。官网以 Molis Work 为主，提供四个产品入口、企业合作、定价示意、资源与 Work Harness 评测。

单一 React + Vinext 应用，源码在仓库根目录。页面与接口跑在 Cloudflare Workers 上，数据在 D1，账号通过 Club BFF 接入中央 Auth。

## 网站有什么

| 页面 | 入口 |
| --- | --- |
| 首页与可交互的工作台 | `/`、`/#products` |
| Molis Work Desktop、Molis Work CLI | `/work`、`/cli` |
| Molis Link、Drop Agent | `/molis-link`、`/drop-agent` |
| 企业、定价 | `/enterprise`、`/pricing` |
| 更新日志、产品文档 | `/changelog`、`/docs` |
| Work Harness 评测 | `/work-harness` |
| 社区与方法目录 | `/community`、`/community/methods` |
| 艺术家 Skill | 列表 `/community/methods?type=artists`，详情如 `/community/methods/artists/monet-impressionism` |
| 关于（含文章、沿途） | `/about`，文章在 `/about#essays`，沿途在 `/about#along`；文章正文如 `/essays/hidden-work` |
| 联系、登录、账号、隐私说明 | `/contact`、`/login`、`/account`、`/privacy` |

产品次序取自 `content/site/catalog.ts`，站内地址集中在 `app/_site/routes.ts`。旧版 `/tool` 仍可访问，`/life`、`/story`、`/world` 都回到首页工作台 `/#products`。旧团队地址 `/team` 跳到 `/about`，`/essays`、`/along-the-way` 跳到「关于」里对应的一屏。访问 `/community/methods/artists` 会打开按艺术家 Skill 筛选的方法目录。

- 本站通过中央 Auth v1 注册和登录。登录后的 `/account` 可管理个人资料、登录方式和租户成员，有相应权限的用户可进入平台管理。管理订阅和席位时，从账号页进入中央账号中心。
- 邮件、短信、Google 和 GitHub 的可用方式取决于该环境的 Auth 配置。登录页读取 Auth 返回的可用方式，隔离测试使用模拟服务。旧 Better Auth 登录入口已关闭，旧账号与业务数据的处理见[切换记录](docs/ACCOUNT-CUTOVER.md)。
- 联系表单通过 `/api/join` 写入团队私密收件箱。仓库也保留了留言接口 `/api/notes`。
- `/demos/**` 保留历轮比稿的评审页。正式官网使用自己的页面和组件。

## 在哪里能看到

- 看页面外观可打开[公开静态预览](https://molis-ai-preview.molis-club.workers.dev)。静态快照只展示页面，登录、注册与联系表单的请求由预览脚本拦截。页面指示搜索引擎跳过收录。
- 完整站点的 Cloudflare 测试、生产目标分别配置为 `https://test.molis.ai` 和 `https://molis.ai`。域名、Auth 与 D1 的对应关系见[登录与环境配置](docs/AUTH-SETUP.md)。
- 私有 Sites 项目沿用 `.openai/hosting.json` 的项目和数据库绑定，访问受权限保护。

## 本地运行

项目声明 Node.js 22.13+，CI 使用 24.22.1。在仓库根目录安装依赖。

```sh
npm ci
```

按[登录与环境配置](docs/AUTH-SETUP.md)准备 `secrets/dev.properties` 和本地 D1，启动本机中央 Auth（`http://127.0.0.1:8787`），确认已登记 Club 开发客户端，再启动官网。

```sh
npm start -- --env dev
```

打开 `http://127.0.0.1:3000`。联调测试环境时，准备 `secrets/test.properties` 并运行 `npm start -- --env test`。网站使用同一本机端口，连接测试 Auth 和远程测试 D1。两种模式启动时都会检查数据库和 Auth 客户端登记。

## 检查

```bash
npm run check   # 类型检查
npm run lint
npm test
npm run build
node scripts/test-account-routes.mjs # 临时 Worker/D1，验证构建产物旧入口关闭
```

在隔离的本地服务启动后，可另开终端运行 HTTP 检查。三个脚本用 GET 读取页面、下载文件、重定向和旧账号入口的响应。将站点检查和账号检查都指向同一台本地服务。

```sh
TEST_ORIGIN=http://127.0.0.1:3000 MOLIS_CLUB_TEST_ORIGIN=http://127.0.0.1:3000 npm run test:http
```

GitHub Actions 会在运行器上启动构建好的测试版 Worker，运行同一套 HTTP 检查。中央账号的跨仓联调步骤见[切换与联合验收](docs/ACCOUNT-CUTOVER.md)和[开发检查工作流](.github/workflows/development-checks.yml)。

## 日常维护

- 改了页面后运行 `npm run dates`，更新页尾的「本页最近修改」。
- 换配图时，把原图放进对应图库，在 `scripts/site-media.mjs` 里登记来源和选图人。运行 `npm run media` 生成 `public/site/` 的 WebP 和 `app/_site/media.json`。
- 分享静态预览时，运行 `npm run build:site-preview` 导出到 `outputs/site-preview/`。按[静态预览配置](deploy/site-preview/wrangler.jsonc)在 `deploy/site-preview/` 中执行上传命令，显式传入 `--config wrangler.jsonc` 并先做 `--dry-run`。不要在仓库根目录直接运行 `wrangler deploy` 或任何 `wrangler pages` 命令。
- 预检带账号和数据库的测试 Worker 时，按[环境配置](docs/AUTH-SETUP.md)准备测试密钥，在仓库根目录运行 `npm run deploy -- --env test --dry-run`。该命令构建并核对测试目标，不发布。

## 开发流程

GitHub 上的 `main` 保存已合入的官网版本。每项工作使用一个短分支。例如，修改首页文案时，在仓库根目录更新远端引用，再从 `origin/main` 创建独立工作树。

```sh
git fetch origin main
git worktree add --no-track -b site/home-copy .claude/worktrees/home-copy origin/main
```

- `main` 所在的目录用于查看主线、合并和推送。功能开发在独立工作树进行，验收后合回 `main`。
- 推送、删除分支或副本、关闭 PR 前先与负责人确认。
- 本机预览端口配置 `.claude/launch.json` 不进 Git。

## 代码结构

| 目录                            | 放什么                                                      |
| ------------------------------- | ----------------------------------------------------------- |
| `app/(site)/`                   | 正式官网的各页                                              |
| `app/_site/`                    | 官网公共模块：顶栏页尾、动效、展厅部件、联系表单、图片清单  |
| `app/api/`                      | 账号、联系表单、留言等接口                                  |
| `app/demos/`                    | 历轮比稿的评审页（不改）                                    |
| `content/site/`                 | 官网文案；产品事实以 `docs/studio-intro.md` 为准            |
| `content/`                      | 方法目录、艺术家 Skill、文章正文，以及官网和评审页共用的产品数据 |
| `lib/`、`db/`、`drizzle/`       | 认证与写入规则、数据结构与迁移                              |
| `public/site/`                  | 官网展示用的多尺寸图片、视频、封面和品牌标志 |
| `public/images/`、`public/r8-*` | 摄影、插画、品牌原图与调色候选。部分文件是 `npm run media` 的输入 |
| `public/downloads/artists/`     | 艺术家 Skill 分发包                                         |
| `config/`、`secrets.example/`   | 环境与部署目标配置、各环境的密钥模板 |
| `scripts/`                      | 启动与部署、账号联调、配图压缩、页面日期和预览导出 |
| `deploy/site-preview/`          | 公开预览的上传配置                                          |
| `tests/`                        | 单元测试与本地 HTTP 检查                                    |

## 文档

- [项目事实与约定](AGENTS.md) · [产品范围](PRODUCT.md) · [视觉系统](DESIGN.md)
- [新站规格](specs/site-rebuild/spec.md) · [Work 产品页规格](specs/work-product-page/spec.md) · [官网优化清单](docs/site-optimization-2026-10-16.md)
- [官网优化接手 prompt](docs/site-optimization-handoff-prompt-2026-10-18.md) · [样张与验收记录](docs/site-style-studies-2026-10-16.md)（仓库交付与仅本地样张范围见主清单）
- [工作室介绍（文案事实来源）](docs/studio-intro.md) · [官网媒体清单](app/_site/media.json) · [图库主题与生成简报（2026-10-16）](docs/IMAGE-LIBRARY-BRIEF.md) · [图库原图与雾感版](docs/r8-materials-assets.md)
- [当前登录与部署配置](docs/AUTH-SETUP.md) · [艺术家 Skill 来源](docs/ARTIST-SKILL-SOURCES.md)
- [官网部署与静态预览](docs/DEPLOYMENT.md) · [Cloudflare 测试与生产发布](docs/CLOUDFLARE-DEPLOYMENT.md) · [2026 年 11 月隔离模拟预览记录](docs/MOCK-PREVIEW.md)。当前可执行命令见 [package.json](package.json)。

历轮比稿可在 `app/demos/` 回看，Work 的部分设计样张保存在 `specs/work-scenarios/`。已移出工作区的旧版可从 Git 历史查找。
