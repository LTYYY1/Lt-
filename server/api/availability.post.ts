import { id, readDb, writeDb } from "../utils/db";
import { requireUser } from "../utils/session";

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const db = readDb();
  const producer = db.producers.find((p) => p.userId === user.id);
  if (!producer) throw createError({ statusCode: 403, statusMessage: "请先入驻生产者" });
  const body = await readBody<{ productId?: string; status?: string; note?: string }>(event);
  if (!body.productId || !body.status) throw createError({ statusCode: 400, statusMessage: "请选择物产和状态" });
  const expires = new Date();
  expires.setDate(expires.getDate() + 14);
  const existing = db.availability.find((a) => a.producerId === producer.id && a.productId === body.productId);
  const row = {
    id: existing?.id || id("a"),
    producerId: producer.id,
    productId: body.productId,
    status: body.status as never,
    note: body.note || "生产者自报",
    updatedAt: new Date().toISOString(),
    expiresAt: expires.toISOString(),
  };
  if (existing) Object.assign(existing, row);
  else db.availability.push(row);
  writeDb(db);
  return row;
});
