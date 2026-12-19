import { chromium } from "@playwright/test";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 240));
});
p.setDefaultTimeout(30000);
try {
  await p.goto(pathToFileURL("Ashish-Portfolio.html").href);
  await p.locator(".portrait canvas").waitFor();
  await p.locator(".welcome[open]").waitFor({ state: "hidden" });
  await p.waitForTimeout(900);
  fs.mkdirSync("test-results", { recursive: true });
  await p.screenshot({ path: "test-results/offline.png" });
  await p.locator(".resumeBtn").click();
  await p.locator(".sheet").first().click();
  await p.waitForSelector('.paper canvas[width="2100"]');
  await p.keyboard.press("Escape");
  await p.locator('footer a[href="#/achievements"]').click();
  await p.locator("button.doc").first().click();
  await p.waitForFunction(
    () => document.querySelector(".paper img")?.naturalWidth > 0,
  );
  await p.keyboard.press("Escape");
  await p.locator('footer a[href="#/contact"]').click();
  await p.getByText("Open email app").waitFor();
  console.log("Standalone render, navigation, document and contact checks OK");
} finally {
  await b.close();
}
