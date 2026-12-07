import { id, readDb, writeDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const db = readDb();
  const producer = db.producers.find((p) => p.userId === user.id);
  if (!producer) throw createError({ statusCode: 403, statusMessage: "请先入驻生产者" });
  const body = await readBody<{ productId?: string; farmId?: string; stage?: string; eventTime?: string; description?: string }>(event);
  if (!body.productId || !body.stage || !body.description?.trim()) {
    throw createError({ statusCode: 400, statusMessage: "请完整填写生产记录" });
  }
  const item = {
    id: id("r"),
    producerId: producer.id,
    farmId: body.farmId || null,
    productId: body.productId,
    stage: body.stage,
    eventTime: body.eventTime || new Date().toISOString().slice(0, 10),
    publishedAt: new Date().toISOString(),
    description: body.description.trim(),
    reviewStatus: "published" as const,
  };
  db.records.push(item);
  if (!db.producerProducts.some((x) => x.producerId === producer.id && x.productId === body.productId)) {
    db.producerProducts.push({
      id: id("pp"),
      producerId: producer.id,
      productId: body.productId,
      role: "生产",
      status: "published",
    });
  }
  writeDb(db);
  return item;
});
