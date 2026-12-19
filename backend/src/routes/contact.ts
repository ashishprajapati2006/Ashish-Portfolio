import { persistent } from "../config.ts";
import type { Request, Response } from "express";
import { createHash } from "node:crypto";
import { query } from "../database/store.ts";
import { limited } from "../middleware/guard.ts";
import { contact } from "../validators/validation.ts";
export async function submit(r: Request, res: Response) {
  if (!r.is("application/json"))
    return res.status(415).json({ error: "JSON required." });
  if (await limited(r, "contact", 5, 10))
    return res.status(429).json({ error: "Try again in ten minutes." });
  const result = contact.safeParse(r.body);
  if (!result.success)
    return res.status(400).json({ error: "Please check the contact fields." });
  const key = process.env.RESEND_API_KEY?.trim();
  const to =
    process.env.RECEIVER_EMAIL?.trim() || process.env.CONTACT_TO?.trim();
  const from =
    process.env.CONTACT_FROM?.trim() || "Portfolio <onboarding@resend.dev>";
  const m = result.data;
  // A retry after a dropped response can safely replay a confirmed submission.
  const windowId = Math.floor(Date.now() / 600000);
  const id = createHash("sha256")
    .update(windowId + JSON.stringify(m))
    .digest("hex");
  if (persistent) {
    const created = await query(
      "INSERT INTO ap_messages VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING RETURNING id",
      [id, new Date().toISOString(), JSON.stringify(m), "Inbox only"],
    );
    if (!created.length) return res.json({ stored: true });
  } else if (!key || !to)
    return res.status(503).json({ error: "Email unavailable." });
  if (key && to) {
    let accepted = false;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: "Bearer " + key,
          "Idempotency-Key": "portfolio/" + id,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: "Portfolio • " + m.subject,
          reply_to: m.email,
          text: [
            `Name: ${m.name}`,
            `Email: ${m.email}`,
            `Company: ${m.company || "—"}`,
            `Opportunity: ${m.opportunity}`,
            "",
            m.message,
          ].join("\n"),
        }),
      });
      accepted = res.ok && !!(await res.json()).id;
    } catch {
      // Keep provider errors and request details out of public responses.
    }
    if (!persistent)
      return accepted
        ? res.status(202).json({ sent: true })
        : res.status(503).json({ error: "Email unavailable." });
    await query("UPDATE ap_messages SET delivery=$1 WHERE id=$2", [
      accepted ? "Accepted by Resend" : "Notification failed",
      id,
    ]).catch(() => {});
  }
  return res.status(201).json({ stored: true });
}
