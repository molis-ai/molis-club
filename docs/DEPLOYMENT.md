# 官网部署与预览

改完页面给人看，使用静态预览。验收注册、登录、账号或联系表单，使用带中央 Auth 和 D1 的完整官网。

| 用途 | 入口 | 可以验证什么 |
| --- | --- | --- |
| 本地开发 | `http://127.0.0.1:3000`，`npm start -- --env dev` | 使用本地 D1 和本机中央 Auth 修改、联调完整官网 |
| 本地联调测试环境 | 同一本机地址，`npm start -- --env test` | 使用测试 Auth 和远程测试 D1，表单提交会写进测试库 |
| Cloudflare 完整官网 | 测试目标 `https://test.molis.ai`，生产目标 `https://molis.ai` | 对应环境的 Worker、D1 和中央 Auth，发布步骤见 [Cloudflare 部署](CLOUDFLARE-DEPLOYMENT.md) |
| 公开静态预览 | `https://molis-ai-preview.molis-club.workers.dev` | 页面外观、文案及前端动效。登录和联系表单由预览脚本拦截 |
| 私有 Sites | 沿用项目既有的受限访问入口 | 复用 [.openai/hosting.json](../.openai/hosting.json) 登记的项目与数据绑定，访问权限由 Sites 管理 |

## 在本机开发完整官网

在仓库根目录运行 `npm ci`。按[登录与环境配置](AUTH-SETUP.md)准备本环境的密钥、D1 和已登记的 Auth 客户端。开发模式需要先启动本机中央 Auth，再运行 `npm start -- --env dev`。启动器会检查数据库结构和 Auth 客户端登记。

常规检查为 `npm run check`、`npm run lint`、`npm test` 和 `npm run build`。隔离的本地服务就绪后，从另一个终端运行页面、重定向和旧账号入口检查。

```sh
TEST_ORIGIN=http://127.0.0.1:3000 MOLIS_CLUB_TEST_ORIGIN=http://127.0.0.1:3000 npm run test:http
```

## 导出供评审的静态预览

下面的命令从仓库根目录开始。先导出到 `outputs/site-preview/`，再用本地静态 Worker 核对页面和资源。需要预演上传时才进入静态配置目录。

```sh
npm run build:site-preview
node scripts/test-site-preview.mjs
```

导出前会核对页面链接、表单和资源。检查失败时原预览仍在。再次成功导出时，旧包保留在 `outputs/site-preview-previous-*`，终端会打印路径。新包的账号入口跳到登录提示页。中文字体、Tool 和 Link 的交互图、Drop Agent 的示例文件由本地检查逐一比对。

### 预演静态上传

```sh
cd deploy/site-preview
npx wrangler deploy --config wrangler.jsonc --dry-run
```

输出应对应 `molis-ai-preview`，仅包含静态文件。获得发布授权后，在同一目录执行 `npx wrangler deploy --config wrangler.jsonc`。每次都显式指定配置，以免 Wrangler 选到完整官网的构建产物。[静态 Worker 配置](../deploy/site-preview/wrangler.jsonc) · [静态导出脚本](../scripts/export-site-preview.mjs)

## 发布记录与费用

完整官网的发布目标以仓库登记为准，已运行的版本以对应环境的发布记录为准。GitHub 的开发检查会构建测试 Worker、预演部署，在本地对构建产物运行整站 HTTP 检查，再验证账号集成。[环境登记](../config/platform-targets.json) · [开发检查工作流](../.github/workflows/development-checks.yml)

估算自有 Cloudflare 账号的费用时，分别核对 Worker 用量、静态资源和 D1 读写及存储。私有 Sites 的费用另按托管账号核对。[Workers 计费](https://developers.cloudflare.com/workers/platform/pricing/) · [静态资源计费](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [D1 计费](https://developers.cloudflare.com/d1/platform/pricing/)

早期社区站的托管方案与预算保存在[2026 年 9 月的成本记录](https://github.com/molis-ai/molis-club/blob/03d0852528f185ee7acc41e3ac0866f7bbe88c4d/docs/DEPLOYMENT.md)。2026 年 11 月使用合成账号的独立环境另见[隔离预览记录](MOCK-PREVIEW.md)。
