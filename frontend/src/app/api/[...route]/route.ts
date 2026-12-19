import type { NextRequest } from "next/server";
import { backend } from "../../../services/backend";
import { sameOrigin } from "../../../lib/originValidation";

type Context = { params: Promise<{ route: string[] }> };
const get = new Set([
  "health",
  "projects",
  "achievements",
  "admin",
  "admin/messages",
]);
const post = new Set([
  "contact",
  "views",
  "admin/login",
  "admin/save",
  "admin/upload",
  "admin/logout",
]);
const failure = (status: number) =>
  Response.json({ error: "Request unavailable." }, { status });
async function forward(req: NextRequest, context: Context) {
  const path = (await context.params).route.join("/");
  const write = req.method === "POST";
  const media = /^media\/[a-f0-9-]{36}\.(pdf|webp)$/.test(path);
  if (write ? !post.has(path) : !get.has(path) && !media) return failure(404);
  if (write && !sameOrigin(req)) return failure(403);
  const headers = new Headers();
  const admin = path === "admin" || path.startsWith("admin/");
  const session = req.cookies.get("ap_admin")?.value;
  if (admin && session && /^[a-f0-9]{64}$/.test(session))
    headers.set("cookie", "ap_admin=" + session);
  const ip = req.headers.get("x-real-ip");
  if (ip && (process.env.VERCEL === "1" || process.env.TRUSTED_PROXY === "1"))
    headers.set("x-client-ip", ip);
  if (write) {
    headers.set("origin", req.headers.get("origin")!);
    headers.set(
      "content-type",
      req.headers.get("content-type") || "text/plain",
    );
  }
  try {
    const limit = path === "contact" ? 25000 : path === "views" ? 300 : 4200000;
    if (write && Number(req.headers.get("content-length")) > limit)
      return failure(413);
    const upstream = await backend(path, {
      method: req.method,
      headers,
      ...(write && req.body ? { body: req.body, duplex: "half" as const } : {}),
    });
    const output = new Headers({ "Cache-Control": "private, no-store" });
    for (const name of [
      "content-type",
      "content-security-policy",
      ...(media ? ["cache-control"] : []),
      ...(admin ? ["set-cookie"] : []),
    ]) {
      const value = upstream.headers.get(name);
      if (value) output.set(name, value);
    }
    if (upstream.status >= 500) return failure(503);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: output,
    });
  } catch {
    return failure(503);
  }
}
export { forward as GET, forward as POST };
