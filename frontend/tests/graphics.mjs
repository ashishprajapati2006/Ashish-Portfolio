import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
const base = process.env.URL || "http://localhost:3000",
  out = process.env.SHOTS || "test-results";
fs.mkdirSync(out, { recursive: true });
const launch = (args = []) =>
  chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", ...args],
  });
const b = await launch(),
  errors = [];
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 250));
  });
  await p.goto(base);
  await p.locator(".welcome[open]").waitFor({ state: "hidden" });
  await p.waitForFunction(
    () => document.querySelector(".portrait img")?.style.opacity === "0",
  );
  await p.waitForTimeout(850);
  await p.screenshot({ path: out + "/Desktop.png" });
  const frame = async () => {
    const bounds = await p.locator(".portrait").boundingBox();
    const shot = await p.screenshot({
      clip: {
        x: bounds.x + 0.335 * bounds.width,
        y: bounds.y + 0.325 * bounds.height,
        width: 0.25 * bounds.width,
        height: 0.09 * bounds.height,
      },
    });
    return sharp(shot).removeAlpha().raw().toBuffer();
  };
  await p.mouse.move(120, 260);
  await p.waitForTimeout(900);
  const a = await frame();
  await p.mouse.move(1420, 550);
  await p.waitForTimeout(900);
  const c = await frame();
  const delta = a.reduce((s, v, i) => s + Math.abs(v - c[i]), 0) / a.length;
  console.log("Eye area mean change", delta.toFixed(2));
  assert(delta > 4);
  await p.locator(".portrait").click();
  await p.mouse.wheel(0, 760);
  await p.waitForTimeout(1400);
  await p.locator(".top").click();
  await p.waitForTimeout(900);
  await p.getByLabel("Display settings").click();
  await p.getByText("Light theme").click();
  await p.locator(".site.light").waitFor();
  await p.getByText("Battery Saver", { exact: true }).click();
  await p.locator(".portrait canvas").waitFor({ state: "detached" });
  console.log("Scroll, theme and graphics controls OK");
  const t = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await t.goto(base);
  await t.waitForTimeout(2350);
  await t.waitForTimeout(700);
  await t.locator(".portrait").tap();
  await t.waitForFunction(
    () => document.querySelector(".portrait img")?.style.opacity === "0",
  );
  await t.waitForTimeout(1000);
  await t.screenshot({ path: out + "/Mobile.png" });
  console.log("Mobile touch WebGL OK");
  await t.close();
  for (const path of [
    "skills",
    "education",
    "contact",
    "playground",
    "experience",
    "achievements",
  ]) {
    await p.goto(base + "/" + path);
    await p.evaluate(() => {
      localStorage.graphics = "Balanced";
      localStorage.theme = "dark";
    });
    await p.reload();
    await p
      .locator(
        path === "skills"
          ? ".sphere"
          : path === "experience"
            ? ".timeline"
            : ".objectView canvas",
      )
      .waitFor();
    await p.waitForTimeout(400);
    if (path === "skills" || path === "achievements")
      await p.screenshot({ path: out + "/" + path + "-active.png" });
    console.log(path, "OK");
  }
} finally {
  await b.close();
}
const fallback = await launch(["--disable-webgl"]);
try {
  const p = await fallback.newPage();
  await p.goto(base);
  await p.waitForTimeout(900);
  assert(
    await p
      .locator(".portrait img")
      .evaluate(
        (i) => i.naturalWidth > 0 && getComputedStyle(i).opacity === "1",
      ),
  );
  console.log("Fallback OK");
} finally {
  await fallback.close();
}
assert.deepEqual(errors, []);
