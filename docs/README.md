# 官网文档索引

先按任务选入口。要了解这个分支能做什么，查代码和检查结果。要决定下一版做什么，查负责人确认过的目标与原文。以下按用途整理，保留原有目录，方便继续使用脚本和历史链接。

## 开发与运维

| 任务 | 从这里开始 |
| --- | --- |
| 启动、切换版本、检查 | [仓库入口](../README.md) · [工程协作](../AGENTS.md) · [命令定义](../package.json) · [CI](../.github/workflows/development-checks.yml) |
| 修改页面与站内链接 | [正式页面](../app/%28site%29/) · [菜单](../content/site/nav.ts) · [产品目录](../content/site/catalog.ts) · [路由](../app/_site/routes.ts) · [重定向](../next.config.ts) |
| 核对下线入口、下载与历史评审 | [旧地址与仍在使用的代码](legacy-routes.md) · [整站 HTTP 检查](../tests/site-http.mjs) |
| 核对介绍原句与产品手册 | [工作室底稿](studio-intro.md) · [页面文案](../content/site/) · [手册依据和截图来源](../content/site/handbooks/README.md) |
| 登录与环境 | [配置和启动](AUTH-SETUP.md) · [账号合同快照](../lib/account/contracts/snapshot.json) · [数据迁移](../drizzle/) |
| 静态评审和完整部署 | [部署入口](DEPLOYMENT.md) · [静态 Worker 配置](../deploy/site-preview/wrangler.jsonc) · [Cloudflare 测试与生产](CLOUDFLARE-DEPLOYMENT.md) |
| 维护图片和下载 | [图片清单](../app/_site/media.json) · [配图脚本](../scripts/site-media.mjs) · [艺术家 Skill 来源](ARTIST-SKILL-SOURCES.md) · [预览资源检查](../scripts/test-site-preview.mjs) |

底稿用于核对原句，菜单用于核对当前入口。两者覆盖的产品范围有差异，例如当前目录包含 Molis Tool，手册只覆盖另外四项。确认新的对外说法前，保留这种差异，不从一个文件推导另一份文件的结论。

## 页面方案与制作资料

这些资料说明某次实现如何形成。一些目录包含生成图片用的代码，仍有维护价值。首页、Work 的不同版本可以继续比较，这里的排列不代表优先级或选定结果。

| 页面或素材 | 资料 |
| --- | --- |
| Work | [产品页初稿](../specs/work-product-page/spec.md) · [改版记录](../specs/work-product-page/redesign.md) · [使用场景](../specs/work-scenarios/features-and-scenarios.md) · [交互样张](../specs/work-scenarios/) |
| Work CLI | [页面方案](../specs/cli-rebuild/spec.md) · [绘图代码](../specs/cli-rebuild/painter/) |
| Molis Link | [海岸长卷绘制说明](../specs/matrix-products/link-unify/painter/README.md) |
| Drop Agent | [页面方案](../specs/drop-agent-rebuild/spec.md) · [画面制作](../specs/drop-agent-rebuild/unify/README.md) |
| Molis Tool 与企业页 | [Tool 绘制说明](../specs/tool-rebuild/painter/README.md) · [企业页绘图代码](../specs/enterprise-rebuild/painter/) |
| 品牌与演示 | [标志样张](brand/molis-work-logo/index.html) · [动态样张](brand/molis-work-logo/motion.html) · [Work 介绍](pitch/molis-work-pitch.html) · [历轮评审页](../app/demos/) |

## 历史记录

以下文件中的“当前”“已定”和验收结论只对应当时的版本。排查历史行为时查这些记录，执行命令时回到本页的开发与运维入口。

- **账号与环境演变**　[统一账号规格](../specs/unified-account/spec.md) · [登录一致性](login-p1.md) · [切换与联合验收](ACCOUNT-CUTOVER.md) · [业务身份迁移](BUSINESS-IDENTITY-MIGRATION.md) · [隔离预览](MOCK-PREVIEW.md)及[验收记录](MOCK-PREVIEW-VALIDATION.json)
- **仓库与旧站**　[更名记录](../specs/molis-club/spec.md) · [整站重构](../specs/site-rebuild/spec.md) · [旧 Tool 方案](../specs/site-rebuild/tool-page.md) · [方法目录](../specs/wiki-component-resources/spec.md)
- **往期首页与视觉探索**　[Folio 首页](../specs/folio-studio-home/spec.md) · [Folio 优化原案](../specs/folio-studio-home/optimization-plan.md) · [Edition C 阶段偏好](DESIGN-PREFERENCES.md) · [参考板](references/README.md)
- **过往官网评审**　[优化清单](site-optimization-2026-10-16.md) · [当时的交接提示](site-optimization-handoff-prompt-2026-10-18.md) · [内容](site-content-review-2026-10-16.md) · [企业流程](site-enterprise-flow-2026-10-16.md) · [媒体](site-media-audit-2026-10-16.md) · [滚动](site-scroll-review-2026-10-16.md) · [样张与验收](site-style-studies-2026-10-16.md)
- **图库与旧样张来源**　[生成简报](IMAGE-LIBRARY-BRIEF.md) · [R8 图库](r8-materials-assets.md)及[清单](r8-materials-assets.json) · [工作室插画](STUDIO-ILLUSTRATIONS.md) · [Atelier](ATELIER-ASSETS.md) · [Edition C](EDITION-C-ASSETS.md) · [三站样张](three-site-demo-assets.md)
