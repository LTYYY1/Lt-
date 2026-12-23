# 前端说明

后续如果只改外观，优先改这里列出的文件。不要为了换视觉去改审核规则、数据库或接口。

全局样式在 `apps/web/app/assets/css/main.css`。颜色、字号、页宽、圆角都写在文件开头的变量里。全站字体是 Noto Sans SC 和 Noto Serif SC，在 `apps/web/nuxt.config.ts` 里引入。页面组件大多还有自己的 `<style scoped>`，改某一页时要连同这个块一起看。

默认布局是 `apps/web/app/layouts/default.vue`：顶栏、页脚。顶栏导航在 `apps/web/app/components/AppHeader.vue`。手机宽度下导航会折行，规则在这个组件和 `main.css` 的窄屏段落里。

生产者工作台用 `apps/web/app/layouts/workbench.vue`。运营后台用 `apps/web/app/layouts/ops.vue`。这两个布局不走发现站的顶栏。

## 视觉升级时最常改的文件

| 要改的画面 | 文件 |
| --- | --- |
| 首页整体 | `apps/web/app/pages/index.vue` |
| 首页里的地图 | 首页引用 `apps/web/app/components/map/ChinaMap.vue` |
| 独立地图页 | `apps/web/app/pages/ditu.vue`，里面同样使用 `ChinaMap.vue` |
| 地图工具条、面包屑、侧栏 | `apps/web/app/components/map/MapToolbar.vue`、`MapBreadcrumb.vue`、`MapInfoPanel.vue` |
| 地图行政区着色和下钻 | `apps/web/app/components/map/AdministrativeLayer.ts` |
| 地图加载和没有密钥时的省份名单 | `apps/web/app/composables/useAmapLoader.ts`、`apps/web/app/services/map/amapFallback.mjs` |
| 节气页 | `apps/web/app/pages/jieqi.vue` |
| 节气环 | `apps/web/app/components/SolarTermRing.vue` |
| 节气日期计算 | `apps/web/app/utils/solarTerms.ts`（改外观时通常不要动计算） |
| 辽宁月份日历 | `apps/web/app/pages/jijie.vue` |
| 物产列表 | `apps/web/app/pages/wuchan/index.vue` |
| 物产卡片 | `apps/web/app/components/ProductCard.vue`、`ProductPlate.vue` |
| 物产详情 | `apps/web/app/pages/wuchan/[id].vue` |
| 详情里已公开的生产者、照片和供应 | `apps/web/app/components/ProductLive.vue` |
| 生产者目录 | `apps/web/app/pages/shengchanzhe/index.vue`、`shengchanzhe/[id].vue` |
| 生产者公开主页 | `apps/web/app/pages/zhuti/[id].vue` |
| 基地公开页 | `apps/web/app/pages/jidi/[id].vue` |
| 省份页 | `apps/web/app/pages/shengfen/index.vue`、`shengfen/[adcode].vue` |
| 手机拍照上传 | `apps/web/app/components/MediaPicker.vue`、`apps/web/app/utils/compressImage.ts` |
| 我的 / 登录 / 注册 | `apps/web/app/pages/shoucang.vue`、`denglu.vue`、`zhuce.vue` |

工作台页面是 `apps/web/app/pages/gongzuo/[section].vue`。栏目：`shouye` 首页、`zhuti` 主体、`jidi` 基地、`wuchan` 我的产品、`jilu` 生产记录、`gongying` 供应、`xiaoxi` 消息。

运营后台是 `apps/web/app/pages/yunying/[section].vue`。栏目：`shouye` 待审、`zhuti` 主体、`jidi` 基地和物产、`jilu` 记录、`gongying` 供应、`neirong` 内容、`fankui` 反馈、`zhanghao` 账号、`tongji` 统计。第一位管理员的入口是 `apps/web/app/pages/yunying/chushi.vue`。

## 图片

`apps/web/public/brand/` 里的 jpg 是品牌氛围图，用在首页和没有产地实拍时的物产卡片上。它们不是实地实拍，页面上会标成「品牌氛围」。

`apps/web/public/demo/not-field-capture.svg` 用来表示「这不是实拍」。

生产者后来上传的照片和视频不在 `public/` 里，而在运行目录 `apps/web/.data/media`。换视觉时不要把这些文件挪进仓库，也不要把氛围图改写成产地实拍。

## 路由

| 路径 | 页面 |
| --- | --- |
| `/` | 首页 |
| `/ditu` | 地图 |
| `/wuchan`、`/wuchan/:id` | 物产列表和详情 |
| `/jieqi` | 节气 |
| `/jijie` | 辽宁月份 |
| `/zhuanti`、`/zhuanti/:slug` | 专题 |
| `/shengfen`、`/shengfen/:adcode` | 省份 |
| `/chandi/:adcode` | 城市目录 |
| `/chandi/origin`、`/chandi/origin/:id` | 产地档案 |
| `/shengchanzhe`、`/shengchanzhe/:id` | 生产者目录和旧的样例页 |
| `/zhuti/:id` | 已公开主体主页 |
| `/jidi/:id` | 已公开基地 |
| `/shoucang` | 我的 |
| `/denglu`、`/zhuce` | 登录、注册 |
| `/gongzuo` | 生产者工作台 |
| `/yunying` | 运营后台 |
| `/laiyuan` | 资料来源说明 |
| `/weihu/chandi` | 产地维护，需要维护口令 |

找不到的地址会到 `apps/web/app/error.vue`。

## 手机端

没有单独的 App。手机浏览器使用同一套页面。窄屏规则主要在：

- `apps/web/app/assets/css/main.css`
- `apps/web/app/components/AppHeader.vue`
- `apps/web/app/components/map/ChinaMap.vue`（大约 900 像素以下改成上下排列）
- `apps/web/app/components/MediaPicker.vue`（大约 640 像素以下，预览改为整行）
- `apps/web/app/pages/gongzuo/[section].vue` 里的栏目换行

拍照按钮使用 `capture="environment"`，相册按钮可以选择多张。图片会先压到最长边 1600 像素再上传。视频不转码。上传后仍要等运营审核，不会自动公开，也不会自动标成实地实拍。
