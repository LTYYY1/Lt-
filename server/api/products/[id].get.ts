import { productCard, producerView } from "../../utils/view";
import { readDb } from "../../utils/db";

export default defineEventHandler((event) => {
  const id = getRouterParam(event, "id")!;
  const card = productCard(id);
  if (!card) throw createError({ statusCode: 404, statusMessage: "物产不存在" });
  const db = readDb();
  const producerIds = db.producerProducts.filter((x) => x.productId === id && x.status === "published").map((x) => x.producerId);
  const producers = producerIds.map((pid) => producerView(pid));
  const records = db.records
    .filter((r) => r.productId === id && r.reviewStatus === "published")
    .map((r) => ({
      ...r,
      producer: db.producers.find((p) => p.id === r.producerId),
    }));
  return { product: card, producers, records };
});
