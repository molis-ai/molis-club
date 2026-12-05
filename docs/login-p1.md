# 登录一致性 P1

状态：本地测试与构建通过，最终 CI 结果以 PR 检查为准；尚未部署。

## Task list

- [x] 使用 Auth `docs/unified-account/login-p1.md` 的统一登录行为规范；产品独立持有会话。
- [x] 真实 Auth WASM/D1 与 Club BFF 联调：密码、邮箱、手机号、Google/GitHub、错误凭据、取消、重放及迟到操作保持安全边界。
- [x] Club 已有的绑定回调完成、事务 GET 只读语义保留，Auth 对齐。
- [x] 能力接口绑定服务端客户端配置，登录页面仅渲染可用入口；能力读取失败显示错误，不能启用登录。
- [x] GitHub Actions 固定 Auth 提交并核对六份合同、版本、来源、摘要与生成类型，并执行类型检查、lint、测试、Cloudflare 构建及真实 Auth 联调。

## 证据与边界

本地运行 `npm run check`、`npm run lint`、`npm test` 和 `npm run deploy -- --env test --dry-run`。构建后执行 `node scripts/test-account-routes.mjs`。CI 使用固定提交的 Auth WASM 和临时 D1 执行账号集成测试。外部邮件、短信和 OAuth 请求由测试拦截。

Auth 先发布 `/api/v1` 和统一账号契约 `2.0.0`，消费者随后发布。来源固定于 `lib/account/contracts/snapshot.json`。配置只传当前客户端、环境和回调字段。Club 通过 `/api/v1/users/me` 获取同一份用户、登录方式和会话，并核对签发方、应用、客户端、用户和会话标识。计费管理经 `/api/account/management` 交给中央账号控制台。
