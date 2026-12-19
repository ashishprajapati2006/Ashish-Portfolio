import { useEffect, useRef } from "react";
import { ArrowUpRight, Download, Hand, Grab, ZoomIn } from "lucide-react";

function mode(el: Element, held: boolean) {
  if (
    el.closest(
      "dialog, input, textarea, select, [contenteditable=true], [disabled], .welcome",
    )
  )
    return "native";
  if (el.closest("a[download]")) return "download";
  if (el.closest("a[href^='http']")) return "external";
  if (el.closest("button.doc,button.sheet,.certs .links button")) return "zoom";
  if (
    el.closest(
      ".projectDevice .cover, .monitor, .projectDevice a, a[href^='/projects/']",
    )
  )
    return "view";
  if (el.closest("button, a, summary, [role=button]")) return "button";
  if (el.closest(".objectView [role=img],.sphere"))
    return held ? "grabbing" : "drag";
  if (el.closest("p, h1, h2, h3, li, code, pre, label, blockquote, address"))
    return "native";
  return "normal";
}

export default function GlassCursor({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    if (!layer || !enabled) return;
    const orb = layer.querySelector<HTMLElement>(".glassOrb")!;
    const dot = layer.querySelector<HTMLElement>(".pointerCore")!;
    const pointer = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const root = document.documentElement;
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      vx = 0,
      vy = 0,
      frame = 0,
      last = 0,
      visible = false,
      held = false;
    function hide() {
      root.classList.remove("glassActive");
      visible = held = false;
      cancelAnimationFrame(frame);
      frame = 0;
      layer!.removeAttribute("data-pressed");
    }
    function render(now: number) {
      frame = 0;
      const dt = Math.min(2, Math.max(0.25, (now - last) / 16.67));
      last = now;
      // A damped spring follows the exact tip. Cap the separation after rapid moves.
      vx = (vx + (tx - x) * 0.48 * dt) * Math.pow(0.38, dt);
      vy = (vy + (ty - y) * 0.48 * dt) * Math.pow(0.38, dt);
      x += vx * dt;
      y += vy * dt;
      const len = Math.hypot(x - tx, y - ty);
      if (len > 7) {
        x = tx + ((x - tx) * 7) / len;
        y = ty + ((y - ty) * 7) / len;
      }
      const rest = len + Math.abs(vx) + Math.abs(vy) < 0.12;
      if (rest) {
        x = tx;
        y = ty;
        vx = vy = 0;
      }
      orb.style.transform =
        "translate3d(" +
        x +
        "px," +
        y +
        "px,0) perspective(160px) rotateY(" +
        (tx - x) * 3 +
        "deg) rotateX(" +
        (y - ty) * 3 +
        "deg)";
      if (!rest) frame = requestAnimationFrame(render);
    }
    function track(event: PointerEvent) {
      const target = event.target;
      if (
        !pointer.matches ||
        event.pointerType !== "mouse" ||
        !(target instanceof Element) ||
        document.hidden ||
        document.querySelector("dialog[open]")
      )
        return hide();
      const kind = mode(target, held);
      if (kind === "native" || (event.buttons && !held)) return hide();
      tx = event.clientX;
      ty = event.clientY;
      if (!visible) {
        visible = true;
        x = tx;
        y = ty;
        vx = vy = 0;
        last = performance.now();
        root.classList.add("glassActive");
      }
      if (layer!.dataset.mode !== kind) layer!.dataset.mode = kind;
      dot.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
      if (!frame) frame = requestAnimationFrame(render);
    }
    function down(e: PointerEvent) {
      if (e.button !== 0 || !(e.target instanceof Element)) return;
      const state = mode(e.target, false);
      if (state === "normal" || state === "native") return;
      held = true;
      track(e);
      if (visible) layer!.setAttribute("data-pressed", "");
    }
    function up(e: PointerEvent) {
      held = false;
      layer!.removeAttribute("data-pressed");
      track(e);
    }
    const controller = new AbortController(),
      options = { signal: controller.signal, passive: true, capture: true };
    window.addEventListener("pointermove", track, options);
    window.addEventListener("pointerover", track, options);
    window.addEventListener("pointerdown", down, options);
    window.addEventListener("pointerup", up, options);
    window.addEventListener("pointercancel", hide, options);
    window.addEventListener("blur", hide, options);
    window.addEventListener("keydown", hide, options);
    window.addEventListener("scroll", hide, options);
    document.documentElement.addEventListener("pointerleave", hide, options);
    document.addEventListener("visibilitychange", hide, options);
    pointer.addEventListener("change", hide, options);
    return () => {
      controller.abort();
      hide();
    };
  }, [enabled]);
  return (
    <div ref={ref} aria-hidden className="glassPointer">
      <div className="glassOrb">
        <div className="lens">
          <i />
          <strong data-for="view">VIEW</strong>
          <ZoomIn data-for="zoom" />
          <ArrowUpRight data-for="external" />
          <span data-for="download">
            <Download />
            Download
          </span>
          <span data-for="drag">
            <Hand />
            Drag
          </span>
          <Grab data-for="grabbing" />
        </div>
      </div>
      <b className="pointerCore" />
    </div>
  );
}
