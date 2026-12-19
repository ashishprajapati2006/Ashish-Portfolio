import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
import { buildSync } from "esbuild";
const { outputFiles } = buildSync({
  entryPoints: ["src/lib/originValidation.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { sameOrigin } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const check = (host, origin, expected, extra = {}) => {
  const r = new NextRequest("http://localhost:3000/api/contact", {
    headers: { host, ...(origin ? { origin } : {}), ...extra },
  });
  assert.equal(sameOrigin(r), expected, host + " " + origin);
};
Object.assign(process.env, {
  NEXT_PUBLIC_SITE_URL: "https://main.example/",
  ALLOWED_ORIGINS: "https://custom.example/, https://second.example:443",
  TRUSTED_PROXY: "0",
  VERCEL: "",
});
for (const host of ["localhost:3000", "127.0.0.1:3147", "[::1]:4444"])
  check(host, "http://" + host, true);
for (const origin of [
  "",
  "null",
  "http://localhost:4000",
  "http://malicious.example",
  "https://localhost:3000",
  "http://localhost:3000/path",
])
  check("localhost:3000", origin, false);
check("localhost:3000", "http://localhost:3000", false, {
  "sec-fetch-site": "cross-site",
});
check("custom.example", "https://custom.example", false, {
  "x-forwarded-proto": "https",
});
process.env.TRUSTED_PROXY = "1";
check("internal:3000", "https://custom.example", true, {
  "x-forwarded-host": "custom.example",
  "x-forwarded-proto": "https",
});
check("internal:3000", "https://bad.example", false, {
  "x-forwarded-host": "bad.example",
  "x-forwarded-proto": "https",
});
Object.assign(process.env, {
  TRUSTED_PROXY: "0",
  VERCEL: "1",
  VERCEL_ENV: "preview",
  VERCEL_URL: "deployment.vercel.app",
  VERCEL_BRANCH_URL: "branch.vercel.app",
  VERCEL_PROJECT_PRODUCTION_URL: "public.example",
});
for (const host of [
  "deployment.vercel.app",
  "branch.vercel.app",
  "public.example",
  "main.example",
  "custom.example",
  "second.example",
])
  check(host, "https://" + host, true);
for (const host of [
  "unrelated.vercel.app",
  "custom.example.evil.com",
  "localhost:3000",
  "main.example:8080",
])
  check(host, "https://" + host, false);
check("main.example", "https://custom.example", false);
check("main.example", "http://main.example", false);
console.log(
  "Passed local, exact host, protocol, proxy, custom domain, Vercel deployment and cross-origin cases",
);
