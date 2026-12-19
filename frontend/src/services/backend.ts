import { initial, type Site } from "../data/site";

// Only imported by server components and the Next route handler.
export function backend(
  path: string,
  options: RequestInit = {},
  timeout = 15000,
) {
  const base =
    process.env.BACKEND_URL ||
    (!process.env.VERCEL ? "http://127.0.0.1:5000" : "");
  const origin = new URL(base);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  const key = process.env.PROXY_SECRET?.trim();
  if (
    origin.pathname !== "/" ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    ((!local || process.env.VERCEL) &&
      (origin.protocol !== "https:" || !key || key.length < 32))
  )
    throw Error("Invalid backend configuration");
  const headers = new Headers(options.headers);
  if (key) headers.set("x-portfolio-key", key);
  return fetch(origin.origin + "/api/" + path, {
    ...options,
    headers,
    signal: AbortSignal.timeout(timeout),
    redirect: "error",
    cache: "no-store",
  });
}
export async function readSite(): Promise<{ site: Site }> {
  try {
    const response = await backend("site", {}, 2200);
    if (response.ok) {
      const data = await response.json();
      if (data.site?.profile && Array.isArray(data.site.projects)) return data;
    }
  } catch {
    /* Public pages can render from the bundled content while the API wakes. */
  }
  return { site: initial };
}
