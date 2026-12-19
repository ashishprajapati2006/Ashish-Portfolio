import { useState, useEffect, useRef, lazy, Suspense } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Layers,
  BrainCircuit,
  ChartNoAxesColumn,
  MapPin,
} from "lucide-react";
import { Site, list, href } from "../data/site";
import { Certificates, Resume, Viewer } from "./Documents";
import { Tilt, External, CopyButton, Social } from "./UI";
import ContactForm from "./contact/ContactForm";
import { useActive } from "./3d/Universe";
import TechnologyMark from "./3d/TechnologyMark";
const Scene = lazy(() => import("./3d/ObjectView"));
function ObjectView(props: React.ComponentProps<typeof Scene>) {
  return (
    <Suspense fallback={<div className="objectView" aria-hidden="true" />}>
      <Scene {...props} />
    </Suspense>
  );
}
const overview = [
  "Python",
  "SQL",
  "Power BI",
  "Excel",
  "PostgreSQL",
  "Machine Learning",
  "Deep Learning",
  "FastAPI",
  "Streamlit",
  "Git",
  "GitHub",
  "TensorFlow",
  "Docker",
  "Pandas",
];
function Skills({
  site,
  mode,
  simple,
}: {
  site: Site;
  mode: string;
  simple: boolean;
}) {
  const lines = useRef<HTMLCanvasElement>(null);
  const [filter, set] = useState(
      mode === "AI" ? "AI & ML" : mode === "Data" ? "Data analytics" : "All",
    ),
    [grid, view] = useState(simple),
    [sel, choose] = useState(
      mode === "AI" ? "TensorFlow" : mode === "Data" ? "Power BI" : "Python",
    );
  const groups = site.skills.filter(
    (x) => filter === "All" || x.title === filter,
  );
  const all = [...new Set(groups.flatMap((group) => list(group.items)))];
  if (groups.some((group) => group.title === "AI & ML")) {
    if (!all.includes("Machine Learning")) all.push("Machine Learning");
    if (!all.includes("Deep Learning")) all.push("Deep Learning");
  }
  const names =
    filter === "All" && !grid ? overview.filter((n) => all.includes(n)) : all;
  const { ref, active } = useActive(),
    redraw = useRef(() => {}),
    angle = useRef(0),
    drag = useRef<number | null>(null);
  const related = site.projects.filter(
      (p) =>
        p.group === sel ||
        list(p.tags).includes(sel) ||
        (sel === "Deep Learning" && /CNN|LSTM/.test(p.tags)),
    ),
    category = site.skills.find(
      (g) =>
        list(g.items).includes(sel) ||
        (["Machine Learning", "Deep Learning"].includes(sel) &&
          g.title === "AI & ML"),
    );
  useEffect(() => {
    if (!active || grid) return;
    let id = 0,
      last = 0;
    const el = ref.current!;
    const buttons = Array.from(el.querySelectorAll("button"));
    function run(t: number) {
      if (!simple) id = requestAnimationFrame(run);
      if (
        t &&
        (t - last < 33 ||
          (drag.current === null && el.matches(":hover,:focus-within")))
      )
        return;
      if (!simple && drag.current === null && !el.matches(":hover"))
        angle.current += Math.min(50, t - last) * 0.00015;
      last = t;
      const r = el.clientWidth * 0.377;
      const ctx = lines.current?.getContext("2d");
      ctx?.clearRect(0, 0, 600, 600);
      const points: number[][] = [];
      buttons.forEach((e, i) => {
        const y = 1 - (2 * (i + 0.5)) / names.length,
          b = Math.sqrt(1 - y * y),
          a = i * 2.39996 + angle.current,
          z = Math.cos(a) * b;
        const o = e as HTMLElement;
        o.style.transform =
          "translate(-50%,-50%) translate3d(" +
          r * b * Math.sin(a) +
          "px," +
          r * y +
          "px," +
          r * z * 0.64 +
          "px) scale(" +
          (0.81 + z * 0.23) +
          ")";
        o.style.opacity = String(0.63 + z * 0.37);
        o.style.zIndex = String(100 + Math.round(z * 90));
        const px = 300 + 226 * b * Math.sin(a),
          py = 300 + 226 * y;
        points.push([px, py]);
        if (ctx && o.classList.contains("linked")) {
          ctx.beginPath();
          ctx.moveTo(300, 300);
          ctx.lineTo(px, py);
          ctx.strokeStyle = "rgba(148,125,255,.6)";
          ctx.stroke();
        }
        if (ctx && i >= 3) {
          ctx.beginPath();
          ctx.moveTo(points[i - 3][0], points[i - 3][1]);
          ctx.lineTo(px, py);
          ctx.strokeStyle = "rgba(155,149,246,.23)";
          ctx.stroke();
        }
      });
    }
    redraw.current = () => {
      if (simple) run(0);
    };
    run(0);
    const observer = new ResizeObserver(() => redraw.current());
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(id);
    };
  }, [active, grid, names.length, simple, ref, filter]);
  return (
    <>
      <h1>
        Skills<span>.</span>
      </h1>
      <div className="filters">
        {["All", ...site.skills.map((x) => x.title)].map((x) => (
          <button
            key={x}
            aria-pressed={filter === x}
            onClick={() => {
              set(x);
              choose(
                list(
                  site.skills.find((g) => g.title === x)?.items ||
                    site.skills[0]?.items ||
                    "",
                )[0] || "",
              );
            }}
          >
            {x === "All" && !grid ? "Overview" : x}
          </button>
        ))}
        <button onClick={() => view(!grid)}>
          <Layers size={16} />
          {grid ? "3D view" : "Grid view"}
        </button>
      </div>
      <div className="split">
        <div
          ref={ref}
          className={grid ? "filters skillgrid" : "sphere"}
          onPointerDown={(e) => {
            drag.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (drag.current === null || grid) return;
            if (Math.abs(e.clientX - drag.current) > 3) {
              e.currentTarget.setPointerCapture(e.pointerId);
              angle.current += (e.clientX - drag.current) * 0.012;
              redraw.current();
              drag.current = e.clientX;
            }
          }}
          onPointerLeave={() => (drag.current = null)}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {!grid && (
            <canvas
              aria-hidden
              ref={lines}
              width={600}
              height={600}
              className="w-full absolute inset-0 pointer-events-none"
            />
          )}
          {names.map((n) => (
            <button
              key={filter + n + grid}
              title={n}
              aria-label={n}
              aria-pressed={sel === n}
              className={
                related.some((q) => list(q.tags).includes(n)) ? "linked" : ""
              }
              onClick={() => choose(n)}
            >
              <TechnologyMark name={n} />
              <span>{n}</span>
            </button>
          ))}
        </div>
        <div className="panel">
          <small>{category?.title}</small>
          <h2>{sel}</h2>
          {sel === "Deep Learning" && (
            <p>
              Neural networks for image recognition and translation, including
              CNNs and LSTMs.
            </p>
          )}
          {related.length ? (
            <>
              <p>Projects using {sel}</p>
              {related.map((p) =>
                site.sections.some(
                  (s) => s.title === "Projects" && s.visible,
                ) ? (
                  <Link
                    className="row"
                    href={"/projects/" + p.slug}
                    key={p.slug}
                  >
                    {p.title}
                    <ArrowUpRight />
                  </Link>
                ) : (
                  <div className="row" key={p.slug}>
                    {p.title}
                  </div>
                ),
              )}
            </>
          ) : (
            <p>Part of my {category?.title.toLowerCase()} toolkit.</p>
          )}
          <div className="tags">
            {list(category?.items || "")
              .filter((x) => x !== sel)
              .slice(0, 5)
              .map((x) => (
                <button key={x} onClick={() => choose(x)}>
                  {x}
                </button>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
function Contact({
  p,
  simple,
  projects,
}: {
  p: Site["profile"];
  simple: boolean;
  projects: boolean;
}) {
  const [success, setSuccess] = useState(false);
  return (
    <div className={"split contact" + (success ? " connected" : "")}>
      <div>
        <h1>
          Let’s connect<span>.</span>
        </h1>
        <p>
          <a href={"mailto:" + p.email}>{p.email}</a>
        </p>
        <div className="links">
          <CopyButton label="Copy email" value={p.email} />
          <Social p={p} />
        </div>
        <ObjectView kind="globe" simple={simple} />
        <div className="inline">
          <MapPin />
          Kota, Rajasthan · India
        </div>
      </div>
      <ContactForm email={p.email} projects={projects} onSuccess={setSuccess} />
    </div>
  );
}
export default function Sections({
  site,
  path,
  mode,
  quality,
}: {
  site: Site;
  path: string;
  mode: string;
  quality: string;
}) {
  const p = site.profile,
    simple = quality === "Performance",
    [k, set] = useState(3),
    [n, step] = useState(2),
    [file, open] = useState("");
  const link = (name: string) =>
    site.sections.some((s) => s.visible && s.title === name) && (
      <Link className="inline" href={href(name)}>
        {name}
        <ArrowRight />
      </Link>
    );
  return (
    <div className="inner">
      <Suspense fallback={<div className="skeleton">Loading…</div>}>
        {path === "/about" && (
          <>
            <div className="split about">
              <div>
                <small>About me</small>
                <h1>
                  {p.name}
                  <span>.</span>
                </h1>
                <p>{p.bio}</p>
                <p>
                  I’m interested in data analyst and AI/ML engineering roles
                  where I can take a project from the first query to a working
                  product.
                </p>
                <div className="links">
                  {link("Education")}
                  {link("Experience")}
                  {link("Resume")}
                </div>
              </div>
              <Tilt className="identity">
                <img src={p.photo} alt={p.name} />
                <div className="interest">
                  <ChartNoAxesColumn />
                  Data Analytics
                </div>
                <div className="interest ai">
                  <BrainCircuit />
                  Artificial Intelligence
                </div>
              </Tilt>
            </div>
            <div className="stats">
              {[
                [site.projects.length, "Projects"],
                [site.experience.length, "Internships"],
                [site.certifications.length, "Credentials"],
                [
                  site.skills.reduce((a, s) => a + list(s.items).length, 0),
                  "Skills & tools",
                ],
              ].map(([a, b]) => (
                <div key={b}>
                  <h2>{a}</h2>
                  {b}
                </div>
              ))}
            </div>
            <div className="split">
              <ObjectView kind="globe" simple={simple} />
              <div className="timeline">
                <h3>{p.university}</h3>
                <p>
                  {p.years} · {p.education}
                </p>
                {site.experience.map((e) => (
                  <details key={e.title}>
                    <summary>{e.title}</summary>
                    <p>
                      {e.organization} · {e.period}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </>
        )}
        {path === "/skills" && (
          <Skills key={mode + simple} site={site} mode={mode} simple={simple} />
        )}
        {path === "/experience" && (
          <>
            <h1>
              Experience<span>.</span>
            </h1>
            <div className="timeline experienceLine">
              {site.experience.map((e, i) => {
                const cert = site.certifications.find(
                  (c) => c.url && c.url === e.url,
                );
                return (
                  <Tilt key={i}>
                    <details open className="panel">
                      <summary>
                        <small>
                          {e.period} · {e.location}
                        </small>
                        <h3>{e.title}</h3>
                        {e.organization}
                      </summary>
                      <p>{e.detail}</p>
                      {cert?.asset ? (
                        <button
                          className="inline"
                          onClick={() => open(cert.asset)}
                        >
                          View certificate <ArrowUpRight />
                        </button>
                      ) : (
                        <External url={e.url}>Certificate</External>
                      )}
                    </details>
                  </Tilt>
                );
              })}
            </div>
            {file && (
              <Viewer
                items={site.certifications.filter((c) =>
                  site.experience.some((exp) => exp.url && exp.url === c.url),
                )}
                select={open}
                src={file}
                title="Internship certificate"
                close={() => open("")}
              />
            )}
          </>
        )}
        {path === "/education" && (
          <>
            <div className="split">
              <Tilt className="panel academic">
                <small>{p.years}</small>
                <h1>
                  Education<span>.</span>
                </h1>
                <h3>{p.education}</h3>
                <p>{p.university}</p>
                {p.grade && <p>CGPA · {p.grade}</p>}
              </Tilt>
              <ObjectView kind="cap" simple={simple} />
            </div>
            <div className="timeline academicLine">
              <div>
                <h3>Technical interests</h3>
                <p>
                  Data structures in C++, relational databases, data
                  visualization and machine learning.
                </p>
                {link("Skills")}
              </div>
              <div>
                <h3>Beyond the classroom</h3>
                <p>
                  I represented RTU Kota with The Trackers as a grand finalist
                  at Arjuna 2.0, organized by NIT Agartala.
                </p>
                {link("Achievements")}
              </div>
            </div>
          </>
        )}
        {path === "/achievements" && (
          <>
            <div className="split awards">
              <div>
                <h1>
                  Achievements<span>.</span>
                </h1>
                {site.achievements.map((a) => (
                  <div className="award" key={a.title}>
                    <h3>{a.title}</h3>
                    <p>{a.detail}</p>
                    <External url={a.url}>Record</External>
                  </div>
                ))}
              </div>
              <ObjectView kind="trophy" simple={simple} />
            </div>
            <Certificates items={site.certifications} />
          </>
        )}
        {path === "/certifications" && (
          <>
            <h1>
              Certifications<span>.</span>
            </h1>
            <Certificates items={site.certifications} />
          </>
        )}
        {path === "/resume" && <Resume p={p} mode={mode} />}
        {path === "/contact" && (
          <Contact
            p={p}
            simple={simple}
            projects={site.sections.some(
              (s) => s.visible && s.title === "Projects",
            )}
          />
        )}
        {path === "/playground" && (
          <>
            <small>Playground · Illustrative data</small>
            <h1>
              K-means in 3D<span>.</span>
            </h1>
            <div className="split">
              <ObjectView kind="cluster" simple={simple} k={k} iteration={n} />
              <div className="panel">
                <h3>Find groups in 150 points</h3>
                <p>
                  Drag to rotate. Each diamond marks a cluster center. Every
                  step moves each center to the average of its points, then
                  assigns points to their closest center.
                </p>
                <label>
                  Clusters · {k}
                  <input
                    type="range"
                    min={2}
                    max={5}
                    value={k}
                    onChange={(e) => {
                      set(+e.target.value);
                      step(0);
                    }}
                  />
                </label>
                <label>
                  Iteration · {n}
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={n}
                    onChange={(e) => step(+e.target.value)}
                  />
                </label>
                <div className="links">
                  <button
                    className="btn primary"
                    disabled={n >= 12}
                    onClick={() => step(n + 1)}
                  >
                    Next step
                  </button>
                  <button
                    className="inline"
                    onClick={() => {
                      step(0);
                      set(3);
                    }}
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </Suspense>
    </div>
  );
}
