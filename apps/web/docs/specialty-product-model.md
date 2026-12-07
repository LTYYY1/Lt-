# 特色物产数据模型（Phase 2）

> 仓库书面模型 · 与 `app/types/specialtyProduct.ts`、`app/data/liaoning-catalog-seed.json` 对齐  
> 基线：`docs/phase2-specialty-produce-design.md`（项目 Context）· 产品蓝图 V2.0  
> 试点：辽宁省 DEMO · 筛选主键 = 行政区划 adcode（GB/T 2260 六位码）

## 1. SpecialtyProduct

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 稳定业务 ID |
| `name` | string | 名称 |
| `categoryId` / `categoryName` | string | 品类体系节点 |
| `categoryPath` | string | 展示路径（如 `果蔬·浆果`） |
| `variety` | string \| null | 品种 |
| `seasonMonths` | number[] | 上市/季节参考月（≠ 生产者可售） |
| `seasonStatus` | `sourced` \| `estimated` \| `unknown` | 季节核验状态 |
| `summary` / `detail` | string | 简介 / 详情 |
| `provinceAdcode` / `cityAdcode` / `countyAdcode` | string / null | **筛选主键** |
| `provinceName` / `cityName` / `countyName` | string / null | 展示名 |
| `originIds` | string[] | 产地关联（本阶段为空） |
| `producerIds` | string[] | 生产者关联（本阶段可空；UI 样例链路由既有 producers seed 反查） |
| `sourceType` | 见 §3 | 互斥来源类型 |
| `sourceNote` / `sources[]` | | 出处说明与链接 |
| `recordStatus` | `draft` \| `published` \| `archived` | 发布状态 |
| `dataMode` | `DEMO` \| `PRODUCTION` | 与 MAP_MODE 对齐；DEMO 不计正式统计 |
| `catalogNotes` | string \| null | 名录/地标公开备注（非核验断言） |

## 2. Category

| 字段 | 说明 |
|------|------|
| `id` | 稳定 ID（如 `cat-fruit-berry`） |
| `name` | 显示名 |
| `parentId` | 可空；树形可全国扩展 |
| `sort` | 排序 |
| `mapFilterGroup` | 地图粗筛桶：`果蔬` / `水产品` / `粮油` / `加工` / null |

数据文件：`app/data/liaoning-categories.json`。

## 3. SourceType（全链路强制标签）

`DEMO` | `PUBLIC_SOURCE` | `PRODUCER_SUBMITTED` | `PLATFORM_VERIFIED`

辽宁种子目录当前 **全部** `DEMO` + `dataMode=DEMO`。UI 凡展示物产须带标签，禁止无标签混排。

## 4. 预留关系

- `product_origin_relation` / `originIds`：真实产地阶段填充  
- `producer_product_relation` / `producerIds`：真实生产者阶段填充  

详情页「真实产地」位：无 `originIds` → 诚实空态「待补充」；**禁止**用上级城市或其他区县物产顶替。

## 5. 过滤规则

1. 地图选中 adcode（省/市/县）驱动概览与列表。  
2. 省：`provinceAdcode`；市：`cityAdcode`；县：`countyAdcode` **精确匹配**（无县码条目不在区县视图出现）。  
3. 名称字段仅展示，不作长期过滤主键。

## 6. 实现入口

- 类型：`app/types/specialtyProduct.ts`  
- 目录服务：`app/services/product/ProductCatalogService.ts`（按 adcode / 品类过滤）  
- Map 门面扩展：`app/services/map/MapDataService.ts`  
- 种子：`app/data/liaoning-catalog-seed.json`（与 `data/` 副本同步）

## 7. 来源与局限

- 行政区划代码依据国家标准行政区划代码（六位）公开体系；与高德 DistrictLayer adcode 对齐使用。  
- 物产条目优先来自辽宁省农产品区域公用品牌名单等公开目录（见 seed `meta.primaryCatalogSource`）；**不编造官方产量/面积统计**。  
- 季节多为 `estimated` / `unknown`，UI 须标待核验。
