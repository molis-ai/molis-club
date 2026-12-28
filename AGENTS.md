# molis-club 工程协作

本仓库服务 Molis AI 官网。`molis-club` 用于仓库、目录和 npm 包名，网页品牌为 Molis AI。这里约定开发流程，产品取舍与视觉方向由负责人确认。

## 开始工作

- 读 [README](README.md) 和[文档索引](docs/README.md)中与任务有关的条目。当前分支的代码说明已经实现了什么。探索分支、比稿、旧规格和测试中的样例不自动成为后续设计要求。
- 改文案先核对[工作室底稿](docs/studio-intro.md)和本次确认的原文，保留引用原句，内部编辑备注不外发。产品阶段有冲突时先核实，界面演示标明「示意」。
- 先看 `git status --short --branch` 和 `git worktree list`。常规工作从最新 `origin/main` 建[独立工作树](README.md#开发流程)，指定集成分支时按指定基线开发。保留已有改动、其他工作树和在用端口。
- 提交、推送、合并、发布、关闭 PR，以及删除资料、分支或工作树，分别取得负责人授权。发现疑似废弃的文件先列出路径、引用情况和影响。

## 改动边界

- 正式页面在 `app/(site)/`，复用 `app/_site/`，文案在 `content/site/`。改导航同步核对[产品目录](content/site/catalog.ts)、[路由表](app/_site/routes.ts)与[旧地址](next.config.ts)。`app/demos/` 只供评审，正式页面不引用其中的代码。根布局和全局 CSS 同时影响两边。
- 保持中央 Auth v1、`/api/join` 和 `/api/notes` 的行为。按环境返回的能力显示登录方式。数据变更核对 `db/schema.ts` 和 `drizzle/`。
- 不输出或提交密钥，保留 `.wrangler/state`。`--env test` 会连远程测试库。部署沿用[已登记目标](config/platform-targets.json)与[私有 Sites 绑定](.openai/hosting.json)，静态预览单独导出。

## 验证与交付

- 按 [README 的检查步骤](README.md#检查)跑类型、lint、测试和构建。页面变更运行 `npm run dates`，换图运行 `npm run media` 并核对生成差异。为图片指定尺寸，需要时懒加载。
- 改页面时用桌面和手机视口走一遍受影响的路径。静态包要检查字体、交互素材、下载和表单拦截。账号与写入要在隔离的完整环境验证。
- 交付时区分自动检查、浏览器实际操作、仍待体验确认的部分和发布状态。
