# 特色物产数据模型（Phase 2）

> 仓库书面模型 · 与 `app/types/specialtyProduct.ts`、`app/data/liaoning-catalog-seed.json` 对齐  
> 基线：项目 Context `docs/phase2-specialty-produce-design.md` · 产品蓝图 V2.0  
> 试点数据：辽宁省 DEMO（模型按**全国扩展**设计，不按辽宁 seed 塑形）  
> 筛选主键 = 行政区划 adcode（GB/T 2260 六位码）；名称仅展示

## 1. SpecialtyProduct

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 稳定业务 ID |
| `name` | string | 名称 |
| `categoryId` / `categoryName` | string | 品类体系节点（可全国树扩展） |
| `categoryPath` | string | 展示路径（如 `果蔬·浆果`） |
| `variety` | string \| null | 品种 / 品系（全国可填；可空） |
| `seasonMonths` | number[] | 上市/季节参考月（≠ 生产者可售） |
| `seasonStatus` | `sourced` \| `estimated` \| `unknown` | 季节核验状态 |
| `summary` / `detail` | string | 简介 / 详情（勿与 catalogNotes 重复） |
| `provinceAdcode` / `cityAdcode` / `countyAdcode` | string / null | **筛选主键** |
| `provinceName` / `cityName` / `countyName` | string / null | 展示名 |
| `originIds` | string[] | **显式**产地关联；禁止名称/上级行政区自动关联 |
| `producerIds` | string[] | **显式**生产者关联；禁止 producers-seed 反查补空 |
| `sourceType` | 见 §3 | 维度 1：来源类型 |
| `sourceNote` / `sources[]` | | 出处说明与链接（来源追溯） |
| `recordStatus` | `draft` \| `published` \| `archived` | 维度 2：发布状态 |
| `dataMode` | `DEMO` \| `PRODUCTION` | 维度 3：数据模式 |
| `catalogNotes` | string \| null | 名录/地标公开备注（非核验断言） |
| `media` | `MediaAsset[]` | 影像/媒体；空 = 无产地实拍 |

### 1.1 MediaAsset（全国可扩展）

| 字段 | 说明 |
|------|------|
| `id` / `kind` / `role` / `url` | 资源标识与地址（`image` \| `video` \| …；`cover` \| `gallery` \| `origin_field` …） |
| `isFieldCapture` | 仅在主张/核验为产地实拍时为 true；库存图/示意素材必须 false |
| `caption` / `attribution` / `licenseNote` | 说明与许可 |

UI 规则：仅当存在 `isFieldCapture=true` 的媒体时展示实拍；否则中性占位并标明「示意占位 · 非产地实拍」，**禁止**用 Unsplash 等通用素材冒充完整感。

## 2. Category

| 字段 | 说明 |
|------|------|
| `id` | 稳定 ID（如 `cat-fruit-berry`） |
| `name` | 显示名 |
| `parentId` | 可空；树形可全国扩展 |
| `sort` | 排序 |
| `mapFilterGroup` | 地图粗筛桶：`果蔬` / `水产品` / `粮油` / `加工` / null |

数据文件：`app/data/liaoning-categories.json`（辽宁 DEMO 首批节点）。

## 3. 三个独立运营维度（禁止混用 / 互推）

| 维度 | 字段 | 含义 | 不得替代 |
|------|------|------|----------|
| 来源 | `sourceType` | 记录如何获得（DEMO / 公开整理 / 生产者提交 / 平台已核验） | 不得代替 `recordStatus` 或 `dataMode` |
| 发布状态 | `recordStatus` | 编辑生命周期（draft / published / archived） | 不得由 `sourceType=DEMO` 推导 |
| 数据模式 | `dataMode` | DEMO vs PRODUCTION 隔离；DEMO 不计正式统计 | 不得与来源标签合并为一个徽章 |

UI 必须分开展示三个徽章/字段；筛选可分别约束。辽宁种子当前恰好三者常同为 DEMO/draft/DEMO，仍是**三列独立赋值**，不是同一概念。

`sources` / `sourceNote` 继续承担可点击追溯，与 `sourceType` 标签并存。

## 4. 预留关系（真实关联，禁止自动）

- `product_origin_relation` / `originIds`（可附 `media[]`）：真实产地阶段填充  
- `producer_product_relation` / `producerIds`：真实生产者阶段填充  

详情页：

- 无 `originIds` → 「待补充」；**禁止**用上级城市或其他区县物产顶替  
- 无 `producerIds` → **不展示任何生产者**；禁止用 `liaoning-producers-seed.json` 的 `products.includes` 反查挂样例/虚构主体  

市级 `/chandi/[slug]` 仅为按 **cityAdcode** 过滤的 DEMO 目录入口，**不是**真实产地页。

## 5. 过滤规则

1. 地图与运营路径均以 adcode 为筛选主键（省 / 市 / 县精确匹配）。  
2. 区县无 `countyAdcode` 匹配 → 诚实空态；不用上级城市列表顶替。  
3. `cityName` / slug 仅用于展示与路由解析；解析后必须落到 adcode 再过滤。

## 6. 实现入口

- 类型：`app/types/specialtyProduct.ts`  
- 目录服务：`app/services/product/ProductCatalogService.ts`  
- Map 门面：`app/services/map/MapDataService.ts`  
- 城市 adcode 表：`app/utils/cities.ts`  
- 种子：`app/data/liaoning-catalog-seed.json`

## 7. 来源与局限

- 行政区划代码：国家标准行政区划代码公开体系；与高德 DistrictLayer adcode 对齐。  
- 物产条目优先来自辽宁省农产品区域公用品牌名单等公开目录（见 seed `meta.primaryCatalogSource`）；**不编造官方产量/面积统计**。  
- 本阶段只填充辽宁 DEMO；模型字段（品种、季节、产地、生产者、影像）按全国扩展预留。
