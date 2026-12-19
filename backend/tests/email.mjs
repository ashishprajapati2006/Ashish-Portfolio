import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
test("Production without a database requires successful mail acceptance", async () => {
  const origin = "https://portfolio.example",
    key = randomBytes(32).toString("hex");
  Object.assign(process.env, {
    NODE_ENV: "production",
    DATABASE_URL: "",
    PROXY_SECRET: key,
    FRONTEND_URL: origin,
    RESEND_API_KEY: "",
    RECEIVER_EMAIL: "test@example.org",
  });
  const { app } = await import("../src/app.ts");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const http = globalThis.fetch;
  const headers = {
    "x-portfolio-key": key,
    "content-type": "application/json",
    origin,
  };
  const post = (source = origin) =>
    http(base + "contact", {
      method: "POST",
      headers: { ...headers, origin: source },
      body: JSON.stringify({
        name: "Visitor",
        email: "test@example.org",
        company: "",
        opportunity: "General Inquiry",
        subject: "Local test",
        message: "This is a local test",
        website: "",
      }),
    });
  try {
    assert.equal((await http(base + "health")).status, 200);
    assert.equal((await http(base + "projects", { headers })).status, 200);
    assert.equal((await post("https://other.example")).status, 403);
    assert.equal((await post()).status, 503);
    process.env.RESEND_API_KEY = "test";
    globalThis.fetch = async () =>
      Response.json({ error: "failure" }, { status: 403 });
    assert.equal((await post()).status, 503);
    globalThis.fetch = async () => Response.json({ id: "test" });
    const response = await post();
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { sent: true });
    await post();
    await post();
    assert.equal((await post()).status, 429);
  } finally {
    globalThis.fetch = http;
    server.close();
  }
});
