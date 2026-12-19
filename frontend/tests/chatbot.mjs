import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { buildSync } from "esbuild";

const knowledge = JSON.parse(fs.readFileSync("src/data/chatbot.json", "utf8"));
const { outputFiles } = buildSync({
  stdin: {
    contents:
      'export * from "./src/lib/chatbotEngine"; export {initial} from "./src/data/site"',
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
});
const { matchQuestion, relatedProjects, initial } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const ids = new Set();
for (const entry of knowledge.entries) {
  assert(!ids.has(entry.id), entry.id);
  ids.add(entry.id);
  for (const q of entry.questions)
    assert.equal(matchQuestion(q)?.id, entry.id, q);
  if (entry.project || entry.filter)
    assert(relatedProjects(entry, initial.projects).length, entry.id);
}
assert.deepEqual(
  knowledge.quickQuestions.map((q) => matchQuestion(q)?.id),
  [
    "about",
    "skills",
    "projects",
    "internships",
    "achievements",
    "hire",
    "resume",
    "contact",
  ],
);
for (const [q, id] of Object.entries({
  "what are his sklls": "skills",
  "Ashish kya karta hai": "work",
  "Ashish ke projects dikhao": "projects",
  proj: "projects",
  internshp: "internships",
  educat: "education",
  "Tell me about Ashish skills": "skills",
  "internships at MNIT": "mnit",
  "PharmSight ka experience": "pharmsight",
  certific: "certificates",
  "résumé bhejo": "resume",
  "Ashish ka CGPA kitna hai": "cgpa",
  "EcoPliot project": "ecopilot",
  "Power BI projects": "power-bi",
  "Ola ka github": "ola",
  "GitHub pe projects dikhao": "repositories",
  "what is his favourite movie": undefined,
  "does he play games": undefined,
  bio: "about",
  "projects in machine learning": "ai-projects",
  "uska contact kya hai": "contact",
  "what's the weather today": undefined,
  "tell me a joke": undefined,
  "what is his salary": undefined,
  "": undefined,
}))
  assert.equal(matchQuestion(q)?.id, id, q);
console.log(
  "Local knowledge, suggestions, matching and project references passed",
);
if (!process.env.URL) process.exit(0);

const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
});
const errors = [];
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(25000);
  page.setDefaultNavigationTimeout(90000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "doNotTrack", { value: "1" }),
  );
  await page.goto(process.env.URL, { waitUntil: "domcontentloaded" });
  await page.locator(".site.simple").waitFor();
  await page.locator(".welcome[open]").waitFor({ state: "hidden" });
  const launch = page.locator(".ask-launch");
  const panel = page.locator(".ask-panel");
  const field = panel.getByRole("textbox");
  const last = panel.locator(".ask-turn").last();
  const button = (name) => panel.getByRole("button", { name, exact: true });
  const send = async (text) => {
    await field.fill(text);
    await field.press("Enter");
    await panel.locator(".ask-typing").waitFor();
    await last.locator(".ask-reply").waitFor();
  };
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    const overlaps = await launch.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [
        ...document.querySelectorAll(
          ".heroFoot button,.heroFoot a,.intro a,.top",
        ),
      ]
        .filter((a) => {
          const b = a.getBoundingClientRect();
          return (
            b.width &&
            r.left < b.right &&
            r.right > b.left &&
            r.top < b.bottom &&
            r.bottom > b.top
          );
        })
        .map((a) => a.textContent);
    });
    assert.deepEqual(overlaps, [], String(width));
    await launch.click();
    assert.equal(await panel.locator(".ask-suggestions button").count(), 8);
    assert.equal(
      await panel.locator(".ask-bubble").innerText(),
      knowledge.welcome,
    );
    assert(
      await panel.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          box = el.querySelector(".ask-log");
        return (
          b.left >= 0 &&
          b.right <= innerWidth &&
          b.top >= 0 &&
          b.bottom <= innerHeight &&
          box.scrollWidth <= box.clientWidth
        );
      }),
      String(width),
    );
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/ask" + width + ".png",
      });
    await button("Close chat").click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.locator(".top").waitFor();
    const blocked = await page.locator("footer a").evaluateAll((links) =>
      links
        .filter((link) => {
          const r = link.getBoundingClientRect();
          return !link.contains(
            document.elementFromPoint(r.right - 2, r.top + r.height / 2),
          );
        })
        .map((link) => link.textContent),
    );
    assert.deepEqual(blocked, [], "Footer " + width);
    await page.locator(".top").click();
    await page.locator(".top").waitFor({ state: "hidden" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await launch.click();
  await button(knowledge.quickQuestions[2]).click();
  await last.locator(".ask-reply").waitFor();
  const cards = last.locator(".ask-project");
  assert.equal(await cards.count(), initial.projects.length);
  for (const [i, project] of initial.projects.entries()) {
    assert.deepEqual(
      await cards
        .nth(i)
        .locator("a")
        .evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
      ["/projects/" + project.slug, project.repo, project.demo].filter(Boolean),
    );
  }
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + "/askProjects.png" });
  await send("EcoPliot project");
  assert.equal(await last.locator(".ask-project").count(), 1);
  await send("CV bhejo");
  for (const link of await last.locator("a[download]").all()) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      link.click(),
    ]);
    assert(
      fs
        .readFileSync(await download.path())
        .equals(
          fs.readFileSync("public/resumes/" + download.suggestedFilename()),
        ),
    );
  }
  assert.equal(await last.locator("a[download]").count(), 2);
  await send("tell me a joke");
  assert.equal(
    await last.locator(".ask-bubble").innerText(),
    knowledge.fallback,
  );
  await field.fill("draft");
  await button("Minimize chat").click();
  await launch.click();
  assert.equal(await field.inputValue(), "draft");
  await button("Close chat").click();
  await launch.click();
  assert.equal(await field.inputValue(), "");
  await button("Quick questions").click();
  await button(knowledge.quickQuestions[7]).click();
  await last.locator(".ask-reply").waitFor();
  const { email, github, linkedin } = initial.profile;
  assert.deepEqual(
    await last
      .locator("a")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
    ["mailto:" + email, linkedin, github, "/contact"],
  );
  await last.getByText("Contact Me").click();
  await page.waitForURL("**/contact");
  await page.reload();
  await launch.click();
  assert.equal(await panel.locator(".ask-turn").count(), 5);
  await button("Clear chat").click();
  assert.equal(await panel.locator(".ask-turn").count(), 0);
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("ask-ashish.chat.v1")),
    null,
  );
  await field.press("Escape");
  await launch.waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Chat UI, cards, PDF downloads, actions and session history passed",
  );
} finally {
  await browser.close();
}
