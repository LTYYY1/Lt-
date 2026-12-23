# 中国物产 V2.4.1 · 哈达铺当归版

[甘肃风物志 · 启动与内容维护](./V2.4-启动与内容维护.md)

## 历史说明 V2.3.1

[三账号本机演示与启动说明](./V2.3.1-演示账号说明.md)

本轮启动和新增功能见 [V2.3.1 使用说明](V2.3.1-使用说明.md)。

请先阅读 [启动与使用](V2.3-启动与使用.md)。下方保留前版资料。

# 中国物产发现平台

从节气和地方出发，发现各地特色物产、产地和真实生产者。这不是商城，也不把审核通过说成实地核验。

当前封存版本是 **V2.0.1**。代码在 `apps/web`（Nuxt 4）。工作基线是试点分支，不要对着正式 `main` 改。

## 在自己电脑上运行

需要 **Node.js 22 或 24**，以及 **pnpm 10**。锁定文件是 lockfile 9，pnpm 8 读不了。这台封存环境用的是 Node v22.24.0、pnpm 10.15.1。如果电脑上的全局 pnpm 仍是 8.15.5，请用下面的 corepack 临时换成 pnpm 10，不要改锁定文件。

```bash
corepack enable
corepack prepare pnpm@10.15.1 --activate
cd apps/web
pnpm install --frozen-lockfile
pnpm dev
```

浏览器打开 http://127.0.0.1:3000 。

其他命令（都在 `apps/web` 目录里执行）：

```bash
pnpm test      # 自动化测试。没有 DATABASE_URL 时，生产 Postgres 那一项会跳过
pnpm build     # 构建。没有数据库地址时，迁移脚本会跳过
pnpm preview   # 用构建结果在 127.0.0.1:3000 预览
```

没有 `DATABASE_URL` 时，业务数据放在本机文件库 `apps/web/.data/pglite`。上传的图片和视频放在 `apps/web/.data/media`。这两个目录不会提交到 Git。

密钥放在 `apps/web/.env`（从 `apps/web/.env.example` 复制）。不要把真实密钥、口令或初始化授权写进仓库。

## 文档

| 文件 | 内容 |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 技术架构和目录 |
| [DATABASE.md](./DATABASE.md) | 数据库和数据关系 |
| [API.md](./API.md) | 主要接口 |
| [FRONTEND-GUIDE.md](./FRONTEND-GUIDE.md) | 页面、组件、样式和图片，给后续视觉升级用 |
| [BACKUP-RESTORE.md](./BACKUP-RESTORE.md) | 备份、恢复和环境变量 |
| [CHANGELOG.md](./CHANGELOG.md) | 版本记录 |
| [TODO.md](./TODO.md) | 还没做完的事 |

更早的阶段说明仍在 `PROJECT_HANDOFF.md`、`PROJECT_STATUS.md` 和 `apps/web/docs/`。以本目录这几份 V2.0.1 文档为准。
