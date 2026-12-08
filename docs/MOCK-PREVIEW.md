# Auth / Club 隔离 mock 预览记录（2026 年 11 月）

2026-11-06 获准建立的合成数据预览曾部署到下表中的 Worker。11 月 8 日的验收记录覆盖七组线上检查，当时 Cloudflare 账号成员可在 Club 登录页体验 Google 或 GitHub 模拟授权。[当次验收记录](MOCK-PREVIEW-VALIDATION.json)

下文的资源名称、构建变量和结果均属于那次演练。今天部署完整测试站或生产站，请使用[Cloudflare 部署说明](CLOUDFLARE-DEPLOYMENT.md)。用于评审页面外观的静态预览见[部署与预览](DEPLOYMENT.md)。

| 项目 | 配置 |
| --- | --- |
| Club Worker | `molis-club-preview` |
| Club 地址 | `https://molis-club-preview.sparkling-silence-0a49.workers.dev` |
| Auth 地址 | `https://molis-auth-preview.sparkling-silence-0a49.workers.dev` |
| Club 专用 D1 | `molis-club-mock-preview-20261106`，UUID `585cf168-cb0e-44c5-b49e-9b2ec2684340` |
| 环境 | `unified-mock-preview-20261106`，`TEST` / `MOCK` / `MOCK` |
| 应用 / 客户端 | `molis-club-unified-mock-preview-app` / `molis-club-unified-mock-preview` |
| 精确回调 | `https://molis-club-preview.sparkling-silence-0a49.workers.dev/account/callback` |

## 当时的配置与发布

当时的 Club 配置与 Auth 的环境、应用、客户端、产品 `CLUB`、允许来源和回调登记对应。Auth 使用专用数据库 `molis-auth-mock-preview-20261106`，迁移至 `0011`，按 `worker/deploy/mock-preview/seed.sql` 登记。[当时的非密钥账号配置](../deploy/mock-preview/account-config.json)

当时的 Cloudflare 构建变量如下表。

| 构建变量 | 值 |
| --- | --- |
| `CLOUDFLARE_D1_DATABASE_NAME` | `molis-club-mock-preview-20261106` |
| `CLOUDFLARE_D1_DATABASE_ID` | 该次演练专用 Club 数据库的 UUID |
| `MOLIS_CLUB_ACCOUNT_CONFIG` | 当次账号配置 JSON |
| `MOLIS_CLUB_AUTH_SERVICE` | `molis-auth-preview`，生成了当次预览使用的 `MOLIS_CLUB_AUTH` 服务绑定 |

该次发布的目标是 `molis-club-preview`，构建产物中的 D1 绑定与账号 JSON 对应该次演练环境。Club 的 `MOLIS_CLUB_ACCOUNT_KEY` 与 Auth 的 `PROVIDER_STATE_KEY` 分别生成，作为各自的运行时 Secret，实例重启后继续使用原值。

Club 专用空库按当时的迁移日志应用了 `0000` 至 `0006`，仅使用合成账号和测试数据。访问范围由 Cloudflare Access 限定为账号成员，Club BFF 通过服务绑定请求预览 Auth。

## 当时的体验和验证

体验从 Club `/login` 进入，模拟授权后返回 `/account`。Google 和 GitHub 按钮当时连接隔离模拟页，分别使用 Auth seed 中的 Google 合成账号和无邮箱的 GitHub 合成账号。

邮件和短信采用模拟投递。验证码仅保存在该次专用 Auth D1 的 `auth_mock_delivery` 中，合成邮箱使用保留测试域名。

2026-11-08 验证了以下行为。

1. Cloudflare 构建与部署成功。Club 版本 `93a2c6d7-c44e-48c0-9aec-87e30935f0d0`，Auth 版本 `8ab8bade-ec91-4bc5-82a8-79294680b592`，均绑定各自的专用 D1。
2. Google/GitHub 模拟授权成功与取消、精确回跳及个人资料页面。
3. 合成邮箱注册验证、正确/错误密码登录及 +86 验证码注册登录。
4. 页面重载保持登录、退出后受保护页面重新要求登录，旧 `/api/auth` 入口仍关闭，Auth 令牌轮换和撤销通过。
5. 确认没有真实短信、邮件或第三方授权请求，并记录本轮合成数据范围。

当时的 Club 版本由本地修复分支构建，修复涉及 Vinext 路由上下文传参和 Workers 重定向选项。部署版本和验证范围见[验收记录](MOCK-PREVIEW-VALIDATION.json)。
