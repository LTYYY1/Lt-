# 备份、恢复和环境

## 环境变量

复制 `apps/web/.env.example` 为 `apps/web/.env`。这个文件已经被 Git 忽略。不要把填好的 `.env` 提交，也不要写进文档或日志。

| 变量 | 作用 | 不填时 |
| --- | --- | --- |
| `AMAP_WEB_KEY` 或 `NUXT_PUBLIC_AMAP_KEY` | 高德底图 JS Key | 地图改为省份名单，页面写明还没有配置密钥 |
| `AMAP_SECURITY_CODE` 或 `NUXT_PUBLIC_AMAP_SECURITY_CODE` | 高德安全密钥。2021 年后的 Key 通常必须配对 | 底图脚本可能加载失败或空白，页面改走省份名单 |
| `AMAP_WEB_SERVICE_KEY` | 服务器查询行政区边界。不要加 `NUXT_PUBLIC_` | 不能按边界下钻，省份名单仍可用。响应里不会出现这个值 |
| `MAP_MODE` | `DEMO` 或 `PRODUCTION` | `DEMO` |
| `ORIGIN_MAINTAIN_TOKEN` | 产地维护口令 | 非生产进程可用内置的本地默认口令。正式进程必须自己设置 |
| `DATABASE_URL` | Postgres 连接串 | 使用 `apps/web/.data/pglite` |
| `PLATFORM_BOOTSTRAP_TOKEN` | 一次性创建第一位管理员 | 初始化入口不能使用。用完后应从环境里删除 |

没有短信变量。不要新增一个把手机号直接标成已验证的开关。

## 依赖版本

封存时核对过：

- Node.js：本环境 v22.24.0。Node 24（例如 v24.16.0）也可以。不要用过旧的 Node 14/16。
- pnpm：10.15.1。锁定文件版本是 9。pnpm 8.15.5 不能安装这个锁定文件。
- 应用依赖见 `apps/web/package.json`：Nuxt 4.7.1、Vue 3.5、`@electric-sql/pglite` 0.6.2、`pg` 8.23。

安装、启动、构建：

```bash
corepack enable
corepack prepare pnpm@10.15.1 --activate
cd apps/web
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
pnpm preview
```

## 三类数据

**在仓库里：** 页面、接口、迁移 SQL、物产和专题的 JSON 种子、品牌氛围图、演示产地 JSON。这些会随源码压缩包和 Git 历史一起带走。

**在本机运行目录里：** `apps/web/.data/pglite`（文件数据库）、`apps/web/.data/media`（新上传的图片和视频）、`apps/web/.env`（密钥，不要打进公开压缩包）。仓库根目录的 `.data/kv` 不是业务库。

**在外部服务里：** 若部署时设置了 `DATABASE_URL`，业务行在那一台 Postgres。高德地图在高德的服务上。没有对象存储，也没有短信服务商。这次封存没有连接、也没有修改任何正式生产库。

## 源码压缩包

压缩时排除 `node_modules`、`.output`、`.nuxt`、`.data`、真实 `.env` 和密钥。解压后按上面的命令安装即可运行。种子数据在压缩包内，第一次启动会把演示产地写入新的本地文件库。

## Git 包

`git bundle` 包含全部分支和标签，用来在没有 GitHub 时恢复历史。恢复示例：

```bash
git clone <bundle 文件> lt-restored
cd lt-restored
git checkout v2.0.1-stable
```

## 业务数据备份

业务数据备份是运行目录的副本，加上迁移 SQL 的副本，不放进 Git。恢复时：

1. 先按源码压缩包装好依赖。
2. 把 `pglite` 目录放回 `apps/web/.data/pglite`。
3. 把 `media` 目录放回 `apps/web/.data/media`。
4. 自己准备 `.env`，不要从备份说明里找密钥。
5. 执行 `pnpm dev` 或 `pnpm preview`。

如果本地还没有跑过服务器，`apps/web/.data` 可能还不存在。这时仓库里的种子就是全部起始数据，第一次启动会创建文件库并导入演示产地。

每个备份文件旁边有同名的 `.sha256`。核对：

```bash
sha256sum -c <文件名>.sha256
```
