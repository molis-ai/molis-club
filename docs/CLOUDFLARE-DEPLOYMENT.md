# 完整官网部署到 Cloudflare

完整官网的发布命令在仓库根目录执行，用 `--env test` 或 `--env prod` 选择带账号、表单和 D1 的目标环境。仅分享页面外观时，使用[静态预览流程](DEPLOYMENT.md#导出供评审的静态预览)。

## 核对发布目标

| 环境 | Worker | 官网域名 | 中央 Auth | D1（绑定名 `DB`） |
| --- | --- | --- | --- | --- |
| `test` | `molis-club-test` | `test.molis.ai` | `https://auth.test.molis.ai` | `molis-club-test` |
| `prod` | `molis-club-production` | `molis.ai`，另有 `adeptify.me` 绑定 | `https://auth.molis.ai` | `molis-club-prod` |

部署器用 `config/platform-targets.json` 核对 `config/<env>.properties` 里的账号、Worker、域名和 D1。两个 Worker 使用已登记的自定义域名，`workers.dev` 与版本预览地址均关闭。生产登录客户端登记在 `https://molis.ai`，回调为 `https://molis.ai/account/callback`。[目标登记](../config/platform-targets.json) · [配置生成与校验](../scripts/club-environment.mjs)

## 准备密钥与数据库

1. 运行 `npm ci`。从 `secrets.example/` 复制对应模板到忽略的 `secrets/<env>.properties`。每个环境使用自己稳定的 `MOLIS_CLUB_ACCOUNT_KEY`。生产实际发布还须在 `secrets/prod.properties` 中填写独立的内部指标读取令牌 `MOLIS_CLUB_METRICS_TOKEN`。密钥只保存在本环境的受限文件和 Worker Secret 中。[登录与环境配置](AUTH-SETUP.md)
2. 核对该环境的 Auth 客户端、允许来源和回调地址。邮件、短信、Google 和 GitHub 的供应商凭据由中央 Auth 持有。执行实际发布的账号需要能部署已登记的 Worker 并检查其 D1。
3. 核对目标 D1 的迁移记录。按 `drizzle/` 的 SQL 顺序补齐缺失迁移，最新一项是 `0007_club_business_metrics.sql`。部署脚本只检查现有结构，数据库迁移是单独操作。对存量库操作前保留恢复点，涉及旧业务身份时按现有映射方案处理。[迁移清单](../drizzle/meta/_journal.json) · [业务身份映射](BUSINESS-IDENTITY-MIGRATION.md)

## 预演与发布

先对将要发布的环境执行对应的预演命令。

| 环境 | 构建与预演 | 实际发布 |
| --- | --- | --- |
| 测试 | `npm run deploy -- --env test --dry-run` | `npm run deploy -- --env test` |
| 生产 | `npm run deploy -- --env prod --dry-run` | `npm run deploy -- --env prod` |

预演会按所选环境构建 Vinext 应用，把 `dist/server/wrangler.json` 的 Worker、路由、D1 和绑定与目标配置逐项比对，再运行 Wrangler dry-run。检查输出中的 Worker 和 D1 名称。线上 Auth 的可达性与远端库的结构由实际发布步骤检查。

执行实际发布前，记录目标 Worker 的上一版本及域名绑定。发布器读取 Auth 的能力接口，确认该客户端可用，然后用只读查询检查 D1 的会话、事务、业务身份、申请和留言表。生产额外检查联系请求和登录流程指标表。检查通过后，发布器通过临时文件向 Wrangler 提供本环境的运行时密钥并上传 Worker。[部署器](../scripts/club-environment-command.mjs)

## 验证与回退

发布后核对目标域名下的 `/health`（预期 `200`、`{"status":"UP"}`），并在该环境打开首页与登录入口。`/health` 只反映服务能响应。实际登录和表单提交分别在对应的 Auth 与 D1 上验证，测试数据使用测试环境。

应用回退使用与当前 D1 结构、中央 Auth v1 兼容的已验证 Worker 版本，保留数据库和业务身份映射。旧认证入口应继续返回退役响应。[账号切换与验收](ACCOUNT-CUTOVER.md)

早期 `molis-club-preview` 的资源与验证结果另存于[隔离模拟预览记录](MOCK-PREVIEW.md)。
