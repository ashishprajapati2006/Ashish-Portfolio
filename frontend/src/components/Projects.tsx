import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Search,
} from "lucide-react";
import { Project, list, filters } from "../data/site";
import { Modal, External, CopyButton, Tilt } from "./UI";
function Tags({ text }: { text: string }) {
  return (
    <div className="tags">
      {list(text).map((t) => (
        <span key={t}>{t}</span>
      ))}
    </div>
  );
}
export function Projects({
  all,
  featured = false,
  mode = "All",
}: {
  all: Project[];
  featured?: boolean;
  mode?: string;
}) {
  const [filter, set] = useState(
      mode === "All" ? "All" : mode === "AI" ? "AI/ML" : "Data Analytics",
    ),
    [q, ask] = useState(""),
    [preview, open] = useState<Project>();
  const choices = [
    "All",
    "AI/ML",
    ...new Set([...filters, ...all.map((p) => p.group)]),
  ];
  const matches = all.filter(
    (p) =>
      (filter === "All" ||
        (filter === "AI/ML"
          ? p.group !== "Data Analytics"
          : p.group === filter || list(p.tags).includes(filter))) &&
      [p.title, p.tags, p.group, p.summary]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div className={featured ? "" : "inner"}>
      {!featured && (
        <>
          <div className="sectionTitle">
            <h1>
              Projects<span>.</span>
            </h1>
            <label className="find">
              <Search />
              <input
                value={q}
                onChange={(e) => ask(e.target.value)}
                type="search"
                placeholder="Find a project"
                aria-label="Search projects"
              />
            </label>
          </div>
          <div className="filters">
            {choices.map((x) => (
              <button
                key={x}
                aria-pressed={filter === x}
                onClick={() => set(x)}
              >
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      <div className={"cards " + (featured ? "rail" : "")}>
        {matches.map((p, i) => (
          <Tilt key={p.slug} className="card projectDevice">
            <button
              className="cover"
              onClick={() => open(p)}
              aria-label={"Expand " + p.title}
            >
              <img
                loading={i < 2 && !featured ? "eager" : "lazy"}
                src={
                  p.image.startsWith("/projects/")
                    ? p.image.replace(".webp", "-sm.webp")
                    : p.image
                }
                alt={p.title}
              />
              <Maximize2 />
            </button>
            <div className="copy">
              <small>{p.group}</small>
              <Link href={"/projects/" + p.slug}>
                <h3>
                  {p.title}
                  <ArrowUpRight />
                </h3>
              </Link>
              <p>{p.summary}</p>
              <Tags text={p.tags} />
              <div className="links">
                <Link className="inline" href={"/projects/" + p.slug}>
                  Case study <ArrowRight />
                </Link>
                <External url={p.repo}>GitHub</External>
                <External url={p.demo}>Demo</External>
              </div>
            </div>
          </Tilt>
        ))}
      </div>
      {!matches.length && <p>No matching projects. Try another filter.</p>}
      {preview && (
        <Modal label={preview.title} close={() => open(undefined)}>
          <img className="full" src={preview.image} alt={preview.title} />
        </Modal>
      )}
    </div>
  );
}
function Chart({ chart }: { chart: string }) {
  const [focus, set] = useState(0);
  const bars = chart.split("\n").map((x) => x.split("|")),
    max = Math.max(...bars.map((b) => +b[1]));
  return (
    <div className="panel chart">
      <small>Dashboard breakdown</small>
      <h3>
        {bars[focus][0]} · {bars[focus].slice(1).join("")}
      </h3>
      {bars.map(([label, val, unit], i) => (
        <button
          key={label}
          onMouseEnter={() => set(i)}
          onFocus={() => set(i)}
          onClick={() => set(i)}
          aria-pressed={focus === i}
        >
          <span>{label}</span>
          <strong>
            {val}
            {unit}
          </strong>
          <i style={{ width: (+val / max) * 100 + "%" }} />
        </button>
      ))}
    </div>
  );
}
export function Study({
  project: p,
  all,
}: {
  project: Project;
  all: Project[];
}) {
  const [zoom, set] = useState(false),
    [step, choose] = useState(0),
    i = all.indexOf(p),
    steps = p.steps.split("\n").map((x) => x.split("|")),
    related = all
      .filter(
        (q) =>
          q !== p &&
          (q.group === p.group ||
            list(q.tags).some((t) => list(p.tags).includes(t))),
      )
      .slice(0, 3);
  return (
    <article className="inner study">
      <Link className="inline" href="/projects">
        <ArrowLeft />
        All projects
      </Link>
      <div className="split">
        <div>
          <small>{p.group}</small>
          <h1>{p.title}</h1>
          <p>{p.summary}</p>
          <Tags text={p.tags} />
          <div className="links">
            <External url={p.repo}>GitHub</External>
            <External url={p.demo}>Live demo</External>
            <CopyButton value="" label="Share" />
          </div>
        </div>
        <Tilt>
          <button
            className="monitor"
            onClick={() => set(true)}

            aria-label="Expand project image"
          >
            <img src={p.image} alt={p.title + " preview"} />
          </button>
        </Tilt>
      </div>
      {zoom && (
        <Modal close={() => set(false)} label={p.title}>
          <img className="full" src={p.image} alt={p.title} />
        </Modal>
      )}
      <h2>{p.question}</h2>
      {p.steps && (
        <div className="flow panel">
          <small>Workflow</small>
          <div className="filters">
            {steps.map(([label], j) => (
              <button
                key={label}
                aria-pressed={step === j}
                onClick={() => choose(j)}
              >
                {j + 1} · {label}
              </button>
            ))}
          </div>
          <p key={step}>{steps[step][1]}</p>
        </div>
      )}
      <div className={p.chart ? "split" : ""}>
        {p.chart && <Chart chart={p.chart} />}
        <div>
          {p.result && (
            <>
              <h3>What I found</h3>
              <p>{p.result}</p>
            </>
          )}
          {p.next && (
            <>
              <h3>What I’d test next</h3>
              <p>{p.next}</p>
            </>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <>
          <small>Related work</small>
          <div className="links">
            {related.map((q) => (
              <Link
                className="inline"
                href={"/projects/" + q.slug}
                key={q.slug}
              >
                {q.title}
                <ArrowUpRight />
              </Link>
            ))}
          </div>
        </>
      )}
      <div className="sectionTitle">
        <Link
          href={"/projects/" + all[(i - 1 + all.length) % all.length].slug}
          className="btn"
        >
          <ArrowLeft />
          Previous
        </Link>
        <Link
          className="btn"
          href={"/projects/" + all[(i + 1) % all.length].slug}
        >
          Next project
          <ArrowRight />
        </Link>
      </div>
    </article>
  );
}
