import { spawn } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(
  new URL("../backend/package.json", import.meta.url),
);
const { PGlite } = require("@electric-sql/pglite");
const { PGLiteSocketServer } = require("@electric-sql/pglite-socket");
const db = await PGlite.create();
const server = new PGLiteSocketServer({
  db,
  port: 55432,
  host: "127.0.0.1",
  maxConnections: 5,
});
const password = randomBytes(24).toString("hex"),
  salt = randomBytes(16).toString("hex");
const key = randomBytes(32).toString("hex");
const url = "http://127.0.0.1:3147",
  backend = "http://127.0.0.1:5147";
const env = {
  ...process.env,
  PROXY_SECRET: key,
  URL: url,
  TEST_PASSWORD: password,
  TEST_WRITE: "1",
  SHOTS: "test-results",
};
const run = (cwd, args, extra = {}) =>
  spawn(process.execPath, args, {
    cwd,
    stdio: "inherit",
    env: { ...env, ...extra },
  });
const children = [];
async function start(child, target) {
  children.push(child);
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw Error("Test service failed to start");
    try {
      if ((await fetch(target + "/api/health")).ok) return;
    } catch {}
    await delay(350);
  }
  throw Error("Service unavailable");
}
try {
  await server.start();
  await db.exec(readFileSync("backend/migrations/001.sql", "utf8"));
  await start(
    run("backend", ["dist/server.js"], {
      NODE_ENV: "test",
      PORT: "5147",
      DATABASE_URL: "postgresql://postgres@127.0.0.1:55432/postgres",
      ADMIN_HASH: salt + ":" + scryptSync(password, salt, 64).toString("hex"),
      FRONTEND_URL: url,
      ALLOWED_ORIGINS: "",
      RESEND_API_KEY: "",
      RECEIVER_EMAIL: "",
      CONTACT_TO: "",
    }),
    backend,
  );
  await start(
    run(
      "frontend",
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "3147",
      ],
      {
        NODE_ENV: "production",
        BACKEND_URL: backend,
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      },
    ),
    url,
  );
  for (const name of process.argv.length > 2
    ? process.argv.slice(2)
    : ["backend", "welcome", "portfolio", "chatbot", "smoke", "graphics"]) {
    if (!/^[a-z]+$/.test(name)) throw Error("Invalid test name");
    await db.exec("DELETE FROM ap_limits");
    const [code] = await once(
      run("frontend", ["tests/" + name + ".mjs"]),
      "exit",
    );
    if (code !== 0) throw Error(name + " failed");
  }
} finally {
  for (const proc of children.reverse()) proc.kill("SIGTERM");
  await server.stop();
  await db.close();
}
