# molis-club 项目事实

- 单一 React / Vinext 应用，源码位于仓库根目录。
- 网页品牌始终为 Molis AI；仅 npm 包、GitHub 仓库和本地目录为 molis-club，仓库更名不授权修改对外品牌。
- 改页面前，先读 [PRODUCT.md](PRODUCT.md) 和 [DESIGN.md 的常驻约束](DESIGN.md#常驻约束)。[整站重构规格](specs/site-rebuild/spec.md)记录当时的设计方案。文案和产品阶段以[工作室底稿](docs/studio-intro.md)为准，保留原句，内部编辑备注仅供团队使用。目录更名历史见[更名规格](specs/molis-club/spec.md)。
- 正式页面在 `app/(site)/`，公共模块在 `app/_site/`，官网文案在 `content/site/`。首页介绍五件产品，Work、Tool 开放独立详情。Life、Story、World 的详情源码仍在，访问其地址会回到 `/#products`。团队入口是 `/about#people`。改入口时一起核对[站内链接](app/_site/routes.ts)和[旧地址重定向](next.config.ts)。
- 开发正式页面时复用 `app/_site/`，勿改动或引用 `/demos/**` 的评审页代码。根布局和 `app/globals.css` 同时服务两者。退役方案通过 Git 历史回看，工作树里不另存 archive 副本。
- 产品界面演示一律标「示意」。注册与登录走中央 Auth v1，邮件、短信及第三方登录按当前环境返回的能力展示。改页面时保留认证、联系表单（`/api/join`）和留言接口的后端行为。

## 开发与检查

- `main` 是唯一主线。先更新 `origin/main`，再从该提交建短分支，在 `.claude/worktrees/` 下的独立副本开发。主目录用于查看主线、合并和推送。验收后合回 `main`，推送、删除分支或副本、关闭 PR 前先问负责人。`.claude/launch.json` 是各自的本机预览配置。[工作树命令](README.md#开发流程)
- 在仓库根目录运行 `npm ci` 安装依赖。按[登录与环境配置](docs/AUTH-SETUP.md)准备本地 D1、启动中央 Auth，再运行 `npm start -- --env dev`。官网位于 `http://127.0.0.1:3000`。需要联调远程测试 D1 和测试 Auth 时使用 `npm start -- --env test`，浏览器仍访问同一本机地址。
- 环境配置来自 `config/<env>.properties`，真实密钥填写到忽略的 `secrets/<env>.properties`。启动器按需生成临时 `.dev.vars`。密钥不得提交或输出。保留 `.wrangler/state` 中的本地开发数据。
- 常规检查为 `npm run check`、`npm run lint`、`npm test` 和 `npm run build`。隔离的本地服务启动后，用同一地址设置 `TEST_ORIGIN` 和 `MOLIS_CLUB_TEST_ORIGIN`，再运行 `npm run test:http`。[完整命令](README.md#检查)
- 改了页面后运行 `npm run dates` 更新页尾日期。换配图后运行 `npm run media`，从原图生成 `public/site/` 下的 WebP 和 `app/_site/media.json`。视频使用 `scripts/encode-video.swift`。页面用声明尺寸的原生 `img` 并按需懒加载，保留现有 `nextjs/no-img-element` 规则例外。

## 部署与数据

- 测试和生产 Worker 使用 `config/platform-targets.json` 登记的目标。预检测试构建用 `npm run deploy -- --env test --dry-run`。静态预览单独导出，私有 Sites 继续使用 `.openai/hosting.json` 的既有绑定。部署沿用既有项目、数据库和访问范围。[部署入口](docs/DEPLOYMENT.md)
- 数据结构和迁移以 `db/schema.ts` 和 `drizzle/` 为准。品牌更名不改变数据库标识。

- Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining
