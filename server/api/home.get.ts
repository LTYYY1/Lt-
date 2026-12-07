import { productCard, producerView } from "../utils/view";
import { readDb } from "../utils/db";

/** 首页精选：优先聚焦草莓/樱桃/河蟹/大米/南果梨等试点物产，避免一次铺开全部条目 */
const FEATURED_PRODUCT_IDS = [
  "ln-dd-donggang-strawberry",
  "ln-dl-dalian-cherry",
  "ln-as-nanguo-pear",
  "ln-pj-rice",
  "ln-pj-crab",
  "ln-dd-donggang-swimming-crab",
  "ln-bx-huanren-icewine",
  "ln-as-xiuyan-huazimo",
];

export default defineEventHandler(() => {
  const db = readDb();
  const featured = FEATURED_PRODUCT_IDS.map((id) => productCard(id)).filter(Boolean);
  const products = featured.length
    ? featured
    : db.products.slice(0, 8).map((p) => productCard(p.id));
  return {
    products,
    producers: db.producers.slice(0, 6).map((p) => producerView(p.id)),
    regions: db.regions.filter((r) => r.level === "province" || r.level === "city"),
    records: db.records
      .filter((r) => r.reviewStatus === "published")
      .sort((a, b) => b.eventTime.localeCompare(a.eventTime))
      .map((r) => ({
        ...r,
        producer: db.producers.find((p) => p.id === r.producerId),
        product: db.products.find((p) => p.id === r.productId),
      })),
  };
});
