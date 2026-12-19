import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  Component,
  ReactNode,
} from "react";
import {
  BrainCircuit,
  ChartNoAxesColumnIncreasing,
  Database,
  CodeXml,
} from "lucide-react";
const Face = lazy(() => import("./Face"));
class Fallback extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function useActive() {
  const ref = useRef<HTMLDivElement>(null),
    [active, set] = useState(false);
  useEffect(() => {
    let visible = false;
    const sync = () => set(visible && !document.hidden),
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        sync();
      });
    if (ref.current) io.observe(ref.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return { ref, active };
}
export function Space({ quality }: { quality: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    let w = 0,
      h = 0,
      x = 0,
      y = 0,
      id = 0,
      prev = 0;
    const simple = quality === "Performance";
    const pool = Array.from(
      {
        length: simple ? 110 : quality === "High" ? 780 : 530,
      },
      (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        z: Math.random(),
        a: Math.random(),
        color: ["#aaa6ff", "#906aff", "#bbe8ff", "#fff"][i % 4],
      }),
    );
    let stars = pool;
    const resize = () => {
      w = c.width = innerWidth;
      h = c.height = innerHeight;
      stars = pool.slice(0, Math.max(115, Math.floor((w * h) / 1800)));
    };
    const mouse = (e: PointerEvent) => {
      x = e.clientX / w - 0.5;
      y = e.clientY / h - 0.5;
    };
    function frame(t: number) {
      if (document.hidden) return;
      if (!simple) id = requestAnimationFrame(frame);
      if (t && t - prev < (w < 800 ? 52 : 32)) return;
      prev = t;
      ctx.clearRect(0, 0, w, h);
      const points = stars.map((s, i) => {
        const a = (s.x * w + x * 33 * s.z + w) % w,
          b =
            (s.y * h +
              y * 34 * s.z -
              Math.sin(t * 0.00022 + i) * 9 -
              ((scrollY * s.z * 0.15) % h) +
              h * 2) %
            h;
        ctx.globalAlpha =
          (0.32 + 0.25 * Math.sin(i + t * 0.001) + s.a * 0.4) *
          (a < w * 0.48 ? 0.4 : 0.88);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(a, b, s.z ** 4 * 1.35 + 0.39, 0, 7);
        ctx.fill();
        return [a, b];
      });

      ctx.strokeStyle = "#8b85fc";
      ctx.lineWidth = 0.8;
      for (let i = 0; i < points.length * 0.46; i++) {
        const [a, b] = points[i];
        if (a < w * 0.47) continue;
        for (let j = i + 1; j < points.length * 0.46; j++) {
          const [u, v] = points[j],
            d = (u - a) ** 2 + (v - b) ** 2;
          if (d < 8200) {
            ctx.globalAlpha = (1 - d / 8200) * 0.24;
            ctx.beginPath();
            ctx.moveTo(a, b);
            ctx.lineTo(u, v);
            ctx.stroke();
          }
        }
      }
    }
    function fit() {
      resize();
      if (simple) frame(0);
    }
    function visibility() {
      cancelAnimationFrame(id);
      if (!document.hidden) frame(0);
    }
    document.addEventListener("visibilitychange", visibility);
    resize();
    frame(0);
    addEventListener("resize", fit);
    if (!simple) window.addEventListener("pointermove", mouse);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("visibilitychange", visibility);
      removeEventListener("resize", fit);
      window.removeEventListener("pointermove", mouse);
    };
  }, [quality]);
  return <canvas className="space" ref={canvas} aria-hidden />;
}
function Python() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs>
        <linearGradient id="p" x2="1" y2="1">
          <stop stopColor="#8be3ff" />
          <stop offset="1" stopColor="#2876d8" />
        </linearGradient>
        <linearGradient id="y" x2="1" y2="1">
          <stop stopColor="#ffef86" />
          <stop offset="1" stopColor="#ffb919" />
        </linearGradient>
      </defs>
      <path
        id="snake"
        fill="url(#p)"
        fillRule="evenodd"
        d="M49 4Q27 4 27 15V25H50V28H15Q4 28 4 50T16 72H25V60Q25 48 38 48H61Q72 48 72 37V16Q72 4 49 4 M40 15a4 4 0 1 1-8 0a4 4 0 1 1 8 0"
      />
      <path
        fill="url(#y)"
        transform="rotate(180 50 50)"
        fillRule="evenodd"
        d="M49 4Q27 4 27 15V25H50V28H15Q4 28 4 50T16 72H25V60Q25 48 38 48H61Q72 48 72 37V16Q72 4 49 4 M40 15a4 4 0 1 1-8 0a4 4 0 1 1 8 0"
      />
    </svg>
  );
}
export function Portrait({ quality, mode }: { quality: string; mode: string }) {
  const { ref, active } = useActive(),
    tap = useRef(-5000),
    [ready, set] = useState(false),
    [gl, allow] = useState(false);
  useEffect(() => {
    if (quality === "Performance") {
      allow(false);
      set(false);
      return;
    }
    const enable = () => {
      const gl = document.createElement("canvas").getContext("webgl2");
      allow(!!gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    };
    if (quality === "High" || innerWidth >= 800) enable();
    else {
      const portrait = ref.current?.querySelector(".portrait");
      portrait?.addEventListener("pointerdown", enable, { once: true });
      return () => portrait?.removeEventListener("pointerdown", enable);
    }
  }, [quality, ref]);
  useEffect(() => {
    if (!active || quality === "Performance") return;
    const el = ref.current!;
    function parallax(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty(
        "--parallax-x",
        (e.clientX / innerWidth - 0.5) * 14 + "px",
      );
      el.style.setProperty(
        "--parallax-y",
        (e.clientY / innerHeight - 0.5) * 12 + "px",
      );
    }
    window.addEventListener("pointermove", parallax);
    return () => window.removeEventListener("pointermove", parallax);
  }, [active, quality, ref]);
  return (
    <div className="universe" ref={ref} data-paused={!active}>
      <div className="nebula" />
      {mode === "Data" && (
        <svg viewBox="0 0 220 90" className="spark" aria-hidden>
          <path
            d="M5 78 30 42 60 64 90 32 111 46 125 42 153 51 175 28 187 36 212 7"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.4"
          />
        </svg>
      )}
      <div className="rings">
        {[0, 1, 2].map((n) => (
          <i key={n}>
            <b />
            <b />
          </i>
        ))}
      </div>
      <button
        aria-label="Animate Ashish’s portrait"
        className="portrait"

        onClick={(e) => {
          tap.current = performance.now();
          if (!ready && quality !== "Performance")
            e.currentTarget.animate(
              [{ scale: 1 }, { scale: 1.018 }, { scale: 1 }],
              { duration: 500 },
            );
        }}
      >
        <img
          alt="Ashish Prajapati, illustrated portrait"
          src="/images/avatar.webp"
          srcSet="/images/avatar-small.webp 540w, /images/avatar.webp 1080w"
          sizes="(max-width: 760px) 245px, (max-width: 1200px) 46vw, 620px"
          fetchPriority="high"
          style={{ opacity: ready ? 0 : 1 }}
        />
        {gl && (
          <Fallback>
            <Suspense fallback={null}>
              <Face
                tap={tap}
                ready={() => set(true)}
                active={active}
                high={quality === "High"}
              />
            </Suspense>
          </Fallback>
        )}
      </button>
      <div className="satellite sat1">
        <div>
          <Python />
        </div>
      </div>
      <div className="satellite sat2">
        <div>{mode === "Data" ? <Database /> : <BrainCircuit />}</div>
      </div>
      <div className="satellite sat3">
        <div>
          {mode === "AI" ? (
            <CodeXml />
          ) : (
            <ChartNoAxesColumnIncreasing strokeWidth={3.7} />
          )}
        </div>
      </div>
    </div>
  );
}
