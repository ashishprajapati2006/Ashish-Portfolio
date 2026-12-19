import express, { type ErrorRequestHandler } from "express";
import { guard, persistent } from "./config.ts";
import { query, readSite } from "./database/store.ts";
import { limited } from "./middleware/guard.ts";
import { admin } from "./routes/admin.ts";
import { submit } from "./routes/contact.ts";

export const app = express();
app.disable("x-powered-by");
app.disable("etag");
app.use((_r, res, next) => {
  res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff");
  next();
});
app.get("/api/health", async (_r, res) => {
  if (persistent) await query("SELECT version FROM ap_site WHERE id=1");
  res.json({ ok: true });
});
app.use("/api", guard);
app.get("/api/site", async (_r, res) => res.json(await readSite()));
app.get("/api/projects", async (_r, res) =>
  res.json((await readSite()).site.projects),
);
app.get("/api/achievements", async (_r, res) =>
  res.json((await readSite()).site.achievements),
);
app.get("/api/media/:id", async (r, res) => {
  if (!persistent) return res.sendStatus(404);
  const [row] = await query<{ mime: string; bytes: Uint8Array }>(
    "SELECT mime,bytes FROM ap_media WHERE id=$1",
    [r.params.id],
  );
  if (!row) return res.sendStatus(404);
  return res
    .set("Cache-Control", "public,max-age=31536000,immutable")
    .set("Content-Security-Policy", "default-src 'none'; sandbox")
    .type(row.mime)
    .send(Buffer.from(row.bytes));
});
app.post(
  "/api/contact",
  express.json({ limit: 25000, inflate: false }),
  submit,
);
app.post(
  "/api/views",
  express.text({ limit: 300, inflate: false }),
  async (r, res) => {
    if (
      persistent &&
      typeof r.body === "string" &&
      !(await limited(r, "views", 120, 1))
    ) {
      const { site } = await readSite();
      const visible = site.sections
        .filter((s) => s.visible)
        .map((s) => "/" + s.title.toLowerCase());
      if (
        r.body === "/" ||
        visible.includes(r.body) ||
        (visible.includes("/projects") &&
          site.projects.some((p) => r.body === "/projects/" + p.slug))
      ) {
        await query(
          "INSERT INTO ap_views VALUES($1,1) ON CONFLICT(path) DO UPDATE SET hits=ap_views.hits+1",
          [r.body],
        );
      }
    }
    res.sendStatus(204);
  },
);
app.use(
  "/api/admin",
  persistent
    ? admin
    : (_req, res) =>
        res
          .status(503)
          .json({ error: "Editor unavailable in email-only mode." }),
);
app.use((_r, res) => res.status(404).json({ error: "Unknown endpoint." }));
const errors: ErrorRequestHandler = (err, _r, res, _next) => {
  void _next;
  const status = [400, 413, 415].includes(err?.status) ? err.status : 503;
  res.status(status).json({
    error:
      status === 503 ? "Service temporarily unavailable." : "Invalid request.",
  });
};
app.use(errors);
