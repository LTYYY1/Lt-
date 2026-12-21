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

主要路由：`/` · `/wuchan` · `/shengfen` · `/shengfen/:adcode` · `/jieqi` · `/zhuanti` · `/zhuanti/:slug` · `/shoucang` · `/jijie` · `/chandi/:city` · `/chandi/origin` · `/shengchanzhe` · `/laiyuan` · `/weihu/chandi` · `/denglu` · `/zhuce` · `/gongzuo` · `/yunying` · `/zhuti/:id` · `/jidi/:id`

V2 的账号、生产者工作台、运营后台和数据说明见 `apps/web/docs/v2-platform.md`。工作基线仍是试点分支，不要对着正式 `main`。

产地档案的存储、维护入口和验收方式见 `apps/web/README.md`。

## 如何续接

后续 Agent 或维护者先读仓库根目录的两份长期档案，再改代码：

- [`PROJECT_HANDOFF.md`](./PROJECT_HANDOFF.md)：产品原则、已完成的第一至第三阶段、数据模型，以及可复制的启动指令
- [`PROJECT_STATUS.md`](./PROJECT_STATUS.md)：当前分支、提交和尚未验证的环境事项

工作基线是试点分支 `cursor/liaoning-discovery-publish-b453`，不是正式 `main`。
