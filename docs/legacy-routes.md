# 旧地址、评审页与共用代码

访客点进旧链接时，先看[整站重定向](../next.config.ts)。要改导航，查[站内地址](../app/_site/routes.ts)和[产品目录](../content/site/catalog.ts)。下表描述这个分支的运行行为，产品是否开放仍由负责人决定。

## 旧链接会到哪里

| 输入地址 | 完整站点返回 307 的目标 |
| --- | --- |
| `/community/adeptify`、`/community/yijun`、`/team`、`/studio`、`/creators` | `/about` |
| `/community` 和其余子路径、`/wiki` 及子路径、`/works`、`/works/<slug>`、`/along-the-way` | `/about#along` |
| `/essays`、`/perspectives`、`/journal` | `/about#essays` |
| `/story/<slug>` | `/essays/<slug>`，保留文章正文 |
| `/life`、`/story`、`/world`、`/products` | `/#products` |
| `/cli` | `/work`（CLI 已并入 Molis Work） |
| `/join`、`/solutions` | 分别到 `/contact`、`/enterprise` |

两个社区人物地址要先于通配规则匹配。核对 `/story` 时也要试一篇旧文章，例如 `/story/human-scale`。在本地完整站点运行 [HTTP 检查](../README.md#检查)，同时验证状态、位置和目标锚点。静态预览只包含导出的页面与[静态规则](../scripts/export-site-preview.mjs)。

## 哪些代码还在用

| 看起来属于旧版的内容 | 仍然使用它的地方 |
| --- | --- |
| [社区接口](../lib/community-api.mjs)和[作品标识](../content/works.ts) | [联系表单](../app/api/join/route.ts)保存申请。[留言接口](../app/api/notes/route.ts)用作品标识校验目标，写入还经过[账号映射](../lib/account/business-notes.ts)。网页 `/join` 跳转不改变 `/api/join`。 |
| [产品资料](../content/site/products.ts) | [Work](../app/%28site%29/work/page.tsx) 仍从中取介绍。[Life](../app/%28site%29/life/page.tsx)、[Story](../app/%28site%29/story/page.tsx)、[World](../app/%28site%29/world/page.tsx) 保留详情源码，当前请求会被重定向。 |
| [工作台外壳](../app/_site/work/story/shell.tsx)和[控件样式](../app/_site/work/story/kit.css) | [企业页演示](../app/%28site%29/enterprise/bench.tsx)直接引用。调整 Work 时也要检查企业页。 |
| [展厅组件](../app/_site/exhibit/exhibit.tsx) | [关于页](../app/%28site%29/about/makers.tsx)复用展签 `Label`。[素材测试](../tests/site-copy.test.mjs)核对历史展品的署名与压缩图。 |
| [方法资料](../content/knowledge.ts)、[艺术家清单](../content/artists.ts)和[下载包](../public/downloads/artists/) | [社区评审页](../app/demos/community/)保留方法和下载示例，[Folio 导出脚本](../scripts/export-folio-preview.mjs)会复制下载包。[资料测试](../tests/knowledge.test.mjs)仍检查来源与示例。 |

正式页面与评审页分开维护。改旧地址时，用[整站测试](../tests/site-http.mjs)同时核对正式站没有回链到下线入口、旧链接仍可访问、评审页仍能下载原文件。涉及写入时，再跑[本地数据测试](../tests/community.test.mjs)和[对应的账号联调](../docs/ACCOUNT-CUTOVER.md)。
