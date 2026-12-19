import { cache } from "react";
import { notFound } from "next/navigation";
import { pathList, pages, href } from "../../data/site";
import { readSite } from "../../services/backend";
import Portfolio from "../../components/Portfolio";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ path?: string[] }> };
const get = cache(async (path: string) => {
  const { site } = await readSite(),
    p = site.profile,
    project = site.projects.find((q) => path === "/projects/" + q.slug);
  const title =
    (project?.title || pages.find((x) => href(x) === path) || "Portfolio") +
    " • " +
    p.name +
    (path === "/" ? " | Data Analyst & AI/ML Engineer" : "");
  return { site, p, project, title, description: project?.summary || p.intro };
});
export async function generateMetadata({ params }: Props) {
  const path = "/" + ((await params).path || []).join("/"),
    { project, title, description } = await get(path);
  const images = [project?.image || "/images/avatar.webp"];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, images, url: path },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Page({ params }: Props) {
  const path = "/" + ((await params).path || []).join("/"),
    { site, p, project } = await get(path);
  if (!pathList(site).includes(path)) notFound();
  const author = {
    "@type": "Person",
    name: p.name,
    email: p.email,
    sameAs: [p.linkedin, p.github, p.portfolio].filter(Boolean),
  };
  const schema = {
    "@context": "https://schema.org",
    ...(project
      ? {
          "@type": "CreativeWork",
          name: project.title,
          description: project.summary,
          author,
          url: project.repo || project.demo || undefined,
        }
      : author),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Portfolio site={site} path={path} />
    </>
  );
}
