# 辽宁物产发现（Lt-）

GitHub 镜像仓库，用于 `cursor-cloud publish-app` 发布消费者发现站。

## 应用

- 路径：`apps/web`（Nuxt 4）
- 种子：59 种物产 / 14 城 / 12 样例生产者

```bash
cd apps/web
pnpm install
pnpm dev
# http://127.0.0.1:3000
```

主要路由：`/` · `/wuchan` · `/jijie` · `/chandi/:city` · `/chandi/origin` · `/shengchanzhe` · `/laiyuan` · `/weihu/chandi`

产地档案的存储、维护入口和验收方式见 `apps/web/README.md`。
