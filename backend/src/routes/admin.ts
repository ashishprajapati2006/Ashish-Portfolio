import express, { type Request, type Response } from "express";
import sharp from "sharp";
import { query, readSite } from "../database/store.ts";
import { allowed, limited, login, session } from "../middleware/guard.ts";
import { content } from "../validators/validation.ts";
export const admin = express.Router();
const json = express.json({ limit: 4200000, inflate: false });
admin.post(
  "/login",
  express.json({ limit: 2048, inflate: false }),
  async (r, res) => {
    if (await limited(r, "login", 8, 15))
      return res.status(429).json({ error: "Try again in 15 minutes." });
    const token = await login(r.body?.password);
    if (!token) return res.status(401).json({ error: "Sign-in failed." });
    res.cookie("ap_admin", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: r.get("origin")?.startsWith("https:"),
      maxAge: 28800000,
      path: "/api/admin",
    });
    return res.json({ ok: true });
  },
);
admin.use(async (r, res, next) => {
  if (!(await allowed(r)))
    return res.status(401).json({ error: "Please sign in." });
  next();
});
async function messages() {
  return (
    await query("SELECT * FROM ap_messages ORDER BY created DESC LIMIT 500")
  ).map(({ body, ...row }) => ({ ...row, ...JSON.parse(body) }));
}
admin.get("/messages", async (_r, res) => res.json(await messages()));
admin.get("/", async (_r, res) =>
  res.json({
    ...(await readSite()),
    messages: await messages(),
    views: await query("SELECT * FROM ap_views ORDER BY hits DESC"),
  }),
);
admin.post("/logout", async (r, res) => {
  await query("DELETE FROM ap_sessions WHERE id=$1", [session(r)]);
  res.clearCookie("ap_admin", { path: "/api/admin" }).json({ ok: true });
});
admin.post(
  "/upload",
  express.raw({ type: "multipart/form-data", limit: 4200000, inflate: false }),
  upload,
);
async function upload(r: Request, res: Response) {
  const fail = (error: string) => res.status(400).json({ error });
  if (!Buffer.isBuffer(r.body)) return fail("Choose a file.");
  const data = await new Response(new Uint8Array(r.body), {
    headers: { "content-type": r.get("content-type")! },
  })
    .formData()
    .catch(() => null);
  if (!data) return fail("Invalid form data.");
  const item = data.get("file"),
    type = data.get("type");
  if (!(item instanceof File) || item.size > 4000000)
    return fail("Choose a file under 4 MB.");
  let bytes: Buffer = Buffer.from(await item.arrayBuffer()),
    mime = "application/pdf";
  if (item.type === mime) {
    if (
      type === "image" ||
      !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
      !bytes.subarray(-2048).includes("%%EOF") ||
      /\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(bytes.toString("latin1"))
    )
      return fail("Choose a plain PDF.");
  } else {
    if (
      type === "pdf" ||
      !["image/png", "image/jpeg", "image/webp"].includes(item.type)
    )
      return fail("Choose a PNG, JPEG or WebP.");
    const img = sharp(bytes, { limitInputPixels: 20000000 });
    if (!["png", "jpeg", "webp"].includes((await img.metadata()).format))
      return fail("Invalid image.");
    bytes = await img
      .rotate()
      .resize({ width: 2000, withoutEnlargement: true })
      .webp({ quality: 91 })
      .toBuffer();
    mime = "image/webp";
  }
  const id =
    crypto.randomUUID() + (mime === "application/pdf" ? ".pdf" : ".webp");
  await query("INSERT INTO ap_media VALUES($1,$2,$3)", [id, mime, bytes]);
  return res.json({ url: "/api/media/" + id });
}
admin.post("/save", json, async (r, res) => {
  const { site, version } = r.body || {};
  if (!Number.isSafeInteger(version) || version < 0)
    return res.status(400).json({ error: "Invalid version." });
  const check = content.safeParse(site);
  if (!check.success) {
    const e = check.error.issues[0];
    return res
      .status(400)
      .json({ error: e.path.join(" → ") + " • " + e.message });
  }
  const body = JSON.stringify(check.data);
  const rows =
    version === 0
      ? await query(
          "INSERT INTO ap_site VALUES(1,1,$1) ON CONFLICT(id) DO NOTHING RETURNING version",
          [body],
        )
      : await query(
          "UPDATE ap_site SET body=$1,version=version+1 WHERE id=1 AND version=$2 RETURNING version",
          [body, version],
        );
  return rows.length
    ? res.json(rows[0])
    : res
        .status(409)
        .json({ error: "Newer version found. Reload before editing again." });
});
