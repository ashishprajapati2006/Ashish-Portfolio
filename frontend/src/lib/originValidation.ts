import type { NextRequest } from "next/server";

// Accept origins only. URL normalizes case, default ports and a trailing slash.
function origin(raw?: string | null) {
  if (!raw || !/^https?:\/\/[^\s/\\?#@,]+\/?$/i.test(raw.trim())) return;
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return;
  }
}

export function sameOrigin(r: NextRequest) {
  const source = origin(r.headers.get("origin"));
  const site = r.headers.get("sec-fetch-site");
  if (!source || (site && site !== "same-origin" && site !== "none"))
    return false;

  const vercel = process.env.VERCEL === "1";
  const proxy = vercel || process.env.TRUSTED_PROXY === "1";
  const host =
    (proxy && r.headers.get("x-forwarded-host")) ||
    r.headers.get("host") ||
    r.nextUrl.host;
  const protocol =
    (proxy && r.headers.get("x-forwarded-proto")) ||
    (vercel && process.env.VERCEL_ENV !== "development"
      ? "https"
      : r.nextUrl.protocol.slice(0, -1));
  if (origin(protocol + "://" + host) !== source) return false;

  const { hostname } = new URL(source);
  if (["localhost", "127.0.0.1", "[::1]"].includes(hostname))
    return !vercel || process.env.VERCEL_ENV === "development";

  const allowed = [
    process.env.NEXT_PUBLIC_SITE_URL,
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ];
  if (vercel) {
    for (const domain of [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ])
      if (domain) allowed.push("https://" + domain);
  }
  return allowed.some((candidate) => origin(candidate) === source);
}
