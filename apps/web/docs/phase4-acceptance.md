# 第四阶段验收清单：全国物产发现与消费者体验

2026-12-14 更新：第四阶段框架已合并进试点分支 `cursor/liaoning-discovery-publish-b453`，提交 `936f2d535cb8fb7d00590320a91d56e2370fadbe`（PR #5）。下面「PR 待验收，未合并」是合并之前的原记录，保留不改写。

本轮继续完善在新的工作分支上，目标仍是试点分支，不合并、不发布、不改 `main`。

## 2026-12-14 体验与首批档案

做了：

- 首页首屏放可阅读物产；本周发现不使用「资料待补」卡片。
- 详情页统一成阅读结构。没有产地、生产者和生产记录时，合成一段说明。
- 省域、节气、专题把可读档案放前面，草稿改为名单。
- `/jijie` 保留，并说明它是辽宁试点月份日历，`/jieqi` 是全国节气。
- 产地列表改为省份、类型、名称。手机导航改为四列。404 改为中文站点页。
- 首批 10 条阅读档案：`apps/web/app/data/featured-archives.json`。公开资料整理，草稿，DEMO。没有图片、产地关联或生产者。

没有做：

- 没有把其余全国样例逐条写成同样深度。
- 没有新建真实产地、生产者、供应或实拍。
- 没有对照官方历书，没有高德 Key，没有生产库，没有真机。

---

分支：`cursor/phase4-national-discovery-aae1`，基于 `cursor/liaoning-discovery-publish-b453`。PR 待验收，未合并，未发布。

## 做了什么

- 品牌与视觉：中国物产，暖纸色、墨绿与柿红点缀，不再有辽宁试点标识；首页不再使用外链风景图。
- 首页：全国主视觉与二十四节气环 → 此刻时令 → 跨省同类物产对照 → 专题 → 省份示意图 → 地图探索 → 辽宁深度样例（压缩成一个模块）→ 生产者 → 我的收藏。
- 省域：`/shengfen`、`/shengfen/:adcode`。省份示意图只是示意方块，不是地理边界；不用省名当作 adcode，不足六位的代码返回 404。
- 节气时令：`/jieqi`。节气日期由太阳黄经算法推算并标为「推算 · 未核实」。时令物产来自物产自己的产季月份与节气所在月份的交集；`seasonStatus = unknown` 的不入选。没有编写任何物候或习俗说明。
- 专题：`/zhuanti`、`/zhuanti/:slug`，六个专题，物产 id 显式列出并有测试。
- 物产发现：`/wuchan` 升级为全国列表，可按省份、品类、本月产季、关键词筛选。
- 物产详情：消费者语言；来源单独一个短标签，详细的来源、发布状态、数据模式与行政区划代码折叠在「资料说明」里；同类物产跨省对照；产季对应的节气；生产过程空状态；产地与生产者仍只读显式关联。
- 收藏、关注、分享：保存在本机浏览器，不登录、不同步，页面上有明确说明；分享用系统分享或复制链接。
- 扩展点：见 `producer-extension-points.md`。

## 数据真实性

- `national-catalog-seed.json` 为 39 种编辑选录的全国知名物产样例，全部 `DEMO / draft / DEMO`，产季为 `estimated` 或 `unknown`，`originIds`、`producerIds`、`sources` 为空，没有任何媒体。它们不是官方名录，不代表任何生产者在产或有货。
- 没有编造真实产地、生产者、供应或生产视频。
- 辽宁试点目录、产地档案和生产者种子没有改动。

## 验证结果

| 项目 | 结果 |
| --- | --- |
| `pnpm test`（含新增 12 项） | 通过 |
| `nuxt build` | 通过 |
| 阶段一至三路由回归：`/chandi/211100` 200、`/chandi/211` 404、`/chandi/panjin` 301→`/chandi/211100`、`/chandi/origin/demo-pj-rice-region` 200、`/wuchan/ln-pj-rice` 200、`/weihu/chandi` | 见 PR 说明 |
| 桌面与手机视觉与交互走查（Playwright） | 完成，截图在 PR 说明中列出 |
| 真实高德底图上的下钻 | 未验证：云端没有 Key，底图为缺 Key 空态，省份入口由示意图承担 |
| 生产 Postgres 与重新部署后的数据留存 | 未验证，与第三阶段相同 |
| `pnpm build` 里的 `scripts/migrate.mjs` | 未运行（需要数据库） |

## 已知限制

- 全国样例每省只有 1 至 4 条，产季与产区尚未逐条核实。
- 没有账号体系，收藏与关注不能跨设备。
- 地图缺 Key 时，文案已面向消费者，但仍不能下钻；这是环境限制，不是功能完成。

## 验收修复（PR #5 第二轮）

### 修复项与修改文件

1. 节气跨年。`solarTermTimeline().yearTerms` 现在是「以最近一次立春为起点的连续 24 个真实节气实例」，而不是日历年节气。1 月初当前节气是上一年冬至时，节气环中只有一个冬至（上一年 12 月），小寒、大寒是当年的；高亮、日期、年份来自同一个实例（按日期匹配，不再只按名字）。节气窗口月份改用 `termWindowOfInstance`（按实例日期），不再按名字取最早的同名节气。
   - `app/utils/solarTerms.ts`、`app/components/SolarTermRing.vue`（新增 `currentDate`，环中显示年份）、`app/pages/index.vue`、`app/pages/jieqi.vue`、`app/composables/useNational.ts`、`app/pages/wuchan/[id].vue`
2. `/wuchan` 的「本月」。改用北京时间自然月份 `beijingMonth()`，不再用当前节气开始月份；筛选函数 `inSeasonInMonth` 只看自然月，节气窗口逻辑（`productsForTerm` 等）不变。
   - `app/pages/wuchan/index.vue`、`app/utils/seasonText.ts`、`app/utils/solarTerms.ts`、`app/composables/useNational.ts`
3. 首页收藏加载状态。三种状态：读取中显示「正在读取本机收藏…」；读完有收藏显示列表；读完确实为空才显示「还没有收藏」；本机存储不可用显示明确提示。新增 `readInteractions`，区分「存储为空」与「存储不可用」（访问 `localStorage` 抛错、不存在、读取抛错）。
   - `app/pages/index.vue`、`app/composables/useInteractions.ts`、`app/utils/interactionStore.ts`
4. 物产详情区域措辞。新增 `app/utils/productRegion.ts`，详情页不再出现「产自」「大致产在」「产区」。DEMO 样例使用「常见关联区域」「编辑选录的区域参考……不是已核实的产地」；公开资料记载使用「资料记载区域」；登记类使用「登记所在区域」。页面加一条说明：行政区划、常见产区参考、真实产地档案、具体生产者是不同的事。没有自动创建任何产地、生产者或生产关系；辽宁的显式产地与生产者关联读取逻辑没有改动。省域页一处「产区与产季」同步改为「区域与产季」。
   - `app/utils/productRegion.ts`、`app/pages/wuchan/[id].vue`、`app/pages/shengfen/[adcode].vue`

### 测试结果

| 项目 | 结果 |
| --- | --- |
| `pnpm test` | 34 项，33 通过、1 项需要 DATABASE_URL 的原有数据库测试按设计跳过、0 失败 |
| 新增覆盖 | 冬至当天、12 月 31 日、1 月 2 日、1 月 4 日（小寒前）环内实例唯一且同年；小寒后换环；冬至窗口为 12 月与 1 月；北京时间月份在 12/31 与 1/1、6/30 与 7/1、2/28 与 3/1 的交界；自然月筛选与节气窗口互不影响；`readInteractions` 的空、坏数据、不可用三态；首页三态模板顺序；区域措辞不出现「产自」 |
| `nuxt build` | 通过 |
| 浏览器回归（Playwright，桌面 1280x800 与手机 390x844，生产构建） | 通过，无控制台错误、无水合告警、无意外 HTTP 错误 |
| 回归路由（均 200） | `/`、`/jieqi`、`/wuchan`、`/wuchan?season=1`、`/wuchan/cn-yantai-apple`、`/wuchan/ln-pj-rice`、`/zhuanti`、`/zhuanti/apple-map`、`/shengfen`、`/shengfen/370000`、`/shengfen/210000`、`/chandi/origin`、`/chandi/211100`、`/chandi/origin/demo-pj-rice-region`、`/shengchanzhe`、`/weihu/chandi`、`/jijie`、`/shoucang` |
| 1 月初跨年场景 | 用固定时间 2027-01-02（北京时间）跑生产构建：节气环中心为「冬至 · 2026年12月22日起 · 3 天后 小寒」，只有一个高亮；节气页默认选中 2026 年冬至；`/wuchan?season=1` 显示「仅看 1 月产季」，结果 12 条，与数据中 1 月产季的条数一致（12 月产季为 14 条，没有混入） |
| 收藏三态 | 已有收藏时不出现「还没有收藏」（用 MutationObserver 记录整个加载过程）；无收藏时读完才显示空状态；`localStorage` 访问抛错时显示存储不可用提示 |

截图与视频（云端 VM）：`/opt/cursor/artifacts/phase4/fix1/`、`/opt/cursor/artifacts/phase4-fix1-jan-cross-year-regression.webm`。

### 尚未验证的环境项

- 真实高德底图下钻：云端无 Key，未验证。
- 生产 Postgres、重新部署后的数据留存、`scripts/migrate.mjs`：未验证，本轮没有改数据库结构，也没有执行任何迁移。
- 1 月初场景是用伪造时钟（服务端与浏览器同时固定为 2027-01-02）验证的，不是真实日期；节气日期仍是推算值，未与官方历书核对。
- `nuxt dev` 下，如果浏览器 `localStorage` 访问被禁用，Vue Devtools 自身会报错，导致页面停在读取中；这是开发模式下的现象，生产构建中已验证提示正常显示。
- 全国样例仍全部是未核实的 DEMO 数据。

### 第三轮小修复：保存阶段的存储异常保护

- 问题：`useInteractions().toggle()` 保存时直接访问 `window.localStorage`，如果访问该属性本身抛异常（例如被浏览器策略禁用），点击收藏会报未处理异常。
- 修复：新增 `writeInteractions(getStorage, items)`，把「获取 localStorage」与「写入」都放进异常保护；失败时返回 `false`，`toggle()` 据此更新 `storageOk`，按钮变为禁用并提示「本机存储不可用」。读取（`readInteractions`）与保存现在统一通过 `() => window.localStorage` 惰性获取。正常浏览器下收藏、取消收藏、刷新后保留的逻辑不变。
- 修改文件：`app/utils/interactionStore.ts`、`app/composables/useInteractions.ts`、`tests/phase4-national.test.mjs`。
- 测试：`pnpm test` 36 项，35 通过、0 失败、1 项需要 `DATABASE_URL` 的原有数据库测试按设计跳过。新增覆盖：存储获取抛 `SecurityError`、存储为空、`setItem` 抛错均返回 `false`，正常存储可写可读；并检查组合函数中不再直接访问 `window.localStorage`。`nuxt build` 通过。
- 浏览器验证（生产构建）：正常情况下收藏、刷新后仍保留、取消后本机记录为空；随后让 `window.localStorage` 访问开始抛异常再点击收藏，无任何控制台错误或未处理异常，按钮被禁用并提示存储不可用。截图 `/opt/cursor/artifacts/phase4/fix1/storage-denied-on-click.png`，视频 `/opt/cursor/artifacts/phase4-fix2-storage-denied-on-click.webm`。
- 未验证项同上一节，没有变化（高德真实底图、生产 Postgres 与迁移、节气历书核对）。
