# Molis AI

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

Molis AI 是一间围绕工作、生活与体验研发 AI 产品的工作室。官网围绕「人和 AI 怎样一起工作」展开，访客可以在工作台里动手体验，了解各产品的用途和当前阶段，再选择试用、阅读文档、参与社区或洽谈合作。

## Users

想了解 Molis 在做什么、口味是否相投的访客；想持续推进工作、处理手边材料、照顾生活或进入一段体验的潜在用户；想把 AI 用进业务的企业团队；愿意试作品、带走方法、再带作品回来的创作者与开发者。

## Operating Context

官网面向桌面与移动浏览器，以中文为主。完整应用的测试和生产目标分别为 `https://test.molis.ai` 和 `https://molis.ai`，另有受访问控制的私有 Sites 项目。对外分享页面外观可用静态预览，注册、登录和表单提交需在完整应用体验。当前页面仍指示搜索引擎跳过收录。[部署入口](docs/DEPLOYMENT.md) · [站点元数据](lib/site.ts)

## Capabilities and Constraints

- **首页工作台**（`/#products`）用一个项目串起插件创作、IM 讨论和个人助理。产品菜单依次提供 Molis Work Desktop、Molis Work CLI、Molis Link、Drop Agent。产品界面演示标明「示意」。Desktop 的内测入口会预选联系表单。旧产品链接和联系来意继续兼容。[产品入口](app/_site/routes.ts) · [重定向](next.config.ts)
- **定价**（`/pricing`）供比较方案，金额与权益尚待确认。**Work Harness 评测**（`/work-harness`）说明为什么要为 AI 助手在多人协作中完成工作的能力建立共同的评测标准。页面只展示场景示意，暂不展示试验进度或产品成绩。
- **资源**包括更新日志、产品文档、关于我们和社区。日志分别标示主线开发和公开版本。产品文档各节可用产品标识直接定位，如 `/docs#cli`。
- 在**企业合作页**（`/enterprise`），访客可以选择业务问题、查看合作路径，再把选中的问题带入页末表单。独立联系页 `/contact` 支持用 `?topic=` 预选来意。两个入口都通过 `/api/join` 把内容交给团队私密收件箱。
- **社区**（`/community`）展示作品及其项目入口，包括 DropAgent 的发布页。`/community/methods` 提供方法条目、动效提示词和可下载的艺术家 Skill。团队位于 `/about#people`，旧地址 `/team` 跳到这里。文章在 `/essays`，工作室过往尝试在 `/along-the-way`。
- **登录页**（`/login`）接入中央 Auth v1，邮箱、短信、Google 和 GitHub 的可用方式取决于当前环境的 Auth 配置。`/account` 管理个人资料、登录方式和租户成员，平台管理按权限显示，订阅和席位由中央账号中心管理。隐私说明在 `/privacy`。旧 Better Auth 入口已关闭，旧业务记录和留言接口的处理见[账号切换记录](docs/ACCOUNT-CUTOVER.md)。

## Brand Commitments

网页品牌始终是 Molis AI；只有 GitHub 仓库、npm 包和本地目录使用 molis-club。原图形 Logo 不改像素。视觉为「一间开着窗的白房子」：近白的纸、细字、1px 线、留白，配图当窗；只用 Logo 杏橙一种强调色。详见 `DESIGN.md`。

## Evidence on Hand

沿用工作室底稿的段落保留原句，内部编辑备注仅供团队使用。正式站文案在 `content/site/`。产品次序见 `catalog.ts`，界面示例、使用条件和发布记录分别见 `home-work.ts`、`work-desktop.ts`、`matrix.ts` 和 `resources.ts`。核对阶段时以对应产品的代码与发布记录为准。重构规格保留当时的设计方案，当前开放的页面以正式路由和重定向为准。[工作室底稿](docs/studio-intro.md) · [原句检查](tests/site-copy.test.mjs) · [重构规格](specs/site-rebuild/spec.md)

## Product Principles

技术，回到人的尺度；判断归人；诚实说明做到了哪里；不伪装可用，不假活跃；把做法随作品一起分享。

## Accessibility & Inclusion

每页一个 h1；键盘可达与可见焦点；原生滚动不劫持；无 JS 内容可读；演示与视频可暂停，减少动态时停在完整结果；移动端可读、可用表单；文章可干净打印。
