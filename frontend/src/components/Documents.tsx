import { useEffect, useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ZoomIn,
  ZoomOut,
  Eye,
  Award,
  BrainCircuit,
  ChartColumn,
} from "lucide-react";
import { Site, fileNames } from "../data/site";
import { External, Modal, Tilt } from "./UI";
function Pdf({ src, zoom }: { src: string; zoom: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [n, page] = useState(1),
    [count, total] = useState(1),
    [error, fail] = useState(false);
  useEffect(() => {
    let cancelled = false,
      done = () => {};
    async function display() {
      const pdf = await import("pdfjs-dist");
      if (cancelled) return;
      pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const doc = pdf.getDocument({ url: src });
      done = () => {
        void doc.destroy();
      };
      const loaded = await doc.promise;
      if (cancelled) return;
      total(loaded.numPages);
      const p = await loaded.getPage(n),
        c = canvas.current;
      if (!c || cancelled) return;
      const viewport = p.getViewport({
        scale: 2100 / p.getViewport({ scale: 1 }).width,
      });
      c.width = viewport.width;
      c.height = viewport.height;
      await p.render({ canvas: c, viewport }).promise;
    }
    display().catch(() => {
      if (!cancelled) fail(true);
    });
    return () => {
      cancelled = true;
      done();
    };
  }, [n, src]);
  return (
    <>
      {count > 1 && (
        <div className="links">
          <button
            aria-label="Previous page"
            disabled={n === 1}
            onClick={() => page(n - 1)}
          >
            <ChevronLeft />
          </button>
          {n} / {count}
          <button
            aria-label="Next page"
            disabled={n === count}
            onClick={() => page(n + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      {error ? (
        <External url={src}>Open original PDF</External>
      ) : (
        <canvas
          ref={canvas}
          style={{ width: zoom + "%" }}
          aria-label={"PDF page " + n}
        />
      )}
    </>
  );
}
export function Viewer({
  src,
  title,
  close,
  items = [],
  select,
}: {
  items?: Site["certifications"];
  select?: (src: string) => void;
  src: string;
  title: string;
  close: () => void;
}) {
  const [zoom, set] = useState(100);
  const docs = items.filter((item) => item.asset);
  const index = docs.findIndex((item) => item.asset === src);
  const step = (by: number) => {
    if (index === -1 || docs.length < 2) return;
    select?.(docs[(index + by + docs.length) % docs.length].asset);
    set(100);
  };
  return (
    <Modal label={title} close={close}>
      <div
        className="viewer"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {index >= 0 && (
          <div className="documentName" aria-live="polite">
            {docs[index].title}
          </div>
        )}
        <div className="links">
          {docs.length > 1 && (
            <>
              <button
                aria-label="Previous certificate"
                onClick={() => step(-1)}
              >
                <ChevronLeft />
              </button>
              {index + 1} / {docs.length}
              <button aria-label="Next certificate" onClick={() => step(1)}>
                <ChevronRight />
              </button>
            </>
          )}
          <button
            aria-label="Zoom out"
            onClick={() => set(Math.max(50, zoom - 25))}
          >
            <ZoomOut />
          </button>
          {zoom}%
          <button
            aria-label="Zoom in"
            onClick={() => set(Math.min(300, zoom + 25))}
          >
            <ZoomIn />
          </button>
          <a href={src} download aria-label="Download">
            <Download />
          </a>
          <External url={src}>Open</External>
        </div>
        <div className="paper" key={src}>
          {src.endsWith(".pdf") ? (
            <Pdf src={src} zoom={zoom} />
          ) : (
            <img style={{ width: zoom + "%" }} alt={title} src={src} />
          )}
        </div>
      </div>
    </Modal>
  );
}
export function Resume({ p, mode }: { p: Site["profile"]; mode: string }) {
  const [file, set] = useState(""),
    [feedback, msg] = useState("");
  return (
    <>
      <h1>
        Résumés<span>.</span>
      </h1>
      <div className="cards">
        {(mode === "AI" ? [1, 0] : [0, 1]).map((i) => {
          const url = i ? p.aiResume : p.dataResume,
            title = i ? "AI/ML Engineer" : "Data Analyst";
          return (
            <Tilt className="panel resume" key={url}>
              <button
                aria-label={"Preview " + title}
                className="sheet"
                onClick={() => set(url)}
              >
                {url.startsWith("/resumes/") ? (
                  <img src={url + ".jpg"} alt={title + " résumé"} />
                ) : (
                  <Award />
                )}
              </button>
              <h3>
                {i ? <BrainCircuit /> : <ChartColumn />}
                {title}
              </h3>
              <p>
                {i
                  ? "Model development, deep learning, NLP and generative AI."
                  : "SQL, Python, Excel and Power BI for business analysis and reporting."}
              </p>
              <div className="links">
                <button className="inline" onClick={() => set(url)}>
                  <Eye />
                  Preview
                </button>
                <External url={url}>New tab</External>
              </div>
              <a
                className="btn primary"
                download={fileNames[i]}
                href={url}
                onClick={() => {
                  msg(url);
                  setTimeout(() => msg(""), 2300);
                }}
              >
                <Download />
                {feedback === url ? "Download requested" : "Download PDF"}
              </a>
            </Tilt>
          );
        })}
      </div>
      {file && (
        <Viewer src={file} title="Résumé preview" close={() => set("")} />
      )}
    </>
  );
}
export function Certificates({ items }: { items: Site["certifications"] }) {
  const [filter, change] = useState("All"),
    [file, set] = useState(""),
    [start, move] = useState(0);
  const visible = items.filter((x) => x.type === filter || filter === "All");
  return (
    <section className="certificates">
      <div className="sectionTitle">
        <h2>Certificates</h2>
        <div className="links">
          <button
            className="icon"
            aria-label="Previous certificate"
            onClick={() => move((start + visible.length - 1) % visible.length)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Next certificate"
            onClick={() => move((start + 1) % visible.length)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="filters">
        {["All", ...new Set(items.map((x) => x.type))].map((x) => (
          <button
            key={x}
            aria-pressed={x === filter}
            onClick={() => {
              move(0);
              change(x);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="cards certs">
        {[...visible.slice(start), ...visible.slice(0, start)].map((c) => (
          <Tilt key={c.title} className="card">
            <div className="copy">
              {c.asset ? (
                <button
                  className="doc"

                  aria-label={"Preview " + c.title}
                  onClick={() => set(c.asset)}
                >
                  {c.asset.endsWith(".pdf") &&
                  !c.asset.startsWith("/certificates") ? (
                    <Award size={96} />
                  ) : (
                    <img
                      src={
                        c.asset.startsWith("/certificates")
                          ? c.asset + ".jpg"
                          : c.asset
                      }
                      alt={c.title}
                    />
                  )}
                </button>
              ) : (
                <div className="doc">
                  <Award size={96} />
                </div>
              )}
              <small>{[c.type, c.date].filter(Boolean).join(" · ")}</small>
              <h3>{c.title}</h3>
              <p>{c.issuer}</p>
              {c.credential && <p className="number">{c.credential}</p>}
              <div className="links">
                {c.asset && (
                  <>
                    <button className="inline" onClick={() => set(c.asset)}>
                      Preview
                    </button>
                    <a
                      className="inline"
                      href={c.asset}
                      download
                      aria-label={"Download " + c.title}
                    >
                      <Download />
                    </a>
                  </>
                )}
                <External url={c.url}>
                  {c.url.includes("github") ? "Source" : "Verify"}
                </External>
              </div>
            </div>
          </Tilt>
        ))}
      </div>
      {file && (
        <Viewer
          items={visible}
          select={set}
          src={file}
          title="Certificate preview"
          close={() => set("")}
        />
      )}
    </section>
  );
}
