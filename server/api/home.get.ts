import { productCard, producerView } from "../utils/view";
import { readDb } from "../utils/db";

export default defineEventHandler(() => {
  const db = readDb();
  return {
    products: db.products.map((p) => productCard(p.id)),
    producers: db.producers.map((p) => producerView(p.id)),
    regions: db.regions.filter((r) => r.level !== "country"),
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
