import { request } from "@playwright/test";
import fs from "node:fs";
import assert from "node:assert/strict";
const base = process.env.URL;
if (
  !process.env.TEST_PASSWORD ||
  !base?.startsWith("http://127.0.0.1:") ||
  process.env.TEST_WRITE !== "1"
)
  throw Error("Use a disposable local test server");
const ctx = await request.newContext({
  baseURL: base,
  extraHTTPHeaders: { Origin: base },
});
const admin = "/api/admin",
  send = async (action, data) => ctx.post(admin + "/" + action, { data });
assert.equal((await ctx.get(admin)).status(), 401);
assert.equal(
  (
    await ctx.post(admin + "/save", {
      headers: { Origin: "https://invalid.example.org" },
      data: {},
    })
  ).status(),
  403,
);
assert.equal((await send("login", { password: "invalid" })).status(), 401);
assert.equal(
  (await send("login", { password: process.env.TEST_PASSWORD })).status(),
  200,
);
const data = await (await ctx.get(admin)).json();
const body = { site: data.site, version: data.version };
const upload = (file, type) =>
  ctx.post(admin + "/upload", { multipart: { file, type } });
assert.equal(
  (
    await upload(
      {
        name: "invalid.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("text"),
      },
      "pdf",
    )
  ).status(),
  400,
);
const img = await (
  await upload(fs.createReadStream("public/images/ashish.webp"), "image")
).json();
assert(img.url);
assert.equal((await ctx.get(img.url)).headers()["content-type"], "image/webp");
const pdf = await (
  await upload(fs.createReadStream("public/certificates/mnit.pdf"), "pdf")
).json();
assert(pdf.url);
assert(
  (await (await ctx.get(pdf.url)).body()).equals(
    fs.readFileSync("public/certificates/mnit.pdf"),
  ),
);
const site = structuredClone(data.site);
site.projects[0].repo = "javascript:bad";
assert.equal(
  (await send("save", { site, version: body.version })).status(),
  400,
);
site.projects[0].repo = data.site.projects[0].repo;
site.profile.availability = "Temporary test";
site.certifications.push({
  ...site.certifications[0],
  asset: pdf.url,
  title: "Test entry",
});
site.sections.find((x) => x.title === "Education").visible = false;
const saved = await (
  await send("save", { site, version: body.version })
).json();
assert(saved.version, JSON.stringify(saved));
assert.equal((await send("save", body)).status(), 409);
assert((await (await ctx.get("/")).text()).includes("Temporary test"));
assert(!(await (await ctx.get("/sitemap.xml")).text()).includes("/education"));
assert.equal(
  (await send("save", { site: data.site, version: saved.version })).status(),
  200,
);
assert.equal((await send("logout", {})).status(), 200);
assert.equal((await ctx.get(admin)).status(), 401);
console.log(
  "Admin access, origin, uploads, validation, edits, section visibility, conflict, restore and logout OK",
);
assert.equal(
  (await ctx.post("/api/contact", { data: { name: "abc" } })).status(),
  400,
);
const contact = {
  name: "Test User",
  email: "test@example.org",
  company: "",
  subject: "Local test",
  opportunity: "General Inquiry",
  message: "Local integration checks",
  website: "",
};
assert.equal(
  (
    await ctx.post("/api/contact", { data: { ...contact, website: "bot" } })
  ).status(),
  400,
);
for (let i = 0; i < 3; i++)
  assert.equal(
    (await ctx.post("/api/contact", { data: contact })).status(),
    i === 0 ? 201 : 200,
  );
assert.equal((await ctx.post("/api/contact", { data: contact })).status(), 429);
console.log("Contact validation, spam trap, inbox and rate limit OK");
await ctx.dispose();
