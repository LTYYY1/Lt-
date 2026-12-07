import { readDb, writeDb } from "../../../utils/db";
import { requireUser } from "../../../utils/session";

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const body = await readBody<{ reply?: string }>(event);
  const db = readDb();
  const producer = db.producers.find((p) => p.userId === user.id);
  if (!producer) throw createError({ statusCode: 403, statusMessage: "仅生产者可回复" });
  const item = db.inquiries.find((i) => i.id === getRouterParam(event, "id"));
  if (!item || item.producerId !== producer.id) {
    throw createError({ statusCode: 404, statusMessage: "咨询不存在" });
  }
  item.reply = (body.reply || "").trim();
  if (!item.reply) throw createError({ statusCode: 400, statusMessage: "回复不能为空" });
  writeDb(db);
  return item;
});
