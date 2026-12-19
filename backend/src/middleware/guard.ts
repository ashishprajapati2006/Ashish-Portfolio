import type { Request } from "express";
import { clientId, persistent } from "../config.ts";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { query } from "../database/store.ts";
const hash = (x: string) => createHash("sha256").update(x).digest("hex");
const limits = new Map<string, { until: number; hits: number }>();
export async function limited(
  r: Request,
  kind: string,
  max: number,
  minutes: number,
) {
  const ip = clientId(r);
  const now = Date.now(),
    window = minutes * 60000,
    until = (Math.floor(now / window) + 1) * window,
    key = hash(kind + until + (ip || "local"));
  if (!persistent) {
    const previous = limits.get(key);
    if (previous) return ++previous.hits > max;
    if (limits.size >= 5000) {
      for (const [id, item] of limits) if (item.until <= now) limits.delete(id);
      if (limits.size >= 5000) return true;
    }
    limits.set(key, { until, hits: 1 });
    return false;
  }
  await query("DELETE FROM ap_limits WHERE until_ms <= $1", [now]);
  const [row] = await query(
    "INSERT INTO ap_limits VALUES ($1,$2,1) ON CONFLICT(id) DO UPDATE SET hits=ap_limits.hits+1 RETURNING hits",
    [key, until],
  );
  return Number(row.hits) > max;
}
export async function login(p: string) {
  const [salt, h] = process.env.ADMIN_HASH?.split(":") || [];
  if (
    !salt ||
    !h ||
    !/^[a-f0-9]{128}$/i.test(h) ||
    typeof p !== "string" ||
    !p ||
    p.length > 256
  )
    return null;
  const check = await new Promise<Buffer>((ok, no) =>
    scrypt(p, salt, 64, (e, b) => (e ? no(e) : ok(b))),
  );
  if (!timingSafeEqual(check, Buffer.from(h, "hex"))) return null;
  const token = randomBytes(32).toString("hex");
  await query("DELETE FROM ap_sessions WHERE until_ms<$1", [Date.now()]);
  await query("INSERT INTO ap_sessions VALUES ($1,$2)", [
    hash(token + process.env.ADMIN_HASH),
    Date.now() + 28800000,
  ]);
  return token;
}
export const session = (r: Request) =>
  hash(
    (r.get("cookie")?.match(/(?:^|;\s*)ap_admin=([a-f0-9]{64})(?:;|$)/)?.[1] ||
      "") + process.env.ADMIN_HASH,
  );
export async function allowed(r: Request) {
  return (
    !!process.env.ADMIN_HASH &&
    (
      await query("SELECT id FROM ap_sessions WHERE id=$1 AND until_ms>$2", [
        session(r),
        Date.now(),
      ])
    ).length === 1
  );
}
