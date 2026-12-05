# WORK-09 / CLUB-09 切换与联合验收

状态：2026-11-05，产品旧入口关闭、旧凭据隔离和合成数据联合演练已完成。没有读取真实 Home、数据库或浏览器凭据，没有部署、执行生产迁移或接入真实外部服务。

## 当前行为

Club 顶栏、窄屏菜单和页尾的「我的账号」均进入 `/account`，未登录时由账号页进入 `/login`。两端使用各自产品内表单和同一个中央账号；既有登录状态不自动沿用。

Club 的 `/api/auth` 及其所有子路径返回 `410 AUTH_ENTRY_RETIRED`；`/api/auth-options` 的 GET 同样返回 410，其余未提供的方法由框架拒绝。旧注册、登录、改密、绑定、退出和提供方回调不能继续创建另一套账号。处理器不读取请求凭据、不调用数据库、不重定向凭据正文。中央配置缺失返回配置错误，不能恢复 Better Auth。

旧 user、account、session 和 notes 记录继续保留。旧 Cookie 不作为中央身份；通过审核映射后，新留言仍使用原本地 user ID。未知密码和未经验证的旧邮箱不自动升级为可用凭据，同邮箱不构成归属证明。详见[业务身份映射](BUSINESS-IDENTITY-MIGRATION.md)。

Work 复用现有中央会话独立命名和 Host 验证机制，不新增 personal 凭据读取器。旧 SecretStore 项、native capability 和浏览器 Cookie 不能恢复中央登录，旧回调与重启前事务句柄不能完成登录；新登录加密持久化，重启在线核验，刷新不增加用户活动。普通退出只结束当前登录，全部退出由中央撤销后续受保护访问。

Work 的登录、换号、离线、退出、退租户及切换回退均保留 Home、本地项目、内容和 `LOCAL_PERSON_ACTOR_ID`。没有将本机内容上传或迁入租户共享空间。

## 当前验证

账号集成使用 `lib/account/contracts/snapshot.json` 指定的 Auth 提交。先按 Auth 仓库的 account-fixture 流程构建测试 WASM。将 `MOLIS_AUTH_SOURCE` 设为该检出的绝对路径，按 Club 的 development-checks 工作流验证账号、会话、组织、业务身份和打包路由。浏览器回归还需要将 `MOLIS_WORK_SOURCE` 指向含已构建 test-kit 的 Work 检出。

`scripts/test-account-cutover.mjs` 需要 Work Host 和 Club 都接入当前 Auth 契约。它通过临时 D1 的本地客户端和邮箱注册创建测试身份，核对跨产品资料、团队成员、会话隔离、留言映射和本地 Home 保留。旧 Auth 的迁移和回退工具已经退役。2026-11-05 的跨端验收结果仅适用于当时的版本。
