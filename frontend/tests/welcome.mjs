import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.URL;
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
fs.mkdirSync("test-results", { recursive: true });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(18000);
const active = p.locator(".welcome[open]");
const button = (name) => p.getByRole("button", { name, exact: true });
const settings = () => button("Display settings").click();
const replay = async () => {
  await settings();
  await button("Replay Intro").click();
  await active.waitFor();
};
const hover = async (sel, state) => {
  const el = p.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  await p.waitForTimeout(260);
  await el.hover();
  await p.waitForFunction(
    (expected) =>
      document.documentElement.classList.contains("glassActive") &&
      document.querySelector(".glassPointer").dataset.mode === expected,
    state,
    { timeout: 5000 },
  );
};
const shot = async (name) =>
  p.screenshot({ path: "test-results/" + name + ".png" });
try {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1" });
    window.played = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.played.push(this.buffer.duration);
      return start.apply(this, args);
    };
  });
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await active.waitFor();
  assert.equal(await active.locator("b").count(), 16);
  await p.waitForTimeout(1810);
  await shot("intro");
  await active.waitFor({ state: "hidden" });
  assert.deepEqual(await p.evaluate(() => window.played), []);
  assert.equal(
    await p.evaluate(() => sessionStorage.getItem("ap.welcome.v1")),
    "1",
  );
  await p.reload();
  await p.waitForTimeout(550);
  assert.equal(await active.count(), 0);
  await replay();
  await p.waitForFunction(() => window.played.some((n) => n > 0.64));
  await button("Skip Intro").click();
  assert.equal(await active.count(), 0);
  await replay();
  await p.keyboard.press("Escape");
  assert.equal(await active.count(), 0);
  console.log(
    "First visit, silent autoplay, session, replay chime, Skip and Escape passed",
  );
  await p.mouse.move(8, 256);
  await p.waitForTimeout(150);
  assert.equal(
    await p.locator(".glassPointer").getAttribute("data-mode"),
    "normal",
  );
  assert.equal(
    await p
      .locator(".pointerCore")
      .evaluate((el) => el.getBoundingClientRect().x),
    8,
  );
  await p.mouse.down();
  assert.equal(await p.locator("[data-pressed]").count(), 0);
  await p.mouse.up();
  const trail = p.locator(".pointerTrail");
  const hasInk = (canvas) => {
    const scale = canvas.width / innerWidth;
    const pixels = canvas
      .getContext("2d")
      .getImageData(0, 265 * scale, 32 * scale, 90 * scale);
    return pixels.data.some((value, i) => i % 4 === 3 && value > 0);
  };
  await p.mouse.move(8, 375);
  await p.evaluate(() => new Promise(requestAnimationFrame));
  assert.equal(await trail.evaluate(hasInk), true);
  await p.waitForTimeout(1650);
  assert.equal(await trail.evaluate(hasInk), false);
  await hover(".hero .actions .primary", "button");
  await p.mouse.down();
  await p.locator(".glassPointer[data-pressed]").waitFor({ state: "attached" });
  await p.mouse.move(9, 290);
  await p.mouse.up();
  await hover(".social a", "external");
  await p.goto(base + "/projects");
  await hover(".projectDevice .cover", "view");
  await p.waitForTimeout(500);
  await shot("cursor");
  await p.locator(".find input").hover();
  assert.equal(await p.locator("html.glassActive").count(), 0);
  await p.goto(base + "/resume");
  await hover(".resume a[download]", "download");
  await p.goto(base + "/achievements");
  await hover("button.doc", "zoom");
  await p.goto(base + "/contact");
  await p.waitForSelector(".objectView canvas");
  await hover(".objectView canvas", "drag");
  await p.mouse.down();
  await p.mouse.move(330, 352, { steps: 3 });
  assert.equal(
    await p.locator(".glassPointer").getAttribute("data-mode"),
    "grabbing",
  );
  await p.mouse.up();
  await settings();
  await button("3D cursor").click();
  await p.reload();
  await p.locator(".resumeBtn").hover();
  assert.equal(await p.locator("html.glassActive").count(), 0);
  assert.equal(await p.evaluate(() => localStorage.cursor), "native");
  console.log(
    "Pointer center, hover states, press, drag, native preference and inputs passed",
  );
  const mobile = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await mobile.goto(base, { waitUntil: "domcontentloaded" });
  await mobile.waitForSelector(".welcome[open]");
  await mobile.waitForTimeout(980);
  await mobile.screenshot({ path: "test-results/intro-mobile.png" });
  await mobile.waitForSelector(".welcome[open]", {
    state: "hidden",
    timeout: 3500,
  });
  await mobile.locator(".portrait").tap();
  assert.equal(await mobile.locator("html.glassActive").count(), 0);
  await mobile.close();
  const reduced = await b.newPage({ reducedMotion: "reduce" });
  await reduced.goto(base, { waitUntil: "domcontentloaded" });
  await reduced.waitForSelector(".welcome[data-reduced=true]", {
    state: "attached",
  });
  await reduced.waitForSelector(".welcome[open]", {
    state: "hidden",
    timeout: 2000,
  });
  await reduced.locator(".resumeBtn").hover();
  assert.equal(await reduced.locator("html.glassActive").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Short mobile and reduced motion introductions, native touch and motion fallbacks passed",
  );
} finally {
  await b.close();
}
