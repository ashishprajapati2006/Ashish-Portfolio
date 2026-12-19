import { z } from "zod";
import defaults from "../database/defaults.json" with { type: "json" };
const { pages, opportunities } = defaults;
const str = z.string().trim().max(8000),
  req = str.min(1),
  url = z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
  media = z
    .string()
    .regex(
      /^\/(images|projects|certificates|resumes|api\/media)\/[a-zA-Z0-9_.-]+$/,
    );
export const content = z.object({
  profile: z.object({
    name: req,
    email: z.email(),
    linkedin: url,
    github: url,
    portfolio: url,
    photo: media,
    availability: str,
    intro: req,
    bio: req,
    education: req,
    university: req,
    years: req,
    grade: str,
    dataResume: media,
    aiResume: media,
  }),
  projects: z
    .array(
      z.object({
        slug: req.regex(/^[a-z0-9-]+$/),
        title: req,
        image: media,
        group: req,
        tags: str,
        summary: req,
        question: str,
        steps: str,
        result: str,
        next: str,
        repo: url,
        demo: url,
        chart: str.refine(
          (v) =>
            !v ||
            v.split("\n").every((s) => /^.+\|\d+(\.\d+)?\|[^|]*$/.test(s)),
        ),
        featured: z.boolean(),
      }),
    )
    .refine((v) => new Set(v.map((p) => p.slug)).size === v.length),
  skills: z.array(z.object({ title: req, items: req })),
  experience: z.array(
    z.object({
      title: req,
      organization: req,
      location: str,
      period: req,
      detail: req,
      url,
    }),
  ),
  achievements: z.array(z.object({ title: req, detail: req, url })),
  certifications: z.array(
    z.object({
      title: req,
      issuer: req,
      type: req,
      date: str,
      credential: str,
      url,
      asset: media.or(z.literal("")),
    }),
  ),
  sections: z
    .array(z.object({ title: z.enum(pages.slice(1)), visible: z.boolean() }))
    .length(pages.length - 1)
    .refine((v) => new Set(v.map((p) => p.title)).size === v.length),
});
const line = z
  .string()
  .trim()
  .regex(/^[^\p{Cc}\u2028\u2029]*$/u);
export const contact = z.object({
  name: line.min(2).max(100),
  email: line.max(254).pipe(z.email()),
  company: line.max(120),
  subject: line.min(3).max(140),
  opportunity: z.enum(opportunities),
  message: z
    .string()
    .trim()
    .min(10)
    .max(4000)
    .refine((text) => !/\p{Cc}/u.test(text.replace(/[\r\n\t]/g, ""))),
  website: z.literal(""),
});
