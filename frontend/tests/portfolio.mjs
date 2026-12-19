import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

import fs from "node:fs";
const base = process.env.URL;
if (
  !base?.startsWith("http://127.0.0.1:") ||
  process.env.TEST_WRITE !== "1" ||
  !process.env.TEST_PASSWORD
)
  throw Error("Run with the isolated PGlite fixture and email disabled.");

const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(25000);
const images = "test-results/";
fs.mkdirSync(images, { recursive: true });
const shot = (name) => p.screenshot({ path: images + name + ".png" });
const click = (name) => p.getByRole("button", { name, exact: true }).click();
await p.addInitScript(() => {
  Object.defineProperty(navigator, "doNotTrack", { value: "1" });
  window.sounds = [];
  const play = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.sounds.push(this.buffer.duration);
    return play.apply(this, args);
  };
});
try {
  await p.goto(base + "/contact");
  await p.waitForSelector(".objectView canvas");
  await p.waitForTimeout(400);
  const plays = () => p.evaluate(() => window.sounds);
  assert.deepEqual(await plays(), []);
  const subject = "Test message " + Date.now();
  for (const [name, value] of Object.entries({
    name: "Arya Test",
    email: "visitor@example.org",
    subject,
    message: "This is a disposable portfolio browser test.",
  }))
    await p.locator("form [name=" + name + "]").fill(value);
  assert.deepEqual(await plays(), []);
  await p.route("**/api/contact", (r) => r.abort(), { times: 1 });
  await click("Send message");
  await p.locator(".connectForm [role=alert]").waitFor();
  assert.equal(await p.locator("[name=subject]").inputValue(), subject);
  assert.equal(await p.locator(".thanks").count(), 0);
  await shot("retry");
  await p.route(
    "**/api/contact",
    async (r) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await r.continue();
    },
    { times: 1 },
  );
  const response = p.waitForResponse((r) => r.url().endsWith("/api/contact"));
  await click("Retry");
  assert(await p.locator("form button[type=submit]").isDisabled());
  const res = await response;
  assert.equal(res.status(), 201, await res.text());
  const card = p.locator(".thanks");
  await card.waitFor();
  assert.match(await card.innerText(), /Thanks for connecting, Arya!/);
  assert.equal(await p.locator(".connected canvas").count(), 1);
  const auth = await p.request.post(base + "/api/admin/login", {
    headers: { Origin: base },
    data: { password: process.env.TEST_PASSWORD },
  });
  assert.equal(auth.status(), 200);
  const rows = await (await p.request.get(base + "/api/admin/messages")).json();
  const records = rows.filter((r) => r.subject === subject);
  assert.equal(records.length, 1);
  assert.equal(records[0].delivery, "Inbox only");
  await p.waitForFunction(() =>
    window.sounds.some((duration) => duration > 0.5),
  );
  await p.waitForTimeout(1080);
  await shot("success");
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    await card.scrollIntoViewIfNeeded();
    assert(
      await card.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      String(width),
    );
    if (width === 390) await shot("success-mobile");
  }
  await click("Send Another Message");
  assert.equal(await p.locator("form [name=subject]").inputValue(), "");
  console.log(
    "Failure, preserved input, retry, pending, confirmed success, database, chime, reset and sizes passed",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await click("Display settings");
  const slider = p.getByLabel("Sound volume");
  assert.equal(await slider.inputValue(), "12");
  await slider.fill("22");
  await shot("settings");
  await click("Sound on");
  await p.reload();
  await click("Display settings");
  assert.equal(await slider.inputValue(), "22");
  assert(await slider.isDisabled());
  assert.deepEqual(await plays(), []);
  await click("Sound off");
  await p.waitForFunction(() => window.sounds.length > 0);
  await click("Light theme");
  await p.locator(".site.light").waitFor();
  await click("Reduced Motion");
  await p.locator(".site.simple").waitFor();
  await p.keyboard.press("Escape");
  await p.reload();
  await p.locator(".site.simple.light").waitFor();
  await p.setViewportSize({ width: 1024, height: 820 });
  await click("Display settings");
  await click("Balanced");
  await p.keyboard.press("Escape");
  await click("Ask Ashish AI");
  await p.locator(".ask-panel").waitFor();
  await p.waitForTimeout(400);
  await p.locator(".ask-compose input").fill("skills");
  await p.keyboard.press("Enter");
  await p.locator(".ask-reply").waitFor();
  await p.waitForFunction(() =>
    window.sounds.some((d) => Math.abs(d - 0.165) < 0.002),
  );
  await click("Close chat");
  await p.locator(".ask-launch").waitFor();
  console.log(
    "Sound playback, mute persistence, volume, light theme, reduced motion, animated chat and notification passed",
  );
  await p.goto(base + "/certifications");
  await p.locator("button.doc").first().click();
  await p.locator(".viewer img").waitFor();
  const first = await p.locator(".viewer a[download]").getAttribute("href");
  await click("Zoom in");
  await p.locator(".viewer").getByLabel("Next certificate").click();
  assert.notEqual(
    await p.locator(".viewer a[download]").getAttribute("href"),
    first,
  );
  await p.locator(".viewer").getByLabel("Previous certificate").click();
  assert.equal(
    await p.locator(".viewer a[download]").getAttribute("href"),
    first,
  );
  await shot("viewer");
  await p.keyboard.press("Escape");
  await p.goto(base + "/skills");
  await p.waitForSelector(".sphere button");
  await p.locator(".sphere button").first().focus();
  await p.keyboard.press("Enter");
  assert.equal(await p.locator(".sphere+.panel h2").innerText(), "Python");
  await click("Grid view");
  assert((await p.locator(".skillgrid button").count()) > 30);
  await p.goto(base + "/about");
  await p.locator(".identity img").waitFor();
  await p.waitForTimeout(600);
  await shot("identity");
  await p.goto(base + "/projects");
  await p.locator(".projectDevice").first().waitFor();
  await p.waitForTimeout(600);
  await shot("devices");
  await p.goto(base + "/");
  await p.locator(".welcome[open]").waitFor({ state: "hidden" });
  await p.mouse.click(6, 300);
  assert.equal(await p.locator(".cursor,.dot").count(), 0);
  assert.deepEqual(await plays(), []);
  assert.deepEqual(errors, []);
  console.log(
    "Certificate navigation, skills keyboard, identity card, project device and silent background passed",
  );
} finally {
  await b.close();
}
