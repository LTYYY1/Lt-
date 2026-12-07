import { createHmac } from "node:crypto";
import type { H3Event } from "h3";
import { getCookie, setCookie } from "h3";
import { readDb, type User } from "./db";

function secret() {
  return useRuntimeConfig().sessionSecret as string;
}

function sign(value: string) {
  const mac = createHmac("sha256", secret()).update(value).digest("hex");
  return `${value}.${mac}`;
}

function unsign(raw: string | undefined) {
  if (!raw) return null;
  const idx = raw.lastIndexOf(".");
  if (idx < 0) return null;
  const value = raw.slice(0, idx);
  const mac = raw.slice(idx + 1);
  const expected = createHmac("sha256", secret()).update(value).digest("hex");
  if (mac !== expected) return null;
  return value;
}

export function setUserSession(event: H3Event, userId: string) {
  setCookie(event, "wuchan_session", sign(userId), {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearUserSession(event: H3Event) {
  setCookie(event, "wuchan_session", "", { httpOnly: true, path: "/", maxAge: 0 });
}

export function getUser(event: H3Event): User | null {
  const userId = unsign(getCookie(event, "wuchan_session"));
  if (!userId) return null;
  return readDb().users.find((u) => u.id === userId) || null;
}

export function requireUser(event: H3Event) {
  const user = getUser(event);
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: "请先登录" });
  }
  return user;
}
