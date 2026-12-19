import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import type { Request, RequestHandler } from "express";

export const production = process.env.NODE_ENV === "production";
const secret = process.env.PROXY_SECRET?.trim();
const admin = process.env.ADMIN_HASH?.trim();
export function normalize(raw?: string) {
  if (!raw || !/^https?:\/\/[^\s/\\?#@,]+\/?$/i.test(raw.trim())) return;
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return;
  }
}
const origins = [
  process.env.FRONTEND_URL,
  ...(process.env.ALLOWED_ORIGINS || "").split(","),
]
  .map(normalize)
  .filter((x): x is string => !!x);
export function checkConfig() {
  if (process.env.NODE_ENV === "production") {
    if (!process.env.DATABASE_URL?.trim())
      throw Error("Set DATABASE_URL for production");
    if (!secret || secret.length < 32) throw Error("Set a strong PROXY_SECRET");
    if (!origins.length || origins.some((o) => !o.startsWith("https://")))
      throw Error("Configure the exact HTTPS frontend origins");
    if (!admin || !/^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(admin))
      throw Error("Generate ADMIN_HASH with npm run password");
  }
}
function verified(r: Request) {
  const value = Buffer.from(r.get("x-portfolio-key") || "");
  const expected = Buffer.from(secret || "");
  return (
    !!secret &&
    value.length === expected.length &&
    timingSafeEqual(value, expected)
  );
}
export function clientId(r: Request) {
  const ip = r.get("x-client-ip");
  return verified(r) && ip && isIP(ip) ? ip : r.socket.remoteAddress || "local";
}
export const guard: RequestHandler = (r, res, next) => {
  if ((production || secret) && !verified(r)) {
    res.status(403).json({ error: "Request not permitted." });
    return;
  }
  if (r.method === "POST") {
    const origin = normalize(r.get("origin"));
    const site = r.get("sec-fetch-site");
    const loopback =
      origin &&
      !production &&
      ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname);
    if (
      !origin ||
      (!loopback && !origins.includes(origin)) ||
      (site && site !== "same-origin" && site !== "none")
    ) {
      res.status(403).json({ error: "Request not permitted." });
      return;
    }
  }
  next();
};
