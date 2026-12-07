import type { H3Event } from "h3";
import { id, readDb, writeDb } from "../utils/db";
import { saveRecordPhoto } from "../utils/photo";
import { requireUser } from "../utils/session";

async function parseRecord(event: H3Event) {
  const contentType = getHeader(event, "content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const parts = await readMultipartFormData(event);
    const fields: Record<string, string> = {};
    let photo: { data: Buffer; filename?: string; type?: string } | null = null;
    for (const part of parts || []) {
      const key = part.name || "";
      if (key === "photo" && part.data?.length) photo = { ...part, data: Buffer.from(part.data) };
      else if (part.data) fields[key] = part.data.toString("utf-8");
    }
    return { ...fields, photo };
  }
  const body = await readBody<{
    productId?: string;
    farmId?: string;
    stage?: string;
    eventTime?: string;
    description?: string;
  }>(event);
  return { ...body, photo: null };
}

export default defineEventHandler(async (event) => {
  const user = requireUser(event);
  const db = readDb();
  const producer = db.producers.find((p) => p.userId === user.id);
  if (!producer) throw createError({ statusCode: 403, statusMessage: "请先入驻生产者" });
  const body = await parseRecord(event);
  if (!body.productId || !body.stage || !String(body.description || "").trim()) {
    throw createError({ statusCode: 400, statusMessage: "请完整填写生产记录" });
  }
  const photoUrl = saveRecordPhoto(body.photo);
  const item = {
    id: id("r"),
    producerId: producer.id,
    farmId: body.farmId || null,
    productId: body.productId,
    stage: body.stage,
    eventTime: body.eventTime || new Date().toISOString().slice(0, 10),
    publishedAt: new Date().toISOString(),
    description: String(body.description).trim(),
    photoUrl,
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
