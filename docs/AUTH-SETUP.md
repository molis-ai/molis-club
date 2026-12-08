# Club 登录与环境配置

完整官网通过中央 Auth v1 注册和登录。启动器读取 `config/<env>.properties` 和忽略的 `secrets/<env>.properties`。从 `secrets.example/` 复制对应模板，在密钥文件中设置本环境稳定的 `MOLIS_CLUB_ACCOUNT_KEY`（32 字节随机值的无填充 base64url 编码）。实际发布生产 Worker 时，还须在 `secrets/prod.properties` 加入独立的 `MOLIS_CLUB_METRICS_TOKEN`。邮件、短信、Google 和 GitHub 的供应商配置由 Auth 持有，登录页按该环境返回的能力显示入口。

| 环境 | Club | Auth | D1 |
| --- | --- | --- | --- |
| dev | `http://127.0.0.1:3000` | `http://127.0.0.1:8787` | `.wrangler/state` |
| test，本地 | `http://127.0.0.1:3000` | `https://auth.test.molis.ai` | 远程 `molis-club-test` |
| test，远程 | `https://test.molis.ai` | `https://auth.test.molis.ai` | 远程 `molis-club-test` |
| prod | `https://molis.ai` | `https://auth.molis.ai` | `molis-club-prod` |

每个访问入口使用自己的已登记客户端，允许来源为表中的 Club origin，回调是该 origin 的 `/account/callback`。本机联调测试环境时用 `molis-club-test-loopback`，远程测试站用 `molis-club-test`。登录成功回到发起页面。Google 和 GitHub 回调需要登记在 Auth 的供应商应用中。

## 启动本机完整官网

在仓库根目录运行 `npm ci` 并准备好开发密钥。新 dev 库可用下面的命令初始化。已有数据时先核对本地库的迁移记录。

```sh
node --input-type=module <<'NODE'
import { mkdirSync, writeFileSync } from 'node:fs';
import { clubEnvironment } from './scripts/club-environment.mjs';

const { worker } = clubEnvironment('dev', true);
worker.d1_databases[0].migrations_dir = '../drizzle';
mkdirSync('.wrangler', { recursive: true });
writeFileSync('.wrangler/dev-db.json', JSON.stringify(worker));
NODE
npx wrangler d1 migrations apply DB --config .wrangler/dev-db.json --local --persist-to .wrangler/state
```

先启动 `http://127.0.0.1:8787` 的本机中央 Auth 并确认开发客户端已登记，再执行 `npm start -- --env dev`。需要连接测试 Auth 和远程测试 D1 时，改用 `secrets/test.properties` 和 `npm start -- --env test`。两种模式都从 `http://127.0.0.1:3000` 访问，启动时会检查 D1 结构和 Auth 客户端。

## 测试与生产部署

`config/platform-targets.json` 是目标登记。生产客户端为 `molis-club-production`，允许来源为 `https://molis.ai`，回调为 `https://molis.ai/account/callback`。生产 Worker 的额外域名绑定为 `adeptify.me`。发布前核对这两个域名的访问与登录策略。[Cloudflare 预演与发布](CLOUDFLARE-DEPLOYMENT.md)

2026-11-19 的切库记录确认，当时新生产 D1 已应用 `0000` 至 `0006`，用户、申请和留言表为空，旧生产 D1 已删除。仓库此后新增了指标迁移 `0007`。当前数据库的迁移进度应在目标环境核对。[迁移清单](../drizzle/meta/_journal.json)
