import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
const origin = "https://ashish.example";
const key = randomBytes(32).toString("hex");
Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_URL: "",
  SQLITE_PATH: ":memory:",
  PROXY_SECRET: key,
  FRONTEND_URL: origin,
  ALLOWED_ORIGINS: "https://preview.example/",
  ADMIN_HASH: "",
  RESEND_API_KEY: "test",
  RECEIVER_EMAIL: "inbox@example.org",
});
const { app } = await import("../src/app.ts");
const { close, query } = await import("../src/database/store.ts");
const { checkConfig } = await import("../src/config.ts");
test("API persists before success, requires the proxy and validates origins", async () => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const send = globalThis.fetch;
  const headers = {
    "x-portfolio-key": key,
    "content-type": "application/json",
    origin,
  };
  const data = {
    name: "Visitor",
    email: "visitor@example.org",
    company: "",
    subject: "Question",
    opportunity: "General Inquiry",
    message: "Can we discuss the project?",
    website: "",
  };
  const post = (fields = {}, extra = {}) =>
    send(base + "contact", {
      method: "POST",
      headers: { ...headers, ...extra },
      body: JSON.stringify({ ...data, ...fields }),
    });
  let count = 0;
  const sent = [];
  globalThis.fetch = async (url, options) => {
    count++;
    sent.push({
      url,
      payload: JSON.parse(options.body),
      id: options.headers["Idempotency-Key"],
    });
    return count === 1
      ? Response.json({ id: "test-only" })
      : Response.json({ error: "private error" }, { status: 403 });
  };
  try {
    assert.equal((await send(base + "health")).status, 200);
    assert.equal(
      (await send(base + "admin/messages", { headers })).status,
      401,
    );
    for (const endpoint of ["projects", "achievements"])
      assert.ok(
        (await (await send(base + endpoint, { headers })).json()).length,
      );
    for (const extra of [
      { "x-portfolio-key": "wrong" },
      { origin: "https://other.example" },
      { origin: "null" },
      { "sec-fetch-site": "cross-site" },
    ])
      assert.equal((await post({}, extra)).status, 403);
    for (const fields of [
      { website: "spam" },
      { subject: "Subject\r\nBcc: mail@example.org" },
    ])
      assert.equal((await post(fields)).status, 400);
    assert.equal(count, 0);
    const first = await post({ to: "other@example.org" });
    assert.equal(first.status, 201);
    assert.deepEqual(await first.json(), { stored: true });
    assert.equal((await post()).status, 200);
    assert.equal(count, 1);
    assert.deepEqual(sent[0].payload.to, ["inbox@example.org"]);
    assert.equal(sent[0].payload.reply_to, data.email);
    assert.ok(sent[0].id.startsWith("portfolio/"));
    assert.equal(
      (
        await post(
          { subject: "New question" },
          { origin: "https://preview.example" },
        )
      ).status,
      201,
    );
    assert.equal((await post()).status, 429);
    assert.deepEqual(
      (await query("SELECT delivery FROM ap_messages ORDER BY delivery")).map(
        (row) => row.delivery,
      ),
      ["Accepted by Resend", "Notification failed"],
    );
    process.env.NODE_ENV = "production";
    assert.throws(checkConfig, /DATABASE_URL/);
  } finally {
    globalThis.fetch = send;
    server.close();
    await close();
  }
});
