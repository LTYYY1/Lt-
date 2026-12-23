# 特色物产数据模型（Phase 2）

> 仓库书面模型 · 与 `app/types/specialtyProduct.ts`、种子 JSON 对齐  
> 基线：项目 Context `phase2-specialty-produce-design.md` · 产品蓝图 V2.0  
> 试点数据：辽宁省 DEMO（模型按**全国扩展**设计）  
> 筛选主键 = 行政区划 adcode；名称 / slug 仅展示或解析后立刻落到 adcode

## 1. SpecialtyProduct

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 稳定业务 ID |
| `name` | string | 名称 |
| `categoryId` / `categoryName` / `categoryPath` | string | 品类（可全国树扩展） |
| `variety` | string \| null | 品种（可空） |
| `seasonMonths` / `seasonStatus` | | 季节参考（≠ 可售） |
| `summary` / `detail` | string | 简介 / 详情 |
| `provinceAdcode` / `cityAdcode` / `countyAdcode` | | **筛选主键** |
| `provinceName` / `cityName` / `countyName` | | 展示名 |
| `originIds` | string[] | **显式**产地关联 |
| `producerIds` | string[] | **显式**生产者关联 |
| `sourceType` | | 维度 1：来源类型 |
| `sourceNote` / `sources[]` | | 出处追溯 |
| `recordStatus` | | 维度 2：发布状态 |
| `dataMode` | | 维度 3：DEMO / PRODUCTION |
| `catalogNotes` | string \| null | 名录备注 |

**不再**在物产上嵌套 `media[]`。影像走独立媒体实体 + 关联（§2）。

## 2. 独立媒体实体（可复用）

### 2.1 MediaRecord（`media_id`）

| 字段 | 说明 |
|------|------|
| `mediaId` | media_id |
| `mediaType` | image / video / audio / other |
| `mediaUrl` | media_url |
| `sourceType` | **媒体自身**来源（与物产 sourceType 独立） |
| `sourceUrl` | source_url |
| `capturedAt` | captured_at（ISO，可空） |
| `reviewStatus` | review_status（draft / pending_review / approved / rejected / archived） |
| `role` / `caption` / `isFieldCapture` / `attribution` / `licenseNote` / `sort` | 可选扩展 |

### 2.2 MediaLink

| 字段 | 说明 |
|------|------|
| `mediaId` | 指向 MediaRecord |
| `entityType` | `product` \| `origin` \| `producer` \| `production_record` |
| `entityId` | 当 `entityType=product` 时即为 **product_id** |
| `role` / `sort` | 可选覆盖 |

同一媒体可挂到物产、产地、生产者、生产记录。种子：`app/data/media-seed.json`（辽宁 DEMO：`media=[]`，`links=[]`）。无后台上传。

UI：仅 `isFieldCapture=true` 且已关联的媒体可作实拍；否则中性占位，禁止库存图冒充。

## 3. 三个独立运营维度

| 维度 | 字段 | 不得替代 |
|------|------|----------|
| 来源 | `sourceType` | 不得代替 recordStatus / dataMode |
| 发布状态 | `recordStatus` | 不得由 sourceType=DEMO 推导 |
| 数据模式 | `dataMode` | 不得与来源标签合并 |

媒体另有自己的 `sourceType` / `reviewStatus`，与物产三维独立。

## 4. 业务链：物产 → 产地 → 生产者

详情页是连接入口，不是单卡片展示：

1. **关联产地**：按 `originIds` 渲染结构化槽位（产地名称、adcode、关系说明、影像位）。空 →「待补充」。禁止市级目录或其他区县物产填满。  
2. **关联生产者**：只读 `producerIds` 槽位。空 →「暂无关联生产者」。禁止 producers-seed 反查。  
3. 已有 ID 时仍输出列表结构（档案可待建），不只写「已关联 N 处」。

预留类型：`OriginRecord`、`ProductOriginRelation`、`ProducerProductRelation`、`OriginRelationSlot`、`ProducerRelationSlot`。  
产地种子：`app/data/origins-seed.json`（本阶段为空）。

生产者详情「关联物产」= 反向扫描物产 `producerIds` 含该 id 的条目；**禁止** `producers-seed.products[]`。

## 5. 过滤与路由（adcode）

1. 地图 / 物产库 / 市级目录均以 adcode 精确过滤。  
2. 市级目录路由：`/chandi/{cityAdcode}`；旧 slug 301 到 adcode。  
3. 名称、slug 只展示或解析后立刻落到 adcode；**不提供**以城市名为运营取数入口的 API。  
4. 区县无匹配 → 诚实空态。  
5. 路由参数须为**完整六位** adcode；`211` / `2101` 等不完整数字**不得**右补零成其他区划，应 404。  
6. 生产者列表与详情共用 `SpecialtyProduct.producerIds`；`producers-seed.products[]` 仅为遗留字段，不作运营关联。  
7. 卡片与详情共用 field-capture 规则（`isFieldCapture && mediaUrl` + MediaLink）；非产地实拍不得冒充。

## 6. 实现入口

- 类型：`app/types/specialtyProduct.ts`  
- 媒体服务：`app/services/product/MediaCatalogService.ts`  
- 目录过滤：`app/services/product/ProductCatalogService.ts`  
- 城市 adcode 表：`app/utils/cities.ts`  
- 种子：`liaoning-catalog-seed.json` · `media-seed.json` · `origins-seed.json`

## 7. 来源与局限

- 行政区划六位码：国家标准公开体系；与高德 DistrictLayer adcode 对齐。  
- 物产条目优先来自辽宁省农产品区域公用品牌名单等公开目录；不编造官方统计。  
- 本阶段只填辽宁 DEMO 物产；产地 / 生产者 / 媒体关联均为空。
