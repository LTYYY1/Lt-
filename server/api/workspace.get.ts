import { producerView } from "../utils/view";
import { readDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler((event) => {
  const user = requireUser(event);
  const db = readDb();
  const producer = db.producers.find((p) => p.userId === user.id);
  if (!producer) throw createError({ statusCode: 403, statusMessage: "当前账号不是生产者" });
  const inquiries = db.inquiries
    .filter((i) => i.producerId === producer.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((i) => ({
      ...i,
      consumer: db.users.find((u) => u.id === i.consumerId),
      product: db.products.find((p) => p.id === i.productId),
    }));
  return {
    producer: producerView(producer.id),
    products: db.products,
    inquiries,
  };
});
