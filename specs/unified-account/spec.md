# 统一账号接入与持久会话

当前基线为 Auth `9762b88` 的统一账号契约 `2.0.0`，中央路径为 `/api/v1`。Club 对浏览器保留 `/api/account`。历史阶段的版本、测试结果和迁移计划仅描述当时实现。当前回归入口见 [登录与账号接入](../../docs/login-p1.md)。

## 结构

- `lib/account/contracts/` 保存 Auth 的六份原始契约。来源提交、版本和 SHA-256 记录在 `snapshot.json`。
- `scripts/account-contracts.mjs` 核对原始文件摘要，从 JSON Schema 生成 `types.ts`。运行时仍执行原始 Schema 校验，不以 TypeScript 类型替代约束；产品不另维护登录方式、状态或错误业务枚举。
- `config.ts` 读取可信部署绑定。`client.ts` 只接受固定中央 operationId，按原合同校验参数、请求和响应；服务器决定 Origin、中央地址和会话材料。浏览器不能指定任意 URL、请求头、主体或客户端。
- `bff.ts` 将产品固定操作映射到中央操作，处理公开响应和错误。Scope、expectedVersion、幂等键按请求转交，成员和商业授权仍由 Auth 判定。活动、退出和安全会话视图交由会话 owner；注册登录事务由 `authentication.ts` 与 `auth-http.ts` 的固定窄入口编排，不以通用转发替代。
- `runtime.ts` 是 Cloudflare 服务端装配点。会话、资料、注册登录、再次验证、登录方式、改密、租户成员及所有权交接均挂载明确的固定路由；订阅读取、席位管理和权益查询也挂载固定路由；平台租户与订阅开通/变更入口已按 CLUB-07 接入，没有公开的 catch-all 代理。

## 服务端会话端口

`sessions.ts` 实现 `AccountSessionPort`，`session-store.ts` 用 D1 条件更新持有会话事实，`session-crypto.ts` 处理 Token 加密与 CSRF。浏览器提交的 Bearer 和发起方证明在 BFF 拒绝，不作为账号身份。

Cookie 是 32 字节随机值，D1 只存 SHA-256 摘要；HTTPS 使用 `__Host-`、Secure、HttpOnly、Path=/、SameSite=Lax，不带 Domain，本地 HTTP 使用独立名称。成功登录原子轮换 Cookie 摘要并增加 epoch，Cookie 固定截止于中央的 90 天绝对期限，中央 30 天闲置期限仍逐次校验。现有会话的 GET、刷新、activity 和 logout 不更新 Cookie，避免迟到响应覆盖或删除新登录的 Cookie；退出后旧 Cookie 只能查询非敏感退出回执，不能恢复凭据。

TokenSet 使用独立运行时密钥经 HKDF 派生的 AES-GCM 加密，密文绑定环境、Cookie 摘要、epoch、用户与中央 session。每次请求创建新 owner 可从 D1 恢复，Worker 内存不作为跨实例锁。刷新前 CAS 将记录置为 REFRESHING 并清除旧密文，执行者仅在内存保留旧 refresh proof；其他实例等待新版本。租约超时、响应丢失或结果写入失败后终止该本地会话，不接管重放旧 refresh。中央提前拒绝 access token 时，只读身份查询可经一次 CAS 刷新重读；管理写请求不自动重试。会话固定锚点（认证时间、绝对期限、应用、客户端和 session id）必须与原加密 TokenSet 一致。

`beginLogin`、`completeLogin` 和 `cancelLogin` 是供 CLUB-03 可信服务端认证编排使用的内部接口，没有浏览器 Token 安装路由。匿名许可由 CSRF、随机 nonce 摘要、浏览器摘要和 epoch 绑定，过期、跨浏览器、伪造、取消和重放拒绝；完成时先复核中央身份，再原子轮换 Cookie。中央 session 在同一部署只可安装一次；许可取消后才返回的新 Token 会立即尝试撤销，已安装结果的重复提交不会撤销有效登录。当前已登录时需先退出才能重新登录；退出进行中拒绝新许可。

普通与全产品退出先持久增加 epoch、清空 Token 和许可，再用内存中的 refresh proof 请求中央撤销；持久清理失败不能声称 localCleared，网络失败明确 UNCONFIRMED。同一个退出幂等键从 D1 返回结果；退出执行持有 20 秒租约，若进程中断或最终回执写失败，租约到期后新实例转为 EXPIRED/UNCONFIRMED，允许再次登录且不重发已清除的 proof。全局退出不按用户批量清理本地其他会话，其他会话由下一次中央复核判断，避免迟到响应误退后来新建的登录。刷新或认证的迟到响应不能复活旧登录。明确的 OPEN/INTERACT 才发送 activity，读、刷新、恢复和后台任务不续活。D1 中 lastActiveAt 和 idleExpiresAt 按活动时间原子保留最新值，不假设 activity 增加 sessionRevision；活动延长的闲置期限不受旧 TokenSet 缓存影响。离线时只有 session GET 可提供 OFFLINE_CACHED 用户提示，受保护操作继续拒绝；缺失或错误加密密钥直接返回配置错误。

生产装配不读取 Better Auth Cookie；注册登录与个人账号页面使用中央接口，留言写入通过已审核业务身份映射。尚未实施真实中央账号迁移。配置、密钥或 D1 不完整时返回 503，不选择隐含开发环境。

中央 opaque token 只用于服务器请求，不解析为 JWT。每次受保护操作先读取当前中央账号，核对 issuer、applicationId、clientId、userId 和 loginSessionId；原 session 的有效期、用户/客户端状态和撤销由中央复核。请求不带浏览器 Cookie，不跟随重定向，不盲目重试。请求超时 15 秒；请求/响应 JSON 上限 2 MiB，超限明确失败。无效响应、网络异常和上游非合同错误不回显原始内容；合法错误保留 HTTP 状态、code、retryAfterSeconds，字段明细和上游 requestId 不向浏览器透传。

## 环境

部署绑定 `MOLIS_CLUB_ACCOUNT_CONFIG` 是下列对象的 JSON 字符串，仅在服务器侧读取；没有公开 `NEXT_PUBLIC_` 对应项。构建时提供该环境变量会验证并写入 Worker 的普通配置绑定，开发环境也可通过自己的忽略配置提供。不要把真实凭据放进此结构。

```json
{
  "applicationId": "molis-club-unified-local-app",
  "redirectUri": "http://127.0.0.1:3000/account/callback",
  "client": {
    "environmentId": "unified-local",
    "environmentKind": "LOCAL",
    "authOrigin": "http://127.0.0.1:8787",
    "productOrigin": "http://127.0.0.1:3000",
    "clientId": "molis-club-unified-local",
    "redirectAllowlist": ["http://127.0.0.1:3000/account/callback"],
    "deliveryMode": "MOCK",
    "providerMode": "MOCK"
  }
}
```

LOCAL 的两端来源须为明确回环地址；TEST/PRODUCTION 须 HTTPS，PRODUCTION 不允许回环或 MOCK。回调须属于本产品来源、精确为 `/account/callback`，不能带预占查询参数、片段或通配符；认证回调页面已在 CLUB-03 接入。中央需已应用截至 0011 的迁移，并显式登记匹配客户端/应用/环境及 CLUB 产品。外部短信、邮件和提供方继续由 Auth 的隔离 mock 承接，Club 不发送万能验证码或伪造用户。

`MOLIS_CLUB_ACCOUNT_KEY` 是额外的服务端运行时 secret，值为随机 32 字节的无填充 base64url 编码。由部署 secret 绑定或本机忽略配置提供；不放入 `MOLIS_CLUB_ACCOUNT_CONFIG`、Vite 普通变量、浏览器构建或仓库。所有 Worker 实例和重启须使用同一密钥，换密钥会使已有密文无法恢复，密钥轮换迁移另行安排。新增 D1 迁移 `drizzle/0004_central_account_sessions.sql` 仅创建独立中央会话表及索引，保留 Better Auth 表和旧数据；本次仅在临时数据库执行，未改真实 D1。

## 验收

| 编号       | 验收条件                                                                          | 证据                                             |
| ---------- | --------------------------------------------------------------------------------- | ------------------------------------------------ |
| CLUB-01-01 | 共用合同快照、生成类型及全部正反夹具一致                                          | `tests/account-foundation.test.mjs` 的 UAS-01/26 |
| CLUB-01-02 | 非法来源/回调、正式 mock、未知配置及客户端冒充拒绝                                | 同文件 UAS-11/28                                 |
| CLUB-01-03 | 固定操作保留 Scope、版本、幂等键，拒绝任意 URL、未知字段/参数、路径穿越与未知操作 | 同文件 UAS-01/11/26                              |
| CLUB-01-04 | 错误 issuer/application/client/user/session 在写入前拒绝                          | 同文件 UAS-11/26                                 |
| CLUB-01-05 | 浏览器不获得 token/proof，跨站及 CSRF 失败拒绝；上游错误不回显内容                | 同文件 UAS-26 与 BFF 用例                        |
| CLUB-01-06 | 用真实 Auth、临时 D1 和 mock 短信取得身份，经 BFF 读写并验证撤销                  | `scripts/test-central-account.mjs`               |
| CLUB-02-01 | Cookie 摘要、加密 Token、CSRF、匿名许可、Cookie 轮换与固定会话锚点                | `tests/account-sessions.test.mjs` UAS-11/26/38   |
| CLUB-02-02 | 跨实例单飞、重启恢复、中央 401、租约超时及响应/持久化失败不可重放或复活           | 同文件 UAS-26/38                                 |
| CLUB-02-03 | 当前/全部退出、其他浏览器隔离、离线 UNCONFIRMED、迟到结果及新登录竞态             | 同文件 UAS-09/10/11                              |
| CLUB-02-04 | 30/90 期限，只有明确活动续活，离线缓存不能授权                                    | 同文件 UAS-38                                    |
| CLUB-02-05 | 临时 D1 与真实 Auth mock 登录，两个 manager 刷新、重启及跨产品撤销                | `scripts/test-account-sessions.mjs`              |

验证命令：

```sh
node scripts/account-contracts.mjs --check
npm run check
npm run lint
npm test
# 显式指定本地 Auth 源码；须先在 Auth 仓库构建 Rust/WASM。
MOLIS_AUTH_SOURCE=/absolute/path/to/auth node scripts/test-central-account.mjs
MOLIS_AUTH_SOURCE=/absolute/path/to/auth node scripts/test-account-sessions.mjs
npm run build
```

本地安装使用锁定依赖 `npm ci --offline --ignore-scripts`。校验器快照的 lint 仅对该文件保留三个明确例外：`no-control-regex` 对应拒绝控制字符，`no-misused-spread` 对应合同按 Unicode 码点计长，`no-base-to-string` 对应编译阶段已检查的 Schema 字段；未改快照以适应产品 lint，摘要与全部原始夹具继续校验。格式化排除该固定快照及生成类型目录，避免重排上游字节使摘要失效。

2026-11-04 验证：`npm run check`、`npm run lint`、`npm test`（42 项，无失败/跳过）及完整 Vinext 构建通过。真实 Auth 隔离联调通过 mock 短信验证注册登录、中央令牌换取与身份核对、BFF 公开视图、资料修改及同键重试、租户列表与退出后的拒绝。只读审查发现的畸形 URL 编码已修复为 400，并补充 `%FF`/`%ZZ` 用例；回调登记同时拒绝可归一化的路径。最终代码再次通过类型检查、lint、全部 42 项测试、真实 Auth 隔离联调与完整构建。

2026-11-04 CLUB-02 验证：类型检查、全仓 lint、合同摘要检查和完整 Vinext 构建通过；`npm test` 全仓 65 项全部通过（账号相关 30 项，其中持久会话新增 23 项），无失败或跳过。两项真实 Auth / 临时 D1 集成均通过，外部短信、邮件和 OAuth 仍为 mock。新增故障证据覆盖刷新结果丢失、过期租约拒绝接管、数据库清理失败、登录提交结果丢失、同 revision 活动乱序、旧闲置期限之后持续活动的刷新、退出执行中断恢复、全局撤销迟到响应和许可取消后的新 Token 撤销。联调只回拨合成手机号的单个重发冷却计时与合成 access-token 的到期时间，不改变生产校验或全局限流规则。

测试与 mock 均为合成数据，不连接真实账号或数据库；没有迁移、支付、共享内容或真实外部服务接入的完成声明。

本次实现位于独立分支 `codex/club-01-account-foundation`，尚未提交、推送或合入主线。

## CLUB-03 页面与认证事务

`/login` 在产品内完成邮箱验证注册、密码登录、+86 验证码自动注册/登录、重发与找回。Google/GitHub 使用 BFF 发起、Auth mock 授权页及 `/account/callback` 完整回跳，回到 `/login` 的成功/取消/失败状态。`/account` 接入安全账号视图和两种退出，完整资料/绑定管理仍为 CLUB-04。

认证窄入口只接受 Product 合同。浏览器提交原始密码/码后不保存；BFF 按浏览器 Cookie、环境和登录许可绑定短时事务，加密保存 PKCE、发起/验证/重设证明。D1 版本 CAS 防止跨 Worker 重复操作，取消先撤销许可；丢失响应、过期租约及加密数据损坏不能重放认证。专用回调验证 state、提供方、原浏览器、事务状态与精确入口；不接受浏览器提交身份或 Token。

| 验收编号 | 行为与证据 |
| --- | --- |
| CLUB-03-01 | 四种认证、密码找回与中央会话采用真实 Auth，只有投递和外部提供方 mock；`scripts/test-account-authentication.mjs`。 |
| CLUB-03-02 | 跨站、错误 CSRF、字段注入、错误 state/浏览器、重复回调与取消后完成拒绝；上述集成及 `tests/account-authentication.test.mjs`。 |
| CLUB-03-03 | 跨 Worker 并发、取消竞争、过期事务/租约及损坏密文拒绝，完成/取消清空秘密；`tests/account-authentication.test.mjs`。 |
| CLUB-03-04 | Chrome 实际操作生产 LoginForm 的邮箱注册、账号退出、Google/GitHub 模拟授权，1440/1024/390 宽度无横向溢出；`scripts/test-account-browser.mjs`。 |

额外验证命令：

```sh
MOLIS_AUTH_SOURCE=/absolute/path/to/auth node scripts/test-account-authentication.mjs
MOLIS_AUTH_SOURCE=/absolute/path/to/auth MOLIS_WORK_SOURCE=/absolute/path/to/work node scripts/test-account-browser.mjs
```

浏览器脚本复用 Work 的 ChromeHarness；打包的是生产 LoginForm/CentralAccount 和真实 BFF/Auth，仅替代 Next 导航包装，路由挂载另由完整 Vinext 构建验证。截图写 `/private/tmp/club03-ui-evidence/`。它不是部署后的 Vinext 全站端到端测试。

本轮新增 `0005_central_account_transactions`，只在临时 D1 应用；旧用户、凭据、留言与 Better Auth API 保留，没有执行正式切换或真实数据库迁移。

2026-11-05 CLUB-03 验证：合同摘要、TypeScript、lint 和完整 Vinext 构建通过；全仓单元测试 68/68 通过，无失败或跳过。真实 Auth + 临时 D1 集成覆盖邮箱注册验证、密码登录/找回、手机自动注册、Google/GitHub 完整 mock 往返、取消、错误 state、错误浏览器与重复回调。真实 Chrome 通过邮箱注册、账号退出、两种第三方授权及 1440/1024/390 宽度检查；可见账号页的 OPEN 活动已接入，后台不轮询续活。所有外部服务仍为 mock，未进行真实数据库迁移或部署。

## CLUB-04 个人资料与登录方式管理

`/account` 新增昵称、PNG 头像上传/移除、已绑定方式与可登录状态、绑定/换绑/解绑、设置或修改密码。敏感操作先选择当前可用方式再次验证；当前密码不是唯一选择。新增身份另行验证，两个证明由 BFF 加密保存，页面只有事务句柄。第三方验证在独立窗口完成，原表单读取结果后确认提交。页面取消和离开会请求销毁待用事务，服务端期限与中央身份版本继续兜底。

所有敏感事务绑定原浏览器、产品登录、用户与环境；跨 Worker 保留 CAS 与不可接管的过期租约。成功写入清除操作证明，短时保存无秘密的幂等回执。重放其他键、交换目标、跨浏览器或已退出登录均拒绝。资料与绑定提交使用中央版本，不覆盖并发变更；唯一身份冲突不合并账号，解绑保护最后一种可用方式。改密由中央服务保留当前登录、撤销其他全部产品和设备，原到期时间不延长。

- **CLUB-04-01** 昵称和头像只经中央资料接口保存，版本冲突不覆盖。证明：`scripts/test-account-authentication.mjs`、`scripts/test-account-browser.mjs`。
- **CLUB-04-02** 四种当前方式均可再次验证，新增身份绑定/换绑/解绑与最后方式保护生效，冲突保留原绑定。证明：`scripts/test-account-authentication.mjs`。
- **CLUB-04-03** 原浏览器/登录绑定在 Worker 重启及 Token 刷新后保持，另一登录、缺少 CSRF、匿名和退出后拒绝；证明、密码和验证码不返回浏览器、不明文落库。证明：`tests/account-management.test.mjs`、既有事务边界测试与上述真实 Auth 联调。
- **CLUB-04-04** 使用手机和第三方再次验证可改密；当前登录保留，其他登录撤销，期限保持。证明：真实 Auth 联调；Chrome 用例实际以手机验证改密。
- **CLUB-04-05** 浏览器实际操作昵称修改、手机号及 Google 绑定、提供方回跳和改密，1440/1024/390 无横向溢出。证明：`scripts/test-account-browser.mjs`。沿用 CLUB-03 的 React/BFF/Auth 测试边界，不宣称部署后的 Vinext 全站 E2E。

本轮没有新增数据库迁移，复用会话和加密事务表；保留旧账号和业务数据，留言身份映射仍按 CLUB-08/09。短信、邮件、Google/GitHub 均继续 mock。

2026-11-05 CLUB-04 验证：类型检查、lint、合同摘要、69 项单元测试及完整 Vinext 构建通过，无失败或跳过。真实 Auth/WASM + 临时 D1 联调覆盖四种再次验证、绑定/换绑/解绑、冲突保留、最后方式保护、幂等回执与改密撤销范围；在绑定的两份证明均已取得租约后，分别取消任一证明，均拒绝向 Auth 发送写请求并清除待用证明。Chrome 实际通过昵称与 PNG 头像上传/移除、手机和 Google 绑定、授权窗口回跳、手机验证改密，以及原注册登录用例；1440/1024/390 无横向溢出。测试使用独立 Chrome 配置，不读用户浏览器资料。

资料保存期间版本读取尚未结束时触发绑定，中央会拒绝旧版本；页面现会重新读取账号状态并要求重新验证，不覆盖并发更新。初始化活动记录完成前退出按钮保持禁用，避免初始化与退出竞争。未运行部署后的 Vinext 全站 E2E，未提交、推送、部署或操作真实数据库。

## CLUB-05：租户、成员与所有权交接

状态：实现与验证已完成，外部服务继续 mock。

- **CLUB05-01** 账号页在个人空间与所属租户之间切换；分页按中央游标读取完整列表，切换卸载旧范围请求结果；停用租户仅显示最小状态，个人及其他租户可继续使用。证明：`scripts/test-account-tenants.mjs`、`tests/fixtures/account-tenants-browser.mjs`（由 `scripts/test-account-browser.mjs` 执行）。
- **CLUB05-02** 所有者、管理员可修改资料并按邮箱、+86 手机号或账号 ID 定向邀请，受邀者登录后接受或拒绝；管理者可撤销未完成邀请。邀请不提前加入、不抢占身份，未注册手机号在注册后可读取原邀请。证明：上述接口与双浏览器上下文测试。
- **CLUB05-03** 所有者任命管理员；管理员仅管理普通成员；成员/管理员退出、管理者移除按中央版本及权限检查，并由中央原子释放席位。证明：`scripts/test-account-tenants.mjs`。
- **CLUB05-04** 所有者向现有成员发起交接，对方确认后原所有者变为成员，席位保留；交接前不能退出，可撤销待接收交接。证明：接口测试及双登录 Chrome 操作。
- **CLUB05-05** 所有写入携带当前版本与幂等键；BFF 拒绝来源、CSRF、未知字段及跨租户访问；页面按角色显示操作，错误后重新读取状态；1440/1024/390 宽度无横向溢出。证明：上述接口、浏览器测试与 BFF 回归。

本批挂载固定中央合同路由；不提供平台创建/停用入口，不接支付、共享业务内容或旧账号迁移。平台操作仅用于临时数据库测试准备，真实产品平台页面仍归 CLUB-07。成员合同仅含用户 ID，当前页面据实显示 ID 和角色，未编造跨账号资料读取接口。

2026-11-05 CLUB-05 验证：类型、lint、合同摘要、69 项单元测试和完整 Vinext 构建通过。`scripts/test-account-tenants.mjs` 通过真实 Auth/BFF/临时 D1 的租户、邀请、角色、交接与席位释放联调；`scripts/test-account-browser.mjs` 通过原注册登录、资料安全及新增双账号租户流程，1440/1024/390 无横向溢出。没有新增数据库迁移，未提交、推送、部署或操作真实数据。浏览器覆盖范围同 CLUB-03/04，不包含部署后的 Vinext 全站 E2E。


## CLUB-06 订阅、席位与权益

账号页通过 `/api/account/management` 打开中央账号控制台。跳转使用当前登录和浏览器证明，拒绝外部指定目的地。Club 不再代理套餐、订阅、席位和权益接口，也不直接读写 Billing 表。路由边界由 `tests/account-foundation.test.mjs` 逐项检查，交接和重放拒绝由 `scripts/test-account-live-login.mjs` 验证。

## CLUB-07 平台管理

账号页按实时权限提供租户创建、停用、恢复和操作记录。允许审计变更详情为空。Auth 复核每次操作的权限与版本，BFF 核对来源和 CSRF。撤权、版本冲突、停用后的写入拒绝见 `scripts/test-account-platform.mjs` 和 `scripts/test-account-tenants.mjs`。

## CLUB-08：旧业务身份映射验收（2026-11-05）

状态：隔离实现与迁移演练已完成；真实存量盘点、凭据接续及切换仍依赖 AUTH-11 / D-09 / CLUB-09。

- **CLUB08-01** 迁移 `0006_light_prism.sql` 将本地用户邮箱改为可空，保留用户 ID、历史邮箱及验证状态、账号凭据、会话、留言内容与作者。全程启用外键，以 D1 事务整体重建用户及三个引用表；出现额外外键表、自定义视图/触发器或被重建表的额外索引则拒绝迁移并要求复核。证明：`tests/business-identities.test.mjs` 的逐值对照、外键、失败回滚，`scripts/test-business-identities.mjs` 的真实 workerd/D1 批事务演练。
- **CLUB08-02** `central_business_identities` 对 `(issuer, auth_user_id)` 和 `local_user_id` 双向唯一。受控离线工具先只读盘点，再接受审核记录；已有归属不改写，重复执行返回同一结果，陈旧摘要、冲突和缺少归属证据拒绝。邮箱相同不是归属证明；无邮箱新身份需单独审核，创建 NULL 邮箱用户，旧未验证邮箱不升级。证明：上述测试含两个独立数据库连接的并发争用、幂等、失败回滚和历史数据保留。
- **CLUB08-03** 留言 POST 从中央会话在线确认主体，校验同源/CSRF，再通过映射使用原 `user.id`；提交者不能指定作者或本地身份。缺少映射返回 `409 BUSINESS_IDENTITY_PENDING`，不创建替代旧身份；旧 Cookie、中央撤销、断网均不能继续写入。历史 `notes.user_id`、署名和匿名留言保留。证明：单元与真实 Rust Auth/BFF/D1 联调，新留言和重试沿用原 ID。

工具与审核文件格式见 `docs/BUSINESS-IDENTITY-MIGRATION.md`。工具只操作显式离线 SQLite 副本，没有网页认领或远程导入入口。当前站点没有展示旧留言表单，本期保留公开读取接口并更新受保护的写入接口，不新增留言页面。旧 Better Auth 其他入口仍保留到 CLUB-09；真实数据库未迁移，真实账号尚未建立映射。


最终验证：TypeScript、lint、76/76 测试、冻结合同摘要、日期检查、完整 Vinext 构建和 diff 通过。真实 Rust Auth + 独立 Club workerd/D1 迁移及留言身份专项通过；未关闭外键、未丢失旧账号/凭据/会话/留言，独立并发写入最多一个关联成功。没有生产数据库操作或部署；不表示 AUTH-11 的真实凭据接续和 CLUB-09 的旧入口切换已完成。


## CLUB-09：旧入口关闭、导航与联合验收（2026-11-05）

- **CLUB09-01** `/api/auth` 及所有子路径不再装配 Better Auth；已提供的方法统一返回 `410 AUTH_ENTRY_RETIRED`、no-store、不发 Cookie 或重定向、不读取旧凭据/DB。`/api/auth-options` GET 同样关闭。中央配置缺失不能回退旧登录，历史用户、凭据、会话行和留言保留。证明：`tests/account-cutover.test.mjs`（实际导出与拒绝读取请求），`scripts/test-account-routes.mjs`（完整构建路由），联合脚本（旧 Cookie 和历史逐值对照）。
- **CLUB09-02** 顶栏、窄屏菜单与页尾均进入中央 `/account`；匿名引导到 `/login`，登录后显示中央管理页面。页面不再调用旧账号接口；旧 Cookie 不能呈现已登录。证明：`scripts/test-account-browser.mjs` 使用实际 Header/Footer 与中央 React 页面，`scripts/test-account-routes.mjs` 验证 Vinext 挂载。
- **CLUB09-03** 与 Work 使用同一真实 Auth，重新登录保留中央 ID 和审核后的原 Club ID，更新资料互见、当前退出独立、全局撤销生效；跨产品邀请和退租户一致。中央切换/回退不复活旧会话，不删除切换后新账号、映射、留言，其他产品共享根会话仍可用。证明：`scripts/test-account-cutover.mjs`，真实 Rust/WASM/两份临时 D1/Work Home。

旧 Better Auth 服务端工厂已移除，浏览器依赖因历史评审页保留；`/demos/**` 未改。Cloudflare 构建改为要求中央配置，不再要求或输出旧认证地址。示例环境、产品说明、登录/部署与[切换验收](../../docs/ACCOUNT-CUTOVER.md)同步；不新增数据迁移、不执行远程操作。

本轮 TypeScript、lint、77/77 单元测试、冻结合同和完整构建通过。联合脚本通过上述跨端流程；Chrome 复验原 CLUB-03 至 CLUB-07 的完整账号操作及新导航，1440/1024/390 截图和横向溢出检查通过。完整 Vinext 输出在隔离 workerd 中验证旧入口读写拒绝、中央页面挂载及缺配置拒绝。

演练初期 Wrangler 流式开发代理对部分带正文请求报 Network connection lost，改用显式枚举构建模块的直接 Miniflare 请求验证，保留全部拒绝断言。退租户扩展夹具给只读查询误带幂等键，被 Work 按合同拒绝；修正测试请求后通过，未放宽产品校验。界面测试依旧不等同部署后的全站 E2E；真实 D-09、真实提供方和生产切换均未执行。后续由 AUTH-12 汇总交付矩阵。

CLUB-09 配置复验：Cloudflare 构建使用明确合成 D1 标识与中央 LOCAL/MOCK 配置，在不提供旧 Better Auth 变量时通过；没有部署。移除未被路由或评审页引用的旧账号组件，隐私说明同步当前账号数据与模拟环境事实。修改文件格式及 diff 检查通过。


## AUTH-12 联合验收与交付记录（2026-11-05）

联调脚本仅比较两端的租户与成员事实。订阅、席位和权益由 Billing 负责。跨端复验需要 Work 也接入同一版 Auth。

## K-03 登录方式丢失帮助（2026-11-05）

- **K03-02** 2026-11-13 按用户要求移除登录页和账号页的“无法使用登录方式？”入口及帮助内容，保留既有注册、找回密码和账号管理流程。证明：`scripts/test-account-browser.mjs` 中 K03-02 检查两处入口均不存在。

帮助组件为 `app/_site/account-access-help.tsx`；未新增账号恢复 API，未修改历史业务身份和数据。外部提供方继续 mock。共享资源的 VIEW/DOWNLOAD 合同由 Auth `worker/rust-tests/shared-resource-fixture.ts` 与真实 Auth 场景验证，未增加 Club 共享产品路由。阶段结果由 Auth 交付记录汇总。


## T-01 开发分支验证（2026-11-06）

Cloudflare 非生产分支自动构建已按授权关闭，开发分支 push 由 `.github/workflows/development-checks.yml` 只运行类型、lint、测试和合成配置构建。流程不引用生产凭据，不上传产物或 Worker 版本、不部署、不操作远程数据库；账号配置为回环来源的 LOCAL/MOCK，D1 为占位 ID。生产构建仍必须提供有效账号配置，缺失拒绝保持。本地类型、lint、77/77 测试与该配置的完整构建通过；准确提交、流水线文件摘要、后续远端检查由 Auth 交付记录统一维护。

## 2026-11-13：Club LIVE 登录接入

状态：实现与隔离验收完成；保留现有 Club 页面交互与视觉，未推送、部署或迁移真实账号。

- CLUB-LIVE-01：同步 Auth #7 的完整合同，在真实 Auth WASM + 隔离 D1 + Club BFF 下验证 LIVE 邮件注册/重置、密码、短信、Google/GitHub 登录与资料；外网响应拦截，不发送真实消息。证明：`scripts/test-account-live-login.mjs`。
- CLUB-LIVE-02：错误验证码、外部服务不可用、用户取消提示分别准确显示，不暴露底层响应。证明：`tests/account-login-errors.test.mjs`。
- CLUB-LIVE-03：复用原页面、模式切换、表单步骤、顶层第三方跳转、回调重定向和响应式样式；CSS/布局不变。证明：`scripts/test-account-browser.mjs` 的 CLUB-LIVE-03 检查与截图。

本轮验证：`npm run check`、`npm run lint`、78/78 单元测试、`npm run build`、合同生成检查通过；使用 Auth #7 对应 WASM 的 `scripts/test-account-authentication.mjs`、`scripts/test-account-live-login.mjs`、`scripts/test-account-browser.mjs` 与构建产物 `scripts/test-account-routes.mjs` 全部通过。浏览器覆盖 1440/1024/390 宽度，截图保存在本机 `/private/tmp/club03-ui-evidence`，未入库。样式与页面结构未改，登录页仅替换 mock 投递提示；第三方仍沿原整页跳转。

测试接续修正：默认 Auth seed 现在会登记固定 8787 环境，动态端口浏览器夹具改为不加载默认 seed、显式登记自身来源；最新 Auth 禁止用户解绑邮箱，测试在再认证创建时断言 403 并核对原绑定未变；Google 无可信邮箱的 mock 身份按现行返回显示“Google 账号”。均保留安全拒绝断言，未为通过放宽策略。新增 LIVE 测试对匿名取消、退出后取消分别严格断言 ANONYMOUS / EXPIRED，并验证第三方回调重放失败、上游失败不回退 MOCK。

运行限制：本轮未发送真实短信或邮件，未使用真实 Google/GitHub 授权。独立工作树的忽略 `.dev.vars` 配置 LOCAL/LIVE Auth 8788 和 Club 3000；服务启动前仍需确认 Auth 运行的是上述版本、已应用迁移并登记客户端。没有启动或改写现有真实数据库。

### Club 登录入口调整（2026-11-13）
- **CLUB-LOGIN-04** 顶部提供账号登录（邮箱或已绑定手机号与账号密码）、邮箱验证码登录、手机验证码登录；第三方按钮保持原位。忘记密码在密码框下方靠左，注册独立入口保留。邮箱验证码只登录已验证且有效的已有账号，不自动创建账号。
- Auth 新增 LOGIN/ACCOUNT_PASSWORD 和 LOGIN/EMAIL_CODE 合同；Club 只通过 BFF 消费，密码校验、身份绑定判断及验证码验证仍由 Auth 负责。0017 迁移保留事务、证明及外键；本地存量副本核验通过。
- 证明：`scripts/test-account-live-login.mjs` 的 CLUB-LOGIN-04 覆盖邮箱验证码（含错误验证码）、邮箱/手机号密码、错误密码和解绑后的拒绝。合同快照暂对应 Auth 未提交工作树扩展，合并前须固定最终提交。

2026-11-13 用户修订 CLUB-LOGIN-04：Club 仅展示邮箱密码、手机验证码两个登录页签；邮箱输入不接受手机号。删除邮箱验证码登录的 API 合同及后端分支，注册/绑定/找回密码仍保留邮箱验证。测试改为断言 LOGIN/EMAIL_CODE 被拒绝。前次 ACCOUNT_PASSWORD 接口仍保留，但 Club 不使用。

2026-11-13 用户再次明确 CLUB-LOGIN-04：密码页签名称改为“账号密码”，允许邮箱或已绑定手机号（大陆 11 位号码规范化为 +86），调用已有 ACCOUNT_PASSWORD 接口；仍不支持邮箱验证码登录。

- **CLUB-LOGIN-05** 手机验证码页不显示邮箱注册。验证后由 Auth 自动注册新手机号；已登录但未设置密码的手机号账号进入设置/确认密码步骤，有密码则直接完成登录。是否需要设置由 Auth MeView.passwordEnabled 判断，通过已有会话授权 CHANGE_PASSWORD，刷新仍能继续引导。API 回归在 `scripts/test-account-live-login.mjs`，浏览器证明在账号租户/订阅夹具的 CLUB-LOGIN-05。

### 2026-11-15：统一验证码登录与首次注册（取代此前 CLUB-LOGIN-04/05）

- **CLUB-LOGIN-04** 三个入口为账号密码、邮箱验证、手机验证，取消单独邮箱注册入口；Google/GitHub 保留。邮箱与手机号均可使用账号密码。
- **CLUB-LOGIN-05** Auth 验证邮箱/手机号后，已有账号直接登录；新账号原子创建用户和已验证身份并登录，不强制设置密码。密码可在账号管理中设置；未设置密码的账号仍可验证码登录，不能凭任意密码登录。
- **CLUB-LOGIN-06** 密码登录调用 `/api/v1/auth/login/password`；验证码登录调用 `/api/v1/auth/verification-codes` 与 `/api/v1/auth/login/code`。浏览器只接收 `verificationId`，发起证明、PKCE 和 token 交换留在 BFF。管理、找回密码和第三方授权使用独立用途。
- 证明：`scripts/test-account-live-login.mjs` 覆盖首次验证前无身份、错误验证码、跨浏览器、重发旧编号、重复提交、过期、新账号无密码直接登录，以及已有账号和密码登录。`scripts/test-account-authentication.mjs` 覆盖找回密码、第三方、绑定与再次验证。本轮未重新运行浏览器布局验收。
