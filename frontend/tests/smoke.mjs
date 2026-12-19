import { chromium } from "@playwright/test";
import fs from "node:fs";
import assert from "node:assert/strict";
const base = process.env.URL || "http://localhost:3000";
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const out = process.env.SHOTS || "test-results";
fs.mkdirSync(out, { recursive: true });
const errors = [];
const context = await b.newContext({ reducedMotion: "reduce" });
const p = await context.newPage();
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("Failed to load resource"))
    errors.push(m.text().slice(0, 180));
});
p.setDefaultTimeout(20000);
const sizes = [
  [320, 568],
  [360, 800],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];
async function go(path) {
  const res = await p.goto(base + path, { waitUntil: "domcontentloaded" });
  assert.equal(res.status(), 200, path);
  await p.locator("main").waitFor({ state: "attached" });
  await p.waitForFunction(() => document.querySelector(".site.simple"));
  await p.evaluate(() => document.fonts.ready);
}
try {
  const xml = await (await fetch(base + "/sitemap.xml")).text();
  const paths = Array.from(
    xml.matchAll(/<loc>(.*?)<\/loc>/g),
    (m) => new URL(m[1]).pathname,
  );
  assert(paths.length >= 21);
  console.log("Paths", paths.length);
  for (const path of process.env.FAST ? [] : paths) {
    await go(path);
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      const overflow = await p.evaluate(() => {
        const els = [
          ...document.querySelectorAll(
            "main *:is(button,h1,h2,h3,p,a,input,.card,.panel,select,textarea),header a,header button,footer a",
          ),
        ].filter(
          (e) =>
            !e.closest(".rail,.sphere,.universe") &&
            e.offsetWidth &&
            (e.getBoundingClientRect().x < -2 ||
              e.getBoundingClientRect().right > innerWidth + 2),
        );
        return els.map(
          (e) => e.tagName + "." + e.className + " " + e.innerText.slice(0, 18),
        );
      });
      if (overflow.length) errors.push([path, width, overflow]);
      if (
        (path === "/" || path === "/achievements" || path === "/projects") &&
        [390, 1440].includes(width)
      )
        await p.screenshot({
          path: out + "/" + (path.slice(1) || "home") + width + ".png",
          fullPage: path === "/achievements",
        });
    }
    const links = await p
      .locator("a")
      .evaluateAll((as) =>
        as.map((a) => a.getAttribute("href")).filter((x) => x?.startsWith("/")),
      );
    assert(
      links.every((l) => paths.includes(l.split("?")[0]) || l.includes(".")),
      links.join(","),
    );
    console.log(path, "OK");
  }
  await p.setViewportSize({ width: 1024, height: 768 });
  await go("/resume");
  const links = p.locator(".resume a[download]");
  for (let i = 0; i < 2; i++) {
    const pdf = links.nth(i),
      name = await pdf.getAttribute("download");
    const [d] = await Promise.all([p.waitForEvent("download"), pdf.click()]);
    assert.equal(d.suggestedFilename(), name);
    assert(
      fs
        .readFileSync(await d.path())
        .equals(fs.readFileSync("public/resumes/" + name)),
    );
    await p.locator(".sheet").nth(i).click();
    await p.waitForSelector('dialog canvas[width="2100"]');
    await p.getByLabel("Zoom in").click();
    assert.equal(
      await p.locator("dialog canvas").evaluate((e) => e.style.width),
      "125%",
    );
    await p.keyboard.press("Escape");
    console.log(name, "preview & download OK");
  }
  await go("/achievements");
  await p.waitForFunction(
    () => document.querySelectorAll("button.doc").length === 6,
  );
  assert.equal(await p.locator("button.doc").count(), 6);
  for (let i = 0; i < 6; i++) {
    await p.locator("button.doc").nth(i).click();
    await p.waitForSelector('.paper canvas[width="2100"],.paper img');
    const link = await p.locator("dialog a[download]").getAttribute("href");
    assert(
      fs
        .readFileSync("public" + link)
        .equals(Buffer.from(await (await fetch(base + link)).arrayBuffer())),
    );
    await p.keyboard.press("Escape");
    console.log(link, "OK");
  }
  await p.locator(".filters button").filter({ hasText: "Hackathon" }).click();
  assert.equal(await p.locator("button.doc").count(), 3);
  await go("/");
  await p.locator(".heroFoot button").last().click();
  await p.locator('nav a[href="/projects"]').click();
  await p.waitForURL("**/projects");
  await p.waitForFunction(
    () => document.querySelectorAll(".card").length === 7,
  );
  await p.getByRole("button", { name: "Power BI", exact: true }).click();
  assert.equal(await p.locator(".card").count(), 3);
  await p.keyboard.press("Control+k");
  await p.locator("dialog input").fill("EcoPilot");
  await p.locator("dialog a").first().click();
  await p.waitForURL("**/projects/ecopilot-ai");
  await p.goBack();
  console.log("Filters, search, profile persistence and history OK");
  await go("/skills");
  await p.getByRole("button", { name: "3D view" }).click();
  await p.locator(".sphere").waitFor();
  await go("/playground");
  await p.getByText("Next step").click();
  await p.getByText("Iteration · 3").waitFor();
  if (!process.env.LAYOUT && process.env.TEST_WRITE === "1") {
    await go("/contact");
    const sender = "Test Visitor " + Date.now();
    for (const [name, value] of Object.entries({
      name: sender,
      email: "test@example.org",
      subject: "Local verification",
      message: "Portfolio contact flow test only.",
    }))
      await p.locator("[name=" + name + "]").fill(value);
    await p.locator("form button").click();
    await p.getByText(/Thanks for connecting/).waitFor();
    await p.goto(base + "/admin");
    await p.locator("input[type=password]").fill(process.env.TEST_PASSWORD);
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.getByText("Inbox", { exact: true }).click();
    await p.getByText(sender).waitFor();
    await p.getByText("Sign out").click();
    await p.locator("input[type=password]").waitFor();
    console.log("Contact → admin inbox → logout OK");
  }
  const tc = await b.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const t = await tc.newPage();
  await t.goto(base);
  await t.getByLabel("Menu", { exact: true }).tap();
  await t.locator('dialog a[href="/achievements"]').tap();
  await t.waitForURL("**/achievements");
  await t.locator("button.doc").first().tap();
  await t.locator(".paper img").waitFor();
  console.log("Mobile touch menu and certificate OK");
  const missing = await fetch(base + "/missing-page");
  console.log("Missing route HTTP", missing.status);
  assert.equal(missing.status, 404);
  await p.goto(base + "/missing-page");
  await p.getByText("Back home").waitFor();
} finally {
  console.log("Issues", JSON.stringify(errors));
  await b.close();
}
assert.equal(errors.length, 0);
