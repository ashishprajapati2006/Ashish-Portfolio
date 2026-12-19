import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import type { Request, RequestHandler } from "express";

export const production = process.env.NODE_ENV === "production";
const secret = process.env.PROXY_SECRET?.trim();
export const persistent =
  !!process.env.DATABASE_URL?.trim() ||
  (!production && process.env.USE_SQLITE === "1");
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
  if (
    production &&
    (!secret ||
      secret.length < 32 ||
      !origins.some((o) => o.startsWith("https://")))
  ) {
    res
      .status(503)
      .json({ error: "Configure the frontend origin and proxy key." });
    return;
  }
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
      (production && !origin.startsWith("https://")) ||
      (!loopback && !origins.includes(origin)) ||
      (site && site !== "same-origin" && site !== "none")
    ) {
      res.status(403).json({ error: "Request not permitted." });
      return;
    }
  }
  next();
};
