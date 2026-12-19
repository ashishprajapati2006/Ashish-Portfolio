import Link from "next/link";
import { ArrowUpRight, Download, Mail } from "lucide-react";
import { fileNames, href, type Site } from "../../data/site";
import knowledge from "../../data/chatbot.json";
import { answers, relatedProjects } from "../../lib/chatbotEngine";

export default function ChatMessage({
  id,
  site,
  close,
}: {
  id: string;
  site: Site;
  close: () => void;
}) {
  const entry = answers.get(id);
  const profile = site.profile;
  const visible = (title: string) =>
    site.sections.some((s) => s.title === title && s.visible);
  const projects =
    entry && visible("Projects") ? relatedProjects(entry, site.projects) : [];
  const section = (name: string) =>
    visible(name) && (
      <Link href={href(name)} onClick={close}>
        {name === "Contact" ? "Contact Me" : "View " + name} <ArrowUpRight />
      </Link>
    );
  const external = (url: string, title: string) =>
    url && (
      <a href={url} target="_blank" rel="noreferrer">
        {title} <ArrowUpRight />
      </a>
    );
  const contact = !entry || entry.action === "contact";

  return (
    <div className="ask-reply">
      <div className="ask-bubble">
        {entry?.answer.replace("{email}", () => profile.email) ??
          knowledge.fallback}
      </div>
      {projects.map((p) => (
        <div className="ask-project" key={p.slug}>
          <Link
            className="ask-title"
            href={"/projects/" + p.slug}
            onClick={close}
          >
            <img src={p.image} alt="" width="64" height="44" loading="lazy" />
            <span>
              {p.title}
              <span>{p.group}</span>
            </span>
            <ArrowUpRight />
          </Link>
          {(p.repo || p.demo) && (
            <div className="ask-links">
              {external(p.repo, "GitHub")}
              {external(p.demo, "Live demo")}
            </div>
          )}
        </div>
      ))}
      <div className="ask-links">
        {entry?.action === "resume" &&
          visible("Resume") &&
          [profile.dataResume, profile.aiResume].map(
            (url, i) =>
              url && (
                <a key={i} href={url} download={fileNames[i]}>
                  <Download />{" "}
                  {i ? "AI/ML Engineer Resume" : "Data Analyst Resume"}
                </a>
              ),
          )}
        {contact && (
          <>
            {profile.email && (
              <a href={"mailto:" + profile.email} title={profile.email}>
                <Mail />
                Email
              </a>
            )}
            {external(profile.linkedin, "LinkedIn")}
            {external(profile.github, "GitHub")}
          </>
        )}
        {entry?.action === "achievements" && section("Achievements")}
        {entry?.section
          ? section(entry.section)
          : contact && section("Contact")}
      </div>
    </div>
  );
}
