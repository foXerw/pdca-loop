# 重构验收记录

基于 `foXerw/pdca-loop` 的 `cf4c4c3`，按单人、本地 SQLite、中文浏览器界面评估。评分为本次开发自评，未进行独立评审。

| 维度 | 满分 | 自评 | 验收依据与保留项 |
| --- | ---: | ---: | --- |
| 计划、执行、回顾、调整 | 3.0 | 2.9 | 在生产构建中走完创建、打卡、任务、归档、恢复、回顾和再建任务。跨日和跨周由规则与数据库测试覆盖，未持续跨周运行 |
| 数据一致性 | 2.0 | 1.9 | 验证归属、编辑清空、未来记录过滤、并发去重、旧版升级和外键完整性。旧记录只能按最后更新时间推定完成时刻 |
| 结构和维护 | 2.0 | 1.9 | 集中日期和进度算法，拆分表单适配和持久化。批量读取计划与打卡，提醒扫描只查最近两个周期。概览仍需要读取历史打卡来计算最长连续记录 |
| 操作与界面 | 1.5 | 1.5 | Chromium 和 Firefox 均通过桌面、360 与 375 像素布局、暗色模式、表单纠错和键盘关闭通知场景。小屏验证使用模拟视口 |
| 工程验证 | 1.5 | 1.4 | 检查脚本、旧库迁移测试、双时区测试、浏览器回归和 CI 配置齐全。远程 CI 和真实推送仍待验证 |
| **合计** | **10.0** | **9.6** | **适用范围为自托管个人版** |

## 可复现结果

在 Windows、Node.js 24、npm 11 上执行。启动及依赖安装见 [README](../README.md)。

| 检查 | 结果 |
| --- | --- |
| `npm run setup` | 旧版本地开发库升级成功。测试另从四次旧迁移构造带数据的库，检查历史通知、订阅、任务和计划 |
| `npm run check` | ESLint 零警告，TypeScript 通过，上海时区 21 个文件共 131 项测试通过，Next.js 生产构建通过 |
| 进程时区设为 `America/New_York` 后运行 `npm test` | 131 项通过，包含日历边界和夏令时用例 |
| `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` | 开发数据库和模型无结构差异 |
| `npm run test:e2e` | Playwright 无头 Chromium 两条场景通过，使用隔离数据库与生产包 |
| `npm run test:e2e -- --browser=firefox` | Firefox 复测相同的两条场景通过 |

## 直接查看

- [首页](screenshots/home.png)、[手机布局](screenshots/mobile.png)、[带示例进度的计划详情](screenshots/detail.png)
- [浏览器测试步骤](../tests/e2e/workflow.spec.ts)、[业务回归测试](../tests/integration/workflow.test.ts)、[数据库升级测试](../tests/integration/upgrade.test.ts)

Web Push 发送使用模拟服务，覆盖设备去重、过期清理及暂时性错误。未使用个人推送密钥，也未向真实设备发送通知。项目保留原有单账户模式，面向公网的多用户系统需要独立的身份认证与部署评审。
