import { id, readDb, writeDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const body = await readBody<{ producerId?: string; productId?: string; topic?: string; message?: string }>(event);
  if (!body.producerId || !body.message?.trim()) {
    throw createError({ statusCode: 400, statusMessage: "请填写咨询内容" });
  }
  const db = readDb();
  const item = {
    id: id("iq"),
    consumerId: user.id,
    producerId: body.producerId,
    productId: body.productId || null,
    topic: body.topic || "一般咨询",
    message: body.message.trim(),
    reply: null,
    createdAt: new Date().toISOString(),
  };
  db.inquiries.push(item);
  writeDb(db);
  return item;
});
