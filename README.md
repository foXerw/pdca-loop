# PDCA Loop · 个人计划与回顾

把计划拆成今天能做的事。选择每日、每周或自定义节奏，记录进展，按周、月、季回顾。为单个计划写下的「下期调整」可以直接带入任务表单，确认后再添加。

![今日概览](docs/screenshots/home.png)

[手机布局](docs/screenshots/mobile.png) · [计划详情](docs/screenshots/detail.png) · [重构验收记录](docs/verification.md) · [原始产品设计](docs/superpowers/specs/2026-07-06-plan-track-summarize-design.md)

## 本地运行

推荐 Node.js 24 和 npm。项目使用 Next.js 16 App Router、React 19、TypeScript、Tailwind CSS 4、Prisma 7 和本地 SQLite。

```sh
npm ci
node -e "const fs = require('node:fs'); if (!fs.existsSync('.env')) fs.copyFileSync('.env.example', '.env')"
npm run setup
npm run dev -- --hostname 127.0.0.1
```

访问 [本地首页](http://127.0.0.1:3000)。首次进入为空库，可从模板开始。个人版固定使用 `single-user`，无需登录。能访问此服务的人都可以查看和修改同一份数据，请仅在本机或有访问控制的私有环境中使用。

`npm run setup` 依次生成 Prisma Client、部署待执行迁移、创建缺失的个人账户。它可以重复执行。仅在修改数据模型、需要创建新迁移时使用 `npm run db:migrate`。

### 从旧版升级

1. 停止服务，备份 `DATABASE_URL` 对应的完整 SQLite 数据库，保留原有 `.env`。
2. 使用新版源码运行 `npm ci` 和 `npm run setup`。如需生产构建，运行 `npm run build`，再用 `npm run start -- --hostname 127.0.0.1` 启动。
3. 检查计划、打卡和回顾。旧数据只保留任务最后状态，升级时每个已完成任务用原 `updatedAt` 补记一次。更早的循环记录无法还原。重复的历史通知保留，重复的设备订阅按用户及地址合并为最近一条。
4. 若要回退，停止服务，恢复同一时刻的代码和数据库备份。

## 使用规则

- **今日**展示进行中计划的当天到期任务和本周期未完成的循环任务。新建一次性任务默认今天到期，清空日期后只在计划内显示。首页支持直接添加和勾选，撤销可在计划详情操作。
- **计划**支持按状态查看并恢复。目标值、截止日、重复节奏独立组合。每次打卡的数值累加为总进度。每日连续天数按日期去重，每周次数允许同日多次。当前周期尚未达标时保留上一周期的连续记录。
- **回顾**从本周一、当月首日或本季首日至打开表单时统计。新建、到期、完成的任务及活跃循环任务按任务去重，本期完成过一次即算完成。不同计划的单位可能不同，数值变化只在单计划范围展示。更换周期或范围后，先点「重新预填」再写正文。
- **日期**按服务器进程的本地时区划分，周一开始新一周。设置页显示所用时区。跨地区部署可在启动进程前指定 `TZ`，例如 `Asia/Shanghai`。里程碑在目标日结束后才会逾期。

## 通知和 PWA

默认每天 20:00 起检查。每日待办、每日连续打卡风险按天去重。每周打卡风险及周回顾按周去重。未写周回顾时从设置的触发日开始提醒，默认周日。站内通知不依赖浏览器授权。

| 设置项 | 用途 |
| --- | --- |
| `DATABASE_URL` | 开发默认 `file:./dev.db`。自托管时使用可写且持久化的 SQLite 文件 |
| `REMINDER_SCAN_INTERVAL_MS` | 默认每 60000 毫秒检查一次，设为 0 可关闭内置调度 |
| `CRON_SECRET` | 外部调度器令牌。空值禁用接口，生产环境使用独立随机值 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`、`VAPID_SUBJECT` | 浏览器推送公钥、私钥和联系地址。公钥需在构建前设置 |
| `WEB_PUSH_HOSTS` | 可选，额外信任的 HTTPS 推送服务主机名，用逗号分隔 |

**外部调度**可使用 `GET /api/cron/reminders`，传入 `Authorization: Bearer <CRON_SECRET>`。旧版 `?secret=` 仍可用，建议切换到请求头，减少 URL 日志记录令牌的可能。使用外部调度时可关闭内置计时器。

**浏览器推送**可用 `npx web-push generate-vapid-keys` 生成密钥。配置好后重建并启动应用，到「设置」授权。默认允许的主机见 [push.ts](src/lib/server/actions/push.ts)。安装 PWA 使用站点清单和 Service Worker，当前未提供离线数据同步。

## 提交前验证

```sh
npm run check
npx playwright install chromium --only-shell
npx playwright install firefox
npm run test:e2e
npm run test:e2e -- --browser=firefox
```

- `check` 串行执行零警告 ESLint、Next 路由类型生成与 TypeScript、Vitest、生产构建。
- `npm test` 使用独立的 `test.db`，每轮只执行一次迁移。集成测试会清空此测试库，切勿把个人数据放进去。迁移兼容性测试另用内存 SQLite 构造旧版数据。
- Playwright 启动生产构建，使用 `127.0.0.1:3217` 和 `.next/` 下独立的临时数据库。截图和失败轨迹在 `test-results/`。修改源代码后需先重新构建。
- [GitHub Actions](.github/workflows/check.yml) 使用 Node.js 24，在上海、纽约时区执行测试，并运行 Chromium 和 Firefox 浏览器流程。

## 开发入口

| 路径 | 责任 |
| --- | --- |
| [src/lib/rules](src/lib/rules) | 日历边界、连续打卡、进度、回顾及提醒规则 |
| [src/lib/server/actions](src/lib/server/actions) | 数据访问、归属校验、事务和提醒去重 |
| [src/lib/server/forms.ts](src/lib/server/forms.ts) | Zod 表单解析与可预期的错误处理 |
| [src/app/actions.ts](src/app/actions.ts) | Next Server Actions、缓存刷新和跳转 |
| [src/app/ui](src/app/ui) | 计划卡片、进度、任务、导航与通知组件 |
| [prisma/migrations](prisma/migrations) | 版本化数据库迁移 |

修改 Next.js 相关代码前，先阅读 `node_modules/next/dist/docs/` 中对应版本的指南。
