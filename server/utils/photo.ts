import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { id } from "./db";

const MAX_BYTES = 5 * 1024 * 1024;

function extFromMagic(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export function saveRecordPhoto(file?: { data?: Buffer | Uint8Array; filename?: string; type?: string } | null) {
  if (!file?.data?.length) return null;
  const buf = Buffer.from(file.data);
  if (buf.length > MAX_BYTES) {
    throw createError({ statusCode: 400, statusMessage: "照片请小于 5MB" });
  }
  const ext = extFromMagic(buf);
  if (!ext) {
    throw createError({ statusCode: 400, statusMessage: "仅支持 JPG / PNG / WebP 照片" });
  }
  const dir = join(process.cwd(), "public", "uploads");
  mkdirSync(dir, { recursive: true });
  const name = `${id("img")}.${ext}`;
  writeFileSync(join(dir, name), buf);
  return `/uploads/${name}`;
}
