"use client";
import { api } from "../services/api";
import GlassCursor from "./cursor/GlassCursor";
import Welcome from "./welcome/Welcome";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  ArrowRight,
  Download,
  SlidersHorizontal,
  ChevronDown,
  Menu,
  X,
  Search,
  Layers3,
  ChartColumn,
  BrainCircuit,
  Mouse,
  Sun,
  Moon,
  Mail,
  BriefcaseBusiness,
  Check,
} from "lucide-react";
import { Site, href } from "../data/site";
import { Logo, Social, Modal } from "./UI";
import { Space, Portrait } from "./3d/Universe";
import { Projects, Study } from "./Projects";
import Sections from "./Sections";
import Chatbot from "./chatbot/Chatbot";
import SoundSettings from "./audio/SoundSettings";
import { loadSound, soundForClick } from "../lib/soundManager";
const qualities = ["High", "Balanced", "Battery Saver", "Reduced Motion"];
function Title({ mode, staticOnly }: { mode: string; staticOnly: boolean }) {
  const roles =
    mode === "Data"
      ? ["Data Analyst", "BI Enthusiast"]
      : mode === "AI"
        ? ["AI/ML Engineer", "Python Developer"]
        : [
            "Data Analyst",
            "AI/ML Engineer",
            "Python Developer",
            "BI Enthusiast",
            "Problem Solver",
          ];
  const [i, set] = useState(0);
  useEffect(() => {
    if (staticOnly) return;
    const id = setInterval(() => {
      if (!document.hidden && scrollY < innerHeight) set((n) => n + 1);
    }, 4300);
    return () => clearInterval(id);
  }, [staticOnly]);
  return (
    <div className="role">
      <span className="prompt">&gt;_</span>
      <span key={i}>{roles[i % roles.length]}</span>
      <b />
    </div>
  );
}
export default function Portfolio({
  site,
  path,
}: {
  site: Site;
  path: string;
}) {
  const [panel, show] = useState(""),
    [replay, setReplay] = useState(0),
    [native, setNative] = useState(false),
    [mode, change] = useState("All"),
    [setting, qual] = useState("Battery Saver"),
    [reduced, reduce] = useState(false),
    [light, theme] = useState(false),
    [q, find] = useState(""),
    [scroll, sc] = useState(false);
  const selected = reduced ? "Reduced Motion" : setting;
  const quality =
    selected === "Battery Saver" || selected === "Reduced Motion"
      ? "Performance"
      : selected;
  const root = useRef<HTMLDivElement>(null);
  const p = site.profile,
    home = path === "/",
    routes = site.sections.filter((s) => s.visible).map((s) => s.title),
    has = (s: string) => routes.includes(s),
    main = [
      "Home",
      ...routes.filter((s) =>
        ["About", "Skills", "Projects", "Experience"].includes(s),
      ),
    ],
    more = routes.filter((s) => !main.includes(s) && s !== "Resume");
  const work = site.projects.filter(
    (x) =>
      mode === "All" || (mode === "Data") === (x.group === "Data Analytics"),
  );
  const featured = work.filter((x) => x.featured);
  const item = site.projects.find((t) => path === "/projects/" + t.slug);
  useEffect(() => {
    loadSound();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => reduce(motion.matches);
    const visibility = () =>
      root.current?.toggleAttribute("data-hidden", document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    sync();
    motion.addEventListener("change", sync);
    const hardware = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    let initial =
      hardware.connection?.saveData ||
      navigator.hardwareConcurrency <= 2 ||
      (hardware.deviceMemory ?? 8) <= 2
        ? "Battery Saver"
        : innerWidth < 800 || navigator.hardwareConcurrency <= 4
          ? "Balanced"
          : "High";
    try {
      setNative(localStorage.cursor === "native");
      change(localStorage.profileMode || "All");
      theme(localStorage.theme === "light");
      const saved = localStorage.graphics;
      if (saved === "Performance") initial = "Battery Saver";
      else if (qualities.includes(saved)) initial = saved;
    } catch {}
    qual(initial);
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        find("");
        show("Search");
      }
      if (e.key === "Escape") show("");
    };
    const click = (e: PointerEvent) => {
      if (!(e.target as Element).closest("header,dialog"))
        show((x) => (["Settings", "More"].includes(x) ? "" : x));
    };
    const update = () => {
      sc(scrollY > 450);
      const el = root.current;
      if (el) {
        el.style.setProperty(
          "--progress",
          String(
            scrollY /
              Math.max(1, document.documentElement.scrollHeight - innerHeight),
          ),
        );
        el.style.setProperty("--offset", Math.min(scrollY, innerHeight) + "px");
      }
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", click);
    return () => {
      window.removeEventListener("resize", update);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("scroll", update);
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", click);
    };
  }, []);
  useEffect(() => {
    show("");
    if (location.protocol !== "file:" && navigator.doNotTrack !== "1")
      api("views", { method: "POST", body: path }).catch(() => {});
  }, [path]);
  useEffect(() => {
    if (quality === "Performance") return;
    const items = document.querySelectorAll(".reveal,.identity,.resume,.hero");
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          e.target.classList.toggle("entered", e.isIntersecting);
          e.target.classList.toggle("offscreen", !e.isIntersecting);
        }),
      { threshold: 0 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path, quality, mode]);
  useEffect(() => {
    if (quality === "Performance") return;
    let clean: (() => void) | undefined,
      cancelled = false;
    function load() {
      import("./animations").then((mod) => {
        if (!cancelled && root.current) clean = mod.attach(root.current);
      });
    }
    const frame = requestAnimationFrame(load);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      clean?.();
    };
  }, [quality, path, mode]);
  const nav = (name: string) => (
    <Link
      key={name}
      href={href(name)}
      onClick={() => show("")}
      aria-current={
        path === href(name) || (name === "Projects" && item)
          ? "page"
          : undefined
      }
    >
      {name}
    </Link>
  );
  function toggle(name: string) {
    show((x) => (x === name ? "" : name));
  }
  const modes = (
    <div className="modes" aria-label="Professional profile">
      {["All", "Data", "AI"].map((m, i) => {
        const Icon = [Layers3, ChartColumn, BrainCircuit][i];
        return (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => {
              change(m);
              try {
                localStorage.profileMode = m;
              } catch {}
            }}
          >
            <Icon />
            {["All", "Data Analyst", "AI/ML"][i]}
          </button>
        );
      })}
    </div>
  );
  return (
    <div
      ref={root}
      onClickCapture={(e) => soundForClick(e.target)}
      data-quality={selected}
      className={
        "site " +
        (light ? "light " : "") +
        (quality === "Performance" ? "simple " : "") +
        "mode" +
        mode
      }
    >
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Space quality={quality} />
      <Welcome home={home} replay={replay} />
      <GlassCursor
        enabled={!native && selected !== "Reduced Motion"}
        simple={selected === "Battery Saver"}
      />

      <div className="progress" />
      <header className={scroll ? "scrolled" : ""}>
        <div className="wrap bar">
          <Logo />
          <nav>
            {main.map(nav)}
            {more.length > 0 && (
              <div className="drop">
                <button
                  aria-expanded={panel === "More"}
                  onClick={() => toggle("More")}
                >
                  More <ChevronDown size={15} />
                </button>
                {panel === "More" && (
                  <div className="popover">{more.map(nav)}</div>
                )}
              </div>
            )}
          </nav>
          <div className="utilities">
            <button
              aria-label="Search portfolio"
              className="icon search"
              title="Search (Ctrl + K)"
              onClick={() => {
                show("Search");
                find("");
              }}
            >
              <Search />
            </button>
            <div className="drop">
              <button
                className="icon"
                aria-label="Display settings"
                onClick={() => toggle("Settings")}
              >
                <SlidersHorizontal />
              </button>
              {panel === "Settings" && (
                <div className="popover settings">
                  <button
                    onClick={() => {
                      theme(!light);
                      try {
                        localStorage.theme = light ? "dark" : "light";
                      } catch {}
                    }}
                  >
                    {light ? <Moon /> : <Sun />}
                    {light ? "Dark" : "Light"} theme
                  </button>
                  <small>Graphics</small>
                  {qualities.map((s) => (
                    <button
                      key={s}
                      disabled={reduced && s !== "Reduced Motion"}
                      aria-pressed={selected === s}
                      onClick={() => {
                        qual(s);
                        try {
                          localStorage.graphics = s;
                        } catch {}
                      }}
                    >
                      {s === "High" ? "High Quality" : s}
                      {selected === s && <Check />}
                    </button>
                  ))}
                  <small>Interaction</small>
                  <button
                    className="cursorChoice"
                    aria-pressed={!native && selected !== "Reduced Motion"}
                    disabled={selected === "Reduced Motion"}
                    onClick={() => {
                      setNative(!native);
                      try {
                        localStorage.cursor = native ? "glass" : "native";
                      } catch {}
                    }}
                  >
                    3D cursor{" "}
                    {!native && selected !== "Reduced Motion" ? (
                      <Check />
                    ) : null}
                  </button>
                  <button
                    onClick={() => {
                      show("");
                      setReplay((n) => n + 1);
                    }}
                  >
                    Replay Intro
                  </button>
                  <SoundSettings />
                  {modes}
                </div>
              )}
            </div>
            {has("Resume") && (
              <Link className="resumeBtn" href="/resume">
                <Download />
                Resume
              </Link>
            )}
            <button
              className="icon burger"
              aria-label="Menu"
              onClick={() => toggle("Menu")}
            >
              {panel === "Menu" ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {panel === "Menu" && (
        <Modal label="Navigation" close={() => show("")}>
          <div className="mobilemenu">
            {["Home", ...routes].map(nav)}
            <button className="inline" onClick={() => show("Search")}>
              <Search /> Search
            </button>
            {modes}
          </div>
        </Modal>
      )}
      {panel === "Search" && (
        <Modal label="Search" close={() => show("")}>
          <div className="palette">
            <label>
              Search portfolio
              <input
                autoFocus
                type="search"
                placeholder="Search pages, projects or tools"
                value={q}
                onChange={(e) => find(e.target.value)}
              />
            </label>
            {["Home", ...routes]
              .filter((x) => x.toLowerCase().includes(q.toLowerCase()))
              .map(nav)}
            {has("Projects") &&
              site.projects
                .filter((x) =>
                  (x.title + x.tags + x.group)
                    .toLowerCase()
                    .includes(q.toLowerCase()),
                )
                .map((x) => (
                  <Link
                    href={"/projects/" + x.slug}
                    key={x.slug}
                    onClick={() => show("")}
                  >
                    {x.title}
                    <ArrowUpRight />
                  </Link>
                ))}
            <p className="nothing">No matches found.</p>
          </div>
        </Modal>
      )}
      <main id="main" className="wrap" key={path}>
        {home ? (
          <>
            <section className="hero">
              <div className="intro">
                {p.availability && (
                  <div className="status">
                    <i />
                    {p.availability}
                  </div>
                )}
                <div className="hello">Hello, I'm</div>
                <h1>
                  {p.name.split(" ")[0]}
                  <br />
                  <span>{p.name.split(" ").slice(1).join(" ")}</span>
                  <em>.</em>
                </h1>
                <Title
                  key={mode}
                  mode={mode}
                  staticOnly={quality === "Performance"}
                />
                <p>{p.intro}</p>
                <div className="actions">
                  {has("Projects") && (
                    <Link className="btn primary" href="/projects">
                      Explore my work <ArrowUpRight />
                    </Link>
                  )}
                  {has("Contact") && (
                    <Link className="btn" href="/contact">
                      <Mail />
                      Let's connect
                    </Link>
                  )}
                </div>
              </div>
              <Portrait quality={quality} mode={mode} />
              <div className="heroFoot">
                <Social p={p} />
                <a className="scroll" href="#featured">
                  <Mouse />
                  Scroll to explore
                </a>
                {modes}
              </div>
            </section>
            <section id="featured" className="block reveal">
              {has("Projects") && (
                <>
                  <div className="sectionTitle">
                    <h2>
                      Featured work<span>.</span>
                    </h2>
                    <Link className="inline" href="/projects">
                      All projects <ArrowRight />
                    </Link>
                  </div>
                  <Projects featured all={featured.length ? featured : work} />
                </>
              )}
              {has("Contact") && (
                <div className="hire">
                  <div>
                    <small>Contact</small>
                    <h2>Let's work together.</h2>
                  </div>
                  <Link className="btn primary" href="/contact?type=hire">
                    <BriefcaseBusiness />
                    Hire me
                  </Link>
                </div>
              )}
            </section>
          </>
        ) : item ? (
          <Study project={item} all={site.projects} />
        ) : path === "/projects" ? (
          <Projects all={site.projects} mode={mode} key={mode} />
        ) : (
          <Sections site={site} path={path} mode={mode} quality={quality} />
        )}
      </main>
      <footer className="wrap">
        <span>
          © {new Date().getFullYear()} {p.name}
        </span>
        <div>{routes.map(nav)}</div>
      </footer>
      <Chatbot site={site} />
      {scroll && (
        <button
          className="icon top"
          aria-label="Back to top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: quality === "Performance" ? "instant" : "smooth",
            })
          }
        >
          <ArrowUp />
        </button>
      )}
    </div>
  );
}
