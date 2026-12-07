import { productCard, producerView } from "../utils/view";
import { readDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler((event) => {
  const user = requireUser(event);
  const db = readDb();
  const follows = db.follows.filter((f) => f.userId === user.id).map((f) => {
    if (f.targetType === "producer") return { ...f, target: producerView(f.targetId) };
    if (f.targetType === "product") return { ...f, target: productCard(f.targetId) };
    return { ...f, target: db.regions.find((r) => r.id === f.targetId) };
  });
  const favorites = db.favorites.filter((f) => f.userId === user.id).map((f) => ({
    ...f,
    target: f.targetType === "product" ? productCard(f.targetId) : db.regions.find((r) => r.id === f.targetId),
  }));
  const inquiries = db.inquiries
    .filter((i) => i.consumerId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((i) => ({
      ...i,
      producer: db.producers.find((p) => p.id === i.producerId),
      product: db.products.find((p) => p.id === i.productId),
    }));
  return { follows, favorites, inquiries };
});
